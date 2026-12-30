import asyncio
import errno
import socket
import threading
import time
from collections.abc import Callable
from pathlib import Path
from typing import Any

import httpx2
import pytest
from fastapi import FastAPI
from httpx import ASGITransport, AsyncClient
from huggingface_hub.errors import (
    GatedRepoError,
    HfHubHTTPError,
    OfflineModeIsEnabled,
    RepositoryNotFoundError,
)
from sqlalchemy.ext.asyncio import AsyncEngine, AsyncSession

from infinitescribe.core.config import Settings
from infinitescribe.dependencies import get_compute_device_probe
from infinitescribe.main import create_app
from infinitescribe.schemas.file import FileLanguage
from infinitescribe.schemas.system import (
    MODEL_ESTIMATED_SIZES_BYTES,
    ComputeDevice,
    TranscriptionModel,
)
from infinitescribe.services.media import ComputeDeviceStatus
from infinitescribe.services.model_manager import (
    HuggingFaceModelDownloader,
    ModelDownloadCancelledError,
    ModelDownloadManager,
    ProgressCallback,
)
from infinitescribe.services.transcription import TranscribedSegment, TranscribedWord
from tests.support import assert_exception_logged, capture_logger_errors
from tests.test_file_events import AsgiSseStream, _open_sse_stream
from tests.test_transcription_worker import (
    FakeTranscriptionRunner,
    _build_worker_app,
    _create_project,
)

MODELS_BASE = "/api/v1/system/models"
CAPABILITIES_PATH = "/api/v1/system/capabilities"


class _FakeComputeProbe:
    def probe(self) -> ComputeDeviceStatus:
        return ComputeDeviceStatus(device=ComputeDevice.CPU, cuda_device_count=0, warning=None)


