import os
import pytest
from fastapi.testclient import TestClient

from app.main import app
from app.db.database import get_db_connection
from app.models.events import EventType, RecordedEvent, RecordingSession
from app.models.workflow import ActionType, ParameterDefinition, Postcondition, RiskLevel, Step, SurfaceType, TargetDescriptor, WorkflowDefinition
from app.generation.synthesizer import WorkflowSynthesizer
from app.drivers.browser import BrowserDriver
from app.drivers.registry import DriverRegistry
from app.executor.state_machine import WorkflowExecutor
from app.approval.service import ApprovalService
from app.models.run import ExecutionState, VerificationState

client = TestClient(app)


def _seed_recording(rec_id: str = "rec_crud_1", user_id: str = "user_a"):
    conn = get_db_connection()
    conn.execute(
        "INSERT INTO recordings (id, created_at, task_description, status, target_url, user_id) VALUES (?, ?, ?, ?, ?, ?)",
        (rec_id, "2026-11-25T10:00:00Z", "Original Task", "stopped", "https://example.com", user_id),
    )
    conn.execute(
        "INSERT INTO events (id, recording_id, ts, type, url, target_json, value_masked, metadata_json) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
        ("evt_1", rec_id, 1.0, "navigate", "https://example.com", None, "https://example.com", "{}"),
    )
    conn.commit()
    conn.close()


def test_recording_crud_and_user_ownership():
    _seed_recording("rec_crud_1", "user_a")

    # Owner can list and get
    res_list = client.get("/api/recordings?user_id=user_a")
    assert res_list.status_code == 200
    assert any(r["id"] == "rec_crud_1" for r in res_list.json()["recordings"])

    # Other user is denied (403)
    res_forbidden = client.get("/api/recordings/rec_crud_1?user_id=user_b")
    assert res_forbidden.status_code == 403

    # Owner can rename
    res_patch = client.patch("/api/recordings/rec_crud_1", json={"task_description": "Renamed Task", "user_id": "user_a"})
    assert res_patch.status_code == 200
    assert res_patch.json()["task_description"] == "Renamed Task"

    # Owner can delete
    res_del = client.delete("/api/recordings/rec_crud_1?user_id=user_a")
    assert res_del.status_code == 200
    assert client.get("/api/recordings/rec_crud_1?user_id=user_a").status_code == 404


def test_synthesize_compiles_select_check_and_parameters():
    session = RecordingSession(
        id="rec_synth_1",
        created_at="2026-11-25T10:00:00Z",
        task_description="Submit Project Form",
        status="stopped",
        target_url="https://example.com/form",
        events=[
            RecordedEvent(id="e1", recording_id="rec_synth_1", timestamp=1.0, type=EventType.NAVIGATE, url="https://example.com/form", value="https://example.com/form"),
            RecordedEvent(
                id="e2", recording_id="rec_synth_1", timestamp=2.0, type=EventType.INPUT, url="https://example.com/form",
                value="Prepare project report",
                target=TargetDescriptor(role="textbox", name="Card Title", placeholder="Enter title"),
            ),
            RecordedEvent(
                id="e3", recording_id="rec_synth_1", timestamp=3.0, type=EventType.SELECT, url="https://example.com/form",
                value="doing",
                target=TargetDescriptor(role="combobox", name="List", css_fallback="#list-select"),
            ),
            RecordedEvent(
                id="e4", recording_id="rec_synth_1", timestamp=4.0, type=EventType.CHECK, url="https://example.com/form",
                value="true",
                target=TargetDescriptor(role="checkbox", name="Urgent"),
            ),
            RecordedEvent(
                id="e5", recording_id="rec_synth_1", timestamp=5.0, type=EventType.CLICK, url="https://example.com/form",
                target=TargetDescriptor(role="button", name="Save Card"),
            ),
        ],
    )
    wf = WorkflowSynthesizer().synthesize_from_session(session)
    actions = [s.action for s in wf.steps]
    assert actions == [ActionType.NAVIGATE, ActionType.TYPE, ActionType.SELECT, ActionType.CHECK, ActionType.CLICK]
    param_names = {p.name for p in wf.parameters}
    assert "card_title" in param_names
    assert "list" in param_names


