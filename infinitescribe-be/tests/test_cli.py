import asyncio
import importlib.metadata
import logging
import socket
import threading
import webbrowser
from collections.abc import Callable
from pathlib import Path
from unittest.mock import AsyncMock
from uuid import uuid4

import httpx
import pytest
import uvicorn
from fastapi import FastAPI

from infinitescribe import cli
from infinitescribe.core.config import Settings
from infinitescribe.main import create_app


class _FakeTimer:
    def __init__(
        self,
        interval: float,
        function: Callable[..., object],
        args: tuple[object, ...] = (),
    ) -> None:
        self.interval = interval
        self.function = function
        self.args = args
        self.daemon = False
        self.started = False
        self.cancelled = False

    def start(self) -> None:
        self.started = True

    def cancel(self) -> None:
        self.cancelled = True


def _make_timer_factory(
    timers: list[_FakeTimer],
) -> Callable[[float, Callable[..., object], tuple[object, ...]], _FakeTimer]:
    def factory(
        interval: float,
        function: Callable[..., object],
        args: tuple[object, ...] = (),
    ) -> _FakeTimer:
        timer = _FakeTimer(interval, function, args)
        timers.append(timer)
        return timer

    return factory


def _clear_cli_env(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.delenv("INFINITESCRIBE_HOST", raising=False)
    monkeypatch.delenv("INFINITESCRIBE_PORT", raising=False)
    monkeypatch.delenv("INFINITESCRIBE_DATA_DIR", raising=False)


def test_parse_args_uses_defaults(monkeypatch: pytest.MonkeyPatch) -> None:
    _clear_cli_env(monkeypatch)

    args = cli.parse_args([], settings=Settings(_env_file=None))

    assert args.host == "127.0.0.1"
    assert args.port == 8000
    assert args.no_browser is False
    assert args.data_dir is None


def test_parse_args_respects_env_overrides(
    tmp_path: Path,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    env_data_dir = tmp_path / "env-data"
    monkeypatch.setenv("INFINITESCRIBE_HOST", "0.0.0.0")  # noqa: S104
    monkeypatch.setenv("INFINITESCRIBE_PORT", "9123")
    monkeypatch.setenv("INFINITESCRIBE_DATA_DIR", str(env_data_dir))
    captured_servers: list[uvicorn.Server] = []

    def fake_run(self: uvicorn.Server) -> None:
        captured_servers.append(self)

    monkeypatch.setattr(uvicorn.Server, "run", fake_run)

    cli.main(["--no-browser"])

    assert len(captured_servers) == 1
    server = captured_servers[0]
    assert server.config.host == "0.0.0.0"  # noqa: S104
    assert server.config.port == 9123
    assert isinstance(server.config.app, FastAPI)
    assert server.config.app.state.settings.data_dir == env_data_dir


def test_cli_flags_override_env_vars(
    tmp_path: Path,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    monkeypatch.setenv("INFINITESCRIBE_HOST", "0.0.0.0")  # noqa: S104
    monkeypatch.setenv("INFINITESCRIBE_PORT", "9123")
    monkeypatch.setenv("INFINITESCRIBE_DATA_DIR", str(tmp_path / "env-data"))
    flag_data_dir = tmp_path / "flag-data"

    args = cli.parse_args(
        [
            "--host",
            "127.0.0.2",
            "--port",
            "7777",
            "--no-browser",
            "--data-dir",
            str(flag_data_dir),
        ],
        settings=Settings(_env_file=None),
    )

    assert args.host == "127.0.0.2"
    assert args.port == 7777
    assert args.no_browser is True
    assert args.data_dir == flag_data_dir


def test_main_starts_uvicorn_with_data_dir_and_opens_browser(
    tmp_path: Path,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    _clear_cli_env(monkeypatch)
    data_dir = tmp_path / "custom-data"
    captured_servers: list[uvicorn.Server] = []
    timers: list[_FakeTimer] = []
    opened_urls: list[str] = []

    def fake_run(self: uvicorn.Server) -> None:
        captured_servers.append(self)

    monkeypatch.setattr(threading, "Timer", _make_timer_factory(timers))
    monkeypatch.setattr(webbrowser, "open", opened_urls.append)
    monkeypatch.setattr(uvicorn.Server, "run", fake_run)

    cli.main(["--host", "0.0.0.0", "--port", "8123", "--data-dir", str(data_dir)])  # noqa: S104

    assert len(captured_servers) == 1
    server = captured_servers[0]
    assert server.config.host == "0.0.0.0"  # noqa: S104
    assert server.config.port == 8123
    assert isinstance(server.config.app, FastAPI)
    assert server.config.app.state.settings.data_dir == data_dir
    assert len(timers) == 1
    assert timers[0].started is True
    assert timers[0].daemon is True
    assert timers[0].cancelled is True
    timers[0].function(*timers[0].args)
    assert opened_urls == ["http://127.0.0.1:8123"]


def test_main_no_browser_skips_opening_browser(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    _clear_cli_env(monkeypatch)
    timers: list[_FakeTimer] = []
    captured_servers: list[uvicorn.Server] = []

    def fake_run(self: uvicorn.Server) -> None:
        captured_servers.append(self)

    monkeypatch.setattr(threading, "Timer", _make_timer_factory(timers))
    monkeypatch.setattr(uvicorn.Server, "run", fake_run)

    cli.main(["--no-browser"])

    assert len(captured_servers) == 1
    assert captured_servers[0].config.host == "127.0.0.1"
    assert captured_servers[0].config.port == 8000
    assert timers == []


def test_main_configures_bounded_graceful_shutdown_timeout(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    _clear_cli_env(monkeypatch)
    captured_servers: list[uvicorn.Server] = []

    def fake_run(self: uvicorn.Server) -> None:
        captured_servers.append(self)

    monkeypatch.setattr(uvicorn.Server, "run", fake_run)

    cli.main(["--no-browser"])

    assert len(captured_servers) == 1
    timeout = captured_servers[0].config.timeout_graceful_shutdown
    assert timeout is not None
    assert timeout > 0
    assert timeout == cli.GRACEFUL_SHUTDOWN_TIMEOUT_SECONDS


async def test_server_shutdown_closes_sse_subscribers_before_waiting_on_tasks(
    tmp_path: Path,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    application = create_app(Settings(_env_file=None, data_dir=tmp_path))
    server = cli.create_server(application, host="127.0.0.1", port=8000)
    server.servers = []
    server.lifespan = AsyncMock()

    async with (
        application.state.file_event_broker.subscribe(uuid4()) as file_queue,
        application.state.model_download_manager.subscribe() as model_queue,
    ):
        sentinels_before_wait: dict[str, object] = {}

        async def spy_wait_tasks_to_complete() -> None:
            sentinels_before_wait["file"] = file_queue.get_nowait()
            sentinels_before_wait["model"] = model_queue.get_nowait()

        monkeypatch.setattr(server, "_wait_tasks_to_complete", spy_wait_tasks_to_complete)

        await server.shutdown()

    assert sentinels_before_wait == {"file": None, "model": None}
    server.lifespan.shutdown.assert_awaited_once()


async def test_server_ctrl_c_shutdown_closes_live_sse_streams_without_cancelled_errors(
    tmp_path: Path,
    caplog: pytest.LogCaptureFixture,
) -> None:
    application = create_app(Settings(_env_file=None, data_dir=tmp_path))
    sock = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
    sock.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
    sock.bind(("127.0.0.1", 0))
    sock.listen(16)
    port = sock.getsockname()[1]

    server = cli.create_server(application, host="127.0.0.1", port=port)

    caplog.set_level(logging.ERROR, logger="uvicorn.error")
    serve_task = asyncio.create_task(server.serve(sockets=[sock]))

    try:
        for _ in range(100):
            if server.started:
                break
            await asyncio.sleep(0.05)
        assert server.started is True

        base_url = f"http://127.0.0.1:{port}"
        async with httpx.AsyncClient(base_url=base_url, timeout=5.0) as client:
            project_resp = await client.post(
                "/api/v1/projects",
                json={"name": "Shutdown Test Project"},
            )
            assert project_resp.status_code == 201
            project_id = project_resp.json()["id"]

            async with (
                client.stream("GET", f"/api/v1/projects/{project_id}/files/events") as file_stream,
                client.stream("GET", "/api/v1/system/models/events") as model_stream,
            ):
                assert file_stream.status_code == 200
                assert model_stream.status_code == 200

                file_lines = file_stream.aiter_lines()
                model_lines = model_stream.aiter_lines()
                assert await asyncio.wait_for(anext(file_lines), timeout=2.0) == ": connected"
                assert await asyncio.wait_for(anext(model_lines), timeout=2.0) == ": connected"

                # Simulate Ctrl+C (Uvicorn handle_exit sets should_exit = True)
                server.should_exit = True

                # Both SSE streams should end cleanly on their own
                remaining_file = [line async for line in file_lines]
                remaining_model = [line async for line in model_lines]
                assert remaining_file == [""] or remaining_file == []
                assert remaining_model == [""] or remaining_model == []

        await asyncio.wait_for(serve_task, timeout=5.0)
    finally:
        if not serve_task.done():
            server.should_exit = True
            server.force_exit = True
            await asyncio.wait_for(serve_task, timeout=5.0)
        sock.close()

    uvicorn_errors = [
        record.getMessage()
        for record in caplog.records
        if record.name == "uvicorn.error" and record.levelno >= logging.ERROR
    ]
    assert uvicorn_errors == []


def test_main_version_prints_installed_package_version_and_exits_zero(
    monkeypatch: pytest.MonkeyPatch,
    capsys: pytest.CaptureFixture[str],
) -> None:
    _clear_cli_env(monkeypatch)
    monkeypatch.setattr(
        importlib.metadata,
        "version",
        lambda package_name: "9.8.7" if package_name == "infinitescribe" else "",
    )

    with pytest.raises(SystemExit) as exc_info:
        cli.main(["--version"])

    assert exc_info.value.code == 0
    captured = capsys.readouterr()
    assert captured.out.strip() == "infinitescribe 9.8.7"
