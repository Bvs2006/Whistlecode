import pytest
from unittest.mock import AsyncMock, patch, MagicMock
from app.db.database import init_db
from app.integrations.hub import IntegrationHubService, IntegrationConfigError, NANGO_PROVIDER_MAP
from app.models.integration import IntegrationStatus
from app.integrations.nango.models import NangoConnection, NangoSessionResponse


@pytest.fixture(autouse=True)
def setup_db():
    init_db()


def test_nango_catalog_seeded():
    integrations = IntegrationHubService.list_integrations()
    ids = {i.id for i in integrations}

    # Nango is backend-only; end users never see a Nango hub or enter Nango keys
    assert "integ_nango" not in ids
    assert "integ_trello" in ids
    assert "integ_google_sheets" in ids
    assert "integ_gmail" in ids
    assert "integ_discord" in ids

    trello = next(i for i in integrations if i.id == "integ_trello")
    assert trello.name == "Trello"
    assert trello.category == "productivity"
    tool_names = [t.name for t in trello.available_tools]
    assert "create_card" in tool_names
    assert "update_card" in tool_names
    assert "get_boards" in tool_names
    assert "get_lists" in tool_names
    assert "move_card" in tool_names

    sheets = next(i for i in integrations if i.id == "integ_google_sheets")
    assert sheets.name == "Google Sheets"
    sheets_tools = [t.name for t in sheets.available_tools]
    assert "read_data" in sheets_tools
    assert "append_row" in sheets_tools
    assert "create_sheet" in sheets_tools


@pytest.mark.asyncio
async def test_nango_hub_probe_unconfigured(monkeypatch):
    monkeypatch.delenv("NANGO_SECRET_KEY", raising=False)
    with patch("app.integrations.nango.client.NangoClient.is_configured", return_value=False):
        res = await IntegrationHubService.test_connection("integ_trello")
        assert res["status"] in ("not_configured", "error")
        assert "not configured" in res["message"].lower()


@pytest.mark.asyncio
async def test_nango_hub_probe_configured():
    from app.integrations.probes import _probe_nango_hub
    with patch("app.integrations.nango.client.NangoClient.is_configured", return_value=True), \
         patch("app.integrations.nango.client.NangoClient.list_connections", new_callable=AsyncMock) as mock_list:
        mock_list.return_value = [
            NangoConnection(connection_id="u1", provider_config_key="trello", status="connected")
        ]
        res = await _probe_nango_hub()
        assert res["status"] == "success"
        assert "1 active connection" in res["message"]


@pytest.mark.asyncio
async def test_nango_provider_probe_disconnected():
    with patch("app.integrations.nango.client.NangoClient.is_configured", return_value=True), \
         patch("app.integrations.nango.client.NangoClient.get_connection", new_callable=AsyncMock) as mock_get:
        mock_get.return_value = None
        res = await IntegrationHubService.test_connection("integ_trello")
        assert res["status"] == "disconnected"
        assert "not connected" in res["message"]


@pytest.mark.asyncio
async def test_nango_provider_probe_connected():
    with patch("app.integrations.nango.client.NangoClient.is_configured", return_value=True), \
         patch("app.integrations.nango.client.NangoClient.get_connection", new_callable=AsyncMock) as mock_get:
        mock_get.return_value = NangoConnection(
            connection_id="default_user",
            provider_config_key="trello",
            status="connected",
            metadata={"username": "test_trello_user"},
        )
        res = await IntegrationHubService.test_connection("integ_trello")
        assert res["status"] == "success"
        assert "Connected to trello" in res["message"]


@pytest.mark.asyncio
async def test_create_nango_session_success():
    with patch("app.integrations.nango.client.NangoClient.is_configured", return_value=True), \
         patch("app.integrations.nango.client.NangoClient.create_connect_session", new_callable=AsyncMock) as mock_create:
        mock_create.return_value = NangoSessionResponse(
            token="sess_token_123",
            connection_id="user_abc",
            provider_config_key="trello",
            connect_url="https://api.nango.dev/connect/auth?token=sess_token_123",
        )
        session = await IntegrationHubService.create_nango_session("integ_trello", user_id="user_abc")
        assert session.token == "sess_token_123"
        assert session.connection_id == "user_abc"
        assert session.provider_config_key == "trello"
