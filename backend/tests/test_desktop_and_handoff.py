import json
import sys
import pytest
from unittest.mock import AsyncMock, patch

from app.ag_ui.ask_ai_orchestrator import stream_ask_ai
from app.db.database import get_db_connection
from app.drivers.desktop import DesktopDriver
from app.models.run import VerificationState
from app.models.workflow import ActionType, Postcondition, RiskLevel, Step, SurfaceType
from app.recording.desktop_observer import DesktopObserver


async def _collect_sse_events(generator):
    events = []
    async for chunk in generator:
        for line in chunk.strip().splitlines():
            if line.startswith("data: "):
                events.append(json.loads(line[6:]))
    return events


@pytest.mark.asyncio
async def test_ask_ai_record_task_browser_gemini_handoff():
    classifier_json = json.dumps({
        "operation": "RECORD_TASK",
        "summary": "Create an image in Gemini",
        "surface": "browser",
        "target_url": "https://gemini.google.com",
        "requires_execution": False,
    })
    with patch("app.ag_ui.ask_ai_orchestrator.ai_router.generate_text", new=AsyncMock(return_value=classifier_json)):
        events = await _collect_sse_events(stream_ask_ai("Record a task to create an image in Gemini.", history=[]))

    rec_events = [e for e in events if e["type"] == "needs_recording"]
    assert len(rec_events) == 1
    assert rec_events[0]["surface"] == "browser"
    assert "https://gemini.google.com" in rec_events[0]["target_hints"]["urls"]


@pytest.mark.asyncio
async def test_ask_ai_record_task_desktop_app_handoff():
    classifier_json = json.dumps({
        "operation": "RECORD_TASK",
        "summary": "Write meeting notes in Notepad",
        "surface": "desktop",
        "app_name": "Notepad",
        "requires_execution": False,
    })
    with patch("app.ag_ui.ask_ai_orchestrator.ai_router.generate_text", new=AsyncMock(return_value=classifier_json)):
        events = await _collect_sse_events(stream_ask_ai("Record a task in Notepad.", history=[]))

    rec_events = [e for e in events if e["type"] == "needs_recording"]
    assert len(rec_events) == 1
    assert rec_events[0]["surface"] == "desktop"
    assert "Notepad" in rec_events[0]["target_hints"]["app_names"]


def test_desktop_observer_persists_events_and_masks_secrets():
    obs = DesktopObserver()
    session = obs.start_observation("Notepad", "Type notes", "desktop://Notepad")
    assert obs.get_state() == "recording"

    # Normal click
    evt1 = obs.capture_action("click", "File Menu", role="menu")
    assert evt1 is not None

    # Password field must be masked
    evt2 = obs.capture_action("type", "Admin Password", role="textbox", value="TopSecret99!")
    assert evt2 is not None
    assert evt2.is_masked is True
    assert evt2.value == "[REDACTED_SECRET]"

    # Pause ignores events
    obs.pause_observation()
    assert obs.capture_action("click", "Ignored Button") is None

    obs.resume_observation()
    stopped = obs.stop_observation()
    assert stopped is not None
    assert stopped.status == "stopped"

    conn = get_db_connection()
    rows = conn.execute("SELECT value_masked FROM events WHERE recording_id = ?", (session.id,)).fetchall()
    conn.close()
    assert len(rows) == 2
    assert all("TopSecret99!" not in (r["value_masked"] or "") for r in rows)


@pytest.mark.asyncio
async def test_desktop_driver_health_and_safe_failure():
    driver = DesktopDriver()
    h = await driver.health()
    if sys.platform == "win32":
        assert h.status == "available"
    else:
        assert h.status == "unavailable"

    # Disallowed/missing app must fail safely
    bad_step = Step(
        id="s_bad",
        name="Launch unapproved app",
        action=ActionType.NAVIGATE,
        surface=SurfaceType.DESKTOP,
        args={"app": "nonexistent_malicious_binary_xyz"},
        risk=RiskLevel.LOW,
    )
    ok, err, _ = await driver.act(bad_step, {})
    assert ok is False
    assert err is not None

    # Failed postcondition returns FAILED
    v_state, _ = await driver.verify([Postcondition(type="window_title_contains", value="__ImpossibleWindowTitle999__")], {})
    assert v_state == VerificationState.FAILED
