import asyncio
import json
from collections.abc import AsyncIterator, Callable, MutableMapping
from contextlib import asynccontextmanager
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any

import pytest
from fastapi import FastAPI
from httpx import ASGITransport, AsyncClient
from sqlalchemy.ext.asyncio import AsyncEngine, AsyncSession

from infinitescribe.core.config import Settings
from infinitescribe.schemas.file import FileLanguage
from infinitescribe.schemas.system import TranscriptionModel
from infinitescribe.services.transcription import TranscribedSegment, TranscribedWord
from tests.test_transcription_worker import (
    FakeTranscriptionRunner,
    _build_worker_app,
    _create_project,
)

pytestmark = pytest.mark.database

PROJECTS_PATH = "/api/v1/projects"


@dataclass
class SseFrame:
    event: str | None = None
    data: Any = None
    comment: str | None = None


@dataclass
class AsgiSseStream:
    status_code: int
    headers: dict[str, str]
    _chunks: asyncio.Queue[bytes | None]
    _buffer: str = field(default="", init=False)

    async def next_frame(self, *, timeout: float = 5.0) -> SseFrame:
        while True:
            if "\n\n" in self._buffer:
                raw_frame, self._buffer = self._buffer.split("\n\n", 1)
                return _parse_sse_frame(raw_frame)
            chunk = await asyncio.wait_for(self._chunks.get(), timeout=timeout)
            if chunk is None:
                msg = "SSE stream closed before next frame arrived"
                raise EOFError(msg)
            self._buffer += chunk.decode("utf-8").replace("\r\n", "\n")


def _parse_sse_frame(raw: str) -> SseFrame:
    event: str | None = None
    data_lines: list[str] = []
    comments: list[str] = []
    for line in raw.split("\n"):
        if line.startswith(":"):
            comments.append(line[1:].lstrip())
        elif line.startswith("event:"):
            event = line[len("event:") :].strip()
        elif line.startswith("data:"):
            data_lines.append(line[len("data:") :].lstrip())
    data: Any = None
    if data_lines:
        data = json.loads("\n".join(data_lines))
    return SseFrame(
        event=event,
        data=data,
        comment="\n".join(comments) if comments else None,
    )


@asynccontextmanager
async def _open_sse_stream(app: FastAPI, path: str) -> AsyncIterator[AsgiSseStream]:
    """Connect directly to the FastAPI ASGI app for incremental SSE streaming."""
    started = asyncio.Event()
    disconnect = asyncio.Event()
    status_code = 0
    headers: dict[str, str] = {}
    chunks: asyncio.Queue[bytes | None] = asyncio.Queue()
    request_sent = False

    scope = {
        "type": "http",
        "asgi": {"version": "3.0"},
        "http_version": "1.1",
        "method": "GET",
        "scheme": "http",
        "path": path,
        "raw_path": path.encode("utf-8"),
        "query_string": b"",
        "headers": [(b"accept", b"text/event-stream")],
        "client": ("127.0.0.1", 0),
        "server": ("testserver", 80),
    }

    async def receive() -> dict[str, Any]:
        nonlocal request_sent
        if not request_sent:
            request_sent = True
            return {"type": "http.request", "body": b"", "more_body": False}
        await disconnect.wait()
        return {"type": "http.disconnect"}

    async def send(message: MutableMapping[str, Any]) -> None:
        nonlocal status_code, headers
        msg_type = message["type"]
        if msg_type == "http.response.start":
            status_code = int(message["status"])
            headers = {
                k.decode("latin-1").lower(): v.decode("latin-1")
                for k, v in message.get("headers", [])
            }
            started.set()
        elif msg_type == "http.response.body":
            body = message.get("body", b"")
            if body:
                await chunks.put(body)
            if not message.get("more_body", False):
                await chunks.put(None)

    task = asyncio.create_task(app(scope, receive, send))
    try:
        await asyncio.wait_for(started.wait(), timeout=5.0)
        yield AsgiSseStream(status_code=status_code, headers=headers, _chunks=chunks)
    finally:
        disconnect.set()
        await asyncio.wait_for(task, timeout=5.0)


