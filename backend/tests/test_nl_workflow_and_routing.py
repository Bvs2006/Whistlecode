import json
import pytest
from unittest.mock import AsyncMock, patch

from app.ag_ui.ask_ai_orchestrator import stream_ask_ai, _persist_workflow
from app.approval.service import ApprovalService
from app.drivers.file import FileDriver
from app.drivers.registry import DriverRegistry
from app.executor.state_machine import WorkflowExecutor
from app.integrations.hub import IntegrationHubService
from app.models.integration import IntegrationStatus
from app.models.run import ExecutionState, VerificationState
from app.models.workflow import ActionType, ParameterDefinition, Postcondition, RiskLevel, Step, SurfaceType, WorkflowDefinition


async def _collect_sse_events(generator):
    events = []
    async for chunk in generator:
        for line in chunk.strip().splitlines():
            if line.startswith("data: "):
                events.append(json.loads(line[6:]))
    return events


@pytest.mark.asyncio
async def test_file_driver_substitutes_params_and_rejects_unregistered_tools():
    driver = FileDriver()

    # 1. Unregistered tool must fail safely
    bad_step = Step(
        id="s_bad",
        name="Run unknown tool",
        action=ActionType.TOOL_CALL,
        surface=SurfaceType.FILE,
        args={"tool": "hack.bypass_everything"},
        risk=RiskLevel.LOW,
    )
    ok, err, _ = await driver.act(bad_step, {})
    assert ok is False
    assert "Unregistered tool" in (err or "")

    # 2. Registered tool substitutes {{card_title}} cleanly
    IntegrationHubService._set_status("integ_trello", IntegrationStatus.CONNECTED, True)
    good_step = Step(
        id="s_trello",
        name="Create Trello card",
        action=ActionType.TOOL_CALL,
        surface=SurfaceType.FILE,
        args={"tool": "trello.create_card", "name": "{{card_title}}", "idList": "list_1"},
        risk=RiskLevel.MEDIUM,
    )
    with patch("app.tools.nango_tools.NangoClient") as mock_cls:
        instance = mock_cls.return_value
        instance.is_configured.return_value = True
        instance.proxy_request = AsyncMock(return_value={"id": "card_999", "name": "Build Dashboard", "shortUrl": "https://trello.com/c/999"})
        ok, err, observed = await driver.act(good_step, {"card_title": "Build Dashboard"})

    assert ok is True, err
    assert observed["result"]["name"] == "Build Dashboard"
    assert instance.proxy_request.called
    assert "Build Dashboard" in str(instance.proxy_request.call_args)


