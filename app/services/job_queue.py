import json
from datetime import datetime, timedelta
from typing import Any

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.background_job import BackgroundJobModel
from app.services.background_jobs import BackgroundJob, JobStatus


def enqueue_job(
    db: Session,
    job_type: str,
    payload: dict[str, Any],
    max_attempts: int = 3,
    *,
    job_name: str | None = None,
    trigger_source: str = "manual",
    schedule_id: int | None = None,
    business_ref_type: str | None = None,
    business_ref_id: int | None = None,
    priority: int = 100,
    created_by: str | None = None,
) -> int:
    now = datetime.utcnow()
    job = BackgroundJobModel(
        job_type=job_type,
        job_name=job_name or _default_job_name(job_type),
        trigger_source=trigger_source,
        schedule_id=schedule_id,
        business_ref_type=business_ref_type,
        business_ref_id=business_ref_id,
        payload=json.dumps(payload, ensure_ascii=False),
        status=JobStatus.PENDING.value,
        priority=priority,
        attempts=0,
        max_attempts=max_attempts,
        next_run_at=now,
        created_by=created_by,
        created_at=now,
        updated_at=now,
    )
    db.add(job)
    db.commit()
    db.refresh(job)
    return job.id


def claim_next_job(db: Session, worker_id: str) -> BackgroundJob | None:
    now = datetime.utcnow()
    query = (
        select(BackgroundJobModel)
        .where(BackgroundJobModel.status == JobStatus.PENDING.value, BackgroundJobModel.next_run_at <= now)
        .order_by(BackgroundJobModel.priority.asc(), BackgroundJobModel.id.asc())
        .limit(1)
    )
    job = db.scalars(query).first()
    if job is None:
        return None
    job.status = JobStatus.RUNNING.value
    job.locked_by = worker_id
    job.attempts += 1
    job.started_at = now
    job.finished_at = None
    job.duration_ms = None
    job.updated_at = now
    db.commit()
    db.refresh(job)
    return _to_job(job)


def mark_job_succeeded(db: Session, job_id: int) -> None:
    job = db.get(BackgroundJobModel, job_id)
    if job is None:
        raise KeyError("background job not found: %s" % job_id)
    job.status = JobStatus.SUCCEEDED.value
    job.locked_by = None
    job.last_error = None
    now = datetime.utcnow()
    job.finished_at = now
    job.duration_ms = _duration_ms(job.started_at, now)
    job.updated_at = now
    db.commit()


def mark_job_failed(db: Session, job_id: int, error: str, retryable: bool) -> None:
    job = db.get(BackgroundJobModel, job_id)
    if job is None:
        raise KeyError("background job not found: %s" % job_id)
    now = datetime.utcnow()
    if retryable and job.attempts < job.max_attempts:
        job.status = JobStatus.PENDING.value
        job.next_run_at = now + timedelta(seconds=30 * job.attempts)
    else:
        job.status = JobStatus.FAILED.value
        job.finished_at = now
        job.duration_ms = _duration_ms(job.started_at, now)
    job.locked_by = None
    job.last_error = error
    job.updated_at = now
    db.commit()


def _to_job(job: BackgroundJobModel) -> BackgroundJob:
    return BackgroundJob(
        id=job.id,
        job_type=job.job_type,
        payload=json.loads(job.payload),
        status=JobStatus(job.status),
        attempts=job.attempts,
        max_attempts=job.max_attempts,
        locked_by=job.locked_by,
        last_error=job.last_error,
        job_name=job.job_name,
        trigger_source=job.trigger_source,
        schedule_id=job.schedule_id,
        business_ref_type=job.business_ref_type,
        business_ref_id=job.business_ref_id,
        created_by=job.created_by,
    )


def _duration_ms(started_at: datetime | None, finished_at: datetime) -> int | None:
    if started_at is None:
        return None
    return max(0, int((finished_at - started_at).total_seconds() * 1000))


def _default_job_name(job_type: str) -> str:
    return {
        "sync_metadata": "元数据同步",
        "execute_create_table": "建表执行",
        "import_lineage": "血缘导入",
        "parse_lineage": "血缘解析",
        "parse_table_template": "字段模板解析",
    }.get(job_type, job_type)
