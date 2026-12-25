from pathlib import Path

import pytest
from httpx import ASGITransport, AsyncClient

from infinitescribe.core.config import Settings
from infinitescribe.main import create_app


def _make_static_dir(base: Path) -> Path:
    static_dir = base / "static"
    assets_dir = static_dir / "assets"
    assets_dir.mkdir(parents=True)
    (static_dir / "index.html").write_text("<html><body>InfiniteScribe SPA</body></html>")
    (static_dir / "favicon.svg").write_text("<svg></svg>")
    (assets_dir / "app.js").write_text("console.log('ok');")
    return static_dir


async def test_api_only_mode_when_no_static_dir_exists(
    tmp_path: Path,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    monkeypatch.setattr("infinitescribe.main.BUNDLED_STATIC_DIR", tmp_path / "missing-bundled")
    settings = Settings(data_dir=tmp_path / "data")
    app = create_app(settings)
    transport = ASGITransport(app=app)

    async with AsyncClient(transport=transport, base_url="http://testserver") as client:
        root = await client.get("/")
        spa_route = await client.get("/projects/123")
        health = await client.get("/health")
        api = await client.get("/api/v1")

    assert root.status_code == 404
    assert spa_route.status_code == 404
    assert health.status_code == 200
    assert api.status_code == 200


async def test_serves_assets_root_files_and_spa_fallback(tmp_path: Path) -> None:
    static_dir = _make_static_dir(tmp_path)
    settings = Settings(data_dir=tmp_path / "data", static_dir=static_dir)
    app = create_app(settings)
    transport = ASGITransport(app=app)

    async with AsyncClient(transport=transport, base_url="http://testserver") as client:
        root = await client.get("/")
        asset = await client.get("/assets/app.js")
        missing_asset = await client.get("/assets/missing.js")
        favicon = await client.get("/favicon.svg")
        client_route = await client.get("/projects/abc/files/123")
        health = await client.get("/health")
        api_root = await client.get("/api/v1")
        api_unknown = await client.get("/api/v1/unknown")
        api_other = await client.get("/api/does-not-exist")

    assert root.status_code == 200
    assert "InfiniteScribe SPA" in root.text
    assert asset.status_code == 200
    assert "console.log('ok');" in asset.text
    assert missing_asset.status_code == 404
    assert favicon.status_code == 200
    assert "<svg></svg>" in favicon.text
    assert client_route.status_code == 200
    assert "InfiniteScribe SPA" in client_route.text
    assert health.status_code == 200
    assert api_root.status_code == 200
    assert api_unknown.status_code == 404
    assert api_other.status_code == 404


async def test_custom_api_prefix_unknown_route_returns_404_not_spa(tmp_path: Path) -> None:
    static_dir = _make_static_dir(tmp_path)
    settings = Settings(
        data_dir=tmp_path / "data",
        static_dir=static_dir,
        api_v1_prefix="/internal/api",
    )
    app = create_app(settings)
    transport = ASGITransport(app=app)

    async with AsyncClient(transport=transport, base_url="http://testserver") as client:
        mounted = await client.get("/internal/api")
        unknown_custom = await client.get("/internal/api/unknown")

    assert mounted.status_code == 200
    assert unknown_custom.status_code == 404


async def test_bundled_static_dir_is_used_when_env_override_is_unset(
    tmp_path: Path,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    bundled = _make_static_dir(tmp_path)
    monkeypatch.setattr("infinitescribe.main.BUNDLED_STATIC_DIR", bundled)
    settings = Settings(data_dir=tmp_path / "data")
    app = create_app(settings)
    transport = ASGITransport(app=app)

    async with AsyncClient(transport=transport, base_url="http://testserver") as client:
        root = await client.get("/")

    assert root.status_code == 200
    assert "InfiniteScribe SPA" in root.text


async def test_path_traversal_does_not_leak_files_outside_static_dir(tmp_path: Path) -> None:
    static_dir = _make_static_dir(tmp_path)
    secret = tmp_path / "secret.txt"
    secret.write_text("top-secret")
    settings = Settings(data_dir=tmp_path / "data", static_dir=static_dir)
    app = create_app(settings)
    transport = ASGITransport(app=app)

    async with AsyncClient(transport=transport, base_url="http://testserver") as client:
        response = await client.get("/%2e%2e/secret.txt")

    assert "top-secret" not in response.text
    assert response.status_code in {200, 404}


async def test_static_dir_without_index_html_stays_api_only(tmp_path: Path) -> None:
    empty_dir = tmp_path / "empty-static"
    empty_dir.mkdir()
    settings = Settings(data_dir=tmp_path / "data", static_dir=empty_dir)
    app = create_app(settings)
    transport = ASGITransport(app=app)

    async with AsyncClient(transport=transport, base_url="http://testserver") as client:
        root = await client.get("/")
        health = await client.get("/health")

    assert root.status_code == 404
    assert health.status_code == 200
