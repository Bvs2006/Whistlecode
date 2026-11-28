import json
import pytest
from app.models.events import EventType, RecordingSession
from app.models.workflow import TargetDescriptor
from app.recording.recorder import BrowserRecorder
from app.db.database import get_db_connection


@pytest.mark.asyncio
async def test_recorder_captures_semantic_events_and_masks_secrets():
    rec = BrowserRecorder()
    rec.capture_screenshots = False
    rec.current_session = RecordingSession(
        id="rec_test_semantic",
        created_at="2026-11-25T10:00:00Z",
        task_description="Test semantic recording",
        status="active",
        target_url="https://example.com/form",
        events=[],
    )
    conn = get_db_connection()
    conn.execute(
        "INSERT INTO recordings (id, created_at, task_description, status, target_url) VALUES (?, ?, ?, ?, ?)",
        (rec.current_session.id, rec.current_session.created_at, rec.current_session.task_description, "active", rec.current_session.target_url),
    )
    conn.commit()
    conn.close()

    # 1. Select dropdown event with placeholder & attributes
    await rec._handle_client_event(json.dumps({
        "type": "select",
        "url": "https://example.com/form",
        "value": "pro",
        "active_window": "Example Form",
        "metadata": {"selected_text": "Pro Plan"},
        "target": {
            "role": "combobox",
            "name": "Plan",
            "placeholder": "Choose plan",
            "attributes": {"name": "plan"},
            "css_fallback": "select#plan",
        },
    }))

    # 2. Password input (must be masked)
    await rec._handle_client_event(json.dumps({
        "type": "input",
        "url": "https://example.com/form",
        "value": "SuperSecret123!",
        "is_password": True,
        "active_window": "Example Form",
        "target": {
            "role": "textbox",
            "name": "Password",
            "placeholder": "Enter password",
            "attributes": {"type": "password", "name": "password"},
        },
    }))

    # 3. Scroll event
    await rec._handle_client_event(json.dumps({
        "type": "scroll",
        "url": "https://example.com/form",
        "value": "0,420",
        "active_window": "Example Form",
        "metadata": {"scroll_x": 0, "scroll_y": 420},
        "target": {"role": "html", "css_fallback": "html"},
    }))

    assert len(rec.current_session.events) == 3
    assert rec.current_session.events[0].type == EventType.SELECT
    assert rec.current_session.events[0].target.placeholder == "Choose plan"
    assert rec.current_session.events[1].is_masked is True
    assert rec.current_session.events[1].value == "[MASKED_SECRET]"
    assert rec.current_session.events[2].type == EventType.SCROLL

    # Verify DB never stored raw password
    conn = get_db_connection()
    rows = conn.execute("SELECT value_masked FROM events WHERE recording_id = ?", ("rec_test_semantic",)).fetchall()
    conn.close()
    assert all("SuperSecret123!" not in (r["value_masked"] or "") for r in rows)


@pytest.mark.asyncio
async def test_recorder_pause_resume_lifecycle():
    rec = BrowserRecorder()
    rec.capture_screenshots = False
    rec.current_session = RecordingSession(
        id="rec_test_pause",
        created_at="2026-11-25T10:00:00Z",
        task_description="Test pause/resume",
        status="active",
        target_url="https://example.com",
        events=[],
    )
    conn = get_db_connection()
    conn.execute(
        "INSERT INTO recordings (id, created_at, task_description, status, target_url) VALUES (?, ?, ?, ?, ?)",
        (rec.current_session.id, rec.current_session.created_at, rec.current_session.task_description, "active", rec.current_session.target_url),
    )
    conn.commit()
    conn.close()

    rec.pause_session()
    assert rec.current_session.status == "paused"
    await rec._handle_client_event(json.dumps({"type": "click", "url": "https://example.com", "target": {"role": "button", "name": "Ignored"}}))
    assert len(rec.current_session.events) == 0

    rec.resume_session()
    assert rec.current_session.status == "active"
    await rec._handle_client_event(json.dumps({"type": "click", "url": "https://example.com", "target": {"role": "button", "name": "Captured"}}))
    assert len(rec.current_session.events) == 1

    stopped = await rec.stop_session()
    assert stopped is not None
    assert stopped.status == "stopped"


def test_target_descriptor_ranked_candidates_includes_placeholder():
    desc = TargetDescriptor(
        role="textbox",
        name="Email",
        placeholder="you@company.com",
        css_fallback="input.email",
    )
    strategies = [c.strategy for c in desc.get_ranked_candidates()]
    assert strategies == ["role_name", "placeholder", "css"]
