import argparse
import importlib.metadata
import socket
import threading
import webbrowser
from collections.abc import Callable, Sequence
from pathlib import Path

import uvicorn
from fastapi import FastAPI

from infinitescribe.core.config import Settings, get_settings
from infinitescribe.main import create_app

BROWSER_OPEN_DELAY_SECONDS = 0.75
GRACEFUL_SHUTDOWN_TIMEOUT_SECONDS = 5


def _close_sse_streams(application: FastAPI) -> None:
    """Signal active File and Transcription Model SSE subscribers to close."""
    broker = getattr(application.state, "file_event_broker", None)
    if broker is not None:
        broker.close()
    download_manager = getattr(application.state, "model_download_manager", None)
    if download_manager is not None:
        download_manager.close_subscribers()


class GracefulSSEServer(uvicorn.Server):
    """Uvicorn server that closes active SSE streams before waiting on HTTP tasks."""

    def __init__(
        self,
        config: uvicorn.Config,
        *,
        on_shutdown: Callable[[], None] | None = None,
    ) -> None:
        super().__init__(config=config)
        self._on_shutdown = on_shutdown

    async def shutdown(self, sockets: list[socket.socket] | None = None) -> None:
        if self._on_shutdown is not None:
            self._on_shutdown()
        await super().shutdown(sockets=sockets)


def create_server(
    application: FastAPI,
    *,
    host: str,
    port: int,
    timeout_graceful_shutdown: int = GRACEFUL_SHUTDOWN_TIMEOUT_SECONDS,
) -> GracefulSSEServer:
    """Create a Uvicorn server configured for clean SSE shutdown."""
    config = uvicorn.Config(
        application,
        host=host,
        port=port,
        timeout_graceful_shutdown=timeout_graceful_shutdown,
    )
    return GracefulSSEServer(
        config=config,
        on_shutdown=lambda: _close_sse_streams(application),
    )


def parse_args(
    argv: Sequence[str] | None = None,
    *,
    settings: Settings | None = None,
) -> argparse.Namespace:
    """Parse CLI arguments with Settings (INFINITESCRIBE_* / .env) defaults."""
    resolved = settings or get_settings()

    parser = argparse.ArgumentParser(
        prog="infinitescribe",
        description="Run the InfiniteScribe server and open the web interface.",
    )
    parser.add_argument(
        "--version",
        action="version",
        version=f"%(prog)s {importlib.metadata.version('infinitescribe')}",
    )
    parser.add_argument(
        "--host",
        default=resolved.host,
        help="Host interface to bind (default: %(default)s, env: INFINITESCRIBE_HOST).",
    )
    parser.add_argument(
        "--port",
        type=int,
        default=resolved.port,
        help="Port to listen on (default: %(default)s, env: INFINITESCRIBE_PORT).",
    )
    parser.add_argument(
        "--no-browser",
        action="store_true",
        help="Do not automatically open the browser on startup.",
    )
    parser.add_argument(
        "--data-dir",
        type=Path,
        default=None,
        help="Directory for SQLite database and uploaded files (env: INFINITESCRIBE_DATA_DIR).",
    )
    return parser.parse_args(argv)


def _browser_url(host: str, port: int) -> str:
    browser_host = "127.0.0.1" if host in {"0.0.0.0", "::"} else host  # noqa: S104
    return f"http://{browser_host}:{port}"


def main(argv: Sequence[str] | None = None) -> None:
    """Launch the InfiniteScribe ASGI server."""
    base_settings = Settings()
    args = parse_args(argv, settings=base_settings)

    settings = Settings(data_dir=args.data_dir) if args.data_dir is not None else base_settings
    application = create_app(settings)

    server = create_server(application, host=args.host, port=args.port)

    timer: threading.Timer | None = None
    if not args.no_browser:
        url = _browser_url(args.host, args.port)
        timer = threading.Timer(BROWSER_OPEN_DELAY_SECONDS, webbrowser.open, args=(url,))
        timer.daemon = True
        timer.start()

    try:
        server.run()
    except KeyboardInterrupt:
        pass
    finally:
        if timer is not None:
            timer.cancel()


if __name__ == "__main__":
    main()
