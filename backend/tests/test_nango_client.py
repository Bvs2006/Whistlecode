import asyncio
import pytest
import httpx
from app.integrations.nango.client import (
    NangoClient,
    NangoError,
    NangoAuthError,
    NangoProxyError,
)
from app.integrations.nango.models import NangoConnection, NangoSessionResponse


def test_nango_config_precedence(monkeypatch):
    monkeypatch.delenv("NANGO_SECRET_KEY", raising=False)
    client_empty = NangoClient()
    assert client_empty.is_configured() is False

    monkeypatch.setenv("NANGO_SECRET_KEY", "test_key_env")
    client_env = NangoClient()
    assert client_env.is_configured() is True
    assert client_env.secret_key == "test_key_env"
    assert client_env.host == "https://api.nango.dev"


def test_nango_create_connect_session_success():
    captured_requests = []

    def handler(request: httpx.Request) -> httpx.Response:
        captured_requests.append(request)
        return httpx.Response(
            200,
            json={
                "data": {
                    "token": "sess_tok_abc123",
                    "expires_at": "2026-12-31T23:59:59Z",
                }
            },
        )

    async def _run():
        transport = httpx.MockTransport(handler)
        async with httpx.AsyncClient(transport=transport) as mock_http:
            client = NangoClient(secret_key="secret_123", client=mock_http)
            session = await client.create_connect_session(
                connection_id="user_whistle_1",
                provider_config_key="trello",
            )

            assert isinstance(session, NangoSessionResponse)
            assert session.token == "sess_tok_abc123"
            assert session.connection_id == "user_whistle_1"
            assert session.provider_config_key == "trello"
            assert session.connect_url == "https://connect.nango.dev/?session_token=sess_tok_abc123"

            assert len(captured_requests) == 1
            req = captured_requests[0]
            assert req.headers["Authorization"] == "Bearer secret_123"
            assert b"user_whistle_1" in req.content

    asyncio.run(_run())


def test_nango_create_session_auth_error():
    def handler(request: httpx.Request) -> httpx.Response:
        return httpx.Response(401, text="Unauthorized")

    async def _run():
        transport = httpx.MockTransport(handler)
        async with httpx.AsyncClient(transport=transport) as mock_http:
            client = NangoClient(secret_key="bad_secret", client=mock_http)
            with pytest.raises(NangoAuthError):
                await client.create_connect_session("u1", "trello")

    asyncio.run(_run())


def test_nango_get_connection():
    def handler(request: httpx.Request) -> httpx.Response:
        return httpx.Response(
            200,
            json={
                "data": {
                    "connection_id": "u1",
                    "provider_config_key": "google-sheet",
                    "created_at": "2026-11-20T10:00:00Z",
                    "updated_at": "2026-11-20T10:00:00Z",
                    "metadata": {"email": "user@example.com"},
                }
            },
        )

    async def _run():
        transport = httpx.MockTransport(handler)
        async with httpx.AsyncClient(transport=transport) as mock_http:
            client = NangoClient(secret_key="secret_123", client=mock_http)
            conn = await client.get_connection("u1", "google-sheet")
            assert conn is not None
            assert conn.connection_id == "u1"
            assert conn.provider_config_key == "google-sheet"
            assert conn.metadata.get("email") == "user@example.com"

    asyncio.run(_run())


def test_nango_get_connection_not_found():
    def handler(request: httpx.Request) -> httpx.Response:
        return httpx.Response(404, text="Not Found")

    async def _run():
        transport = httpx.MockTransport(handler)
        async with httpx.AsyncClient(transport=transport) as mock_http:
            client = NangoClient(secret_key="secret_123", client=mock_http)
            conn = await client.get_connection("missing_user", "trello")
            assert conn is None

    asyncio.run(_run())


def test_nango_proxy_request_success():
    captured_requests = []

    def handler(request: httpx.Request) -> httpx.Response:
        captured_requests.append(request)
        return httpx.Response(200, json={"id": "card_999", "name": "Research Task"})

    async def _run():
        transport = httpx.MockTransport(handler)
        async with httpx.AsyncClient(transport=transport) as mock_http:
            client = NangoClient(secret_key="secret_123", client=mock_http)
            result = await client.proxy_request(
                provider_config_key="trello",
                connection_id="u1",
                endpoint="/1/cards",
                method="POST",
                json_data={"name": "Research Task", "idList": "list_123"},
            )

            assert result["id"] == "card_999"
            assert len(captured_requests) == 1
            req = captured_requests[0]
            assert req.headers["Authorization"] == "Bearer secret_123"
            assert req.headers["Provider-Config-Key"] == "trello"
            assert req.headers["Connection-Id"] == "u1"
            assert b"Research Task" in req.content

    asyncio.run(_run())


def test_nango_proxy_request_error_handling():
    def handler(request: httpx.Request) -> httpx.Response:
        return httpx.Response(400, text="Bad Request: idList required")

    async def _run():
        transport = httpx.MockTransport(handler)
        async with httpx.AsyncClient(transport=transport) as mock_http:
            client = NangoClient(secret_key="secret_123", client=mock_http)
            with pytest.raises(NangoProxyError) as exc_info:
                await client.proxy_request(
                    provider_config_key="trello",
                    connection_id="u1",
                    endpoint="/1/cards",
                    method="POST",
                )
            assert "Bad Request" in str(exc_info.value)

    asyncio.run(_run())
