import warnings
from pathlib import Path
from typing import Any

from hatchling.builders.hooks.plugin.interface import BuildHookInterface
from hatchling.metadata.plugin.interface import MetadataHookInterface


class RootFilesMetadataHook(MetadataHookInterface):
    """Populate distribution README from the repository root README.md."""

    PLUGIN_NAME = "root-files"

    def update(self, metadata: dict[str, Any]) -> None:
        root = Path(self.root)
        repo_readme = root.parent / "README.md"
        staged_readme = root / "PYPI_README.md"
        if repo_readme.is_file():
            text = repo_readme.read_text(encoding="utf-8")
        elif staged_readme.is_file():
            text = staged_readme.read_text(encoding="utf-8")
        else:
            msg = f"Distribution README not found at {repo_readme} or {staged_readme}."
            raise FileNotFoundError(msg)
        metadata["readme"] = {"content-type": "text/markdown", "text": text}


class FrontendBuildHook(BuildHookInterface):
    """Bundle built frontend SPA assets and repository root LICENSE/README."""

    PLUGIN_NAME = "frontend-static"

    def initialize(self, version: str, build_data: dict[str, Any]) -> None:
        if version == "editable":
            return

        root = Path(self.root)

        if self.target_name == "sdist":
            repo_readme = root.parent / "README.md"
            if repo_readme.is_file():
                build_data["force_include"][str(repo_readme)] = "PYPI_README.md"
            repo_license = root.parent / "LICENSE"
            if repo_license.is_file():
                build_data["force_include"][str(repo_license)] = "LICENSE"
        elif self.target_name == "wheel":
            local_license = root / "LICENSE"
            repo_license = root.parent / "LICENSE"
            if not local_license.is_file() and repo_license.is_file():
                dist_name = self.metadata.name.replace("-", "_")
                dist_ver = self.metadata.version
                target = f"{dist_name}-{dist_ver}.dist-info/licenses/LICENSE"
                build_data["force_include"][str(repo_license)] = target

        bundled_static = root / "infinitescribe" / "static"
        if bundled_static.is_dir() and (bundled_static / "index.html").is_file():
            return
        frontend_dist = root.parent / "infinitescribe-fe" / "dist"
        if frontend_dist.is_dir() and (frontend_dist / "index.html").is_file():
            build_data["force_include"][str(frontend_dist)] = "infinitescribe/static"
            return
        warnings.warn(
            f"Frontend build not found at {frontend_dist} or {bundled_static}; "
            "distribution will be API-only.",
            stacklevel=2,
        )
