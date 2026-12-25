from typing import Annotated

from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from infinitescribe.dependencies import get_db_session
from infinitescribe.schemas.dashboard import DashboardRecentFileResponse, DashboardResponse
from infinitescribe.services.dashboard import get_dashboard_summary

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
                id=recent_file.id,
                project_id=recent_file.project_id,
                project_name=recent_file.project_name,
                name=recent_file.name,
                duration_seconds=recent_file.duration_seconds,
                status=recent_file.status,
                created_at=recent_file.created_at,
            )
            for recent_file in summary.recent_files
        ],
    )
