import argparse
import time

from app.core.config import get_settings
from app.core.logging import configure_logging
from app.services.runtime import get_runtime_job_repository
from app.workers.handlers import handle_job


def run_once(worker_id: str, logger=None) -> bool:
    logger = logger or configure_logging(get_settings(), component="worker")
    repository = get_runtime_job_repository()
    job = repository.claim_next(worker_id)
    if job is None:
        logger.debug("No pending background job found")
        return False
    logger.info("Claimed background job id={} type={}", job.id, job.job_type)
    try:
        handle_job(job)
    except Exception as exc:
        logger.exception("Background job failed id={} type={} error_type={}", job.id, job.job_type, type(exc).__name__)
        repository.mark_failed(job.id, str(exc), retryable=True)
        return True
    repository.mark_succeeded(job.id)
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
