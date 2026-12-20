import secrets

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies import get_current_user
from app.models import Priority, RequestStatus, Role, ServiceRequest, User, WorkflowExecution
from app.schemas import AuthOut, LoginInput, RegisterInput, UserOut
from app.security import create_access_token, hash_password, verify_password
from app.services.audit import record_audit

router = APIRouter(prefix="/auth", tags=["authentication"])
GUEST_EMAIL = "guest@demo.resolvex"


@router.post("/register", response_model=AuthOut, status_code=status.HTTP_201_CREATED)
def register(payload: RegisterInput, db: Session = Depends(get_db)):
    email = payload.email.lower()
    if db.scalar(select(User).where(User.email == email)):
        raise HTTPException(status_code=409, detail="An account with this email already exists")
    user = User(name=payload.name.strip(), email=email, password_hash=hash_password(payload.password), role=Role.customer)
    db.add(user)
    db.flush()
    record_audit(db, user.id, "account.registered", "user", str(user.id))
    db.commit()
    db.refresh(user)
    return AuthOut(access_token=create_access_token(user.id), user=UserOut.model_validate(user))


@router.post("/login", response_model=AuthOut)
def login(payload: LoginInput, db: Session = Depends(get_db)):
    user = db.scalar(select(User).where(User.email == payload.email.lower()))
    if not user or not verify_password(payload.password, user.password_hash):
        raise HTTPException(status_code=401, detail="Email or password is incorrect")
    return AuthOut(access_token=create_access_token(user.id), user=UserOut.model_validate(user))


@router.post("/guest", response_model=AuthOut)
def guest_login(db: Session = Depends(get_db)):
    user = db.scalar(select(User).where(User.email == GUEST_EMAIL))
    if user is None:
        user = User(
            name="ResolveX Guest",
            email=GUEST_EMAIL,
            password_hash=hash_password(secrets.token_urlsafe(32)),
            role=Role.customer,
        )
        db.add(user)
        db.flush()

    if not db.scalar(select(ServiceRequest.id).where(ServiceRequest.customer_id == user.id).limit(1)):
        examples = [
            {
                "category": "Failed Transaction",
                "description": "A demo purchase at Northstar Market appears as declined, but the activity is still pending.",
                "priority": Priority.high,
                "status": RequestStatus.in_progress,
                "notes": None,
            },
            {
                "category": "Refund",
                "description": "A sample refund for a returned item has not appeared in the mock account activity.",
                "priority": Priority.normal,
                "status": RequestStatus.pending_customer,
                "notes": None,
            },
            {
                "category": "Card Issue",
                "description": "Demo card replacement request for a damaged sample card.",
                "priority": Priority.low,
                "status": RequestStatus.resolved,
                "notes": "Demo resolution: replacement request reviewed. No real card action was performed.",
            },
        ]
        for example in examples:
            request = ServiceRequest(
                customer_id=user.id,
                category=example["category"],
                description=example["description"],
                priority=example["priority"],
                status=example["status"],
                resolution_notes=example["notes"],
                workflow_mode="mock",
                workflow_status="queued",
            )
            db.add(request)
            db.flush()
            db.add(WorkflowExecution(
                ticket_id=request.ticket_id,
                workflow_name=example["category"].lower().replace(" ", "_"),
                mode="mock",
                status="queued",
                message="Sample guest-tour history. No IBM workflow was executed.",
            ))
        record_audit(db, None, "demo.guest_seeded", "user", str(user.id), "Fictional sample requests created")
    db.commit()
    db.refresh(user)
    return AuthOut(access_token=create_access_token(user.id), user=UserOut.model_validate(user))


@router.get("/me", response_model=UserOut)
def me(user: User = Depends(get_current_user)):
    return UserOut.model_validate(user)
