from datetime import datetime
from uuid import UUID

from pydantic import BaseModel

from infinitescribe.schemas.file import FileStatus


class DashboardRecentFileResponse(BaseModel):
    """A recently uploaded File summary for the dashboard."""

    id: UUID
    project_id: UUID
    project_name: str
    name: str
    duration_seconds: float
    status: FileStatus
    created_at: datetime


class DashboardResponse(BaseModel):
    """Summary metrics and recent Files for the root dashboard."""

    completed_duration_seconds: float
    completed_file_count: int
    project_count: int
    recent_files: list[DashboardRecentFileResponse]
