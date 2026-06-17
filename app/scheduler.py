import argparse
import time

from app.core.config import get_settings
from app.core.database import SessionLocal
from app.core.logging import configure_logging
from app.services.scheduler import enqueue_due_schedules


def run_once(logger=None, session_factory=SessionLocal) -> int:
    logger = logger or configure_logging(get_settings(), component="scheduler")
    with session_factory() as db:
        created_count = enqueue_due_schedules(db)
    logger.info("Scheduler enqueued {} background jobs", created_count)
    return created_count


def run_forever() -> None:
    settings = get_settings()
    logger = configure_logging(settings, component="scheduler")
    logger.info("Starting scheduler loop")
    while True:
        run_once(logger)
        time.sleep(settings.worker_poll_interval_seconds)


def main() -> None:
    parser = argparse.ArgumentParser(prog="python -m app.scheduler")
    subparsers = parser.add_subparsers(dest="command", required=True)
    subparsers.add_parser("run")
    subparsers.add_parser("run-once")
    args = parser.parse_args()
    if args.command == "run":
        run_forever()
    elif args.command == "run-once":
        run_once()


if __name__ == "__main__":
    main()
