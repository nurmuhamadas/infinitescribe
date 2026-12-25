import argparse
import importlib.metadata
import threading
import webbrowser
from collections.abc import Sequence
from pathlib import Path

import uvicorn

from infinitescribe.core.config import Settings, get_settings
from infinitescribe.main import create_app

BROWSER_OPEN_DELAY_SECONDS = 0.75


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

    timer: threading.Timer | None = None
    if not args.no_browser:
        url = _browser_url(args.host, args.port)
        timer = threading.Timer(BROWSER_OPEN_DELAY_SECONDS, webbrowser.open, args=(url,))
        timer.daemon = True
        timer.start()

    try:
        uvicorn.run(application, host=args.host, port=args.port)
    finally:
        if timer is not None:
            timer.cancel()


if __name__ == "__main__":
    main()
