import pytest
from unittest.mock import AsyncMock, patch
from app.db.database import init_db
from app.tools.registry import execute_tool, get_tool, list_tools, ToolPermissionError
from app.tools.nango_tools import ToolExecutionError


@pytest.fixture(autouse=True)
def setup_db():
    init_db()


def test_registered_nango_tools():
    tools = list_tools()
    tool_ids = {t.id for t in tools}

    # Trello
    assert "trello.create_card" in tool_ids
    assert "trello.update_card" in tool_ids
    assert "trello.get_boards" in tool_ids
    assert "trello.get_lists" in tool_ids
    assert "trello.move_card" in tool_ids

    # Sheets
    assert "sheets.read_data" in tool_ids
    assert "sheets.create_sheet" in tool_ids
    assert "sheets.append_row" in tool_ids
    assert "sheets.update_cells" in tool_ids

    # Gmail
    assert "gmail.search_messages" in tool_ids
    assert "gmail.read_emails" in tool_ids
    assert "gmail.create_draft" in tool_ids
    assert "gmail.send_email" in tool_ids

    # Discord
    assert "discord.send_message" in tool_ids
    assert "discord.get_channels" in tool_ids
    assert "discord.get_server_info" in tool_ids

    # High risk checks
    gmail_send = get_tool("gmail.send_email")
    assert gmail_send is not None
    assert gmail_send.risk == "high"
    assert "send_email" in gmail_send.required_permissions


@pytest.mark.asyncio
async def test_trello_create_card_success():
    with patch("app.integrations.nango.client.NangoClient.is_configured", return_value=True), \
         patch("app.integrations.nango.client.NangoClient.proxy_request", new_callable=AsyncMock) as mock_proxy:
        mock_proxy.return_value = {
            "id": "c_123",
            "name": "Research Paper Outline",
            "shortUrl": "https://trello.com/c/abc",
            "idList": "l_456",
        }

        res = await execute_tool(
            tool_id="trello.create_card",
            arguments={"name": "Research Paper Outline", "idList": "l_456"},
            granted_permissions=["trello_write"],
        )

        assert res["status"] == "success"
        output = res["result"]
        assert output["verified"] is True
        assert output["card_id"] == "c_123"
        assert output["name"] == "Research Paper Outline"
        mock_proxy.assert_called_once()
        call_kwargs = mock_proxy.call_args[1]
        assert call_kwargs["provider_config_key"] == "trello"
        assert call_kwargs["endpoint"] == "/1/cards"


@pytest.mark.asyncio
async def test_trello_create_card_missing_params():
    # Missing required 'idList'
    res = await execute_tool(
        tool_id="trello.create_card",
        arguments={"name": "Incomplete Card"},
        granted_permissions=["trello_write"],
    )
    assert res["status"] == "error"
    assert "Invalid Trello create card arguments" in res["message"]


@pytest.mark.asyncio
async def test_sheets_append_row_success():
    with patch("app.integrations.nango.client.NangoClient.is_configured", return_value=True), \
         patch("app.integrations.nango.client.NangoClient.proxy_request", new_callable=AsyncMock) as mock_proxy:
        mock_proxy.return_value = {
            "updates": {
                "updatedRange": "Sheet1!A2:C2",
                "updatedRows": 1,
            }
        }

        res = await execute_tool(
            tool_id="sheets.append_row",
            arguments={"spreadsheet_id": "sheet_xyz", "values": ["2026-11-20", "Test Event", 42]},
            granted_permissions=["write_sheets"],
        )

        assert res["status"] == "success"
        output = res["result"]
        assert output["verified"] is True
        assert output["updated_rows"] == 1


@pytest.mark.asyncio
async def test_gmail_create_draft_and_permission_enforcement():
    # 1. Missing permission -> raises ToolPermissionError
    with pytest.raises(ToolPermissionError):
        await execute_tool(
            tool_id="gmail.create_draft",
            arguments={"to": "user@example.com", "subject": "Hello", "body": "Test"},
            granted_permissions=[],
        )

    # 2. With permission -> succeeds
    with patch("app.integrations.nango.client.NangoClient.is_configured", return_value=True), \
         patch("app.integrations.nango.client.NangoClient.proxy_request", new_callable=AsyncMock) as mock_proxy:
        mock_proxy.return_value = {"id": "draft_999"}

        res = await execute_tool(
            tool_id="gmail.create_draft",
            arguments={"to": "user@example.com", "subject": "Hello", "body": "Draft body"},
            granted_permissions=["draft_email"],
        )

        assert res["status"] == "success"
        output = res["result"]
        assert output["verified"] is True
        assert output["draft_id"] == "draft_999"


@pytest.mark.asyncio
async def test_discord_send_message_success():
    with patch("app.integrations.nango.client.NangoClient.is_configured", return_value=True), \
         patch("app.integrations.nango.client.NangoClient.proxy_request", new_callable=AsyncMock) as mock_proxy:
        mock_proxy.return_value = {"id": "msg_disc_101"}

        res = await execute_tool(
            tool_id="discord.send_message",
            arguments={"channel_id": "chan_777", "content": "Autonomous run completed."},
            granted_permissions=["discord_write"],
        )

        assert res["status"] == "success"
        output = res["result"]
        assert output["verified"] is True
        assert output["message_id"] == "msg_disc_101"
