from pydantic import BaseModel


class LineageEdgeRequest(BaseModel):
    upstream_platform: str
    upstream_db: str
    upstream_table: str
    downstream_platform: str
    downstream_db: str
    downstream_table: str


class LineageGraphResponse(BaseModel):
    table_id: int
    upstream: list[dict]
    downstream: list[dict]
