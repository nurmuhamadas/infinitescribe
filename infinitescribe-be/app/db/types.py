import os
import time
from datetime import UTC, datetime
from uuid import UUID

from sqlalchemy import DateTime
from sqlalchemy.engine import Dialect
from sqlalchemy.types import TypeDecorator

SQLITE_WHITESPACE_CHARS = "' ' || char(9) || char(10) || char(11) || char(12) || char(13)"


def generate_uuidv7() -> UUID:
    """Generate an RFC 9562 UUIDv7."""
    timestamp_ms = time.time_ns() // 1_000_000
    rand_bytes = os.urandom(10)
    value = (timestamp_ms & 0xFFFFFFFFFFFF) << 80
    value |= 0x7 << 76
    value |= (int.from_bytes(rand_bytes[:2], "big") & 0x0FFF) << 64
    value |= 0x2 << 62
    value |= int.from_bytes(rand_bytes[2:], "big") & 0x3FFFFFFFFFFFFFFF
    return UUID(int=value)


def utc_now() -> datetime:
    """Return the current timezone-aware UTC timestamp."""
    return datetime.now(UTC)


def _normalize_utc(value: datetime | None) -> datetime | None:
    if value is None:
        return None
    if value.tzinfo is None:
        return value.replace(tzinfo=UTC)
    return value.astimezone(UTC)


class UTCDateTime(TypeDecorator[datetime]):
    """DateTime type that always stores and returns timezone-aware UTC datetimes.

    SQLite drops timezone offsets on round-trip; normalizing to UTC on bind and
    reattaching ``UTC`` on read keeps behavior identical to PostgreSQL
    ``timestamptz``.
    """

    impl = DateTime(timezone=True)
    cache_ok = True

    def process_bind_param(self, value: datetime | None, dialect: Dialect) -> datetime | None:
        del dialect
        return _normalize_utc(value)

    def process_result_value(self, value: datetime | None, dialect: Dialect) -> datetime | None:
        del dialect
        return _normalize_utc(value)
