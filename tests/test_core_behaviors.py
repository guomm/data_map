import sqlite3
import unittest

from app.domain import FieldDefinition, Platform, TableRequestStatus, ExecutionStatus
from app.services.background_jobs import BackgroundJobRepository, JobStatus
from app.services.ddl_builder import build_create_table_sql
from app.services.table_requests import TableRequestService


class DdlBuilderTests(unittest.TestCase):
    def test_builds_doris_create_table_sql_with_field_comments_and_retention(self):
        fields = [
            FieldDefinition("user_id", "BIGINT", False, "用户ID", "业务主键"),
            FieldDefinition("dt", "DATE", False, "分区日期", "业务发生日期"),
        ]

        sql = build_create_table_sql(
            platform=Platform.DORIS,
            database_name="ads",
            table_name="user_profile",
            fields=fields,
            table_comment="用户画像宽表",
            hot_days=30,
            cold_days=365,
        )

        self.assertIn("CREATE TABLE ads.user_profile", sql)
        self.assertIn("user_id BIGINT NOT NULL COMMENT '用户ID | 业务主键'", sql)
        self.assertIn("COMMENT '用户画像宽表; hot_days=30; cold_days=365'", sql)
        self.assertIn("ENGINE=OLAP", sql)

    def test_builds_hive_create_table_sql(self):
        fields = [FieldDefinition("event_name", "STRING", True, "事件名", "埋点事件")]

        sql = build_create_table_sql(
            platform=Platform.HIVE,
            database_name="dwd",
            table_name="event_log",
            fields=fields,
            table_comment="事件日志",
            hot_days=7,
            cold_days=180,
        )

        self.assertIn("CREATE TABLE dwd.event_log", sql)
        self.assertIn("event_name STRING COMMENT '事件名 | 埋点事件'", sql)
        self.assertIn("STORED AS PARQUET", sql)


class BackgroundJobRepositoryTests(unittest.TestCase):
    def setUp(self):
        self.connection = sqlite3.connect(":memory:")
        self.repository = BackgroundJobRepository(self.connection)
        self.repository.create_schema()

    def test_claims_pending_job_once_and_marks_running(self):
        job_id = self.repository.enqueue("sync_metadata", {"source_id": 1})

        claimed = self.repository.claim_next(worker_id="worker-a")
        second_claim = self.repository.claim_next(worker_id="worker-b")

        self.assertEqual(job_id, claimed.id)
        self.assertEqual("sync_metadata", claimed.job_type)
        self.assertEqual({"source_id": 1}, claimed.payload)
        self.assertIsNone(second_claim)

        stored = self.repository.get(job_id)
        self.assertEqual(JobStatus.RUNNING, stored.status)
        self.assertEqual("worker-a", stored.locked_by)

    def test_failed_retryable_job_is_rescheduled_until_max_attempts(self):
        job_id = self.repository.enqueue("execute_create_table", {"request_id": 9}, max_attempts=2)
        claimed = self.repository.claim_next(worker_id="worker-a")

        self.repository.mark_failed(claimed.id, "temporary connection error", retryable=True)
        self.repository.make_due_for_testing(job_id)
        retried = self.repository.claim_next(worker_id="worker-a")
        self.repository.mark_failed(retried.id, "ddl rejected", retryable=True)

        stored = self.repository.get(job_id)
        self.assertEqual(JobStatus.FAILED, stored.status)
        self.assertEqual(2, stored.attempts)
        self.assertEqual("ddl rejected", stored.last_error)


class TableRequestServiceTests(unittest.TestCase):
    def setUp(self):
        self.connection = sqlite3.connect(":memory:")
        self.jobs = BackgroundJobRepository(self.connection)
        self.jobs.create_schema()

    def test_approve_request_moves_status_and_enqueues_execution_job(self):
        service = TableRequestService(self.jobs)
        request = service.create_request(
            platform=Platform.HIVE,
            database_name="dwd",
            table_name="event_log",
            fields=[FieldDefinition("event_name", "STRING", True, "事件名", "埋点事件")],
            applicant_id=11,
        )

        approved = service.approve(request.id, approver_id=1, comment="ok")
        job = self.jobs.claim_next(worker_id="worker-a")

        self.assertEqual(TableRequestStatus.APPROVED, approved.status)
        self.assertEqual(ExecutionStatus.PENDING, approved.execution_status)
        self.assertIsNotNone(request.created_at)
        self.assertIsNotNone(approved.reviewed_at)
        self.assertEqual("execute_create_table", job.job_type)
        self.assertEqual({"request_id": request.id}, job.payload)

    def test_create_request_preserves_table_comment_and_allows_empty_field_business_definition(self):
        service = TableRequestService(self.jobs)

        request = service.create_request(
            platform=Platform.DORIS,
            database_name="ads",
            table_name="demo_user",
            table_comment="测试用户表",
            fields=[FieldDefinition("user_id", "BIGINT", False, "用户ID", "")],
            applicant_id=11,
        )

        self.assertEqual("测试用户表", request.table_comment)
        self.assertEqual("", request.fields[0].business_definition)


if __name__ == "__main__":
    unittest.main()
