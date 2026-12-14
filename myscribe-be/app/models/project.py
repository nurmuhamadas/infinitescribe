import uuid
from datetime import datetime

from sqlalchemy import CheckConstraint, DateTime, Index, String, Uuid, func, text
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base


class Project(Base):
    """A named container for a body of transcription work."""

    __tablename__ = "projects"
    __table_args__ = (
        CheckConstraint(
            r"name = btrim(name, E' \t\n\r\f\v') AND char_length(name) BETWEEN 1 AND 60",
            name="ck_projects_name",
        ),
        CheckConstraint(
            r"description IS NULL OR (description = btrim(description, E' \t\n\r\f\v') "
            r"AND char_length(description) BETWEEN 1 AND 200)",
            name="ck_projects_description",
        ),
    )

    id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        primary_key=True,
        server_default=text("uuidv7()"),
    )
    name: Mapped[str] = mapped_column(String(60), nullable=False)
    description: Mapped[str | None] = mapped_column(String(200))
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


# Cover the name A-Z and creation-time orders, each with the id tiebreak that
# makes the keyset order total.
Index("ix_projects_lower_name_id", func.lower(Project.name), Project.id)
Index("ix_projects_created_at_id", Project.created_at, Project.id)
