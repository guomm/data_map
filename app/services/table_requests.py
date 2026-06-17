from datetime import datetime
from typing import Dict, List

from app.domain import ExecutionStatus, FieldDefinition, Platform, TableRequest, TableRequestStatus
from app.services.background_jobs import BackgroundJobRepository


class TableRequestService:
    def __init__(self, job_repository: BackgroundJobRepository):
        self.job_repository = job_repository
        self._requests: Dict[int, TableRequest] = {}
        self._next_id = 1

    def create_request(
        self,
        platform: Platform,
        database_name: str,
        table_name: str,
        fields: List[FieldDefinition],
        applicant_id: int,
        table_comment: str = "",
    ) -> TableRequest:
        if not fields:
            raise ValueError("fields are required")
        request = TableRequest(
            id=self._next_id,
            platform=platform,
            database_name=database_name,
            table_name=table_name,
            table_comment=table_comment,
            fields=fields,
            applicant_id=applicant_id,
            status=TableRequestStatus.SUBMITTED,
        )
        self._requests[request.id] = request
        self._next_id += 1
        return request

    def approve(self, request_id: int, approver_id: int, comment: str) -> TableRequest:
        request = self._get(request_id)
        if request.status != TableRequestStatus.SUBMITTED:
            raise ValueError("only submitted requests can be approved")
        request.status = TableRequestStatus.APPROVED
        request.execution_status = ExecutionStatus.PENDING
        request.approver_id = approver_id
        request.approval_comment = comment
        request.reviewed_at = datetime.utcnow()
        self.job_repository.enqueue("execute_create_table", {"request_id": request.id})
        return request

    def reject(self, request_id: int, approver_id: int, comment: str) -> TableRequest:
        request = self._get(request_id)
        if request.status != TableRequestStatus.SUBMITTED:
            raise ValueError("only submitted requests can be rejected")
        request.status = TableRequestStatus.REJECTED
        request.approver_id = approver_id
        request.approval_comment = comment
        request.reviewed_at = datetime.utcnow()
        return request

    def get(self, request_id: int) -> TableRequest:
        return self._get(request_id)

    def list_requests(self) -> list[TableRequest]:
        return list(self._requests.values())

    def mark_execution_running(self, request_id: int) -> TableRequest:
        request = self._get(request_id)
        request.execution_status = ExecutionStatus.EXECUTING
        return request

    def mark_execution_succeeded(self, request_id: int) -> TableRequest:
        request = self._get(request_id)
        request.execution_status = ExecutionStatus.SUCCEEDED
        return request

    def mark_execution_failed(self, request_id: int, error: str) -> TableRequest:
        request = self._get(request_id)
        request.execution_status = ExecutionStatus.FAILED
        request.metadata["last_error"] = error
        return request

    def _get(self, request_id: int) -> TableRequest:
        try:
            return self._requests[request_id]
        except KeyError:
            raise KeyError("table request not found: %s" % request_id)
