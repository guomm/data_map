from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.dependencies import db_session
from app.models.lineage import TableLineage
from app.models.metadata import DataTable
from app.schemas.common import JobCreatedResponse
from app.schemas.lineage import LineageEdgeRequest, LineageGraphResponse
from app.services.job_queue import enqueue_job

router = APIRouter(prefix="/lineage", tags=["lineage"])


@router.get("/tables/{table_id}", response_model=LineageGraphResponse)
def get_table_lineage(table_id: int, db: Session = Depends(db_session)):
    upstream_edges = db.scalars(select(TableLineage).where(TableLineage.downstream_table_id == table_id)).all()
    downstream_edges = db.scalars(select(TableLineage).where(TableLineage.upstream_table_id == table_id)).all()

    return LineageGraphResponse(
        table_id=table_id,
        upstream=[_table_node(db.get(DataTable, edge.upstream_table_id)) for edge in upstream_edges],
        downstream=[_table_node(db.get(DataTable, edge.downstream_table_id)) for edge in downstream_edges],
    )


@router.post("/imports", response_model=JobCreatedResponse)
def import_lineage(edges: list[LineageEdgeRequest], db: Session = Depends(db_session)):
    job_id = enqueue_job(
        db,
        "import_lineage",
        {"edges": [edge.model_dump() for edge in edges]},
        job_name="血缘导入",
        trigger_source="manual",
        business_ref_type="lineage_import",
    )
    return JobCreatedResponse(job_id=job_id)


def _table_node(table: DataTable | None) -> dict:
    if table is None:
        return {}
    return {
        "id": table.id,
        "platform": table.platform,
        "database_name": table.database_name,
        "table_name": table.table_name,
        "table_comment": table.table_comment,
    }
