import re

import httpx
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies import get_current_user
from app.models import User
from app.schemas import AssistantInput, AssistantOut
from app.services.audit import record_audit
from app.services.ibm import assistant_message

router = APIRouter(prefix="/assistant", tags=["AI assistant"])


def detect_intent(message: str) -> tuple[str, str | None]:
    text = message.lower()
    rules = [
        (("failed", "declined", "transaction didn't"), "failed_transaction", "Failed Transaction"),
        (("refund", "reversal"), "refund", "Refund"),
        (("card", "debit", "credit"), "card_issue", "Card Issue"),
        (("kyc", "identity document"), "kyc_update", "KYC Update"),
        (("account", "address", "statement"), "account_service", "Account Service"),
        (("status", "pending transaction"), "transaction_status", "Transaction Status"),
    ]
    for terms, intent, category in rules:
        if any(term in text for term in terms):
            return intent, category
    return "general_banking", None


@router.post("/message", response_model=AssistantOut)
async def message(payload: AssistantInput, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    intent, category = detect_intent(payload.message)
    try:
        reply, session_id, mode = await assistant_message(payload.message, payload.session_id)
    except (httpx.HTTPError, KeyError, ValueError) as exc:
        raise HTTPException(status_code=502, detail=f"IBM watsonx Assistant request failed ({type(exc).__name__})") from None
    record_audit(db, user.id, "assistant.message", "assistant", str(user.id), f"mode={mode};intent={intent}")
    db.commit()
    return AssistantOut(reply=reply, session_id=session_id, mode=mode, intent=intent, suggested_category=category)
