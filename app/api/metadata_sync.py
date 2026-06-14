from fastapi import APIRouter

from app.schemas.common import JobCreatedResponse
from app.services.runtime import enqueue_runtime_job

router = APIRouter(prefix="/metadata-sync", tags=["metadata-sync"])


@router.post("/jobs", response_model=JobCreatedResponse)
def create_metadata_sync_job(source_id: int):
    job_id = enqueue_runtime_job("sync_metadata", {"source_id": source_id})
    return JobCreatedResponse(job_id=job_id)
