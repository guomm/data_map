from datetime import datetime

from fastapi import APIRouter, Depends
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.dependencies import db_session
from app.models.connection import DataSourceConnection

router = APIRouter(prefix="/data-sources", tags=["data-sources"])


class DataSourceResponse(BaseModel):
    id: int
    name: str
    platform: str
    host: str
    port: int
    username: str
    database_pattern: str
    owner_name: str | None = None
    created_at: datetime


@router.get("", response_model=list[DataSourceResponse])
def list_data_sources(db: Session = Depends(db_session)):
    sources = db.scalars(select(DataSourceConnection).order_by(DataSourceConnection.platform, DataSourceConnection.name)).all()
    return [
        DataSourceResponse(
            id=source.id,
            name=source.name,
            platform=source.platform,
            host=source.host,
            port=source.port,
            username=source.username,
            database_pattern=source.database_pattern,
            owner_name=None,
            created_at=source.created_at,
        )
        for source in sources
    ]
