from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies import require_roles
from app.models import AuditLog, RequestStatus, Role, ServiceRequest, User, WorkflowExecution
from app.schemas import RegisterInput, UserOut
from app.security import hash_password
from app.services.ibm import integration_status

router = APIRouter(tags=["operations"])


@router.get("/integrations/status")
def integrations(user: User = Depends(require_roles(Role.agent, Role.administrator))):
    return integration_status()


@router.get("/analytics")
def analytics(db: Session = Depends(get_db), user: User = Depends(require_roles(Role.administrator))):
    total = db.scalar(select(func.count(ServiceRequest.id))) or 0
    statuses = db.execute(select(ServiceRequest.status, func.count()).group_by(ServiceRequest.status)).all()
    categories = db.execute(select(ServiceRequest.category, func.count()).group_by(ServiceRequest.category)).all()
    workload = db.execute(
        select(User.id, User.name, func.count(ServiceRequest.id))
        .join(ServiceRequest, ServiceRequest.assigned_agent_id == User.id, isouter=True)
        .where(User.role == Role.agent)
        .group_by(User.id, User.name)
    ).all()
    return {
        "total": total,
        "open": sum(count for status, count in statuses if status != RequestStatus.resolved),
        "resolved": sum(count for status, count in statuses if status == RequestStatus.resolved),
        "escalated": sum(count for status, count in statuses if status == RequestStatus.escalated),
        "statuses": {status.value: count for status, count in statuses},
        "categories": dict(categories),
        "agent_workload": [{"agent_id": agent_id, "name": name, "assigned": count} for agent_id, name, count in workload],
    }


@router.get("/workflows")
def workflow_history(db: Session = Depends(get_db), user: User = Depends(require_roles(Role.agent, Role.administrator))):
    return db.scalars(select(WorkflowExecution).order_by(WorkflowExecution.created_at.desc()).limit(200)).all()


@router.get("/audit")
def audit_logs(db: Session = Depends(get_db), user: User = Depends(require_roles(Role.administrator))):
    return db.scalars(select(AuditLog).order_by(AuditLog.created_at.desc()).limit(300)).all()


@router.get("/agents")
def agents(db: Session = Depends(get_db), user: User = Depends(require_roles(Role.agent, Role.administrator))):
    return db.scalars(select(User).where(User.role == Role.agent).order_by(User.name)).all()


@router.post("/agents", response_model=UserOut, status_code=201)
def create_agent(
    payload: RegisterInput,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles(Role.administrator)),
):
    email = payload.email.lower()
    if db.scalar(select(User).where(User.email == email)):
        raise HTTPException(status_code=409, detail="An account with this email already exists")
    agent = User(name=payload.name.strip(), email=email, password_hash=hash_password(payload.password), role=Role.agent)
    db.add(agent)
    db.flush()
    db.add(AuditLog(actor_id=user.id, action="agent.provisioned", entity_type="user", entity_id=str(agent.id)))
    db.commit()
    db.refresh(agent)
    return agent
