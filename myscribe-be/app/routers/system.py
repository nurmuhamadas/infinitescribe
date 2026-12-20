import asyncio
from typing import Annotated

from fastapi import APIRouter, Depends

from app.dependencies import get_media_probe, get_model_cache_inspector
from app.schemas.system import ModelCapability, SystemCapabilitiesResponse, TranscriptionModel
from app.services.media import MediaProbe, ModelCacheInspector

router = APIRouter(prefix="/system", tags=["system"])


@router.get("/capabilities", summary="Get local media and model capabilities")
async def read_system_capabilities(
    media_probe: Annotated[MediaProbe, Depends(get_media_probe)],
    model_inspector: Annotated[ModelCacheInspector, Depends(get_model_cache_inspector)],
) -> SystemCapabilitiesResponse:
    ffmpeg_available = await asyncio.to_thread(media_probe.is_ffmpeg_available)
    availability = await asyncio.to_thread(model_inspector.available_models)
    return SystemCapabilitiesResponse(
        ffmpeg_available=ffmpeg_available,
        whisper_cache_dir=str(model_inspector.cache_dir),
        models=[
            ModelCapability(name=model, available=availability.get(model, False))
            for model in TranscriptionModel
        ],
    )
