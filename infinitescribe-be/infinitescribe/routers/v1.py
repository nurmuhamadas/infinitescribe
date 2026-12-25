from fastapi import APIRouter

from infinitescribe.routers.dashboard import router as dashboard_router
from infinitescribe.routers.files import router as files_router
from infinitescribe.routers.folders import router as folders_router
from infinitescribe.routers.projects import router as projects_router
from infinitescribe.routers.system import router as system_router
from infinitescribe.schemas.api import ApiRootResponse


def create_v1_router(prefix: str) -> APIRouter:
    """Build the versioned API router."""
    router = APIRouter(prefix=prefix, tags=["v1"])

    @router.get("", summary="API root")
    async def read_api_root() -> ApiRootResponse:
        return ApiRootResponse()

    router.include_router(dashboard_router)
    router.include_router(projects_router)
    router.include_router(folders_router)
    router.include_router(files_router)
    router.include_router(system_router)

    return router
