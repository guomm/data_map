from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.dependencies import db_session, require_admin_user
from app.models.job_schedule import JobScheduleModel
from app.models.user import User
from app.schemas.common import JobCreatedResponse
from app.services.scheduler import enqueue_schedule_job

router = APIRouter(prefix="/job-schedules", tags=["job-schedules"])


class JobScheduleResponse(BaseModel):
    id: int
    name: str
    job_type: str
    trigger_type: str
    cron_expr: str | None
    interval_seconds: int | None
    enabled: bool
    next_run_at: datetime
    last_run_at: datetime | None
    created_by: str
    created_at: datetime
    updated_at: datetime


class RunNowRequest(BaseModel):
    created_by: str = "admin"


@router.get("", response_model=list[JobScheduleResponse])
def list_job_schedules(db: Session = Depends(db_session), current_user: User = Depends(require_admin_user)):
    del current_user
    schedules = db.scalars(select(JobScheduleModel).order_by(JobScheduleModel.id.asc())).all()
    return [JobScheduleResponse.model_validate(schedule, from_attributes=True) for schedule in schedules]


@router.post("/{schedule_id}/run-now", response_model=JobCreatedResponse)
def run_schedule_now(
    schedule_id: int,
    request: RunNowRequest,
    db: Session = Depends(db_session),
    current_user: User = Depends(require_admin_user),
):
    del current_user
    schedule = db.get(JobScheduleModel, schedule_id)
    if schedule is None:
        raise HTTPException(status_code=404, detail="job schedule not found")
    job_id = enqueue_schedule_job(db, schedule, trigger_source="manual", created_by=request.created_by)
    return JobCreatedResponse(job_id=job_id)
