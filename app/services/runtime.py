import os
import sqlite3
from functools import lru_cache

from app.services.background_jobs import BackgroundJobRepository
from app.services.table_requests import TableRequestService


@lru_cache
def get_runtime_connection():
    db_path = os.environ.get("DATA_MAP_RUNTIME_SQLITE", "/tmp/data_map_runtime.db")
    connection = sqlite3.connect(db_path, check_same_thread=False)
    return connection


@lru_cache
def get_runtime_job_repository() -> BackgroundJobRepository:
    repository = BackgroundJobRepository(get_runtime_connection())
    repository.create_schema()
    return repository


@lru_cache
def get_runtime_table_request_service() -> TableRequestService:
    return TableRequestService(get_runtime_job_repository())


def enqueue_runtime_job(job_type: str, payload: dict, max_attempts: int = 3) -> int:
    return get_runtime_job_repository().enqueue(job_type, payload, max_attempts=max_attempts)
