import uuid
from datetime import datetime

from sqlalchemy import CheckConstraint, Index, String, Uuid, func
from sqlalchemy.orm import Mapped, mapped_column

from infinitescribe.db.base import Base
from infinitescribe.db.types import SQLITE_WHITESPACE_CHARS, UTCDateTime, generate_uuidv7, utc_now


class Project(Base):
    """A named container for a body of transcription work."""

    __tablename__ = "projects"
    __table_args__ = (
        CheckConstraint(
            f"name = trim(name, {SQLITE_WHITESPACE_CHARS}) AND length(name) BETWEEN 1 AND 60",
            name="ck_projects_name",
        ),
        CheckConstraint(
            f"description IS NULL OR (description = trim(description, {SQLITE_WHITESPACE_CHARS}) "
            "AND length(description) BETWEEN 1 AND 200)",
            name="ck_projects_description",
        ),
    )

    id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        primary_key=True,
        default=generate_uuidv7,
    )
    name: Mapped[str] = mapped_column(String(60), nullable=False)
    description: Mapped[str | None] = mapped_column(String(200))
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


# Cover the name A-Z and creation-time orders, each with the id tiebreak that
# makes the keyset order total.
Index("ix_projects_lower_name_id", func.lower(Project.name), Project.id)
Index("ix_projects_created_at_id", Project.created_at, Project.id)
