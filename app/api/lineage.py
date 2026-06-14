from fastapi import APIRouter

from app.schemas.common import JobCreatedResponse
from app.schemas.lineage import LineageEdgeRequest, LineageGraphResponse
from app.services.runtime import enqueue_runtime_job

router = APIRouter(prefix="/lineage", tags=["lineage"])


@router.get("/tables/{table_id}", response_model=LineageGraphResponse)
def get_table_lineage(table_id: int):
    return LineageGraphResponse(table_id=table_id, upstream=[], downstream=[])


@router.post("/imports", response_model=JobCreatedResponse)
def import_lineage(edges: list[LineageEdgeRequest]):
    job_id = enqueue_runtime_job("import_lineage", {"edges": [edge.model_dump() for edge in edges]})
    return JobCreatedResponse(job_id=job_id)