@pytest.mark.asyncio
async def test_real_playwright_parameterized_replay_and_failure_diagnostics(monkeypatch):
    import threading
    from http.server import BaseHTTPRequestHandler, HTTPServer

    monkeypatch.setenv("WHISTLECODE_HEADLESS", "true")
    html_bytes = (
        b"<html><body>"
        b"<input placeholder='Card title' id='title-inp' />"
        b"<select id='list-sel'><option value='todo'>To Do</option><option value='done'>Done</option></select>"
        b"<button id='save-btn' onclick=\"document.getElementById('out').innerText = document.getElementById('title-inp').value + ':' + document.getElementById('list-sel').value;\">Save</button>"
        b"<div id='out'></div>"
        b"</body></html>"
    )

    class Handler(BaseHTTPRequestHandler):
        def do_GET(self):
            self.send_response(200)
            self.send_header("Content-Type", "text/html")
            self.end_headers()
            self.wfile.write(html_bytes)
        def log_message(self, *args):
            pass

    server = HTTPServer(("127.0.0.1", 0), Handler)
    port = server.server_address[1]
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()

    origin = f"http://127.0.0.1:{port}"
    html_url = f"{origin}/form.html"
    wf = WorkflowDefinition(
        workflow_id="wf_real_replay",
        title="Create Card Replay",
        intent="Fill title, select list, click Save",
        allowed_origins=[origin],
        parameters=[
            ParameterDefinition(name="card_title", type="string", required=True),
            ParameterDefinition(name="list_name", type="string", required=True),
        ],
        steps=[
            Step(id="s1", name="Open page", action=ActionType.NAVIGATE, surface=SurfaceType.BROWSER, args={"url": html_url}, risk=RiskLevel.LOW, idempotent=True),
            Step(id="s2", name="Type card title", action=ActionType.TYPE, surface=SurfaceType.BROWSER, target=TargetDescriptor(placeholder="Card title"), args={"value": "{{card_title}}"}, risk=RiskLevel.MEDIUM),
            Step(id="s3", name="Select list", action=ActionType.SELECT, surface=SurfaceType.BROWSER, target=TargetDescriptor(css_fallback="#list-sel"), args={"value": "{{list_name}}"}, risk=RiskLevel.LOW),
            Step(id="s4", name="Click Save", action=ActionType.CLICK, surface=SurfaceType.BROWSER, target=TargetDescriptor(role="button", name="Save"), risk=RiskLevel.LOW),
            Step(id="s5", name="Verify output", action=ActionType.ASSERT, surface=SurfaceType.BROWSER, target=TargetDescriptor(css_fallback="#out"), args={"text": "Complete database docs:done"}, risk=RiskLevel.LOW),
        ],
        final_postconditions=[
            Postcondition(type="url_matches", value="form.html"),
        ],
    )
    wf.update_hash()

    driver = BrowserDriver()
    registry = DriverRegistry()
    registry.register("browser", driver)
    executor = WorkflowExecutor(driver_registry=registry)

    params = {"card_title": "Complete database docs", "list_name": "done"}
    grant = ApprovalService.create_approval(wf, allowed_origins=[origin])
    try:
        run = await executor.execute_workflow(wf, parameters=params, approval_id=grant.id, mode="run")
        assert run.state == ExecutionState.SUCCESS, f"Stopped: {run.safe_stop_reason} | steps={[(s.step_id, s.passed, s.error_message) for s in run.step_results]}"
        assert run.verification_state == VerificationState.VERIFIED_SUCCESS

        # Test missing element failure never fakes success and captures diagnostic screenshot
        bad_step = Step(
            id="s_missing",
            name="Click missing button",
            action=ActionType.CLICK,
            surface=SurfaceType.BROWSER,
            target=TargetDescriptor(test_id="nonexistent-btn-999"),
            risk=RiskLevel.LOW,
        )
        ok, err, observed = await driver.act(bad_step, {})
        assert ok is False
        assert err is not None
        assert "failure_screenshot" in observed
    finally:
        await driver.teardown()
        server.shutdown()
