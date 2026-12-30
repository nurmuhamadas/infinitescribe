import asyncio
from collections.abc import AsyncIterable
from typing import Annotated

from fastapi import APIRouter, Depends, status
from fastapi.responses import Response
from fastapi.sse import EventSourceResponse, ServerSentEvent

from infinitescribe.core.config import Settings
from infinitescribe.core.errors import ApiError
from infinitescribe.dependencies import (
    get_app_settings,
    get_compute_device_probe,
    get_model_cache_inspector,
    get_model_download_manager,
    get_transcription_worker,
)
from infinitescribe.schemas.system import (
    MODEL_ESTIMATED_SIZES_BYTES,
    ModelCapability,
    ModelDownloadEvent,
    ModelDownloadStatus,
    SystemCapabilitiesResponse,
    TranscriptionModel,
)
from infinitescribe.services.media import ComputeDeviceProbe, ModelCacheInspector
from infinitescribe.services.model_manager import (
    ModelDownloadConflictError,
    ModelDownloadManager,
    ModelInUseError,
    NoActiveDownloadError,
)
from infinitescribe.services.worker import TranscriptionWorker

router = APIRouter(prefix="/system", tags=["system"])


def _build_model_capability(
    model: TranscriptionModel,
    *,
    available: bool,
    state: ModelDownloadEvent | None,
) -> ModelCapability:
    estimated_size = MODEL_ESTIMATED_SIZES_BYTES[model]
    if state is None:
        return ModelCapability(
            name=model,
            available=available,
            estimated_size_bytes=estimated_size,
            download_status=ModelDownloadStatus.IDLE,
        )
    return ModelCapability(
        name=model,
        available=available,
        estimated_size_bytes=estimated_size,
        download_status=state.status,
        downloaded_bytes=state.downloaded_bytes,
        total_bytes=state.total_bytes,
        progress_percent=state.progress_percent,
        error_message=state.error_message,
        error_code=state.error_code,
        error_params=state.error_params,
    )


@router.get("/capabilities", summary="Get local media and model capabilities")
async def read_system_capabilities(
    settings: Annotated[Settings, Depends(get_app_settings)],
    model_inspector: Annotated[ModelCacheInspector, Depends(get_model_cache_inspector)],
    compute_probe: Annotated[ComputeDeviceProbe, Depends(get_compute_device_probe)],
    download_manager: Annotated[ModelDownloadManager, Depends(get_model_download_manager)],
) -> SystemCapabilitiesResponse:
    availability = await asyncio.to_thread(model_inspector.available_models)
    compute_status = await asyncio.to_thread(compute_probe.probe)
    return SystemCapabilitiesResponse(
        whisper_cache_dir=str(model_inspector.cache_dir),
        models=[
            _build_model_capability(
                model,
                available=availability.get(model, False),
                state=download_manager.get_model_state(model),
            )
            for model in TranscriptionModel
        ],
        compute_device=compute_status.device,
        cuda_device_count=compute_status.cuda_device_count,
        compute_warning=compute_status.warning,
        compute_warning_code=compute_status.warning_code,
        compute_warning_params=compute_status.warning_params,
        storage_dir=str(settings.storage_dir),
        max_upload_size_bytes=settings.max_upload_size_bytes,
    )


@router.get(
    "/models/events",
    response_class=EventSourceResponse,
    summary="Stream live Transcription Model download progress and state events",
)
async def stream_model_download_events(
    download_manager: Annotated[ModelDownloadManager, Depends(get_model_download_manager)],
) -> AsyncIterable[ServerSentEvent]:
    async with download_manager.subscribe() as queue:
        yield ServerSentEvent(comment="connected")
        active = download_manager.active_event
        if active is not None:
            yield ServerSentEvent(data=active, event="model_download")
        while True:
            event = await queue.get()
            if event is None:
                break
            yield ServerSentEvent(data=event, event="model_download")


@router.post(
    "/models/download/cancel",
    summary="Cancel the active Transcription Model download",
)
async def cancel_model_download(
    download_manager: Annotated[ModelDownloadManager, Depends(get_model_download_manager)],
) -> ModelDownloadEvent:
    try:
        return download_manager.cancel_active()
    except NoActiveDownloadError as exc:
        raise ApiError(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=str(exc),
            error_code="NO_ACTIVE_MODEL_DOWNLOAD",
        ) from exc


@router.post(
    "/models/{model_name}/download",
    status_code=status.HTTP_202_ACCEPTED,
    summary="Start downloading a Transcription Model into the local cache",
)
async def start_model_download(
    model_name: TranscriptionModel,
    download_manager: Annotated[ModelDownloadManager, Depends(get_model_download_manager)],
) -> ModelDownloadEvent:
    try:
        return download_manager.start_download(model_name)
    except ModelDownloadConflictError as exc:
        raise ApiError(
            status_code=status.HTTP_409_CONFLICT,
            detail=str(exc),
            error_code="MODEL_DOWNLOAD_IN_PROGRESS",
            error_params={"model_name": exc.model_name},
        ) from exc


@router.delete(
    "/models/{model_name}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Delete a cached Transcription Model from local disk",
)
async def delete_model(
    model_name: TranscriptionModel,
    download_manager: Annotated[ModelDownloadManager, Depends(get_model_download_manager)],
    worker: Annotated[TranscriptionWorker | None, Depends(get_transcription_worker)],
) -> Response:
    active_model = worker.active_model_name if worker is not None else None
    try:
        await download_manager.delete_model(
            model_name,
            active_transcription_model=active_model,
        )
    except ModelDownloadConflictError as exc:
        raise ApiError(
            status_code=status.HTTP_409_CONFLICT,
            detail=str(exc),
            error_code="MODEL_DELETE_WHILE_DOWNLOADING",
            error_params={"model_name": exc.model_name},
        ) from exc
    except ModelInUseError as exc:
        raise ApiError(
            status_code=status.HTTP_409_CONFLICT,
            detail=str(exc),
            error_code="MODEL_IN_USE",
            error_params={"model_name": exc.model_name},
        ) from exc
    return Response(status_code=status.HTTP_204_NO_CONTENT)
