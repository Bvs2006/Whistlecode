import json
import pytest
from unittest.mock import patch, AsyncMock
from app.ag_ui.ask_ai_orchestrator import stream_ask_ai, _persist_workflow
from app.models.workflow import WorkflowDefinition, Step, ActionType, RiskLevel, SurfaceType
from app.integrations.hub import IntegrationHubService
from app.models.integration import IntegrationStatus


async def _collect_sse_events(generator):
    events = []
    async for chunk in generator:
        for line in chunk.strip().splitlines():
            if line.startswith("data: "):
                events.append(json.loads(line[6:]))
    return events


def _make_fake_stream(text: str):
    async def _gen(*args, **kwargs):
        yield text
    return _gen


@pytest.mark.asyncio
async def test_ask_ai_what_can_you_automate():
    with (
        patch("app.ag_ui.ask_ai_orchestrator.ai_router.generate_text", new=AsyncMock(return_value=json.dumps({
            "operation": "SEARCH_CAPABILITIES",
            "summary": "User asks what WhistleCode can automate",
            "target_integrations": [],
            "requires_execution": False,
        }))),
        patch("app.ag_ui.ask_ai_orchestrator.ai_router.stream_text", side_effect=_make_fake_stream(
            "I can automate browser tasks, saved workflows, and integrations like Trello, Gmail, and Google Sheets."
        )),
    ):
        events = await _collect_sse_events(stream_ask_ai("What can you automate?", history=[]))

    types = [e["type"] for e in events]
    assert "process_step" in types
    assert "text_delta" in types
    assert types[-1] == "done"
    full_text = "".join(e.get("delta", "") for e in events if e["type"] == "text_delta")
    assert "ChronicleAI" not in full_text
    assert "Trello" in full_text


@pytest.mark.asyncio
async def test_ask_ai_create_trello_card_when_disconnected():
    IntegrationHubService._set_status("integ_trello", IntegrationStatus.DISCONNECTED, False)
    with patch("app.ag_ui.ask_ai_orchestrator.ai_router.generate_text", new=AsyncMock(return_value=json.dumps({
        "operation": "EXECUTE_WORKFLOW",
        "summary": "Create a Trello card named Build Dashboard",
        "target_integrations": ["integ_trello"],
        "requires_execution": True,
    }))):
        events = await _collect_sse_events(stream_ask_ai("Create a Trello card named Build Dashboard.", history=[]))

    cap_events = [e for e in events if e["type"] == "capability_result"]
    assert len(cap_events) == 1
    assert cap_events[0]["outcome"] == "MISSING_INTEGRATION"
    assert cap_events[0]["missing_integration"] == "integ_trello"


@pytest.mark.asyncio
async def test_ask_ai_create_workflow_trello_then_email():
    classifier_json = json.dumps({
        "operation": "CREATE_WORKFLOW",
        "summary": "Create workflow to create Trello card and send email",
        "target_integrations": ["integ_trello", "integ_gmail"],
        "requires_execution": False,
    })
    workflow_json = json.dumps({
        "title": "Trello Card & Email Notification",
        "intent": "Create a Trello card and send an email",
        "allowed_origins": [],
        "parameters": [{"name": "card_title", "type": "string", "required": True}],
        "steps": [
            {"id": "s1", "name": "Create Trello card", "action": "tool_call", "surface": "file", "args": {"tool": "trello.create_card", "name": "{{card_title}}"}, "risk": "medium", "requires_confirmation": False},
            {"id": "s2", "name": "Send email notification", "action": "tool_call", "surface": "file", "args": {"tool": "gmail.draft_reply", "subject": "Card created"}, "risk": "high", "requires_confirmation": True},
        ],
    })
    with patch("app.ag_ui.ask_ai_orchestrator.ai_router.generate_text", new=AsyncMock(side_effect=[classifier_json, workflow_json])):
        events = await _collect_sse_events(
            stream_ask_ai("Create a workflow that sends an email after creating a Trello card.", history=[])
        )

    wf_events = [e for e in events if e["type"] == "workflow_preview"]
    gov_events = [e for e in events if e["type"] == "governance_preview"]
    assert len(wf_events) == 1
    assert len(wf_events[0]["workflow"]["steps"]) == 2
    assert len(gov_events) == 1
    assert gov_events[0]["requires_approval"] is True


@pytest.mark.asyncio
async def test_ask_ai_modify_existing_workflow_persists_v2():
    initial_wf = WorkflowDefinition(
        workflow_id="wf_modify_test",
        title="Trello Card Flow",
        intent="Create a Trello card",
        steps=[
            Step(id="s1", name="Create Trello card", action=ActionType.TOOL_CALL, surface=SurfaceType.FILE, args={"tool": "trello.create_card"}, risk=RiskLevel.MEDIUM),
        ],
        version=1,
    )
    _persist_workflow(initial_wf)

    classifier_json = json.dumps({
        "operation": "MODIFY_WORKFLOW",
        "summary": "Add a notification step",
        "target_workflow_hint": "Trello Card Flow",
        "requires_execution": False,
    })
    modified_json = json.dumps({
        "title": "Trello Card Flow",
        "intent": "Create a Trello card and notify Discord",
        "change_summary": "Added Discord notification step",
        "steps": [
            {"id": "s1", "name": "Create Trello card", "action": "tool_call", "surface": "file", "args": {"tool": "trello.create_card"}, "risk": "medium", "requires_confirmation": False},
            {"id": "s2", "name": "Send Discord notification", "action": "tool_call", "surface": "file", "args": {"tool": "discord.send_message", "content": "Done"}, "risk": "medium", "requires_confirmation": False},
        ],
    })
    with patch("app.ag_ui.ask_ai_orchestrator.ai_router.generate_text", new=AsyncMock(side_effect=[classifier_json, modified_json])):
        events = await _collect_sse_events(
            stream_ask_ai("Modify my existing workflow and add a notification step.", history=[], active_workflow=initial_wf.model_dump())
        )

    wf_events = [e for e in events if e["type"] == "workflow_preview"]
    assert len(wf_events) == 1
    assert wf_events[0]["is_revision"] is True
    assert wf_events[0]["workflow"]["version"] == 2
    assert len(wf_events[0]["workflow"]["steps"]) == 2


@pytest.mark.asyncio
async def test_ask_ai_reuse_saved_browser_workflow():
    browser_wf = WorkflowDefinition(
        workflow_id="wf_browser_saved",
        title="Submit Expense Form",
        intent="Submit expense form in browser",
        allowed_origins=["https://example.com"],
        steps=[
            Step(id="s1", name="Open form", action=ActionType.NAVIGATE, surface=SurfaceType.BROWSER, args={"url": "https://example.com"}, risk=RiskLevel.LOW),
        ],
        version=1,
    )
    _persist_workflow(browser_wf)

    with patch("app.ag_ui.ask_ai_orchestrator.ai_router.generate_text", new=AsyncMock(return_value=json.dumps({
        "operation": "REUSE_RECORDING",
        "summary": "Run previously recorded browser workflow",
        "requires_execution": True,
    }))):
        events = await _collect_sse_events(stream_ask_ai("Run my previously recorded browser workflow.", history=[]))

    wf_events = [e for e in events if e["type"] == "workflow_preview"]
    assert len(wf_events) == 1
    assert wf_events[0]["workflow"]["workflow_id"] == "wf_browser_saved"
