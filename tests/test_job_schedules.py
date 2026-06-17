from datetime import datetime, timedelta

from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.api.dependencies import db_session
from app.core.database import Base
from app.main import create_app
from app.models.background_job import BackgroundJobModel
from app.models.job_schedule import JobScheduleModel
from app.seed_demo_data import seed_demo_data
from app.services.scheduler import enqueue_due_schedules


def _client_with_database():
    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    testing_session_local = sessionmaker(bind=engine, autoflush=False, autocommit=False)
    Base.metadata.create_all(engine)

    app = create_app()

    def override_db():
        with testing_session_local() as db:
            yield db

    app.dependency_overrides[db_session] = override_db
    return TestClient(app), testing_session_local


def test_scheduler_enqueues_due_system_schedule_and_moves_next_run_time():
    client, session_factory = _client_with_database()
    del client
    now = datetime(2026, 6, 17, 9, 0)
    with session_factory() as db:
        db.add(
            JobScheduleModel(
                name="Doris 元数据同步",
                job_type="sync_metadata",
                trigger_type="interval",
                interval_seconds=3600,
                payload='{"source_id": 1}',
                enabled=True,
                next_run_at=now - timedelta(minutes=1),
                created_by="system",
            )
        )
        db.commit()

        created = enqueue_due_schedules(db, now=now)

        assert created == 1
        schedule = db.query(JobScheduleModel).one()
        job = db.query(BackgroundJobModel).one()
        assert schedule.last_run_at == now
        assert schedule.next_run_at == now + timedelta(seconds=3600)
        assert job.job_type == "sync_metadata"
        assert job.job_name == "Doris 元数据同步"
        assert job.trigger_source == "system_schedule"
        assert job.schedule_id == schedule.id
        assert job.created_by == "system"


def test_background_job_api_exposes_records_and_schedule_configuration():
    client, session_factory = _client_with_database()
    with session_factory() as db:
        seed_demo_data(db)

    admin_headers = {"X-User-Id": "99"}
    jobs = client.get("/background-jobs", headers=admin_headers).json()
    assert jobs[0]["job_name"]
    assert jobs[0]["trigger_source"] in {"system_schedule", "user_request", "manual"}
    assert "started_at" in jobs[0]
    assert "finished_at" in jobs[0]
    assert "duration_ms" in jobs[0]

    schedules = client.get("/job-schedules", headers=admin_headers).json()
    assert {schedule["job_type"] for schedule in schedules} >= {"sync_metadata", "parse_lineage"}
    assert schedules[0]["enabled"] is True
    assert schedules[0]["next_run_at"] is not None


def test_run_schedule_now_creates_manual_background_job():
    client, session_factory = _client_with_database()
    with session_factory() as db:
        seed_demo_data(db)
        schedule_id = db.query(JobScheduleModel).filter_by(job_type="sync_metadata").first().id

    response = client.post(f"/job-schedules/{schedule_id}/run-now", json={"created_by": "admin"}, headers={"X-User-Id": "99"})

    assert response.status_code == 200
    with session_factory() as db:
        job = db.query(BackgroundJobModel).order_by(BackgroundJobModel.id.desc()).first()
        assert job.schedule_id == schedule_id
        assert job.trigger_source == "manual"
        assert job.created_by == "admin"


def test_background_job_admin_apis_reject_non_admin_users():
    client, session_factory = _client_with_database()
    with session_factory() as db:
        seed_demo_data(db)
        schedule_id = db.query(JobScheduleModel).filter_by(job_type="sync_metadata").first().id

    user_headers = {"X-User-Id": "1"}

    assert client.get("/background-jobs", headers=user_headers).status_code == 403
    assert client.get("/job-schedules", headers=user_headers).status_code == 403
    assert client.post(f"/job-schedules/{schedule_id}/run-now", json={"created_by": "liqing"}, headers=user_headers).status_code == 403
