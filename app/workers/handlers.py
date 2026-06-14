from app.services.background_jobs import BackgroundJob
from app.services.ddl_builder import build_create_table_sql
from app.services.lineage import validate_lineage_rows
from app.services.metadata_sync import EmptyMetadataAdapter, sync_metadata
from app.services.runtime import get_runtime_table_request_service


def handle_job(job: BackgroundJob) -> None:
    if job.job_type == "sync_metadata":
        sync_metadata(EmptyMetadataAdapter())
        return
    if job.job_type == "execute_create_table":
        _execute_create_table(job)
        return
    if job.job_type == "import_lineage":
        validate_lineage_rows(job.payload.get("edges", []))
        return
    if job.job_type == "parse_table_template":
        return
    raise ValueError("unsupported job type: %s" % job.job_type)


def _execute_create_table(job: BackgroundJob) -> None:
    request_id = int(job.payload["request_id"])
    service = get_runtime_table_request_service()
    request = service.mark_execution_running(request_id)
    build_create_table_sql(
        platform=request.platform,
        database_name=request.database_name,
        table_name=request.table_name,
        fields=request.fields,
        table_comment=request.metadata.get("table_comment", ""),
        hot_days=int(request.metadata.get("hot_days", 0) or 0),
        cold_days=int(request.metadata.get("cold_days", 0) or 0),
    )
    service.mark_execution_succeeded(request_id)
