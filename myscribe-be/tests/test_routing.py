from httpx import AsyncClient


async def test_unknown_path_returns_404(client: AsyncClient) -> None:
    response = await client.get("/does-not-exist")

    assert response.status_code == 404


async def test_versioned_router_exposes_no_domain_endpoints(client: AsyncClient) -> None:
    response = await client.get("/api/v1/unknown")

    assert response.status_code == 404
