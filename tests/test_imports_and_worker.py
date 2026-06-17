import unittest
from datetime import datetime

from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.core.database import Base
from app.domain import ExecutionStatus, FieldDefinition
from app.models.background_job import BackgroundJobModel
from app.models.table_request import TableRequestFieldModel, TableRequestModel
from app.models.user import User
from app.services.auth import hash_password
from app.services.lineage import validate_lineage_rows
from app.services.table_template import normalize_mysql_columns, parse_field_csv
from app.worker import run_once


class TemplateImportTests(unittest.TestCase):
    def test_parses_field_csv_template(self):
        fields = parse_field_csv(
            "field_name,field_type,nullable,comment,business_definition\n"
            "user_id,bigint,false,用户ID,业务主键\n"
        )

        self.assertEqual([FieldDefinition("user_id", "bigint", False, "用户ID", "业务主键")], fields)

    def test_normalizes_mysql_columns_to_field_definitions(self):
        fields = normalize_mysql_columns(
            [{"column_name": "created_at", "data_type": "datetime", "is_nullable": "NO", "column_comment": "创建时间"}]
        )

        self.assertEqual("created_at", fields[0].name)
        self.assertEqual("DATETIME", fields[0].field_type)
        self.assertFalse(fields[0].nullable)


class LineageImportTests(unittest.TestCase):
    def test_validates_required_lineage_columns(self):
        rows = validate_lineage_rows(
            [
                {
                    "upstream_platform": "hive",
                    "upstream_db": "ods",
                    "upstream_table": "orders",
                    "downstream_platform": "doris",
                    "downstream_db": "ads",
                    "downstream_table": "order_stats",
                }
            ]
        )

        self.assertEqual("orders", rows[0].upstream_table)


class WorkerTests(unittest.TestCase):
    def setUp(self):
        self.engine = create_engine(
            "sqlite://",
            connect_args={"check_same_thread": False},
            poolclass=StaticPool,
        )
        self.SessionLocal = sessionmaker(bind=self.engine, autoflush=False, autocommit=False)
        Base.metadata.create_all(self.engine)

    def tearDown(self):
        Base.metadata.drop_all(self.engine)

    def test_worker_executes_create_table_job_and_marks_request_succeeded(self):
        with self.SessionLocal() as db:
            db.add(User(id=7, username="applicant", display_name="申请人", role="user", password_hash=hash_password("demo")))
            request = TableRequestModel(
                platform="doris",
                database_name="ads",
                table_name="user_profile",
                table_comment="用户画像宽表",
                applicant_id=7,
                status="approved",
                execution_status="pending",
                approval_comment="ok",
                generated_ddl="",
                last_error="",
            )
            request.fields = [
                TableRequestFieldModel(
                    field_name="user_id",
                    field_type="BIGINT",
                    nullable=False,
                    comment="用户ID",
                    business_definition="业务主键",
                    ordinal_position=1,
                )
            ]
            db.add(request)
            db.flush()
            request_id = request.id
            db.add(
                BackgroundJobModel(
                    job_type="execute_create_table",
                    payload='{"request_id": %s}' % request_id,
                    status="pending",
                    attempts=0,
                    max_attempts=3,
                    next_run_at=request.created_at,
                )
            )
            db.commit()

        processed = run_once("test-worker", session_factory=self.SessionLocal)

        self.assertTrue(processed)
        with self.SessionLocal() as db:
            stored = db.get(TableRequestModel, request_id)
            self.assertEqual(ExecutionStatus.SUCCEEDED.value, stored.execution_status)
            self.assertEqual("succeeded", db.query(BackgroundJobModel).one().status)

    def test_worker_accepts_scheduled_lineage_parse_job(self):
        with self.SessionLocal() as db:
            db.add(
                BackgroundJobModel(
                    job_type="parse_lineage",
                    job_name="血缘解析",
                    trigger_source="system_schedule",
                    payload="{}",
                    status="pending",
                    attempts=0,
                    max_attempts=3,
                    next_run_at=datetime(2026, 6, 1, 9, 0),
                )
            )
            db.commit()

        processed = run_once("test-worker", session_factory=self.SessionLocal)

        self.assertTrue(processed)
        with self.SessionLocal() as db:
            self.assertEqual("succeeded", db.query(BackgroundJobModel).one().status)

    def test_worker_marks_table_request_failed_when_create_table_job_exhausts_retries(self):
        with self.SessionLocal() as db:
            db.add(User(id=8, username="applicant2", display_name="申请人2", role="user", password_hash=hash_password("demo")))
            request = TableRequestModel(
                platform="bad_platform",
                database_name="ads",
                table_name="broken_table",
                table_comment="错误平台",
                applicant_id=8,
                status="approved",
                execution_status="pending",
                approval_comment="ok",
                generated_ddl="",
                last_error="",
            )
            request.fields = [
                TableRequestFieldModel(
                    field_name="id",
                    field_type="BIGINT",
                    nullable=False,
                    comment="ID",
                    business_definition="",
                    ordinal_position=1,
                )
            ]
            db.add(request)
            db.flush()
            request_id = request.id
            db.add(
                BackgroundJobModel(
                    job_type="execute_create_table",
                    job_name="建表执行",
                    trigger_source="user_request",
                    business_ref_type="table_request",
                    business_ref_id=request_id,
                    payload='{"request_id": %s}' % request_id,
                    status="pending",
                    attempts=0,
                    max_attempts=1,
                    next_run_at=datetime(2026, 6, 1, 9, 0),
                )
            )
            db.commit()

        processed = run_once("test-worker", session_factory=self.SessionLocal)

        self.assertTrue(processed)
        with self.SessionLocal() as db:
            stored = db.get(TableRequestModel, request_id)
            job = db.query(BackgroundJobModel).one()
            self.assertEqual("failed", job.status)
            self.assertEqual(ExecutionStatus.FAILED.value, stored.execution_status)
            self.assertIn("bad_platform", stored.last_error)


if __name__ == "__main__":
    unittest.main()
