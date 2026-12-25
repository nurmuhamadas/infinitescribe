import warnings
from pathlib import Path
from typing import Any

from hatchling.builders.hooks.plugin.interface import BuildHookInterface
from hatchling.metadata.plugin.interface import MetadataHookInterface

STAGED_README = "PYPI_README.md"
_PYPI_CUTOFF_MARKER = "\n## Advanced Configuration\n"
_PYPI_FOOTER = """
## Configuration & Documentation

For advanced configuration (environment variables, custom data/model directories,
Docker, and CUDA GPU setup), see the
[documentation](https://infinitescribe.nurmuhamadas.dev/docs/).

For development setup, contributing guidelines, security reporting, and source
code, visit the
[GitHub repository](https://github.com/nurmuhamadas/infinitescribe).

## License

Licensed under the
[GNU Affero General Public License v3.0](https://github.com/nurmuhamadas/infinitescribe/blob/main/LICENSE)
(`AGPL-3.0-only`).
"""


def _build_pypi_readme(raw_readme: str) -> str:
    """Return the user-facing PyPI README derived from the repository root README."""
    if _PYPI_CUTOFF_MARKER not in raw_readme:
        return raw_readme
    prefix = raw_readme.split(_PYPI_CUTOFF_MARKER, 1)[0].rstrip()
    return f"{prefix}\n{_PYPI_FOOTER}"


class RootReadmeMetadataHook(MetadataHookInterface):
    """Populate distribution README from the repository root README.md."""

    PLUGIN_NAME = "root-readme"

    def update(self, metadata: dict[str, Any]) -> None:
        root = Path(self.root)
        repo_readme = root.parent / "README.md"
        staged_readme = root / STAGED_README
        if repo_readme.is_file():
            text = repo_readme.read_text(encoding="utf-8")
        elif staged_readme.is_file():
            text = staged_readme.read_text(encoding="utf-8")
        else:
            msg = f"Distribution README not found at {repo_readme} or {staged_readme}."
            raise FileNotFoundError(msg)
        metadata["readme"] = {
            "content-type": "text/markdown",
            "text": _build_pypi_readme(text),
        }


class PackageBuildHook(BuildHookInterface):
    """Bundle built frontend SPA assets and repository root LICENSE/README."""

    PLUGIN_NAME = "package-bundle"

    def initialize(self, version: str, build_data: dict[str, Any]) -> None:
        if version == "editable":
            return

        root = Path(self.root)
        repo_license = root.parent / "LICENSE"

        if self.target_name == "sdist":
            repo_readme = root.parent / "README.md"
            if repo_readme.is_file():
                build_data["force_include"][str(repo_readme)] = STAGED_README
            if repo_license.is_file():
                build_data["force_include"][str(repo_license)] = "LICENSE"
        elif self.target_name == "wheel":
            local_license = root / "LICENSE"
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
