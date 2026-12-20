from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies import get_current_user, require_roles
from app.models import AuditLog, Priority, RequestStatus, Role, ServiceRequest, User, WorkflowExecution
from app.schemas import RequestCreate, RequestOut, RequestUpdate
from app.services.audit import record_audit
from app.services.ibm import SENSITIVE_INPUT, start_workflow
from app.services.workflows import record_execution

router = APIRouter(prefix="/requests", tags=["service requests"])
AGENT_ROLES = (Role.agent, Role.administrator)


def serialize_request(item: ServiceRequest) -> RequestOut:
    return RequestOut(
        id=item.id,
        ticket_id=item.ticket_id,
        customer_id=item.customer_id,
        customer_name=item.customer.name,
        customer_email=item.customer.email,
        category=item.category,
        description=item.description,
        priority=item.priority,
        status=item.status,
        assigned_agent_id=item.assigned_agent_id,
        assigned_agent_name=item.assigned_agent.name if item.assigned_agent else None,
        resolution_notes=item.resolution_notes,
        workflow_mode=item.workflow_mode,
        workflow_status=item.workflow_status,
        created_at=item.created_at,
        updated_at=item.updated_at,
    )


@router.post("", response_model=RequestOut, status_code=status.HTTP_201_CREATED)
async def create_request(
    payload: RequestCreate,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles(Role.customer)),
):
    if user.is_guest:
        raise HTTPException(status_code=403, detail="Guest demo access is read-only. Create an account to submit requests.")
    categories = {
        "Failed Transaction", "Refund", "Card Issue", "Account Service", "KYC Update", "Transaction Status"
    }
    if payload.category not in categories:
        raise HTTPException(status_code=422, detail="Choose a supported request category")
    description = payload.description.strip()
    if SENSITIVE_INPUT.search(description):
        raise HTTPException(
            status_code=422,
            detail="Remove account/card numbers, passwords, PINs, security codes, and government IDs before submitting.",
        )
    item = ServiceRequest(
        customer_id=user.id,
        category=payload.category,
        description=description,
        priority=Priority.high if payload.category == "Failed Transaction" else Priority.normal,
        status=RequestStatus.open,
    )
    db.add(item)
    db.flush()
    result = await start_workflow({
        "ticket_id": item.ticket_id,
        "category": item.category,
        "description": item.description,
        "priority": item.priority.value,
        "status": item.status.value,
    })
    db.add(record_execution(item, result))
    record_audit(db, user.id, "request.created", "service_request", item.ticket_id, item.category)
    record_audit(db, user.id, "workflow.started", "service_request", item.ticket_id, f"{result.mode}:{result.status}")
    db.commit()
    db.refresh(item)
    return serialize_request(item)


@router.get("", response_model=list[RequestOut])
def list_requests(
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
    status_filter: RequestStatus | None = None,
    priority: Priority | None = None,
):
    query = select(ServiceRequest).order_by(ServiceRequest.updated_at.desc())
    if user.role == Role.customer:
        query = query.where(ServiceRequest.customer_id == user.id)
    if status_filter:
        query = query.where(ServiceRequest.status == status_filter)
    if priority:
        query = query.where(ServiceRequest.priority == priority)
    return [serialize_request(item) for item in db.scalars(query).all()]


@router.get("/{ticket_id}", response_model=RequestOut)
def get_request(ticket_id: str, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    item = db.scalar(select(ServiceRequest).where(ServiceRequest.ticket_id == ticket_id))
    if item is None:
        raise HTTPException(status_code=404, detail="Request not found")
    if user.role == Role.customer and item.customer_id != user.id:
        raise HTTPException(status_code=404, detail="Request not found")
    return serialize_request(item)


@router.patch("/{ticket_id}", response_model=RequestOut)
def update_request(
    ticket_id: str,
    payload: RequestUpdate,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles(*AGENT_ROLES)),
):
    item = db.scalar(select(ServiceRequest).where(ServiceRequest.ticket_id == ticket_id))
    if item is None:
        raise HTTPException(status_code=404, detail="Request not found")
    values = payload.model_dump(exclude_unset=True)
    if "assigned_agent_id" in values and values["assigned_agent_id"] is not None:
        agent = db.get(User, values["assigned_agent_id"])
        if agent is None or agent.role != Role.agent:
            raise HTTPException(status_code=422, detail="Assigned user must have the support agent role")
    before_status = item.status
    before_assignee = item.assigned_agent_id
    for key, value in values.items():
        setattr(item, key, value)
    if item.status == RequestStatus.resolved and not item.resolution_notes:
        raise HTTPException(status_code=422, detail="Add resolution notes before resolving a request")
    if before_status != item.status:
        action = "request.escalated" if item.status == RequestStatus.escalated else "request.status_changed"
        record_audit(db, user.id, action, "service_request", ticket_id, f"{before_status.value} -> {item.status.value}")
    if before_assignee != item.assigned_agent_id:
        record_audit(db, user.id, "request.agent_assigned", "service_request", ticket_id, str(item.assigned_agent_id or "unassigned"))
    if before_status == item.status and before_assignee == item.assigned_agent_id:
        record_audit(db, user.id, "request.updated", "service_request", ticket_id, ",".join(values.keys()))
    db.commit()
    db.refresh(item)
    return serialize_request(item)


@router.get("/{ticket_id}/workflow", tags=["workflow orchestration"])
def request_workflow(ticket_id: str, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    item = db.scalar(select(ServiceRequest).where(ServiceRequest.ticket_id == ticket_id))
    if item is None or (user.role == Role.customer and item.customer_id != user.id):
        raise HTTPException(status_code=404, detail="Request not found")
    return db.scalars(select(WorkflowExecution).where(WorkflowExecution.ticket_id == ticket_id).order_by(WorkflowExecution.created_at.desc())).all()
