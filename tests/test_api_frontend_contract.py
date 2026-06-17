from datetime import datetime

import pytest
from fastapi import HTTPException
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.api.dependencies import db_session
from app.core.database import Base
from app.main import create_app
from app.models.background_job import BackgroundJobModel
from app.models.connection import DataSourceConnection
from app.models.lineage import TableLineage
from app.models.metadata import DataField, DataTable
from app.models.table_request import TableRequestFieldModel, TableRequestModel
from app.models.user import User
from app.seed_demo_data import seed_demo_data
from app.api.table_requests import _require_admin_approver


def test_frontend_read_models_are_served_from_database():
    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    TestingSessionLocal = sessionmaker(bind=engine, autoflush=False, autocommit=False)
    Base.metadata.create_all(engine)

    with TestingSessionLocal() as db:
        owner = User(
            id=1,
            username="liqing",
            display_name="李青",
            role="owner",
            password_hash="not-used",
            created_at=datetime(2026, 6, 13, 8, 0),
        )
        upstream = DataTable(
            id=1,
            platform="hive",
            database_name="ods",
            table_name="orders",
            table_comment="订单原始表",
            business_definition="订单原始明细",
            owner_id=1,
            storage_lifecycle_days=30,
            hot_days=7,
            cold_days=23,
            synced_at=datetime(2026, 6, 13, 8, 10),
            created_at=datetime(2026, 6, 13, 8, 0),
            updated_at=datetime(2026, 6, 13, 8, 20),
        )
        downstream = DataTable(
            id=2,
            platform="doris",
            database_name="ads",
            table_name="order_stats",
            table_comment="订单统计表",
            business_definition="按日期统计订单指标",
            owner_id=1,
            storage_lifecycle_days=395,
            hot_days=30,
            cold_days=365,
            external_updated_at=datetime(2026, 6, 13, 9, 20),
            synced_at=datetime(2026, 6, 13, 9, 25),
            created_at=datetime(2026, 6, 12, 16, 30),
            updated_at=datetime(2026, 6, 13, 17, 20),
        )
        db.add_all(
            [
                owner,
                User(
                    id=99,
                    username="admin",
                    display_name="平台管理员",
                    role="admin",
                    password_hash="not-used",
                    created_at=datetime(2026, 6, 13, 8, 0),
                ),
                upstream,
                downstream,
                DataField(
                    id=1,
                    table_id=2,
                    field_name="pay_amount",
                    field_type="DECIMAL(18,2)",
                    nullable=True,
                    comment="支付金额",
                    business_definition="成功支付订单的实付金额汇总",
                    ordinal_position=1,
                ),
                TableLineage(upstream_table_id=1, downstream_table_id=2, source="manual", maintainer_id=1),
                BackgroundJobModel(
                    id=1,
                    job_type="sync_metadata",
                    payload="{}",
                    status="succeeded",
                    attempts=1,
                    max_attempts=3,
                    locked_by="李青",
                    next_run_at=datetime(2026, 6, 13, 10, 0),
                    created_at=datetime(2026, 6, 13, 9, 59),
                    updated_at=datetime(2026, 6, 13, 10, 0),
                ),
                DataSourceConnection(
                    id=1,
                    name="用户生产 MySQL",
                    platform="mysql",
                    host="10.20.1.15",
                    port=3306,
                    username="readonly_user",
                    encrypted_password="encrypted",
                    database_pattern="user_prod",
                    created_at=datetime(2026, 6, 13, 10, 0),
                ),
            ]
        )
        db.commit()

    app = create_app()

    def override_db():
        with TestingSessionLocal() as db:
            yield db

    app.dependency_overrides[db_session] = override_db
    client = TestClient(app)

    tables = client.get("/tables").json()
    assert tables[0]["owner_name"] == "李青"
    order_stats = next(table for table in tables if table["table_name"] == "order_stats")
    assert order_stats["synced_at"] == "2026-06-13T09:25:00"

    fields = client.get("/tables/2/fields").json()
    assert fields[0]["field_name"] == "pay_amount"

    jobs = client.get("/background-jobs", headers={"X-User-Id": "99"}).json()
    assert jobs[0]["job_type"] == "sync_metadata"
    assert jobs[0]["locked_by"] == "李青"

    sources = client.get("/data-sources").json()
    assert sources[0]["host"] == "10.20.1.15"

    lineage = client.get("/lineage/tables/2").json()
    assert lineage["upstream"][0]["table_name"] == "orders"


def test_demo_seed_creates_frontend_integration_data():
    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    TestingSessionLocal = sessionmaker(bind=engine, autoflush=False, autocommit=False)
    Base.metadata.create_all(engine)

    with TestingSessionLocal() as db:
        seed_demo_data(db)
        seed_demo_data(db)

        assert db.query(DataTable).count() == 3
        assert db.query(DataField).count() == 6
        assert db.query(BackgroundJobModel).count() == 3
        assert db.query(DataSourceConnection).count() == 3


