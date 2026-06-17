import json
import sqlite3
from dataclasses import dataclass
from datetime import UTC, datetime, timedelta
from enum import Enum
from typing import Any, Dict, Optional


class JobStatus(str, Enum):
    PENDING = "pending"
    RUNNING = "running"
    SUCCEEDED = "succeeded"
    FAILED = "failed"


@dataclass(frozen=True)
class BackgroundJob:
    id: int
    job_type: str
    payload: Dict[str, Any]
    status: JobStatus
    attempts: int
    max_attempts: int
    locked_by: Optional[str]
    last_error: Optional[str]
    job_name: Optional[str] = None
    trigger_source: str = "manual"
    schedule_id: Optional[int] = None
    business_ref_type: Optional[str] = None
    business_ref_id: Optional[int] = None
    created_by: Optional[str] = None


class BackgroundJobRepository:
    """Small DB-API repository for MySQL-backed jobs.

    Tests use sqlite3. Production can use a MySQL DB-API connection with the
    same table shape; row claiming should run inside a transaction.
    """

    def __init__(self, connection):
        self.connection = connection
        self.connection.row_factory = sqlite3.Row

    def create_schema(self) -> None:
        self.connection.execute(
            """
            CREATE TABLE IF NOT EXISTS background_jobs (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                job_type TEXT NOT NULL,
                payload TEXT NOT NULL,
                status TEXT NOT NULL,
                attempts INTEGER NOT NULL DEFAULT 0,
                max_attempts INTEGER NOT NULL DEFAULT 3,
                locked_by TEXT,
                next_run_at TEXT NOT NULL,
                last_error TEXT,
                created_at TEXT NOT NULL,
                updated_at TEXT NOT NULL
            )
            """
        )
        self.connection.commit()

    def enqueue(self, job_type: str, payload: Dict[str, Any], max_attempts: int = 3) -> int:
        now = _now()
        cursor = self.connection.execute(
            """
            INSERT INTO background_jobs (
                job_type, payload, status, attempts, max_attempts, next_run_at, created_at, updated_at
            ) VALUES (?, ?, ?, 0, ?, ?, ?, ?)
            """,
            (job_type, json.dumps(payload, ensure_ascii=False), JobStatus.PENDING.value, max_attempts, now, now, now),
        )
        self.connection.commit()
        return int(cursor.lastrowid)

    def claim_next(self, worker_id: str) -> Optional[BackgroundJob]:
        now = _now()
        self.connection.execute("BEGIN IMMEDIATE")
        row = self.connection.execute(
            """
            SELECT * FROM background_jobs
            WHERE status = ? AND next_run_at <= ?
            ORDER BY id ASC
            LIMIT 1
            """,
            (JobStatus.PENDING.value, now),
        ).fetchone()
        if row is None:
            self.connection.commit()
            return None

        self.connection.execute(
            """
            UPDATE background_jobs
            SET status = ?, locked_by = ?, attempts = attempts + 1, updated_at = ?
            WHERE id = ?
            """,
            (JobStatus.RUNNING.value, worker_id, now, row["id"]),
        )
        self.connection.commit()
        return self.get(int(row["id"]))

    def mark_succeeded(self, job_id: int) -> None:
        now = _now()
        self.connection.execute(
            "UPDATE background_jobs SET status = ?, locked_by = NULL, last_error = NULL, updated_at = ? WHERE id = ?",
            (JobStatus.SUCCEEDED.value, now, job_id),
        )
        self.connection.commit()

    def mark_failed(self, job_id: int, error: str, retryable: bool) -> None:
        job = self.get(job_id)
        now = _now()
        if retryable and job.attempts < job.max_attempts:
            next_run_at = (
                datetime.now(UTC).replace(tzinfo=None) + timedelta(seconds=30 * job.attempts)
            ).isoformat(timespec="seconds")
            self.connection.execute(
                """
                UPDATE background_jobs
                SET status = ?, locked_by = NULL, next_run_at = ?, last_error = ?, updated_at = ?
                WHERE id = ?
                """,
                (JobStatus.PENDING.value, next_run_at, error, now, job_id),
            )
        else:
            self.connection.execute(
                """
                UPDATE background_jobs
                SET status = ?, locked_by = NULL, last_error = ?, updated_at = ?
                WHERE id = ?
                """,
                (JobStatus.FAILED.value, error, now, job_id),
            )
        self.connection.commit()

    def get(self, job_id: int) -> BackgroundJob:
        row = self.connection.execute("SELECT * FROM background_jobs WHERE id = ?", (job_id,)).fetchone()
        if row is None:
            raise KeyError("background job not found: %s" % job_id)
        return _to_job(row)

    def make_due_for_testing(self, job_id: int) -> None:
        self.connection.execute("UPDATE background_jobs SET next_run_at = ? WHERE id = ?", (_now(), job_id))
        self.connection.commit()


def _to_job(row) -> BackgroundJob:
    return BackgroundJob(
        id=int(row["id"]),
        job_type=row["job_type"],
        payload=json.loads(row["payload"]),
        status=JobStatus(row["status"]),
        attempts=int(row["attempts"]),
        max_attempts=int(row["max_attempts"]),
        locked_by=row["locked_by"],
        last_error=row["last_error"],
    )


def _now() -> str:
    return datetime.now(UTC).replace(tzinfo=None).isoformat(timespec="seconds")
