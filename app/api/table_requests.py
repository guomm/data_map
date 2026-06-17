from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.dependencies import db_session
from app.domain import ExecutionStatus, TableRequestStatus
from app.models.table_request import TableRequestFieldModel, TableRequestModel
from app.models.user import User
from app.schemas.table_requests import ApprovalRequest, CreateTableRequest, TableRequestResponse
from app.services.job_queue import enqueue_job

router = APIRouter(prefix="/table-requests", tags=["table-requests"])


@router.get("", response_model=list[TableRequestResponse])
def list_table_requests(db: Session = Depends(db_session)):
    requests = db.scalars(select(TableRequestModel).order_by(TableRequestModel.created_at.desc())).all()
    return [_response(request, db) for request in requests]


@router.post("", response_model=TableRequestResponse)
def create_table_request(request: CreateTableRequest, db: Session = Depends(db_session)):
    try:
        created = TableRequestModel(
            platform=request.platform,
            database_name=request.database_name,
            table_name=request.table_name,
            table_comment=request.table_comment,
            applicant_id=request.applicant_id,
            status=TableRequestStatus.SUBMITTED.value,
            execution_status=ExecutionStatus.NOT_STARTED.value,
            approval_comment="",
            generated_ddl="",
            last_error="",
        )
        created.fields = [
            TableRequestFieldModel(
                field_name=field.field_name,
                field_type=field.field_type,
                nullable=field.nullable,
                comment=field.comment,
                business_definition=field.business_definition,
                ordinal_position=index,
            )
            for index, field in enumerate(request.fields, start=1)
        ]
        db.add(created)
        db.commit()
        db.refresh(created)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
    return _response(created, db)


@router.post("/{request_id}/approve", response_model=TableRequestResponse)
def approve_request(request_id: int, request: ApprovalRequest, db: Session = Depends(db_session)):
    _require_admin_approver(db, request.approver_id)
    approved = _get_request_or_404(db, request_id)
    if approved.status != TableRequestStatus.SUBMITTED.value:
        raise HTTPException(status_code=400, detail="only submitted requests can be approved")
    approved.status = TableRequestStatus.APPROVED.value
    approved.execution_status = ExecutionStatus.PENDING.value
    approved.approver_id = request.approver_id
    approved.approval_comment = request.comment
    approved.reviewed_at = datetime.utcnow()
    approved.updated_at = datetime.utcnow()
    db.commit()
    db.refresh(approved)
    enqueue_job(
        db,
        "execute_create_table",
        {"request_id": request_id},
        job_name="建表执行",
        trigger_source="user_request",
        business_ref_type="table_request",
        business_ref_id=request_id,
        priority=50,
        created_by=str(request.approver_id),
    )
    return _response(approved, db)


@router.post("/{request_id}/reject", response_model=TableRequestResponse)
def reject_request(request_id: int, request: ApprovalRequest, db: Session = Depends(db_session)):
    _require_admin_approver(db, request.approver_id)
    rejected = _get_request_or_404(db, request_id)
    if rejected.status != TableRequestStatus.SUBMITTED.value:
        raise HTTPException(status_code=400, detail="only submitted requests can be rejected")
    rejected.status = TableRequestStatus.REJECTED.value
    rejected.approver_id = request.approver_id
    rejected.approval_comment = request.comment
    rejected.reviewed_at = datetime.utcnow()
    rejected.updated_at = datetime.utcnow()
    db.commit()
    db.refresh(rejected)
    return _response(rejected, db)


@router.post("/{request_id}/retry-execution", response_model=TableRequestResponse)
def retry_execution(request_id: int, db: Session = Depends(db_session)):
    existing = _get_request_or_404(db, request_id)
    enqueue_job(
        db,
        "execute_create_table",
        {"request_id": request_id},
        job_name="建表执行",
        trigger_source="manual",
        business_ref_type="table_request",
        business_ref_id=request_id,
        priority=50,
    )
    return _response(existing, db)


def _require_admin_approver(db: Session, approver_id: int) -> None:
    approver = db.get(User, approver_id)
    if approver is None or approver.role != "admin":
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="admin role required")


def _get_request_or_404(db: Session, request_id: int) -> TableRequestModel:
    request = db.get(TableRequestModel, request_id)
    if request is None:
        raise HTTPException(status_code=404, detail="table request not found")
    return request


def _response(request: TableRequestModel, db: Session | None = None) -> TableRequestResponse:
    applicant_name = None
    if db is not None:
        applicant = db.get(User, request.applicant_id)
        applicant_name = applicant.display_name if applicant is not None else None
    return TableRequestResponse(
        id=request.id,
        platform=request.platform,
        database_name=request.database_name,
        table_name=request.table_name,
        table_comment=request.table_comment,
        applicant_id=request.applicant_id,
        applicant_name=applicant_name,
        created_at=request.created_at.isoformat(timespec="seconds") if request.created_at else None,
        reviewed_at=request.reviewed_at.isoformat(timespec="seconds") if request.reviewed_at else None,
        status=request.status,
        execution_status=request.execution_status,
        generated_ddl=request.generated_ddl,
    )
