from fastapi import APIRouter

from app.schemas.api import ApiRootResponse


def create_v1_router(prefix: str) -> APIRouter:
    """Build the versioned API router, which currently exposes only its root."""
    router = APIRouter(prefix=prefix, tags=["v1"])

    @router.get("", summary="API root")
    async def read_api_root() -> ApiRootResponse:
        return ApiRootResponse()

    return router
