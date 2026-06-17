import json
from datetime import datetime, timedelta

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.job_schedule import JobScheduleModel
from app.services.job_queue import enqueue_job


def enqueue_due_schedules(db: Session, now: datetime | None = None) -> int:
    current_time = now or datetime.utcnow()
    schedules = db.scalars(
        select(JobScheduleModel)
        .where(JobScheduleModel.enabled.is_(True), JobScheduleModel.next_run_at <= current_time)
        .order_by(JobScheduleModel.next_run_at.asc(), JobScheduleModel.id.asc())
    ).all()

    created_count = 0
    for schedule in schedules:
        enqueue_schedule_job(db, schedule, trigger_source="system_schedule", created_by="system")
        schedule.last_run_at = current_time
        schedule.next_run_at = _next_run_time(schedule, current_time)
        schedule.updated_at = current_time
        created_count += 1
    db.commit()
    return created_count


def enqueue_schedule_job(
    db: Session,
    schedule: JobScheduleModel,
    *,
    trigger_source: str,
    created_by: str,
) -> int:
    payload = json.loads(schedule.payload or "{}")
    return enqueue_job(
        db,
        schedule.job_type,
        payload,
        job_name=schedule.name,
        trigger_source=trigger_source,
        schedule_id=schedule.id,
        priority=100,
        created_by=created_by,
    )


def _next_run_time(schedule: JobScheduleModel, current_time: datetime) -> datetime:
    if schedule.interval_seconds:
        return current_time + timedelta(seconds=schedule.interval_seconds)
    return current_time + timedelta(days=1)
