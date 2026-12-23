from typing import Annotated

from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.dependencies import get_db_session
from app.schemas.dashboard import DashboardRecentFileResponse, DashboardResponse
from app.schemas.file import FileStatus
from app.services.dashboard import get_dashboard_summary

router = APIRouter(prefix="/dashboard", tags=["dashboard"])


@router.get("", summary="Get dashboard summary metrics and recent files")
async def read_dashboard(
    session: Annotated[AsyncSession, Depends(get_db_session)],
) -> DashboardResponse:
    summary = await get_dashboard_summary(session)
    return DashboardResponse(
        completed_duration_seconds=summary.completed_duration_seconds,
        completed_file_count=summary.completed_file_count,
        project_count=summary.project_count,
        recent_files=[
            DashboardRecentFileResponse(
                id=item.id,
                project_id=item.project_id,
                project_name=item.project_name,
                name=item.name,
                duration_seconds=item.duration_seconds,
                status=FileStatus(item.status),
                created_at=item.created_at,
            )
            for item in summary.recent_files
        ],
    )
