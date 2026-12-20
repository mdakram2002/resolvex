import logging
import re
from dataclasses import dataclass

import httpx

from app.config import get_settings

logger = logging.getLogger(__name__)
ASSISTANT_API_VERSION = "2021-11-27"
SENSITIVE_INPUT = re.compile(
    r"(?i)(\b(?:password|passcode|pin|cvv|cvc|security code|ssn|social security)\b|"
    r"\b\d{12,19}\b|\b\d{3}-\d{2}-\d{4}\b)"
)


@dataclass
class IntegrationResult:
    mode: str
    status: str
    message: str
    reference: str | None = None


def integration_status() -> dict:
    settings = get_settings()
    return {
        "assistant": {
            "mode": "live" if settings.ibm_assistant_url and settings.ibm_assistant_id and settings.ibm_assistant_api_key else "mock",
            "configured": bool(settings.ibm_assistant_url and settings.ibm_assistant_id and settings.ibm_assistant_api_key),
            "provider": "IBM watsonx Assistant",
        },
        "orchestrate": {
            "mode": "live" if settings.ibm_orchestrate_workflow_url and settings.ibm_orchestrate_api_key else "mock",
            "configured": bool(settings.ibm_orchestrate_workflow_url and settings.ibm_orchestrate_api_key),
            "provider": "IBM watsonx Orchestrate",
        },
    }


async def assistant_message(message: str, session_id: str | None) -> tuple[str, str | None, str]:
    settings = get_settings()
    if SENSITIVE_INPUT.search(message):
        return (
            "For your security, please don't share account numbers, card details, passwords, PINs, or government IDs here. "
            "I can still help with general banking requests.",
            session_id,
            "local-safety-filter",
        )
    if not (settings.ibm_assistant_url and settings.ibm_assistant_id and settings.ibm_assistant_api_key):
        return local_assistant_reply(message), None, "mock"

    base = settings.ibm_assistant_url.rstrip("/")
    params = {"version": settings.ibm_assistant_version or ASSISTANT_API_VERSION}
    auth = ("apikey", settings.ibm_assistant_api_key)
    timeout = httpx.Timeout(settings.ibm_request_timeout_seconds)
    async with httpx.AsyncClient(timeout=timeout) as client:
        if not session_id:
            created = await client.post(
                f"{base}/v2/assistants/{settings.ibm_assistant_id}/sessions",
                params=params,
                auth=auth,
            )
            created.raise_for_status()
            session_id = created.json()["session_id"]
        response = await client.post(
            f"{base}/v2/assistants/{settings.ibm_assistant_id}/sessions/{session_id}/message",
            params=params,
            auth=auth,
            json={"input": {"message_type": "text", "text": message}},
        )
        response.raise_for_status()
        payload = response.json()
    texts = [
        item.get("text", "")
        for item in payload.get("output", {}).get("generic", [])
        if item.get("response_type") == "text" and item.get("text")
    ]
    return ("\n".join(texts) or "I couldn't find a response. Please rephrase or contact a support agent.", session_id, "live")


def local_assistant_reply(message: str) -> str:
    text = message.lower()
    if any(term in text for term in ("failed", "declined", "didn't go through", "transaction")):
        return "I can help with a transaction issue. Please open a service request with the approximate date, amount range, and merchant name. Never include full card or account numbers."
    if any(term in text for term in ("refund", "reversal")):
        return "Refund timelines depend on the merchant and payment network. If a refund is overdue, create a Refund request and include the purchase date and merchant—never share card credentials."
    if any(term in text for term in ("card", "debit", "credit", "lost", "stolen")):
        return "If your card is lost or stolen, contact your bank using the phone number on its official website immediately. I can help open a Card Issue request; this demo cannot block cards."
    if any(term in text for term in ("kyc", "identity", "update details")):
        return "For a KYC update, use your bank's verified secure channel. I can create a KYC Update request, but don't upload identity documents or sensitive data to this demo."
    return "I can help route transaction, refund, card, account, and KYC requests. Tell me the general issue without sharing account numbers, card details, PINs, or passwords."


async def start_workflow(ticket: dict) -> IntegrationResult:
    settings = get_settings()
    if not (settings.ibm_orchestrate_workflow_url and settings.ibm_orchestrate_api_key):
        return IntegrationResult("mock", "queued", "Local mock adapter: no request was sent to IBM watsonx Orchestrate.")
    headers = {
        "Authorization": f"{settings.ibm_orchestrate_auth_scheme} {settings.ibm_orchestrate_api_key}",
        "Idempotency-Key": ticket["ticket_id"],
    }
    try:
        async with httpx.AsyncClient(timeout=httpx.Timeout(settings.ibm_request_timeout_seconds)) as client:
            response = await client.post(settings.ibm_orchestrate_workflow_url, headers=headers, json=ticket)
            response.raise_for_status()
        body = response.json() if response.content else {}
        return IntegrationResult(
            "live",
            "started",
            "Accepted by configured IBM watsonx Orchestrate workflow endpoint.",
            str(body.get("id") or body.get("run_id") or "") or None,
        )
    except (httpx.HTTPError, ValueError) as exc:
        logger.exception("IBM Orchestrate workflow call failed for ticket %s", ticket["ticket_id"])
        return IntegrationResult("live", "failed", f"IBM workflow call failed ({type(exc).__name__}); ticket remains available for agent review.")
