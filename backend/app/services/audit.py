from sqlalchemy.orm import Session

from app.models import AuditLog


def record_audit(db: Session, actor_id: int | None, action: str, entity_type: str, entity_id: str, detail: str = ""):
    db.add(AuditLog(actor_id=actor_id, action=action, entity_type=entity_type, entity_id=entity_id, detail=detail))