class FakeModelDownloader:
    """In-memory fake ModelDownloader with controllable progress, gate, and errors."""

    def __init__(
        self,
        cache_dir: Path,
        *,
        gate: threading.Event | None = None,
        started: threading.Event | None = None,
        fail_first_exception: Exception | None = None,
        progress_steps: list[tuple[int, int]] | None = None,
    ) -> None:
        self.cache_dir = cache_dir
        self._gate = gate
        self._started = started
        self._fail_first_exception = fail_first_exception
        self._progress_steps = progress_steps
        self.download_calls: list[TranscriptionModel] = []
        self.deleted_models: list[TranscriptionModel] = []

    def _model_dir(self, model: TranscriptionModel) -> Path:
        return (
            self.cache_dir / f"models--Systran--faster-whisper-{model.value}" / "snapshots" / "s1"
        )

    def download(
        self,
        model: TranscriptionModel,
        *,
        on_progress: ProgressCallback | None = None,
        is_cancelled: Callable[[], bool] | None = None,
    ) -> None:
        self.download_calls.append(model)
        if self._started is not None:
            self._started.set()

        if self._fail_first_exception is not None and len(self.download_calls) == 1:
            exc = self._fail_first_exception
            self._fail_first_exception = None
            raise exc

        estimated = MODEL_ESTIMATED_SIZES_BYTES[model]
        steps = self._progress_steps or [(estimated // 2, estimated), (estimated, estimated)]
        for idx, (downloaded, total) in enumerate(steps):
            if is_cancelled is not None and is_cancelled():
                raise ModelDownloadCancelledError
            if on_progress is not None:
                on_progress(downloaded, total)
            if idx == 0 and self._gate is not None:
                while not self._gate.is_set():
                    if is_cancelled is not None and is_cancelled():
                        raise ModelDownloadCancelledError
                    time.sleep(0.01)

        if is_cancelled is not None and is_cancelled():
            raise ModelDownloadCancelledError

        snapshot = self._model_dir(model)
        snapshot.mkdir(parents=True, exist_ok=True)
        (snapshot / "model.bin").write_bytes(b"weights")

    def delete(self, model: TranscriptionModel) -> None:
        self.deleted_models.append(model)
        root = self.cache_dir / f"models--Systran--faster-whisper-{model.value}"
        if root.is_dir():
            import shutil

            shutil.rmtree(root)


async def _collect_until_status(
    stream: AsgiSseStream,
    target_status: str,
    *,
    timeout: float = 5.0,
) -> list[dict[str, Any]]:
    events: list[dict[str, Any]] = []
    while True:
        frame = await stream.next_frame(timeout=timeout)
        if frame.event is None:
            continue
        assert frame.event == "model_download"
        assert isinstance(frame.data, dict)
        events.append(frame.data)
        if frame.data["status"] == target_status:
            return events


def _create_test_app(tmp_path: Path, downloader: FakeModelDownloader) -> FastAPI:
    settings = Settings(
        whisper_cache_dir=tmp_path,
        storage_dir=tmp_path / "storage",
        auto_migrate=True,
        database_url=f"sqlite+aiosqlite:///{tmp_path / 'test.db'}",
    )
    app = create_app(
        settings,
        transcription_runner=FakeTranscriptionRunner(),
        model_downloader=downloader,
    )
    app.dependency_overrides[get_compute_device_probe] = _FakeComputeProbe
    return app


async def test_download_streams_sse_progress_and_marks_model_available(tmp_path: Path) -> None:
    gate = threading.Event()
    downloader = FakeModelDownloader(tmp_path, gate=gate)
    app = _create_test_app(tmp_path, downloader)

    async with (
        app.router.lifespan_context(app),
        AsyncClient(transport=ASGITransport(app=app), base_url="http://testserver") as client,
        _open_sse_stream(app, f"{MODELS_BASE}/events") as stream,
    ):
        assert stream.status_code == 200
        connected = await stream.next_frame()
        assert connected.comment == "connected"

        start_res = await client.post(f"{MODELS_BASE}/small/download")
        assert start_res.status_code == 202
        start_body = start_res.json()
        assert start_body["model"] == "small"
        assert start_body["status"] == "downloading"

        # Wait until progress reaches 50% while blocked on gate
        seen: list[dict[str, Any]] = []
        while True:
            frame = await stream.next_frame()
            assert frame.event == "model_download"
            seen.append(frame.data)
            if frame.data["progress_percent"] == 50:
                break

        # While active, capabilities reports downloading state
        cap_mid = await client.get(CAPABILITIES_PATH)
        assert cap_mid.status_code == 200
        small_mid = next(m for m in cap_mid.json()["models"] if m["name"] == "small")
        assert small_mid["download_status"] == "downloading"
        assert small_mid["progress_percent"] == 50

        # Release download to finish
        gate.set()
        done_events = await _collect_until_status(stream, "completed")
        assert done_events[-1]["model"] == "small"
        assert done_events[-1]["progress_percent"] == 100

        cap_after = await client.get(CAPABILITIES_PATH)
        assert cap_after.status_code == 200
        small_after = next(m for m in cap_after.json()["models"] if m["name"] == "small")
        assert small_after["available"] is True
        assert small_after["download_status"] == "completed"


async def test_sse_reconnect_emits_active_download_state_immediately(tmp_path: Path) -> None:
    gate = threading.Event()
    started = threading.Event()
    downloader = FakeModelDownloader(tmp_path, gate=gate, started=started)
    app = _create_test_app(tmp_path, downloader)

    async with (
        app.router.lifespan_context(app),
        AsyncClient(transport=ASGITransport(app=app), base_url="http://testserver") as client,
    ):
        start_res = await client.post(f"{MODELS_BASE}/medium/download")
        assert start_res.status_code == 202
        assert await asyncio.to_thread(started.wait, 2.0)

        # Open a brand-new SSE stream (simulating Settings page reload)
        async with _open_sse_stream(app, f"{MODELS_BASE}/events") as stream:
            connected = await stream.next_frame()
            assert connected.comment == "connected"

            immediate = await stream.next_frame()
            assert immediate.event == "model_download"
            assert immediate.data["model"] == "medium"
            assert immediate.data["status"] == "downloading"

            gate.set()
            done_events = await _collect_until_status(stream, "completed")
            assert done_events[-1]["model"] == "medium"
            assert done_events[-1]["status"] == "completed"


async def test_conflict_when_starting_second_download_and_cancel_then_retry(
    tmp_path: Path,
) -> None:
    gate = threading.Event()
    started = threading.Event()
    downloader = FakeModelDownloader(tmp_path, gate=gate, started=started)
    app = _create_test_app(tmp_path, downloader)

    async with (
        app.router.lifespan_context(app),
        AsyncClient(transport=ASGITransport(app=app), base_url="http://testserver") as client,
        _open_sse_stream(app, f"{MODELS_BASE}/events") as stream,
    ):
        await stream.next_frame()

        # Cancel with nothing active -> 404
        no_active = await client.post(f"{MODELS_BASE}/download/cancel")
        assert no_active.status_code == 404
        assert no_active.json()["error_code"] == "NO_ACTIVE_MODEL_DOWNLOAD"

        first = await client.post(f"{MODELS_BASE}/small/download")
        assert first.status_code == 202
        assert await asyncio.to_thread(started.wait, 2.0)

        # Second download while active -> 409 Conflict
        second = await client.post(f"{MODELS_BASE}/medium/download")
        assert second.status_code == 409
        assert "small" in second.json()["detail"]
        assert second.json()["error_code"] == "MODEL_DOWNLOAD_IN_PROGRESS"
        assert second.json()["error_params"] == {"model_name": "small"}

        # Cancel active download -> cancelled
        cancel_res = await client.post(f"{MODELS_BASE}/download/cancel")
        assert cancel_res.status_code == 200
        assert cancel_res.json()["status"] == "cancelled"

        cancelled_events = await _collect_until_status(stream, "cancelled")
        assert cancelled_events[-1]["model"] == "small"

        # Retry succeeds cleanly
        gate.set()
        retry_res = await client.post(f"{MODELS_BASE}/small/download")
        assert retry_res.status_code == 202
        completed_events = await _collect_until_status(stream, "completed")
        assert completed_events[-1]["model"] == "small"
        assert downloader.download_calls == [TranscriptionModel.SMALL, TranscriptionModel.SMALL]


async def test_failed_download_emits_error_and_retry_succeeds(tmp_path: Path) -> None:
    downloader = FakeModelDownloader(
        tmp_path,
        fail_first_exception=ConnectionResetError("Connection reset by peer"),
    )
    app = _create_test_app(tmp_path, downloader)

    async with (
        app.router.lifespan_context(app),
        AsyncClient(transport=ASGITransport(app=app), base_url="http://testserver") as client,
        _open_sse_stream(app, f"{MODELS_BASE}/events") as stream,
    ):
        await stream.next_frame()

        res = await client.post(f"{MODELS_BASE}/tiny/download")
        assert res.status_code == 202

        failed_events = await _collect_until_status(stream, "failed")
        error_message = failed_events[-1]["error_message"]
        assert error_message is not None
        assert failed_events[-1]["error_code"] == "MODEL_DOWNLOAD_NETWORK"
        assert "internet connection" in error_message.lower()
        assert "Connection reset by peer" not in error_message

        retry_res = await client.post(f"{MODELS_BASE}/tiny/download")
        assert retry_res.status_code == 202

        completed_events = await _collect_until_status(stream, "completed")
        assert completed_events[-1]["model"] == "tiny"
        assert completed_events[-1]["error_message"] is None
        assert completed_events[-1]["error_code"] is None


def _make_hf_response(status_code: int) -> httpx2.Response:
    return httpx2.Response(
        status_code,
        request=httpx2.Request(
            "GET",
            "https://huggingface.co/api/models/Systran/faster-whisper-large-v3-turbo",
        ),
    )


@pytest.mark.parametrize(
    ("exc", "expected_code", "expected_fragments", "forbidden_fragments"),
    [
        (
            socket.gaierror(-2, "Name or service not known"),
            "MODEL_DOWNLOAD_NETWORK",
            ("internet connection",),
            ("Name or service not known", "gaierror"),
        ),
        (
            TimeoutError("timed out waiting for huggingface.co"),
            "MODEL_DOWNLOAD_TIMEOUT",
            ("timed out",),
            ("huggingface.co", "TimeoutError"),
        ),
        (
            httpx2.ConnectError("All connection attempts failed to 1.2.3.4"),
            "MODEL_DOWNLOAD_NETWORK",
            ("internet connection",),
            ("1.2.3.4", "ConnectError"),
        ),
        (
            OfflineModeIsEnabled("Cannot reach https://huggingface.co because offline mode is on"),
            "MODEL_DOWNLOAD_OFFLINE",
            ("offline",),
            ("https://huggingface.co", "OfflineModeIsEnabled"),
        ),
        (
            RepositoryNotFoundError(
                "401 Client Error: Repository Not Found (Request ID: Root=1-67f0abcd)",
                response=_make_hf_response(404),
            ),
            "MODEL_DOWNLOAD_NOT_FOUND",
            ("not be found", "hugging face"),
            ("Root=1-67f0abcd", "401 Client Error", "Systran"),
        ),
        (
            GatedRepoError(
                "401 Client Error: Access to gated repo denied (Request ID: Root=1-deadbeef)",
                response=_make_hf_response(401),
            ),
            "MODEL_DOWNLOAD_AUTH",
            ("hugging face", "access"),
            ("Root=1-deadbeef", "401 Client Error"),
        ),
        (
            HfHubHTTPError(
                "403 Client Error: Access is denied (Request ID: Root=1-403perm)",
                response=_make_hf_response(403),
            ),
            "MODEL_DOWNLOAD_AUTH",
            ("hugging face", "access"),
            ("Root=1-403perm", "cache folder"),
        ),
        (
            HfHubHTTPError(
                "503 Server Error: Service Unavailable (Request ID: Root=1-503xyz)",
                response=_make_hf_response(503),
            ),
            "MODEL_DOWNLOAD_HF_ERROR",
            ("hugging face",),
            ("Root=1-503xyz", "503 Server Error"),
        ),
        (
            OSError(errno.ENOSPC, "No space left on device", "/var/cache/hf/model.bin"),
            "MODEL_DOWNLOAD_DISK_FULL",
            ("disk space",),
            ("/var/cache/hf/model.bin", "ENOSPC"),
        ),
        (
            PermissionError(errno.EACCES, "Permission denied", "/root/.cache/hf/model.bin"),
            "MODEL_DOWNLOAD_PERMISSION_DENIED",
            ("permission",),
            ("/root/.cache/hf/model.bin", "EACCES"),
        ),
        (
            RuntimeError(
                "Traceback internal /home/user/.cache/secret Request ID: Root=1-unexpected"
            ),
            "MODEL_DOWNLOAD_FAILED",
            ("unexpected error",),
            ("Traceback", "/home/user/.cache/secret", "Root=1-unexpected"),
        ),
    ],
)
async def test_failed_download_sanitizes_error_messages_across_sse_and_capabilities(
    tmp_path: Path,
    caplog: pytest.LogCaptureFixture,
    exc: Exception,
    expected_code: str,
    expected_fragments: tuple[str, ...],
    forbidden_fragments: tuple[str, ...],
) -> None:
    downloader = FakeModelDownloader(tmp_path, fail_first_exception=exc)
    app = _create_test_app(tmp_path, downloader)

    async with (
        app.router.lifespan_context(app),
        AsyncClient(transport=ASGITransport(app=app), base_url="http://testserver") as client,
        _open_sse_stream(app, f"{MODELS_BASE}/events") as stream,
    ):
        await stream.next_frame()

        with capture_logger_errors("infinitescribe.services.model_manager", caplog):
            res = await client.post(f"{MODELS_BASE}/tiny/download")
            assert res.status_code == 202

            failed_events = await _collect_until_status(stream, "failed")
        sse_message = failed_events[-1]["error_message"]
        sse_code = failed_events[-1]["error_code"]
        assert isinstance(sse_message, str)
        assert sse_code == expected_code
        for fragment in expected_fragments:
            assert fragment in sse_message.lower()
        for forbidden in forbidden_fragments:
            assert forbidden not in sse_message

        cap_res = await client.get(CAPABILITIES_PATH)
        assert cap_res.status_code == 200
        tiny_cap = next(m for m in cap_res.json()["models"] if m["name"] == "tiny")
        assert tiny_cap["download_status"] == "failed"
        assert tiny_cap["error_message"] == sse_message
        assert tiny_cap["error_code"] == expected_code

    assert_exception_logged(caplog, exc)


async def test_delete_model_and_guards_for_downloading_model(tmp_path: Path) -> None:
    # Seed an installed base model
    base_snapshot = tmp_path / "models--Systran--faster-whisper-base" / "snapshots" / "abc"
    base_snapshot.mkdir(parents=True)
    (base_snapshot / "model.bin").write_bytes(b"weights")

    gate = threading.Event()
    started = threading.Event()
    downloader = FakeModelDownloader(tmp_path, gate=gate, started=started)
    app = _create_test_app(tmp_path, downloader)

    async with (
        app.router.lifespan_context(app),
        AsyncClient(transport=ASGITransport(app=app), base_url="http://testserver") as client,
    ):
        # Start downloading small -> cannot delete small while downloading
        start_res = await client.post(f"{MODELS_BASE}/small/download")
        assert start_res.status_code == 202
        assert await asyncio.to_thread(started.wait, 2.0)

        blocked = await client.delete(f"{MODELS_BASE}/small")
        assert blocked.status_code == 409
        assert "downloading" in blocked.json()["detail"].lower()
        assert blocked.json()["error_code"] == "MODEL_DELETE_WHILE_DOWNLOADING"
        assert blocked.json()["error_params"] == {"model_name": "small"}

        # Deleting an unrelated installed model (base) succeeds
        deleted = await client.delete(f"{MODELS_BASE}/base")
        assert deleted.status_code == 204
        assert TranscriptionModel.BASE in downloader.deleted_models
        assert not base_snapshot.exists()

        gate.set()


@pytest.mark.database
async def test_delete_model_returns_409_when_in_use_by_transcription_worker(
    database_settings: Settings,
    db_engine: AsyncEngine,
    db_session: AsyncSession,
    tmp_path: Path,
) -> None:
    # Seed installed "base" model in cache dir
    cache_dir = tmp_path / "cache"
    snapshot = cache_dir / "models--Systran--faster-whisper-base" / "snapshots" / "abc"
    snapshot.mkdir(parents=True)
    (snapshot / "model.bin").write_bytes(b"weights")

    entered = threading.Event()
    release = threading.Event()

    class BlockingRunner:
        def transcribe(
            self,
            audio_path: Path,  # noqa: ARG002
            *,
            language: FileLanguage,  # noqa: ARG002
            model_name: TranscriptionModel,  # noqa: ARG002
            on_segment: Callable[[TranscribedSegment], None] | None = None,  # noqa: ARG002
            is_cancelled: Callable[[], bool] | None = None,  # noqa: ARG002
        ) -> list[TranscribedSegment]:
            entered.set()
            release.wait(timeout=5.0)
            return [
                TranscribedSegment(
                    position=0,
                    start_seconds=0.0,
                    end_seconds=1.0,
                    text="Done.",
                    words=[TranscribedWord(word="Done.", start=0.0, end=1.0)],
                )
            ]

    project = await _create_project(db_session, name="Worker Guard Project")
    app = _build_worker_app(
        database_settings,
        db_engine,
        storage_dir=tmp_path / "media",
        runner=BlockingRunner(),  # type: ignore[arg-type]
    )
    downloader = FakeModelDownloader(cache_dir)
    app.state.model_downloader = downloader
    app.state.model_download_manager._downloader = downloader

    async with (
        app.router.lifespan_context(app),
        AsyncClient(transport=ASGITransport(app=app), base_url="http://testserver") as client,
    ):
        upload = await client.post(
            f"/api/v1/projects/{project.id}/files",
            data={"language": "en", "model_name": "base"},
            files={"file": ("clip.mp3", b"audio-bytes", "audio/mpeg")},
        )
        assert upload.status_code == 201
        assert await asyncio.to_thread(entered.wait, 5.0)

        try:
            blocked = await client.delete(f"{MODELS_BASE}/base")
            assert blocked.status_code == 409
            assert "in use" in blocked.json()["detail"].lower()
            assert blocked.json()["error_code"] == "MODEL_IN_USE"
            assert blocked.json()["error_params"] == {"model_name": "base"}
            assert downloader.deleted_models == []
        finally:
            release.set()


def test_huggingface_model_downloader_delete_removes_hf_and_direct_dirs(tmp_path: Path) -> None:
    hf_dir = tmp_path / "models--Systran--faster-whisper-small" / "snapshots" / "rev1"
    hf_dir.mkdir(parents=True)
    (hf_dir / "model.bin").write_bytes(b"weights")

    direct_dir = tmp_path / "small"
    direct_dir.mkdir(parents=True)
    (direct_dir / "model.bin").write_bytes(b"weights")

    downloader = HuggingFaceModelDownloader(cache_dir=tmp_path)
    downloader.delete(TranscriptionModel.SMALL)

    assert not (tmp_path / "models--Systran--faster-whisper-small").exists()
    assert not direct_dir.exists()


def test_huggingface_model_downloader_uses_expected_repo_ids(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    captured_repos: list[str] = []

    def _fake_snapshot_download(*, repo_id: str, cache_dir: str, **_kwargs: object) -> str:
        captured_repos.append(repo_id)
        return cache_dir

    import huggingface_hub

    monkeypatch.setattr(huggingface_hub, "snapshot_download", _fake_snapshot_download)

    downloader = HuggingFaceModelDownloader(cache_dir=tmp_path)
    for model in TranscriptionModel:
        downloader.download(model)

    assert captured_repos == [
        "Systran/faster-whisper-tiny",
        "Systran/faster-whisper-base",
        "Systran/faster-whisper-small",
        "Systran/faster-whisper-medium",
        "Systran/faster-whisper-large-v3",
        "mobiuslabsgmbh/faster-whisper-large-v3-turbo",
    ]


def test_huggingface_model_downloader_delete_removes_large_v3_turbo_cache_dir(
    tmp_path: Path,
) -> None:
    hf_dir = tmp_path / "models--mobiuslabsgmbh--faster-whisper-large-v3-turbo" / "snapshots" / "r1"
    hf_dir.mkdir(parents=True)
    (hf_dir / "model.bin").write_bytes(b"weights")

    direct_dir = tmp_path / "faster-whisper-large-v3-turbo"
    direct_dir.mkdir(parents=True)
    (direct_dir / "model.bin").write_bytes(b"weights")

    downloader = HuggingFaceModelDownloader(cache_dir=tmp_path)
    downloader.delete(TranscriptionModel.LARGE_V3_TURBO)

    assert not (tmp_path / "models--mobiuslabsgmbh--faster-whisper-large-v3-turbo").exists()
    assert not direct_dir.exists()


async def test_close_subscribers_delivers_sentinel_without_blocking_on_active_download(
    tmp_path: Path,
) -> None:
    gate = threading.Event()
    started = threading.Event()
    downloader = FakeModelDownloader(tmp_path, gate=gate, started=started)
    manager = ModelDownloadManager(downloader=downloader)

    async with manager.subscribe() as queue:
        manager.start_download(TranscriptionModel.TINY)
        assert await asyncio.to_thread(started.wait, 2.0)

        # Drain the initial downloading event
        initial = await asyncio.wait_for(queue.get(), timeout=1.0)
        assert initial is not None
        assert initial.status.value == "downloading"

        # Closing subscribers immediately delivers None even while download is still blocked
        manager.close_subscribers()
        received_none = False
        while True:
            item = await asyncio.wait_for(queue.get(), timeout=1.0)
            if item is None:
                received_none = True
                break
        assert received_none is True

        # Subsequent subscriptions also receive None immediately
        async with manager.subscribe() as late_queue:
            assert await asyncio.wait_for(late_queue.get(), timeout=1.0) is None

    # Full close still cancels and cleans up the active download cleanly
    gate.set()
    await manager.close()
    assert manager.active_model is None
