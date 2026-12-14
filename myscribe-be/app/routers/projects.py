from typing import Annotated

from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.dependencies import get_db_session
from app.schemas.project import ProjectListResponse, ProjectResponse
from app.services.projects import list_projects

router = APIRouter(prefix="/projects", tags=["projects"])


@router.get("", summary="List projects")
async def read_projects(
    session: Annotated[AsyncSession, Depends(get_db_session)],
) -> ProjectListResponse:
    projects = await list_projects(session)
    return ProjectListResponse(
        items=[ProjectResponse.model_validate(project) for project in projects],
    )
