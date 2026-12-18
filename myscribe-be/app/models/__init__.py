"""SQLAlchemy models.

Each model module must be imported here so Alembic autogenerate sees it through
``Base.metadata`` (see ``app/db/migrations/env.py``).
"""

from app.models.file import File
from app.models.folder import Folder
from app.models.project import Project
from app.models.segment import Segment

__all__ = ["File", "Folder", "Project", "Segment"]
