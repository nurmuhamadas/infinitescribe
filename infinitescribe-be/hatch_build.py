from pathlib import Path
from typing import Any

from hatchling.builders.hooks.plugin.interface import BuildHookInterface


class FrontendBuildHook(BuildHookInterface):
    """Bundle built frontend SPA assets into app/static when available."""

    PLUGIN_NAME = "frontend-static"

    def initialize(self, version: str, build_data: dict[str, Any]) -> None:
        if version != "standard":
            return
        frontend_dist = Path(self.root).parent / "infinitescribe-fe" / "dist"
        if frontend_dist.is_dir() and (frontend_dist / "index.html").is_file():
            build_data["force_include"][str(frontend_dist)] = "app/static"
