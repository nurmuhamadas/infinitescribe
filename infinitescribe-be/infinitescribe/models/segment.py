import uuid
from datetime import datetime
from typing import TypedDict

from sqlalchemy import (
    JSON,
    Boolean,
    CheckConstraint,
    Float,
    ForeignKey,
    Integer,
    Text,
    UniqueConstraint,
    Uuid,
    false,
    func,
)
from sqlalchemy import text as sql_text
from sqlalchemy.orm import Mapped, mapped_column

from infinitescribe.db.base import Base
from infinitescribe.db.types import UTCDateTime, generate_uuidv7, utc_now


class WordTimestamp(TypedDict):
    """JSON shape for word-level timestamps stored on Segment.words."""

    word: str
    start: float
    end: float


class Segment(Base):
    """A timestamped passage of text within a File's Transcript."""

    __tablename__ = "segments"
    __table_args__ = (
        CheckConstraint("position >= 0", name="ck_segments_position"),
        CheckConstraint("start_seconds >= 0", name="ck_segments_start_seconds"),
        CheckConstraint("end_seconds >= start_seconds", name="ck_segments_end_seconds"),
        UniqueConstraint("file_id", "position", name="uq_segments_file_id_position"),
    )

    id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        primary_key=True,
        default=generate_uuidv7,
    )
    file_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("files.id", ondelete="CASCADE"),
        nullable=False,
    )
    position: Mapped[int] = mapped_column(Integer, nullable=False)
    start_seconds: Mapped[float] = mapped_column(Float(asdecimal=False), nullable=False)
    end_seconds: Mapped[float] = mapped_column(Float(asdecimal=False), nullable=False)
    text: Mapped[str] = mapped_column(Text, nullable=False)
    is_edited: Mapped[bool] = mapped_column(
        Boolean,
        nullable=False,
        default=False,
        server_default=false(),
    )
    words: Mapped[list[WordTimestamp]] = mapped_column(
        JSON,
        nullable=False,
        default=list,
        server_default=sql_text("'[]'"),
    )
    created_at: Mapped[datetime] = mapped_column(
        UTCDateTime(),
        nullable=False,
        default=utc_now,
        server_default=func.current_timestamp(),
    )
    updated_at: Mapped[datetime] = mapped_column(
        UTCDateTime(),
        nullable=False,
        default=utc_now,
        server_default=func.current_timestamp(),
        onupdate=utc_now,
    )
