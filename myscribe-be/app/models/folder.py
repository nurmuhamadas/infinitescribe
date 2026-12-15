import uuid
from datetime import datetime

from sqlalchemy import CheckConstraint, DateTime, ForeignKey, Index, String, Uuid, func, text
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base


class Folder(Base):
    """A named container inside a Project that organizes Files and nested Folders."""

    __tablename__ = "folders"
    __table_args__ = (
        CheckConstraint(
            r"name = btrim(name, E' \t\n\r\f\v') AND char_length(name) BETWEEN 1 AND 60",
            name="ck_folders_name",
        ),
    )

    id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        primary_key=True,
        server_default=text("uuidv7()"),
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


# Enforce case-insensitive sibling name uniqueness per parent, including Project root
# (parent_id IS NULL), using PostgreSQL 18 NULLS NOT DISTINCT.
Index(
    "uq_folders_project_parent_lower_name",
    Folder.project_id,
    Folder.parent_id,
    func.lower(Folder.name),
    unique=True,
    postgresql_nulls_not_distinct=True,
)
# Support newest-first listing of all Folders in a Project.
Index(
    "ix_folders_project_created_at_id",
    Folder.project_id,
    Folder.created_at.desc(),
    Folder.id.desc(),
)
Index("ix_folders_parent_id", Folder.parent_id)
