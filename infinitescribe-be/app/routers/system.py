import asyncio
from typing import Annotated

from fastapi import APIRouter, Depends

from app.core.config import Settings
from app.dependencies import (
    get_app_settings,
    get_compute_device_probe,
    get_media_probe,
    get_model_cache_inspector,
)
from app.schemas.system import ModelCapability, SystemCapabilitiesResponse, TranscriptionModel
from app.services.media import ComputeDeviceProbe, MediaProbe, ModelCacheInspector

router = APIRouter(prefix="/system", tags=["system"])


@router.get("/capabilities", summary="Get local media and model capabilities")
async def read_system_capabilities(
    settings: Annotated[Settings, Depends(get_app_settings)],
    media_probe: Annotated[MediaProbe, Depends(get_media_probe)],
    model_inspector: Annotated[ModelCacheInspector, Depends(get_model_cache_inspector)],
    compute_probe: Annotated[ComputeDeviceProbe, Depends(get_compute_device_probe)],
) -> SystemCapabilitiesResponse:
    ffmpeg_available = await asyncio.to_thread(media_probe.is_ffmpeg_available)
    availability = await asyncio.to_thread(model_inspector.available_models)
    compute_status = await asyncio.to_thread(compute_probe.probe)
    return SystemCapabilitiesResponse(
        ffmpeg_available=ffmpeg_available,
        whisper_cache_dir=str(model_inspector.cache_dir),
        models=[
            ModelCapability(name=model, available=availability.get(model, False))
            for model in TranscriptionModel
        ],
        compute_device=compute_status.device,
        cuda_device_count=compute_status.cuda_device_count,
        compute_warning=compute_status.warning,
        storage_dir=str(settings.storage_dir),
        max_upload_size_bytes=settings.max_upload_size_bytes,
    )
