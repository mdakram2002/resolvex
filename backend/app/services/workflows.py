from app.models import ServiceRequest, WorkflowExecution
from app.services.ibm import IntegrationResult


def workflow_name(category: str) -> str:
    return {
        "Failed Transaction": "failed_transaction_investigation",
        "Refund": "refund_request_processing",
        "Card Issue": "card_issue_reporting",
        "Account Service": "account_service_request",
        "KYC Update": "kyc_update_request",
        "Transaction Status": "transaction_status_enquiry",
    }.get(category, "general_service_request")


def record_execution(request: ServiceRequest, result: IntegrationResult) -> WorkflowExecution:
    request.workflow_mode = result.mode
    request.workflow_status = result.status
    return WorkflowExecution(
        ticket_id=request.ticket_id,
        workflow_name=workflow_name(request.category),
        mode=result.mode,
        status=result.status,
        message=result.message + (f" Reference: {result.reference}" if result.reference else ""),
    )
