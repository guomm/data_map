from fastapi import APIRouter, HTTPException

from app.domain import FieldDefinition, Platform
from app.schemas.table_requests import ApprovalRequest, CreateTableRequest, TableRequestResponse
from app.services.runtime import get_runtime_table_request_service

router = APIRouter(prefix="/table-requests", tags=["table-requests"])


@router.post("", response_model=TableRequestResponse)
def create_table_request(request: CreateTableRequest):
    service = get_runtime_table_request_service()
    try:
        created = service.create_request(
            platform=Platform(request.platform),
            database_name=request.database_name,
            table_name=request.table_name,
            fields=[
                FieldDefinition(
                    name=field.field_name,
                    field_type=field.field_type,
                    nullable=field.nullable,
                    comment=field.comment,
                    business_definition=field.business_definition,
                )
                for field in request.fields
            ],
            applicant_id=request.applicant_id,
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
    return _response(created)


@router.post("/{request_id}/approve", response_model=TableRequestResponse)
def approve_request(request_id: int, request: ApprovalRequest):
    service = get_runtime_table_request_service()
    try:
        approved = service.approve(request_id, request.approver_id, request.comment)
    except (KeyError, ValueError) as exc:
        raise HTTPException(status_code=400, detail=str(exc))
    return _response(approved)


@router.post("/{request_id}/reject", response_model=TableRequestResponse)
def reject_request(request_id: int, request: ApprovalRequest):
    service = get_runtime_table_request_service()
    try:
        rejected = service.reject(request_id, request.approver_id, request.comment)
    except (KeyError, ValueError) as exc:
        raise HTTPException(status_code=400, detail=str(exc))
    return _response(rejected)


@router.post("/{request_id}/retry-execution", response_model=TableRequestResponse)
def retry_execution(request_id: int):
    service = get_runtime_table_request_service()
    try:
        existing = service.get(request_id)
    except KeyError as exc:
        raise HTTPException(status_code=404, detail=str(exc))
    service.job_repository.enqueue("execute_create_table", {"request_id": request_id})
    return _response(existing)


def _response(request) -> TableRequestResponse:
    return TableRequestResponse(
        id=request.id,
        platform=request.platform.value,
        database_name=request.database_name,
        table_name=request.table_name,
        status=request.status.value,
        execution_status=request.execution_status.value,
    )
