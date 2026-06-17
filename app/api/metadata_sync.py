from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.api.dependencies import db_session
from app.schemas.common import JobCreatedResponse
from app.services.job_queue import enqueue_job

router = APIRouter(prefix="/metadata-sync", tags=["metadata-sync"])


@router.post("/jobs", response_model=JobCreatedResponse)
def create_metadata_sync_job(source_id: int, db: Session = Depends(db_session)):
    job_id = enqueue_job(
        db,
        "sync_metadata",
        {"source_id": source_id},
        job_name="元数据同步",
        trigger_source="manual",
        business_ref_type="data_source",
        business_ref_id=source_id,
    )
    return JobCreatedResponse(job_id=job_id)
