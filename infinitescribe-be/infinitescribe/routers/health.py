from fastapi import APIRouter

from infinitescribe.schemas.health import HealthResponse

router = APIRouter(tags=["health"])


@router.get("/health", summary="Liveness check")
async def read_health() -> HealthResponse:
    return HealthResponse()
