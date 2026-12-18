import uuid
from datetime import datetime
from typing import TypedDict

from sqlalchemy import (
    Boolean,
    CheckConstraint,
    DateTime,
    Float,
    ForeignKey,
    Integer,
    Text,
    UniqueConstraint,
    Uuid,
    func,
)
from sqlalchemy import text as sql_text
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base


class WordTimestamp(TypedDict):
    """JSONB shape for word-level timestamps stored on Segment.words."""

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
        server_default=sql_text("uuidv7()"),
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
        server_default=sql_text("false"),
    )
    words: Mapped[list[WordTimestamp]] = mapped_column(
        JSONB,
        nullable=False,
        server_default=sql_text("'[]'::jsonb"),
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        server_default=func.now(),
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        server_default=func.now(),
        onupdate=func.now(),
    )
