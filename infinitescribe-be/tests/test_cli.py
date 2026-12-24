import threading
import webbrowser
from collections.abc import Callable
from pathlib import Path

import pytest
import uvicorn
from fastapi import FastAPI

from app import cli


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


def _clear_cli_env(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.delenv("INFINITESCRIBE_HOST", raising=False)
    monkeypatch.delenv("INFINITESCRIBE_PORT", raising=False)
    monkeypatch.delenv("INFINITESCRIBE_DATA_DIR", raising=False)


def test_parse_args_uses_defaults(monkeypatch: pytest.MonkeyPatch) -> None:
    _clear_cli_env(monkeypatch)

    args = cli.parse_args([])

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

    args = cli.parse_args([])

    assert args.host == "0.0.0.0"  # noqa: S104
    assert args.port == 9123
    assert args.data_dir == env_data_dir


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
        ]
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
    captured_app: list[FastAPI] = []
    captured_host: list[str] = []
    captured_port: list[int] = []
    timers: list[_FakeTimer] = []
    opened_urls: list[str] = []

    def fake_timer(
        interval: float,
        function: Callable[..., object],
        args: tuple[object, ...] = (),
    ) -> _FakeTimer:
        timer = _FakeTimer(interval, function, args)
        timers.append(timer)
        return timer

    def fake_run(app: FastAPI, *, host: str, port: int) -> None:
        captured_app.append(app)
        captured_host.append(host)
        captured_port.append(port)

    monkeypatch.setattr(threading, "Timer", fake_timer)
    monkeypatch.setattr(webbrowser, "open", opened_urls.append)
    monkeypatch.setattr(uvicorn, "run", fake_run)

    cli.main(["--host", "0.0.0.0", "--port", "8123", "--data-dir", str(data_dir)])  # noqa: S104

    assert captured_host == ["0.0.0.0"]  # noqa: S104
    assert captured_port == [8123]
    assert captured_app[0].state.settings.data_dir == data_dir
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
    captured_host: list[str] = []
    captured_port: list[int] = []

    def fake_timer(
        interval: float,
        function: Callable[..., object],
        args: tuple[object, ...] = (),
    ) -> _FakeTimer:
        timer = _FakeTimer(interval, function, args)
        timers.append(timer)
        return timer

    def fake_run(_app: FastAPI, *, host: str, port: int) -> None:
        captured_host.append(host)
        captured_port.append(port)

    monkeypatch.setattr(threading, "Timer", fake_timer)
    monkeypatch.setattr(uvicorn, "run", fake_run)

    cli.main(["--no-browser"])

    assert captured_host == ["127.0.0.1"]
    assert captured_port == [8000]
    assert timers == []
