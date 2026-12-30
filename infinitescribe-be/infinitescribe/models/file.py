import uuid
from datetime import datetime
from typing import Any

from sqlalchemy import (
    JSON,
    BigInteger,
    CheckConstraint,
    Float,
    ForeignKey,
    Index,
    Integer,
    String,
    Text,
    Uuid,
    func,
    text,
)
from sqlalchemy.orm import Mapped, mapped_column

from infinitescribe.db.base import Base
from infinitescribe.db.types import SQLITE_WHITESPACE_CHARS, UTCDateTime, generate_uuidv7, utc_now


class File(Base):
    """An audio or video recording placed inside a Project or Folder."""

    __tablename__ = "files"
    __table_args__ = (
        CheckConstraint(
            f"name = trim(name, {SQLITE_WHITESPACE_CHARS}) AND length(name) BETWEEN 1 AND 255",
            name="ck_files_name",
        ),
        CheckConstraint(
            f"length(trim(language, {SQLITE_WHITESPACE_CHARS})) > 0",
            name="ck_files_language",
        ),
        CheckConstraint(
            "status IN ('queued', 'processing', 'completed', 'failed')",
            name="ck_files_status",
        ),
        CheckConstraint(
            "progress_percent BETWEEN 0 AND 100",
            name="ck_files_progress_percent",
        ),
        CheckConstraint(
            "size_bytes > 0",
            name="ck_files_size_bytes",
        ),
        CheckConstraint(
            "duration_seconds > 0",
            name="ck_files_duration_seconds",
        ),
    )

    id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        primary_key=True,
        default=generate_uuidv7,
    )
    project_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("projects.id", ondelete="CASCADE"),
        nullable=False,
    )
    folder_id: Mapped[uuid.UUID | None] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("folders.id", ondelete="CASCADE"),
        nullable=True,
    )
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    original_filename: Mapped[str] = mapped_column(String(255), nullable=False)
    mime_type: Mapped[str] = mapped_column(String(255), nullable=False)
    size_bytes: Mapped[int] = mapped_column(BigInteger, nullable=False)
    duration_seconds: Mapped[float] = mapped_column(Float(asdecimal=False), nullable=False)
    language: Mapped[str] = mapped_column(String(8), nullable=False)
    model_name: Mapped[str] = mapped_column(String(32), nullable=False)
    status: Mapped[str] = mapped_column(String(16), nullable=False, server_default=text("'queued'"))
    progress_percent: Mapped[int] = mapped_column(Integer, nullable=False, server_default=text("0"))
    error_message: Mapped[str | None] = mapped_column(Text, nullable=True)
    error_code: Mapped[str | None] = mapped_column(String(64), nullable=True)
    error_params: Mapped[dict[str, Any] | None] = mapped_column(JSON, nullable=True)
    storage_key: Mapped[str] = mapped_column(String(255), nullable=False, unique=True)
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


Index(
    "ix_files_project_folder_created_at_id",
    File.project_id,
    File.folder_id,
    File.created_at.desc(),
    File.id.desc(),
)
Index("ix_files_folder_id", File.folder_id)
