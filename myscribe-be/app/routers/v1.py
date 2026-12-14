from fastapi import APIRouter

from app.routers.projects import router as projects_router
from app.schemas.api import ApiRootResponse


def create_v1_router(prefix: str) -> APIRouter:
    """Build the versioned API router."""
    router = APIRouter(prefix=prefix, tags=["v1"])

    @router.get("", summary="API root")
    async def read_api_root() -> ApiRootResponse:
        return ApiRootResponse()

    router.include_router(projects_router)

    return router
