import os
import tempfile
import unittest

from app.domain import ExecutionStatus, FieldDefinition, Platform
from app.services.lineage import validate_lineage_rows
from app.services.runtime import (
    get_runtime_connection,
    get_runtime_job_repository,
    get_runtime_table_request_service,
)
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
        self.tmpdir = tempfile.TemporaryDirectory()
        os.environ["DATA_MAP_RUNTIME_SQLITE"] = os.path.join(self.tmpdir.name, "runtime.db")
        get_runtime_connection.cache_clear()
        get_runtime_job_repository.cache_clear()
        get_runtime_table_request_service.cache_clear()

    def tearDown(self):
        get_runtime_connection.cache_clear()
        get_runtime_job_repository.cache_clear()
        get_runtime_table_request_service.cache_clear()
        self.tmpdir.cleanup()

    def test_worker_executes_create_table_job_and_marks_request_succeeded(self):
        service = get_runtime_table_request_service()
        request = service.create_request(
            platform=Platform.DORIS,
            database_name="ads",
            table_name="user_profile",
            fields=[FieldDefinition("user_id", "BIGINT", False, "用户ID", "业务主键")],
            applicant_id=7,
        )
        service.approve(request.id, approver_id=1, comment="ok")

        processed = run_once("test-worker")

        self.assertTrue(processed)
        self.assertEqual(ExecutionStatus.SUCCEEDED, service.get(request.id).execution_status)


if __name__ == "__main__":
    unittest.main()
