import sys
import tempfile
import types
import unittest
from pathlib import Path

from app.core.config import Settings
from app.core.logging import configure_logging


class FakeLogger:
    def __init__(self):
        self.removed = False
        self.added = []
        self.bound = []

    def remove(self):
        self.removed = True

    def add(self, *args, **kwargs):
        self.added.append((args, kwargs))

    def bind(self, **kwargs):
        self.bound.append(kwargs)
        return self


class LoggingConfigTests(unittest.TestCase):
    def test_configure_logging_creates_log_dir_and_file_sink(self):
        fake_logger = FakeLogger()
        fake_module = types.SimpleNamespace(logger=fake_logger)
        previous = sys.modules.get("loguru")
        sys.modules["loguru"] = fake_module
        self.addCleanup(self._restore_loguru, previous)

        with tempfile.TemporaryDirectory() as tmpdir:
            settings = Settings(log_dir=str(Path(tmpdir) / "logs"), log_level="DEBUG")

            configured = configure_logging(settings=settings, component="worker")

            self.assertIs(configured, fake_logger)
            self.assertTrue(Path(settings.log_dir).is_dir())
            self.assertTrue(fake_logger.removed)
            self.assertEqual({"component": "worker"}, fake_logger.bound[0])
            file_sink = fake_logger.added[1]
            self.assertEqual(Path(settings.log_dir) / "worker.log", file_sink[0][0])
            self.assertEqual("DEBUG", file_sink[1]["level"])
            self.assertEqual(settings.log_rotation, file_sink[1]["rotation"])
            self.assertEqual(settings.log_retention, file_sink[1]["retention"])

    @staticmethod
    def _restore_loguru(previous):
        if previous is None:
            sys.modules.pop("loguru", None)
            return
        sys.modules["loguru"] = previous


if __name__ == "__main__":
    unittest.main()
