from fastapi import FastAPI

from app.api import auth, background_jobs, data_sources, job_schedules, lineage, metadata_sync, table_requests, tables
from app.core.config import get_settings
from app.core.logging import configure_logging


def create_app() -> FastAPI:
    settings = get_settings()
    logger = configure_logging(settings, component="api")
    logger.info("Starting API application")
    app = FastAPI(title=settings.app_name)
    app.include_router(auth.router)
    app.include_router(background_jobs.router)
    app.include_router(job_schedules.router)
    app.include_router(data_sources.router)
    app.include_router(tables.router)
    app.include_router(metadata_sync.router)
    app.include_router(table_requests.router)
    app.include_router(lineage.router)
    return app


app = create_app()
