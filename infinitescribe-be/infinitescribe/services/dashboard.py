from dataclasses import dataclass
from datetime import datetime
from uuid import UUID

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from infinitescribe.models.file import File
from infinitescribe.models.project import Project
from infinitescribe.schemas.file import FileStatus

RECENT_FILES_LIMIT = 5


@dataclass(frozen=True, slots=True)
class DashboardRecentFile:
    """A recent File paired with its parent Project name."""

    id: UUID
    project_id: UUID
    project_name: str
    name: str
    duration_seconds: float
    status: FileStatus
    created_at: datetime


@dataclass(frozen=True, slots=True)
class DashboardSummary:
    """Computed all-time metrics and recent Files for the dashboard."""

    completed_duration_seconds: float
    completed_file_count: int
    project_count: int
    recent_files: list[DashboardRecentFile]


async def get_dashboard_summary(session: AsyncSession) -> DashboardSummary:
    """Return all-time completed transcription totals, project count, and recent Files."""
    completed_row = (
        await session.execute(
            select(
                func.coalesce(func.sum(File.duration_seconds), 0.0),
                func.count(File.id),
            ).where(File.status == FileStatus.COMPLETED.value)
        )
    ).one()

    project_count = await session.scalar(select(func.count(Project.id))) or 0

    recent_rows = (
        await session.execute(
            select(
                File.id,
                File.project_id,
                Project.name,
                File.name,
                File.duration_seconds,
                File.status,
                File.created_at,
            )
            .join(Project, Project.id == File.project_id)
            .order_by(File.created_at.desc(), File.id.desc())
            .limit(RECENT_FILES_LIMIT)
        )
    ).all()

    return DashboardSummary(
        completed_duration_seconds=float(completed_row[0]),
        completed_file_count=int(completed_row[1]),
        project_count=int(project_count),
        recent_files=[
            DashboardRecentFile(
                id=row[0],
                project_id=row[1],
                project_name=row[2],
                name=row[3],
                duration_seconds=float(row[4]),
                status=FileStatus(row[5]),
                created_at=row[6],
            )
            for row in recent_rows
        ],
    )