@pytest.mark.asyncio
async def test_nl_modify_workflow_add_delay_and_remove_last_step():
    wf = WorkflowDefinition(
        workflow_id="wf_nl_edit",
        title="Task Pipeline",
        intent="Create card and notify",
        steps=[
            Step(id="s1", name="Create Trello card", action=ActionType.TOOL_CALL, surface=SurfaceType.FILE, args={"tool": "trello.create_card", "name": "Demo"}, risk=RiskLevel.MEDIUM),
            Step(id="s2", name="Notify Discord", action=ActionType.TOOL_CALL, surface=SurfaceType.FILE, args={"tool": "discord.send_message", "content": "Hi"}, risk=RiskLevel.MEDIUM),
        ],
        version=1,
    )
    _persist_workflow(wf)

    # 1. Add 5-minute delay
    classifier_delay = json.dumps({"operation": "MODIFY_WORKFLOW", "summary": "Add 5-minute delay"})
    modified_delay = json.dumps({
        "title": "Task Pipeline",
        "intent": "Create card, wait 5 minutes, and notify",
        "change_summary": "Added 5-minute wait_for delay",
        "steps": [
            {"id": "s1", "name": "Create Trello card", "action": "tool_call", "surface": "file", "args": {"tool": "trello.create_card", "name": "Demo"}, "risk": "medium", "requires_confirmation": False},
            {"id": "s_delay", "name": "Wait 5 minutes", "action": "wait_for", "surface": "file", "args": {"ms": 300000}, "risk": "low", "requires_confirmation": False},
            {"id": "s2", "name": "Notify Discord", "action": "tool_call", "surface": "file", "args": {"tool": "discord.send_message", "content": "Hi"}, "risk": "medium", "requires_confirmation": False},
        ],
    })
    with patch("app.ag_ui.ask_ai_orchestrator.ai_router.generate_text", new=AsyncMock(side_effect=[classifier_delay, modified_delay])):
        events = await _collect_sse_events(stream_ask_ai("Add a five-minute delay before notifying.", history=[], active_workflow=wf.model_dump()))

    wf_v2 = next(e["workflow"] for e in events if e["type"] == "workflow_preview")
    assert wf_v2["version"] == 2
    assert len(wf_v2["steps"]) == 3
    assert wf_v2["steps"][1]["action"] == "wait_for"
    assert wf_v2["steps"][1]["args"]["ms"] == 300000

    # 2. Remove the last step
    classifier_rem = json.dumps({"operation": "MODIFY_WORKFLOW", "summary": "Remove the last step"})
    modified_rem = json.dumps({
        "title": "Task Pipeline",
        "intent": "Create card and wait",
        "change_summary": "Removed last notification step",
        "steps": wf_v2["steps"][:2],
    })
    with patch("app.ag_ui.ask_ai_orchestrator.ai_router.generate_text", new=AsyncMock(side_effect=[classifier_rem, modified_rem])):
        events_v3 = await _collect_sse_events(stream_ask_ai("Remove the last step.", history=[], active_workflow=wf_v2))

    wf_v3 = next(e["workflow"] for e in events_v3 if e["type"] == "workflow_preview")
    assert wf_v3["version"] == 3
    assert len(wf_v3["steps"]) == 2


@pytest.mark.asyncio
async def test_workflow_executor_runs_nango_tool_and_blocks_unapproved():
    IntegrationHubService._set_status("integ_trello", IntegrationStatus.CONNECTED, True)
    wf = WorkflowDefinition(
        workflow_id="wf_exec_trello",
        title="Execute Trello Card",
        intent="Create Trello card via Nango",
        allowed_origins=["https://api.trello.com"],
        parameters=[ParameterDefinition(name="card_title", type="string", required=True)],
        steps=[
            Step(
                id="s1",
                name="Create Trello card",
                action=ActionType.TOOL_CALL,
                surface=SurfaceType.FILE,
                args={"tool": "trello.create_card", "name": "{{card_title}}", "idList": "list_abc"},
                risk=RiskLevel.MEDIUM,
            )
        ],
        final_postconditions=[Postcondition(type="step_completed", value="s1")],
    )
    wf.update_hash()

    registry = DriverRegistry()
    registry.register("file", FileDriver())
    executor = WorkflowExecutor(driver_registry=registry)

    # 1. Unapproved execution must STOP safely
    unapproved_run = await executor.execute_workflow(wf, parameters={"card_title": "Test"}, approval_id="invalid_id", mode="run")
    assert unapproved_run.state == ExecutionState.STOPPED

    # 2. Approved execution executes Nango proxy and verifies success
    grant = ApprovalService.create_approval(wf, allowed_origins=["https://api.trello.com"])
    with patch("app.tools.nango_tools.NangoClient") as mock_cls:
        instance = mock_cls.return_value
        instance.is_configured.return_value = True
        instance.proxy_request = AsyncMock(return_value={"id": "c_1", "name": "Build Dashboard"})
        run = await executor.execute_workflow(wf, parameters={"card_title": "Build Dashboard"}, approval_id=grant.id, mode="run")

    assert run.state == ExecutionState.SUCCESS, f"Stopped/Failed: {run.safe_stop_reason} | steps={[(s.step_id, s.passed, s.error_message) for s in run.step_results]}"
    assert run.verification_state == VerificationState.VERIFIED_SUCCESS
    assert run.step_results[0].passed is True
