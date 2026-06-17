import argparse
import time

from app.core.config import get_settings
from app.core.database import SessionLocal
from app.core.logging import configure_logging
from app.services.job_queue import claim_next_job, mark_job_failed, mark_job_succeeded
from app.workers.handlers import handle_job
from app.workers.handlers import mark_create_table_request_failed


def run_once(worker_id: str, logger=None, session_factory=SessionLocal) -> bool:
    logger = logger or configure_logging(get_settings(), component="worker")
    with session_factory() as db:
        job = claim_next_job(db, worker_id)
        if job is None:
            logger.debug("No pending background job found")
            return False
        logger.info("Claimed background job id={} type={}", job.id, job.job_type)
        try:
            handle_job(job, db)
        except Exception as exc:
            logger.exception("Background job failed id={} type={} error_type={}", job.id, job.job_type, type(exc).__name__)
            mark_job_failed(db, job.id, str(exc), retryable=True)
            if job.job_type == "execute_create_table" and job.attempts >= job.max_attempts:
                mark_create_table_request_failed(job, db, str(exc))
            return True
        mark_job_succeeded(db, job.id)
        logger.info("Background job succeeded id={} type={}", job.id, job.job_type)
        return True


def run_forever() -> None:
    settings = get_settings()
    logger = configure_logging(settings, component="worker")
    logger.info("Starting worker loop worker_id={}", settings.worker_id)
    while True:
        processed = run_once(settings.worker_id, logger)
        if not processed:
            time.sleep(settings.worker_poll_interval_seconds)


def main() -> None:
    parser = argparse.ArgumentParser(prog="python -m app.worker")
    subparsers = parser.add_subparsers(dest="command", required=True)
    subparsers.add_parser("run")
    subparsers.add_parser("run-once")
    args = parser.parse_args()
    if args.command == "run":
        run_forever()
    elif args.command == "run-once":
        run_once(get_settings().worker_id)


if __name__ == "__main__":
    main()