async def _collect_events_until_status(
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
        assert frame.event == "file_status"
        assert isinstance(frame.data, dict)
        events.append(frame.data)
        if frame.data["status"] == target_status:
            return events


async def test_sse_events_endpoint_returns_404_for_missing_project_and_streams_for_existing_project(
    database_settings: Settings,
    db_engine: AsyncEngine,
    db_session: AsyncSession,
    tmp_path: Path,
) -> None:
    project = await _create_project(db_session)
    app = _build_worker_app(
        database_settings,
        db_engine,
        storage_dir=tmp_path / "media",
        runner=FakeTranscriptionRunner(),
    )

    async with (
        app.router.lifespan_context(app),
        AsyncClient(transport=ASGITransport(app=app), base_url="http://testserver") as client,
    ):
        missing = await client.get(
            f"{PROJECTS_PATH}/00000000-0000-0000-0000-000000000000/files/events"
        )
        assert missing.status_code == 404

        async with _open_sse_stream(app, f"{PROJECTS_PATH}/{project.id}/files/events") as stream:
            assert stream.status_code == 200
            assert stream.headers["content-type"].startswith("text/event-stream")
            initial = await stream.next_frame()
            assert initial.comment == "connected"


async def test_sse_streams_status_and_progress_transitions_scoped_to_project(
    database_settings: Settings,
    db_engine: AsyncEngine,
    db_session: AsyncSession,
    tmp_path: Path,
) -> None:
    project = await _create_project(db_session, name="Target Project")
    other_project = await _create_project(db_session, name="Other Project")

    segments = [
        TranscribedSegment(
            position=0,
            start_seconds=0.0,
            end_seconds=4.0,
            text="First part.",
            words=[TranscribedWord(word="First", start=0.0, end=4.0)],
        ),
        TranscribedSegment(
            position=1,
            start_seconds=4.0,
            end_seconds=10.0,
            text="Second part.",
            words=[TranscribedWord(word="Second", start=4.0, end=10.0)],
        ),
    ]
    app = _build_worker_app(
        database_settings,
        db_engine,
        storage_dir=tmp_path / "media",
        runner=FakeTranscriptionRunner(segments=segments),
        duration_seconds=10.0,
    )

    async with (
        app.router.lifespan_context(app),
        AsyncClient(transport=ASGITransport(app=app), base_url="http://testserver") as client,
        _open_sse_stream(app, f"{PROJECTS_PATH}/{project.id}/files/events") as stream,
    ):
        initial = await stream.next_frame()
        assert initial.comment == "connected"

        # Upload into another project first; its events must not appear on target project's stream
        other_upload = await client.post(
            f"{PROJECTS_PATH}/{other_project.id}/files",
            data={"language": "en", "model_name": "base"},
            files={"file": ("other.mp3", b"other-audio", "audio/mpeg")},
        )
        assert other_upload.status_code == 201

        upload = await client.post(
            f"{PROJECTS_PATH}/{project.id}/files",
            data={"language": "en", "model_name": "base"},
            files={"file": ("clip.mp3", b"audio-bytes", "audio/mpeg")},
        )
        assert upload.status_code == 201
        file_id = upload.json()["id"]

        received = await _collect_events_until_status(stream, "completed")

        assert all(item["project_id"] == str(project.id) for item in received)
        assert all(item["file_id"] == file_id for item in received)

        transitions = [(item["status"], item["progress_percent"]) for item in received]
        assert transitions[0] == ("queued", 0)
        assert ("processing", 0) in transitions
        assert ("processing", 40) in transitions
        assert transitions[-1] == ("completed", 100)
        assert received[-1]["error_message"] is None
        assert received[-1]["error_code"] is None
        assert received[-1]["error_params"] is None


async def test_sse_streams_failed_with_error_message_and_retry_recovery(
    database_settings: Settings,
    db_engine: AsyncEngine,
    db_session: AsyncSession,
    tmp_path: Path,
) -> None:
    project = await _create_project(db_session, name="Retry Project")
    attempts = 0

    class FailOnceRunner:
        def transcribe(
            self,
            audio_path: Path,  # noqa: ARG002
            *,
            language: FileLanguage,  # noqa: ARG002
            model_name: TranscriptionModel,  # noqa: ARG002
            on_segment: Callable[[TranscribedSegment], None] | None = None,
            is_cancelled: Callable[[], bool] | None = None,  # noqa: ARG002
        ) -> list[TranscribedSegment]:
            nonlocal attempts
            attempts += 1
            if attempts == 1:
                msg = "Corrupted audio stream"
                raise RuntimeError(msg)
            segment = TranscribedSegment(
                position=0,
                start_seconds=0.0,
                end_seconds=10.0,
                text="Recovered transcript.",
                words=[TranscribedWord(word="Recovered", start=0.0, end=10.0)],
            )
            if on_segment is not None:
                on_segment(segment)
            return [segment]

    app = _build_worker_app(
        database_settings,
        db_engine,
        storage_dir=tmp_path / "media",
        runner=FailOnceRunner(),  # type: ignore[arg-type]
        duration_seconds=10.0,
    )

    async with (
        app.router.lifespan_context(app),
        AsyncClient(transport=ASGITransport(app=app), base_url="http://testserver") as client,
        _open_sse_stream(app, f"{PROJECTS_PATH}/{project.id}/files/events") as stream,
    ):
        initial = await stream.next_frame()
        assert initial.comment == "connected"

        upload = await client.post(
            f"{PROJECTS_PATH}/{project.id}/files",
            data={"language": "en", "model_name": "base"},
            files={"file": ("flaky.mp3", b"audio-bytes", "audio/mpeg")},
        )
        assert upload.status_code == 201
        file_id = upload.json()["id"]

        failed_events = await _collect_events_until_status(stream, "failed")

        assert failed_events[-1]["file_id"] == file_id
        assert failed_events[-1]["status"] == "failed"
        assert failed_events[-1]["error_code"] == "TRANSCRIPTION_INVALID_MEDIA"
        error_message = failed_events[-1]["error_message"]
        assert isinstance(error_message, str)
        assert "corrupted" in error_message.lower()
        assert error_message != "Corrupted audio stream"

        retry = await client.post(f"{PROJECTS_PATH}/{project.id}/files/{file_id}/retry")
        assert retry.status_code == 200

        retry_events = await _collect_events_until_status(stream, "completed")

        assert retry_events[0]["status"] == "queued"
        assert retry_events[0]["progress_percent"] == 0
        assert retry_events[0]["error_message"] is None
        assert retry_events[0]["error_code"] is None
        assert retry_events[-1]["status"] == "completed"
        assert retry_events[-1]["progress_percent"] == 100
        assert retry_events[-1]["error_message"] is None
        assert retry_events[-1]["error_code"] is None
