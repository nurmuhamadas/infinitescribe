"""SQLAlchemy models.

Each model module must be imported here so Alembic autogenerate sees it through
``Base.metadata`` (see ``app/db/migrations/env.py``).
"""

from app.models.project import Project

__all__ = ["Project"]
