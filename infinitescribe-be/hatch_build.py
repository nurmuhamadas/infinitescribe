import warnings
from pathlib import Path
from typing import Any

from hatchling.builders.hooks.plugin.interface import BuildHookInterface


class FrontendBuildHook(BuildHookInterface):
    """Bundle built frontend SPA assets into infinitescribe/static when available."""

    PLUGIN_NAME = "frontend-static"

    def initialize(self, version: str, build_data: dict[str, Any]) -> None:
        if version == "editable":
            return
        bundled_static = Path(self.root) / "infinitescribe" / "static"
        if bundled_static.is_dir() and (bundled_static / "index.html").is_file():
            return
        frontend_dist = Path(self.root).parent / "infinitescribe-fe" / "dist"
        if frontend_dist.is_dir() and (frontend_dist / "index.html").is_file():
            build_data["force_include"][str(frontend_dist)] = "infinitescribe/static"
            return
        warnings.warn(
            f"Frontend build not found at {frontend_dist} or {bundled_static}; "
            "distribution will be API-only.",
            stacklevel=2,
        )
