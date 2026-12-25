import importlib.metadata
import threading
import webbrowser
from collections.abc import Callable
from pathlib import Path

import pytest
import uvicorn
from fastapi import FastAPI

from infinitescribe import cli
from infinitescribe.core.config import Settings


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
    captured_app: list[FastAPI] = []

    def fake_run(app: FastAPI, *, host: str, port: int) -> None:
        captured_app.append(app)
        assert host == "0.0.0.0"  # noqa: S104
        assert port == 9123

    monkeypatch.setattr(uvicorn, "run", fake_run)

    cli.main(["--no-browser"])

    assert captured_app[0].state.settings.data_dir == env_data_dir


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
    captured_app: list[FastAPI] = []
    captured_host: list[str] = []
    captured_port: list[int] = []
    timers: list[_FakeTimer] = []
    opened_urls: list[str] = []

    def fake_run(app: FastAPI, *, host: str, port: int) -> None:
        captured_app.append(app)
        captured_host.append(host)
        captured_port.append(port)

    monkeypatch.setattr(threading, "Timer", _make_timer_factory(timers))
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

    def fake_run(_app: FastAPI, *, host: str, port: int) -> None:
        captured_host.append(host)
        captured_port.append(port)

    monkeypatch.setattr(threading, "Timer", _make_timer_factory(timers))
    monkeypatch.setattr(uvicorn, "run", fake_run)

    cli.main(["--no-browser"])

    assert captured_host == ["127.0.0.1"]
    assert captured_port == [8000]
    assert timers == []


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
