from httpx import ASGITransport, AsyncClient

from infinitescribe.core.config import Settings
from infinitescribe.main import create_app


async def test_unknown_path_returns_404(client: AsyncClient) -> None:
    response = await client.get("/does-not-exist")

    assert response.status_code == 404


async def test_versioned_router_exposes_no_domain_endpoints(client: AsyncClient) -> None:
    response = await client.get("/api/v1/unknown")

    assert response.status_code == 404


async def test_versioned_router_is_mounted(client: AsyncClient) -> None:
    response = await client.get("/api/v1")

    assert response.status_code == 200
    assert response.json() == {"version": "v1"}


async def test_versioned_router_follows_configured_prefix() -> None:
    settings = Settings(api_v1_prefix="/internal/api")
    app = create_app(settings)
    transport = ASGITransport(app=app)

    async with AsyncClient(transport=transport, base_url="http://testserver") as client:
        mounted = await client.get("/internal/api")
        default = await client.get("/api/v1")

    assert mounted.status_code == 200
    assert default.status_code == 404
