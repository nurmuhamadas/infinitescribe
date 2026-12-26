import logging
from collections.abc import Iterator
from contextlib import contextmanager

import pytest

CONFIGURED_ORIGIN = "http://localhost:9999"
DEFAULT_ORIGIN = "http://localhost:5173"
TEST_DATABASE_NAME = "infinitescribe_test.db"


@contextmanager
def capture_logger_errors(
    logger_name: str,
    caplog: pytest.LogCaptureFixture,
) -> Iterator[None]:
    """Attach ``caplog.handler`` to ``logger_name`` so logs survive Alembic's fileConfig."""
    target_logger = logging.getLogger(logger_name)
    target_logger.addHandler(caplog.handler)
    try:
        with caplog.at_level(logging.ERROR, logger=logger_name):
            yield
    finally:
        target_logger.removeHandler(caplog.handler)


def assert_exception_logged(caplog: pytest.LogCaptureFixture, expected_exc: Exception) -> None:
    """Assert that ``expected_exc`` was logged once at ERROR level with a traceback."""
    error_records = [
        record
        for record in caplog.records
        if record.levelno >= logging.ERROR and record.exc_info is not None
    ]
    assert len(error_records) == 1
    exc_info = error_records[0].exc_info
    assert exc_info is not None
    logged_exc = exc_info[1]
    assert type(logged_exc) is type(expected_exc)
    assert str(logged_exc) == str(expected_exc)
    assert exc_info[2] is not None
