from datetime import datetime

from pydantic import BaseModel, ConfigDict, EmailStr, Field

from app.models import Priority, RequestStatus, Role


class RegisterInput(BaseModel):
    name: str = Field(min_length=2, max_length=120)
    email: EmailStr
    password: str = Field(min_length=10, max_length=128)


class LoginInput(BaseModel):
    email: EmailStr
    password: str


class UserOut(BaseModel):
    id: int
    name: str
    email: EmailStr
    role: Role
    is_guest: bool = False
    model_config = ConfigDict(from_attributes=True)


class AuthOut(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut


class RequestCreate(BaseModel):
    category: str = Field(min_length=3, max_length=60)
    description: str = Field(min_length=12, max_length=3000)


class RequestUpdate(BaseModel):
    status: RequestStatus | None = None
    priority: Priority | None = None
    assigned_agent_id: int | None = None
    resolution_notes: str | None = Field(default=None, max_length=3000)


class RequestOut(BaseModel):
    id: int
    ticket_id: str
    customer_id: int
    customer_name: str
    customer_email: str
    category: str
    description: str
    priority: Priority
    status: RequestStatus
    assigned_agent_id: int | None
    assigned_agent_name: str | None
    resolution_notes: str | None
    workflow_mode: str
    workflow_status: str
    created_at: datetime
    updated_at: datetime


class AssistantInput(BaseModel):
    message: str = Field(min_length=2, max_length=2000)
    session_id: str | None = Field(default=None, max_length=120)


class AssistantOut(BaseModel):
    reply: str
    session_id: str | None = None
    mode: str
    intent: str
    suggested_category: str | None = None

