from httpx import AsyncClient, Response

from tests.support import CONFIGURED_ORIGIN, DEFAULT_ORIGIN


async def preflight(client: AsyncClient, origin: str) -> Response:
    return await client.options(
        "/health",
        headers={
            "Origin": origin,
            "Access-Control-Request-Method": "GET",
        },
    )


async def test_cors_preflight_allows_configured_origin(client: AsyncClient) -> None:
    response = await preflight(client, CONFIGURED_ORIGIN)

    assert response.status_code == 200
    assert response.headers["access-control-allow-origin"] == CONFIGURED_ORIGIN


async def test_cors_preflight_rejects_default_origin_when_not_configured(
    client: AsyncClient,
) -> None:
    response = await preflight(client, DEFAULT_ORIGIN)

    assert response.status_code == 400
    assert "access-control-allow-origin" not in response.headers
