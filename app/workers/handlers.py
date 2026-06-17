from datetime import datetime

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.domain import ExecutionStatus, FieldDefinition, Platform
from app.models.metadata import DataField, DataTable
from app.models.table_request import TableRequestModel
from app.services.background_jobs import BackgroundJob
from app.services.ddl_builder import build_create_table_sql
from app.services.lineage import validate_lineage_rows
from app.services.metadata_sync import EmptyMetadataAdapter, sync_metadata


def handle_job(job: BackgroundJob, db: Session) -> None:
    if job.job_type == "sync_metadata":
        sync_metadata(EmptyMetadataAdapter())
        return
    if job.job_type == "execute_create_table":
        _execute_create_table(job, db)
        return
    if job.job_type == "import_lineage":
        validate_lineage_rows(job.payload.get("edges", []))
        return
    if job.job_type == "parse_lineage":
        validate_lineage_rows(job.payload.get("edges", []))
        return
    if job.job_type == "parse_table_template":
        return
    raise ValueError("unsupported job type: %s" % job.job_type)


def _execute_create_table(job: BackgroundJob, db: Session) -> None:
    request_id = int(job.payload["request_id"])
    request = db.get(TableRequestModel, request_id)
    if request is None:
        raise KeyError("table request not found: %s" % request_id)

    request.execution_status = ExecutionStatus.EXECUTING.value
    request.updated_at = datetime.utcnow()
    db.commit()
    db.refresh(request)

    fields = [
        FieldDefinition(
            name=field.field_name,
            field_type=field.field_type,
            nullable=field.nullable,
            comment=field.comment,
            business_definition=field.business_definition,
        )
        for field in sorted(request.fields, key=lambda item: item.ordinal_position)
    ]
    generated_ddl = build_create_table_sql(
        platform=Platform(request.platform),
        database_name=request.database_name,
        table_name=request.table_name,
        fields=fields,
        table_comment=request.table_comment,
        hot_days=0,
        cold_days=0,
    )
    table = db.scalar(
        select(DataTable).where(
            DataTable.platform == request.platform,
            DataTable.database_name == request.database_name,
            DataTable.table_name == request.table_name,
        )
    )
    if table is None:
        table = DataTable(
            platform=request.platform,
            database_name=request.database_name,
            table_name=request.table_name,
            table_comment=request.table_comment,
            business_definition=request.table_comment,
            owner_id=request.applicant_id,
            storage_lifecycle_days=None,
            hot_days=None,
            cold_days=None,
            synced_at=datetime.utcnow(),
        )
        db.add(table)
        db.flush()
    else:
        table.table_comment = request.table_comment
        table.business_definition = request.table_comment
        table.updated_at = datetime.utcnow()
        table.fields.clear()
        db.flush()

    table.fields = [
        DataField(
            field_name=field.name,
            field_type=field.field_type,
            nullable=field.nullable,
            comment=field.comment,
            business_definition=field.business_definition,
            ordinal_position=index,
        )
        for index, field in enumerate(fields, start=1)
    ]
    request.generated_ddl = generated_ddl
    request.execution_status = ExecutionStatus.SUCCEEDED.value
    request.updated_at = datetime.utcnow()
    db.commit()


def mark_create_table_request_failed(job: BackgroundJob, db: Session, error: str) -> None:
    request_id = job.payload.get("request_id")
    if request_id is None:
        return
    request = db.get(TableRequestModel, int(request_id))
    if request is None:
        return
    request.execution_status = ExecutionStatus.FAILED.value
    request.last_error = error
    request.updated_at = datetime.utcnow()
    db.commit()
