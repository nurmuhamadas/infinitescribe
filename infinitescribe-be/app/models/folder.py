import uuid
from datetime import datetime

from sqlalchemy import CheckConstraint, ForeignKey, Index, String, Uuid, func
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base
from app.db.types import UTCDateTime, generate_uuidv7, utc_now

_SQLITE_WS = "' ' || char(9) || char(10) || char(11) || char(12) || char(13)"


class Folder(Base):
    """A named container inside a Project that organizes Files and nested Folders."""

    __tablename__ = "folders"
    __table_args__ = (
        CheckConstraint(
            f"name = trim(name, {_SQLITE_WS}) AND length(name) BETWEEN 1 AND 60",
            name="ck_folders_name",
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
    parent_id: Mapped[uuid.UUID | None] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("folders.id", ondelete="CASCADE"),
        nullable=True,
    )
    name: Mapped[str] = mapped_column(String(60), nullable=False)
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


# Enforce case-insensitive sibling name uniqueness per parent, including Project root
# (parent_id IS NULL). Coalescing NULL to '' avoids SQLite treating NULLs as distinct.
Index(
    "uq_folders_project_parent_lower_name",
    Folder.project_id,
    func.coalesce(Folder.parent_id, ""),
    func.lower(Folder.name),
    unique=True,
)
# Support newest-first listing of all Folders in a Project.
Index(
    "ix_folders_project_created_at_id",
    Folder.project_id,
    Folder.created_at.desc(),
    Folder.id.desc(),
)
Index("ix_folders_parent_id", Folder.parent_id)
