import argparse
import time

from app.core.config import get_settings
from app.services.runtime import get_runtime_job_repository
from app.workers.handlers import handle_job


def run_once(worker_id: str) -> bool:
    repository = get_runtime_job_repository()
    job = repository.claim_next(worker_id)
    if job is None:
        return False
    try:
        handle_job(job)
    except Exception as exc:
        repository.mark_failed(job.id, str(exc), retryable=True)
        return True
    repository.mark_succeeded(job.id)
    return True


def run_forever() -> None:
    settings = get_settings()
    while True:
        processed = run_once(settings.worker_id)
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
