import pytest
from app.db.database import init_db
from app.models.workflow import WorkflowDefinition, Step, ActionType, TargetDescriptor, RiskLevel
from app.main import _repair_workflow_deterministically, ReviseWorkflowRequest, revise_workflow


@pytest.fixture(autouse=True)
def setup_db():
    init_db()


def test_repair_workflow_deterministically_selector():
    step = Step(
        id="s1",
        name="Submit Form",
        action=ActionType.CLICK,
        target=TargetDescriptor(
            css_fallback="#old-btn-id",
            name="Submit Form"
        ),
        args={"timeout_ms": 5000},
        risk=RiskLevel.LOW
    )
    wf = WorkflowDefinition(
        workflow_id="wf_fix_test",
        title="Form Workflow",
        intent="Submit form online",
        steps=[step],
        allowed_origins=["https://example.com"],
        version=1
    )

    repaired = _repair_workflow_deterministically(wf, "Fix the broken selector on step 1: button not found")
    assert repaired.steps[0].target.role == "button"
    assert repaired.steps[0].target.name == "Submit Form"
    assert "Repaired step based on" in repaired.change_summary


def test_repair_workflow_deterministically_timeout():
    step = Step(
        id="s1",
        name="Load Report",
        action=ActionType.CLICK,
        target=TargetDescriptor(
            text="Load Report",
            name="Load Report"
        ),
        args={"timeout_ms": 3000},
        risk=RiskLevel.LOW
    )
    wf = WorkflowDefinition(
        workflow_id="wf_fix_test_2",
        title="Report Workflow",
        intent="Load report",
        steps=[step],
        allowed_origins=["https://example.com"],
        version=1
    )

    repaired = _repair_workflow_deterministically(wf, "Step 1 timed out, please increase wait time")
    assert repaired.steps[0].args["timeout_ms"] >= 12000


@pytest.mark.asyncio
async def test_revise_workflow_endpoint_fallback():
    step = Step(
        id="s1",
        name="Search Box",
        action=ActionType.TYPE,
        target=TargetDescriptor(
            css_fallback="input#search",
            name="Search"
        ),
        args={"text": "query", "timeout_ms": 5000},
        risk=RiskLevel.LOW
    )
    wf = WorkflowDefinition(
        workflow_id="wf_fallback_test",
        title="Search Workflow",
        intent="Search query",
        steps=[step],
        allowed_origins=["https://example.com"],
        version=1
    )
    wf.content_hash = wf.compute_hash()

    from app.db.database import get_db_connection
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("INSERT OR REPLACE INTO workflows (id, title, intent, created_at) VALUES (?, ?, ?, '2026-01-01')",
                   (wf.workflow_id, wf.title, wf.intent))
    cursor.execute("INSERT OR REPLACE INTO workflow_versions (id, workflow_id, version, content_hash, json_data, created_at) VALUES (?, ?, 1, ?, ?, '2026-01-01')",
                   (f"{wf.workflow_id}_v1", wf.workflow_id, wf.content_hash, wf.model_dump_json()))
    conn.commit()
    conn.close()

    req = ReviseWorkflowRequest(
        workflow=wf,
        instruction="Fix step 1: search input element was not found on page",
        provider="gemini"
    )

    res = await revise_workflow(req)
    assert res is not None
    assert "workflow" in res
    revised = res["workflow"]
    assert revised.version == 2
    assert revised.steps[0].target.role == "textbox"
