import pytest
from unittest.mock import AsyncMock, patch
from app.db.database import init_db
from app.capabilities.models import TaskRepresentation, TargetHints
from app.capabilities.router import CapabilityRouter, RoutingDecisionType
from app.integrations.hub import IntegrationHubService
from app.models.integration import IntegrationStatus
from app.models.workflow import Step, ActionType, RiskLevel
from app.drivers.file import FileDriver


@pytest.fixture(autouse=True)
def setup_db():
    init_db()
    IntegrationHubService.list_integrations()


@pytest.mark.asyncio
async def test_route_missing_trello_integration():
    router = CapabilityRouter()
    task = TaskRepresentation(
        intent="Create a Trello task for completing my research paper tomorrow",
        category="general",
        operations=["create"],
        required_tools=["trello"],
        expected_output="New card created on Trello",
        surfaces=["file"],
        surface_confidence=0.9,
    )

    # Ensure trello is marked disconnected
    IntegrationHubService._set_status("integ_trello", IntegrationStatus.DISCONNECTED, False)

    res = await router.route(task)
    assert res.decision == RoutingDecisionType.MISSING_INTEGRATION
    assert res.missing_integration_id == "integ_trello"


@pytest.mark.asyncio
async def test_route_missing_sheets_integration():
    router = CapabilityRouter()
    task = TaskRepresentation(
        intent="Append data row to Google Spreadsheet",
        category="general",
        operations=["append"],
        required_tools=["google_sheets"],
        expected_output="Row appended",
        surfaces=["file"],
        surface_confidence=0.9,
    )

    IntegrationHubService._set_status("integ_google_sheets", IntegrationStatus.DISCONNECTED, False)

    res = await router.route(task)
    assert res.decision == RoutingDecisionType.MISSING_INTEGRATION
    assert res.missing_integration_id == "integ_google_sheets"


@pytest.mark.asyncio
async def test_route_composable_trello_plan_when_connected():
    router = CapabilityRouter()
    task = TaskRepresentation(
        intent="Create a Trello task for completing my research paper tomorrow",
        category="general",
        operations=["create"],
        required_tools=["trello"],
        expected_output="Card created",
        surfaces=["file"],
        surface_confidence=0.9,
    )

    # Mark trello as connected
    IntegrationHubService._set_status("integ_trello", IntegrationStatus.CONNECTED, True)

    res = await router.route(task)
    assert res.decision == RoutingDecisionType.COMPOSABLE_PLAN
    assert res.composed_plan is not None
    steps = res.composed_plan["steps"]
    assert len(steps) == 1
    assert steps[0]["tool_id"] == "trello.create_card"
    assert "completing my research paper tomorrow" in steps[0]["args"]["name"]


@pytest.mark.asyncio
async def test_route_composable_gmail_send_requires_confirmation():
    router = CapabilityRouter()
    task = TaskRepresentation(
        intent="Send an email to advisor about paper submission",
        category="general",
        operations=["send"],
        required_tools=["gmail"],
        expected_output="Email sent",
        surfaces=["file"],
        surface_confidence=0.9,
    )

    # Mark gmail as connected
    IntegrationHubService._set_status("integ_gmail", IntegrationStatus.CONNECTED, True)

    res = await router.route(task)
    assert res.decision == RoutingDecisionType.COMPOSABLE_PLAN
    assert res.composed_plan is not None
    steps = res.composed_plan["steps"]
    assert steps[0]["tool_id"] == "gmail.send_email"
    assert steps[0]["risk"] == "high"
    assert steps[0]["requires_confirmation"] is True


@pytest.mark.asyncio
async def test_file_driver_act_tool_call():
    driver = FileDriver()
    step = Step(
        id="s1",
        name="Create card",
        action=ActionType.TOOL_CALL,
        args={"tool": "trello.create_card", "name": "Test Card", "idList": "l_1"},
    )

    with patch("app.integrations.nango.client.NangoClient.is_configured", return_value=True), \
         patch("app.integrations.nango.client.NangoClient.proxy_request", new_callable=AsyncMock) as mock_proxy:
        mock_proxy.return_value = {"id": "c_999", "name": "Test Card"}

        passed, err, state = await driver.act(step, {})
        assert passed is True
        assert err is None
        assert state["result"]["card_id"] == "c_999"
