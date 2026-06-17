from datetime import datetime

from fastapi import APIRouter, Depends
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.dependencies import db_session, require_admin_user
from app.models.background_job import BackgroundJobModel
from app.models.user import User

router = APIRouter(prefix="/background-jobs", tags=["background-jobs"])


class BackgroundJobResponse(BaseModel):
    id: int
    job_type: str
    job_name: str | None
    trigger_source: str
    schedule_id: int | None
    business_ref_type: str | None
    business_ref_id: int | None
    status: str
    priority: int
    attempts: int
    max_attempts: int
    locked_by: str | None
    next_run_at: datetime
    started_at: datetime | None
    finished_at: datetime | None
    duration_ms: int | None
    created_by: str | None
    last_error: str | None
    created_at: datetime
    updated_at: datetime


@router.get("", response_model=list[BackgroundJobResponse])
def list_background_jobs(db: Session = Depends(db_session), current_user: User = Depends(require_admin_user)):
    del current_user
    jobs = db.scalars(select(BackgroundJobModel).order_by(BackgroundJobModel.updated_at.desc())).all()
    return [
        BackgroundJobResponse(
            id=job.id,
            job_type=job.job_type,
            job_name=job.job_name or job.job_type,
            trigger_source=job.trigger_source,
            schedule_id=job.schedule_id,
            business_ref_type=job.business_ref_type,
            business_ref_id=job.business_ref_id,
            status=job.status,
            priority=job.priority,
            attempts=job.attempts,
            max_attempts=job.max_attempts,
            locked_by=job.locked_by,
            next_run_at=job.next_run_at,
            started_at=job.started_at,
            finished_at=job.finished_at,
            duration_ms=job.duration_ms,
            created_by=job.created_by,
            last_error=job.last_error,
            created_at=job.created_at,
            updated_at=job.updated_at,
        )
        for job in jobs
    ]
