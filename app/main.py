from fastapi import FastAPI

from app.api import lineage, metadata_sync, table_requests, tables
from app.core.config import get_settings


def create_app() -> FastAPI:
    settings = get_settings()
    app = FastAPI(title=settings.app_name)
    app.include_router(tables.router)
    app.include_router(metadata_sync.router)
    app.include_router(table_requests.router)
    app.include_router(lineage.router)
    return app


app = create_app()
