from __future__ import annotations

import sys
import logging
from pathlib import Path

from app.core.config import Settings, get_settings


def configure_logging(settings: Settings | None = None, component: str = "app"):
    """Configure Loguru sinks for console and rolling file logs."""
    settings = settings or get_settings()
    log_dir = Path(settings.log_dir)
    log_dir.mkdir(parents=True, exist_ok=True)

    try:
        from loguru import logger
    except ModuleNotFoundError:
        return _configure_stdlib_fallback(settings, component, log_dir)

    logger.remove()
    logger.add(
        sys.stderr,
        level=settings.log_level,
        format="<green>{time:YYYY-MM-DD HH:mm:ss.SSS}</green> | <level>{level}</level> | {extra[component]} | {message}",
        enqueue=True,
        backtrace=False,
        diagnose=False,
    )
    logger.add(
        log_dir / f"{component}.log",
        level=settings.log_level,
        rotation=settings.log_rotation,
        retention=settings.log_retention,
        encoding="utf-8",
        enqueue=True,
        backtrace=False,
        diagnose=False,
        format="{time:YYYY-MM-DD HH:mm:ss.SSS} | {level} | {extra[component]} | {message}",
    )
    return logger.bind(component=component)


def _configure_stdlib_fallback(settings: Settings, component: str, log_dir: Path):
    logger = logging.getLogger(f"data_map.{component}")
    logger.handlers.clear()
    logger.setLevel(settings.log_level)
    logger.propagate = False

    formatter = logging.Formatter(f"%(asctime)s | %(levelname)s | {component} | %(message)s")
    stream_handler = logging.StreamHandler(sys.stderr)
    stream_handler.setFormatter(formatter)
    file_handler = logging.FileHandler(log_dir / f"{component}.log", encoding="utf-8")
    file_handler.setFormatter(formatter)

    logger.addHandler(stream_handler)
    logger.addHandler(file_handler)
    return _BraceStyleLogger(logger)


class _BraceStyleLogger:
    def __init__(self, logger: logging.Logger):
        self._logger = logger

    def debug(self, message: str, *args) -> None:
        self._logger.debug(_format_message(message, args))

    def info(self, message: str, *args) -> None:
        self._logger.info(_format_message(message, args))

    def exception(self, message: str, *args) -> None:
        self._logger.exception(_format_message(message, args))


def _format_message(message: str, args: tuple[object, ...]) -> str:
    if not args:
        return message
    return message.format(*args)