def test_admin_login_returns_current_user():
    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    TestingSessionLocal = sessionmaker(bind=engine, autoflush=False, autocommit=False)
    Base.metadata.create_all(engine)

    with TestingSessionLocal() as db:
        seed_demo_data(db)

    app = create_app()

    def override_db():
        with TestingSessionLocal() as db:
            yield db

    app.dependency_overrides[db_session] = override_db
    client = TestClient(app)

    response = client.post("/auth/login", json={"username": "admin", "password": "admin123"})

    assert response.status_code == 200
    assert response.json() == {
        "id": 99,
        "username": "admin",
        "display_name": "平台管理员",
        "role": "admin",
    }


def test_admin_login_rejects_wrong_password():
    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    TestingSessionLocal = sessionmaker(bind=engine, autoflush=False, autocommit=False)
    Base.metadata.create_all(engine)

    with TestingSessionLocal() as db:
        seed_demo_data(db)

    app = create_app()

    def override_db():
        with TestingSessionLocal() as db:
            yield db

    app.dependency_overrides[db_session] = override_db
    client = TestClient(app)

    response = client.post("/auth/login", json={"username": "admin", "password": "bad"})

    assert response.status_code == 401


def test_users_can_be_listed_and_role_can_be_updated_for_permission_configuration():
    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    TestingSessionLocal = sessionmaker(bind=engine, autoflush=False, autocommit=False)
    Base.metadata.create_all(engine)

    with TestingSessionLocal() as db:
        seed_demo_data(db)

    app = create_app()

    def override_db():
        with TestingSessionLocal() as db:
            yield db

    app.dependency_overrides[db_session] = override_db
    client = TestClient(app)

    users = client.get("/auth/users").json()
    assert {user["username"] for user in users} >= {"liqing", "admin"}
    assert next(user for user in users if user["username"] == "liqing")["role"] == "user"

    response = client.patch("/auth/users/1/role", json={"role": "admin"})

    assert response.status_code == 200
    assert response.json()["role"] == "admin"
    assert client.get("/auth/users").json()[0]["role"] == "admin"


def test_table_requests_are_persisted_in_database_across_app_instances():
    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    TestingSessionLocal = sessionmaker(bind=engine, autoflush=False, autocommit=False)
    Base.metadata.create_all(engine)

    with TestingSessionLocal() as db:
        seed_demo_data(db)

    def override_db():
        with TestingSessionLocal() as db:
            yield db

    first_app = create_app()
    first_app.dependency_overrides[db_session] = override_db
    first_client = TestClient(first_app)

    created = first_client.post(
        "/table-requests",
        json={
            "platform": "doris",
            "database_name": "ads",
            "table_name": "persisted_user",
            "table_comment": "持久化测试表",
            "applicant_id": 1,
            "fields": [
                {
                    "field_name": "user_id",
                    "field_type": "BIGINT",
                    "nullable": False,
                    "comment": "用户ID",
                    "business_definition": "",
                }
            ],
        },
    )

    assert created.status_code == 200
    request_id = created.json()["id"]

    restarted_app = create_app()
    restarted_app.dependency_overrides[db_session] = override_db
    restarted_client = TestClient(restarted_app)

    requests = restarted_client.get("/table-requests").json()
    persisted = next(request for request in requests if request["id"] == request_id)
    assert persisted["table_name"] == "persisted_user"
    assert persisted["applicant_name"] == "李青"

    approved = restarted_client.post(
        f"/table-requests/{request_id}/approve",
        json={"approver_id": 99, "comment": "ok"},
    )

    assert approved.status_code == 200
    assert approved.json()["status"] == "approved"
    assert approved.json()["execution_status"] == "pending"
    assert approved.json()["reviewed_at"] is not None

    with TestingSessionLocal() as db:
        assert db.query(BackgroundJobModel).filter_by(job_type="execute_create_table").count() == 2


def test_admin_can_change_password_and_login_with_new_password():
    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    TestingSessionLocal = sessionmaker(bind=engine, autoflush=False, autocommit=False)
    Base.metadata.create_all(engine)

    with TestingSessionLocal() as db:
        seed_demo_data(db)

    app = create_app()

    def override_db():
        with TestingSessionLocal() as db:
            yield db

    app.dependency_overrides[db_session] = override_db
    client = TestClient(app)

    response = client.post(
        "/auth/change-password",
        json={"user_id": 99, "old_password": "admin123", "new_password": "newAdmin123"},
    )

    assert response.status_code == 200
    assert client.post("/auth/login", json={"username": "admin", "password": "admin123"}).status_code == 401
    assert client.post("/auth/login", json={"username": "admin", "password": "newAdmin123"}).status_code == 200


def test_table_request_approval_requires_admin_user():
    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    TestingSessionLocal = sessionmaker(bind=engine, autoflush=False, autocommit=False)
    Base.metadata.create_all(engine)

    with TestingSessionLocal() as db:
        seed_demo_data(db)

        _require_admin_approver(db, 99)
        with pytest.raises(HTTPException) as exc_info:
            _require_admin_approver(db, 1)

    assert exc_info.value.status_code == 403
