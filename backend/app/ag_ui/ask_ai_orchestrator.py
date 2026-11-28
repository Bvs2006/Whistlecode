from __future__ import annotations

import datetime
import json
import logging
import re
import uuid
from enum import Enum
from typing import Any, AsyncGenerator, Dict, List, Literal, Optional

from pydantic import BaseModel, Field

from ..capabilities.router import RoutingDecisionType, capability_router
from ..capabilities.task_understanding import understand_task
from ..db.database import get_db_connection
from ..generation.ai_provider import OllamaAIWorkflowProvider
from ..integrations.ai_providers import ai_router
from ..integrations.hub import IntegrationHubService
from ..models.workflow import (
    ActionType,
    ParameterDefinition,
    Postcondition,
    RiskLevel,
    Step,
    SurfaceType,
    WorkflowDefinition,
)

logger = logging.getLogger(__name__)


class AskAiOperation(str, Enum):
    SEARCH_CAPABILITIES = "SEARCH_CAPABILITIES"
    GENERAL_CHAT = "GENERAL_CHAT"
    CREATE_WORKFLOW = "CREATE_WORKFLOW"
    MODIFY_WORKFLOW = "MODIFY_WORKFLOW"
    EXECUTE_WORKFLOW = "EXECUTE_WORKFLOW"
    REUSE_RECORDING = "REUSE_RECORDING"
    RECORD_TASK = "RECORD_TASK"
    CONNECT_INTEGRATION = "CONNECT_INTEGRATION"


class AskAiIntent(BaseModel):
    operation: AskAiOperation
    summary: str = ""
    target_integrations: List[str] = Field(default_factory=list)
    target_workflow_hint: Optional[str] = None
    requires_execution: bool = False
    surface: Optional[Literal["browser", "desktop"]] = None
    target_url: Optional[str] = None
    app_name: Optional[str] = None
    parameters: Dict[str, Any] = Field(default_factory=dict)


def _sse(event_type: str, payload: Dict[str, Any]) -> str:
    return f"data: {json.dumps({'type': event_type, **payload}, ensure_ascii=False)}\n\n"


def _extract_json(text: str) -> Dict[str, Any]:
    cleaned = text.strip()
    if cleaned.startswith("```"):
        cleaned = re.sub(r"^```(?:json)?\s*", "", cleaned)
        cleaned = re.sub(r"\s*```$", "", cleaned)
    return json.loads(cleaned.strip())


def _load_live_context(active_workflow: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
    """Reads genuine live integrations, saved workflows, and saved recordings from SQLite."""
    integrations = IntegrationHubService.list_integrations()
    integ_summary = []
    for integ in integrations:
        status_val = getattr(integ.status, "value", str(integ.status))
        integ_summary.append({
            "id": integ.id,
            "name": integ.name,
            "category": integ.category,
            "status": status_val,
            "tools": [t.name for t in integ.available_tools],
        })

    saved_workflows: List[Dict[str, Any]] = []
    saved_recordings: List[Dict[str, Any]] = []
    conn = get_db_connection()
    try:
        wf_rows = conn.execute(
            "SELECT w.id, v.json_data FROM workflows w "
            "JOIN workflow_versions v ON v.workflow_id = w.id "
            "JOIN (SELECT workflow_id, MAX(version) AS version FROM workflow_versions GROUP BY workflow_id) latest "
            "ON latest.workflow_id = v.workflow_id AND latest.version = v.version "
            "ORDER BY v.created_at DESC LIMIT 20"
        ).fetchall()
        for r in wf_rows:
            try:
                wf = WorkflowDefinition.model_validate_json(r["json_data"])
                saved_workflows.append(wf.model_dump())
            except Exception:
                continue

        rec_rows = conn.execute(
            "SELECT id, created_at, task_description, status, target_url "
            "FROM recordings ORDER BY created_at DESC LIMIT 15"
        ).fetchall()
        for r in rec_rows:
            ev_count = conn.execute(
                "SELECT COUNT(*) FROM events WHERE recording_id = ?", (r["id"],)
            ).fetchone()[0]
            saved_recordings.append({
                "id": r["id"],
                "task_description": r["task_description"],
                "status": r["status"],
                "target_url": r["target_url"],
                "created_at": r["created_at"],
                "event_count": ev_count,
            })
    finally:
        conn.close()

    return {
        "integrations": integ_summary,
        "saved_workflows": saved_workflows,
        "saved_recordings": saved_recordings,
        "active_workflow": active_workflow,
    }


def _persist_workflow(wf: WorkflowDefinition) -> None:
    """Persists a new or revised WorkflowDefinition version in SQLite."""
    wf.update_hash()
    now = datetime.datetime.now(datetime.timezone.utc).isoformat()
    conn = get_db_connection()
    try:
        existing = conn.execute(
            "SELECT id FROM workflows WHERE id = ?", (wf.workflow_id,)
        ).fetchone()
        if not existing:
            conn.execute(
                "INSERT INTO workflows (id, title, intent, created_at) VALUES (?, ?, ?, ?)",
                (wf.workflow_id, wf.title, wf.intent, now),
            )
        else:
            conn.execute(
                "UPDATE workflows SET title = ?, intent = ? WHERE id = ?",
                (wf.title, wf.intent, wf.workflow_id),
            )
        ver_id = f"wfv_{uuid.uuid4().hex[:10]}"
        conn.execute(
            "INSERT INTO workflow_versions (id, workflow_id, version, content_hash, json_data, parent_version, change_summary, created_at) "
            "VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
            (
                ver_id,
                wf.workflow_id,
                wf.version,
                wf.content_hash,
                wf.model_dump_json(),
                wf.parent_version,
                wf.change_summary,
                now,
            ),
        )
        conn.commit()
    finally:
        conn.close()


def _build_governance_payload(wf: WorkflowDefinition) -> Dict[str, Any]:
    sensitive_steps = [
        {
            "id": s.id,
            "name": s.name,
            "action": s.action.value if hasattr(s.action, "value") else str(s.action),
            "risk": s.risk.value if hasattr(s.risk, "value") else str(s.risk),
        }
        for s in wf.steps
        if s.enabled and (s.requires_confirmation or s.risk in (RiskLevel.MEDIUM, RiskLevel.HIGH, RiskLevel.CRITICAL))
    ]
    risks = [s.risk.value if hasattr(s.risk, "value") else str(s.risk) for s in wf.steps if s.enabled]
    overall_risk = "critical" if "critical" in risks else "high" if "high" in risks else "medium" if "medium" in risks else "low"
    return {
        "workflow_id": wf.workflow_id,
        "title": wf.title,
        "version": wf.version,
        "content_hash": wf.content_hash,
        "overall_risk": overall_risk,
        "requires_approval": overall_risk in ("medium", "high", "critical") or len(sensitive_steps) > 0,
        "sensitive_steps": sensitive_steps,
        "allowed_origins": wf.allowed_origins,
    }


async def _classify_intent(
    message: str,
    context: Dict[str, Any],
    provider: Optional[str] = None,
) -> AskAiIntent:
    wf_brief = [
        {"id": w["workflow_id"], "title": w["title"], "intent": w.get("intent", "")}
        for w in context["saved_workflows"][:10]
    ]
    rec_brief = [
        {"id": r["id"], "description": r.get("task_description", ""), "url": r.get("target_url", "")}
        for r in context["saved_recordings"][:10]
    ]
    integ_brief = [
        {"id": i["id"], "name": i["name"], "status": i["status"], "tools": i["tools"]}
        for i in context["integrations"]
    ]
    active_title = context["active_workflow"].get("title") if context.get("active_workflow") else None

    system_prompt = (
        "You are WhistleCode's Intent Classifier. Classify the user's message into ONE strict JSON object:\n"
        "{\n"
        '  "operation": "SEARCH_CAPABILITIES" | "GENERAL_CHAT" | "CREATE_WORKFLOW" | "MODIFY_WORKFLOW" | "EXECUTE_WORKFLOW" | "REUSE_RECORDING" | "RECORD_TASK" | "CONNECT_INTEGRATION",\n'
        '  "summary": "1-sentence summary of what the user wants",\n'
        '  "target_integrations": ["integ_trello", "integ_gmail", ...],\n'
        '  "target_workflow_hint": "optional title/id if referencing an existing workflow",\n'
        '  "requires_execution": true | false,\n'
        '  "surface": "browser" | "desktop" | null,\n'
        '  "target_url": "https://... if user wants to record/open a website (e.g. gemini.google.com)",\n'
        '  "app_name": "optional desktop app name if user wants to record a desktop app",\n'
        '  "parameters": {"key": "value"}\n'
        "}\n\n"
        "Classification rules:\n"
        "- 'What can you automate?', 'What tools do you have?', 'Show capabilities' -> SEARCH_CAPABILITIES\n"
        "- Asking to record/teach a task on a website URL or desktop app (e.g. 'record a task to create image in Gemini', 'record how I submit this form', 'record in Notepad') -> RECORD_TASK (extract surface, target_url or app_name)\n"
        "- Creating a new multi-step workflow or asking to 'create a workflow that ...' -> CREATE_WORKFLOW\n"
        "- Adding/removing/editing/updating/fixing a step in an existing/active workflow -> MODIFY_WORKFLOW\n"
        "- Direct action requests like 'Create a Trello card named X', 'Send an email to Y', 'Append row to sheet' -> EXECUTE_WORKFLOW (requires_execution: true)\n"
        "- Running/replaying a previously recorded browser workflow or saved workflow -> REUSE_RECORDING if recording mentioned, else EXECUTE_WORKFLOW\n"
        "- Asking to connect/authorize/setup an integration -> CONNECT_INTEGRATION\n"
        "- Plain conversation, greetings, general questions -> GENERAL_CHAT\n"
        "Output ONLY valid JSON."
    )

    user_prompt = json.dumps({
        "message": message,
        "active_workflow_title": active_title,
        "saved_workflows": wf_brief,
        "saved_recordings": rec_brief,
        "integrations": integ_brief,
    }, ensure_ascii=False)

    raw = await ai_router.generate_text(
        messages=[
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": user_prompt},
        ],
        temperature=0.0,
        max_tokens=512,
        response_format="json_object",
        provider=provider,
    )
    parsed = _extract_json(raw)
    return AskAiIntent.model_validate(parsed)


async def _synthesize_multi_step_workflow(
    message: str,
    context: Dict[str, Any],
    provider: Optional[str] = None,
) -> WorkflowDefinition:
    """Uses LLM to synthesize a structured, schema-validated WorkflowDefinition using registered tools/actions."""
    from ..tools.registry import list_tools, get_tool
    registered_tools = [
        {"id": t.id, "name": t.name, "description": t.description, "integration_id": t.integration_id}
        for t in list_tools() if t.enabled
    ]
    integ_info = [
        {"id": i["id"], "name": i["name"], "status": i["status"], "tools": i["tools"]}
        for i in context["integrations"]
    ]
    allowed_actions = [a.value for a in ActionType]
    system_prompt = (
        "You are WhistleCode's Workflow Architect. Design a clean, executable WorkflowDefinition JSON object.\n"
        "Rules:\n"
        "1. Output ONLY valid JSON matching this schema:\n"
        "{\n"
        '  "title": "Short title",\n'
        '  "intent": "Clear description of goal",\n'
        '  "allowed_origins": [],\n'
        '  "parameters": [{"name": "param_name", "type": "string", "description": "...", "required": true, "default_value": "..."}],\n'
        '  "steps": [\n'
        '    {\n'
        '      "id": "s1",\n'
        '      "name": "Human-readable step name",\n'
        '      "action": "tool_call" | "navigate" | "click" | "type" | "select" | "submit" | "wait_for",\n'
        '      "surface": "file" | "browser",\n'
        '      "args": {"tool": "trello.create_card", "name": "..."},\n'
        '      "risk": "low" | "medium" | "high",\n'
        '      "requires_confirmation": true | false\n'
        "    }\n"
        "  ]\n"
        "}\n"
        f"2. Valid step actions: {allowed_actions}. For delays, use action='wait_for' and args={{'ms': <milliseconds>}}.\n"
        "3. For integration steps, use action='tool_call', surface='file', and put 'tool': '<exact_tool_id>' from registered_tools inside args.\n"
        "4. External write actions (trello.create_card, gmail.send_email, sheets.append_row, discord.send_message) MUST have risk='medium' or 'high' and requires_confirmation=true for sensitive actions like sending emails.\n"
        "5. Never invent nonexistent tools; ONLY use exact tool IDs from registered_tools."
    )
    user_prompt = json.dumps({
        "request": message,
        "available_integrations": integ_info,
        "registered_tools": registered_tools,
    }, ensure_ascii=False)

    raw = await ai_router.generate_text(
        messages=[
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": user_prompt},
        ],
        temperature=0.1,
        max_tokens=1536,
        response_format="json_object",
        provider=provider,
    )
    data = _extract_json(raw)
    steps: List[Step] = []
    for idx, s in enumerate(data.get("steps", [])):
        action_str = str(s.get("action", "tool_call")).lower()
        try:
            action = ActionType(action_str)
        except ValueError:
            action = ActionType.TOOL_CALL
        surface_str = str(s.get("surface", "file")).lower()
        try:
            surface = SurfaceType(surface_str)
        except ValueError:
            surface = SurfaceType.FILE
        risk_str = str(s.get("risk", "medium")).lower()
        try:
            risk = RiskLevel(risk_str)
        except ValueError:
            risk = RiskLevel.MEDIUM
        steps.append(
            Step(
                id=s.get("id") or f"s{idx+1}",
                name=s.get("name") or f"Step {idx+1}",
                action=action,
                surface=surface,
                args=s.get("args") or {},
                risk=risk,
                requires_confirmation=bool(s.get("requires_confirmation", risk in (RiskLevel.HIGH, RiskLevel.CRITICAL))),
            )
        )
    params: List[ParameterDefinition] = []
    for p in data.get("parameters", []):
        if isinstance(p, dict) and p.get("name"):
            params.append(ParameterDefinition(
                name=p["name"],
                type=p.get("type", "string"),
                description=p.get("description", ""),
                required=bool(p.get("required", True)),
                default_value=p.get("default_value"),
            ))
    wf = WorkflowDefinition(
        workflow_id=f"wf_{uuid.uuid4().hex[:10]}",
        title=data.get("title") or message[:60],
        intent=data.get("intent") or message,
        allowed_origins=data.get("allowed_origins") or [],
        parameters=params,
        steps=steps,
        version=1,
    )
    wf.update_hash()
    return wf


async def _modify_existing_workflow(
    current: WorkflowDefinition,
    instruction: str,
    context: Dict[str, Any],
    provider: Optional[str] = None,
) -> WorkflowDefinition:
    """Modifies a WorkflowDefinition using structured LLM editing while preserving unrelated steps."""
    from ..tools.registry import list_tools
    registered_tools = [
        {"id": t.id, "name": t.name, "description": t.description}
        for t in list_tools() if t.enabled
    ]
    integ_info = [
        {"id": i["id"], "name": i["name"], "status": i["status"], "tools": i["tools"]}
        for i in context["integrations"]
    ]
    system_prompt = (
        "You are WhistleCode's Workflow Editor. Modify the supplied workflow according to the user's instruction.\n"
        "Rules:\n"
        "1. Preserve all unrelated existing steps, IDs, args, and order.\n"
        "2. Apply ONLY the requested change (e.g., add a notification step, remove last step, add a 5-minute delay using action='wait_for' args={'ms': 300000}, change argument).\n"
        "3. Output ONLY valid JSON with keys: 'title', 'intent', 'change_summary', 'steps'.\n"
        "4. Each step must have: id, name, action ('tool_call'|'navigate'|'click'|'type'|'select'|'submit'|'wait_for'), surface ('file'|'browser'), args (dict), risk ('low'|'medium'|'high'), requires_confirmation (bool).\n"
        "5. Never invent unregistered tools; ONLY use exact tool IDs from registered_tools."
    )
    user_prompt = json.dumps({
        "instruction": instruction,
        "current_workflow": current.model_dump(),
        "available_integrations": integ_info,
        "registered_tools": registered_tools,
    }, ensure_ascii=False)

    raw = await ai_router.generate_text(
        messages=[
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": user_prompt},
        ],
        temperature=0.1,
        max_tokens=1536,
        response_format="json_object",
        provider=provider,
    )
    data = _extract_json(raw)
    new_steps: List[Step] = []
    for idx, s in enumerate(data.get("steps", [])):
        try:
            action = ActionType(str(s.get("action", "tool_call")).lower())
        except ValueError:
            action = ActionType.TOOL_CALL
        try:
            surface = SurfaceType(str(s.get("surface", "file")).lower())
        except ValueError:
            surface = SurfaceType.FILE
        try:
            risk = RiskLevel(str(s.get("risk", "medium")).lower())
        except ValueError:
            risk = RiskLevel.MEDIUM
        new_steps.append(
            Step(
                id=s.get("id") or f"s{idx+1}",
                name=s.get("name") or f"Step {idx+1}",
                action=action,
                surface=surface,
                args=s.get("args") or {},
                risk=risk,
                requires_confirmation=bool(s.get("requires_confirmation", False)),
            )
        )
    if not new_steps:
        raise ValueError("Modified workflow cannot have zero steps.")

    revised = current.model_copy(deep=True)
    revised.title = data.get("title") or current.title
    revised.intent = data.get("intent") or current.intent
    revised.steps = new_steps
    revised.version = current.version + 1
    revised.parent_version = current.version
    revised.change_summary = data.get("change_summary") or instruction[:200]
    revised.update_hash()
    return revised


async def stream_ask_ai(
    message: str,
    history: List[Dict[str, str]],
    active_workflow: Optional[Dict[str, Any]] = None,
    attachments: Optional[List[Dict[str, Any]]] = None,
    provider: Optional[str] = None,
) -> AsyncGenerator[str, None]:
    """
    Unified Ask AI SSE orchestrator:
    - Streams live Working Process steps
    - Classifies intent via LLM (no brittle regexes)
    - Discovers live capabilities, workflows, recordings, and integrations
    - Creates, modifies, or prepares execution of real workflows
    - Emits structured Workflow, Execution, and Governance previews
    """
    # Step 1: Analyze intent
    yield _sse("process_step", {
        "id": "step_intent",
        "label": "Understanding request & intent",
        "status": "running",
    })
    context = _load_live_context(active_workflow)

    try:
        intent = await _classify_intent(message, context, provider=provider)
        yield _sse("process_step", {
            "id": "step_intent",
            "label": "Understanding request & intent",
            "status": "done",
            "detail": f"Operation: {intent.operation.value}",
        })
    except Exception as exc:
        logger.warning(f"Intent classification fallback: {exc}")
        intent = AskAiIntent(operation=AskAiOperation.GENERAL_CHAT, summary=message)
        yield _sse("process_step", {
            "id": "step_intent",
            "label": "Understanding request & intent",
            "status": "done",
            "detail": "Conversational analysis",
        })

    # Step 2: Inspect live capabilities & state
    yield _sse("process_step", {
        "id": "step_caps",
        "label": "Inspecting integrations, workflows & recordings",
        "status": "running",
    })
    connected_integs = [i for i in context["integrations"] if i["status"] == "connected"]
    yield _sse("process_step", {
        "id": "step_caps",
        "label": "Inspecting integrations, workflows & recordings",
        "status": "done",
        "detail": f"{len(connected_integs)} connected integration(s), {len(context['saved_workflows'])} workflow(s), {len(context['saved_recordings'])} recording(s)",
    })

    # Handler A: SEARCH_CAPABILITIES or GENERAL_CHAT
    if intent.operation in (AskAiOperation.SEARCH_CAPABILITIES, AskAiOperation.GENERAL_CHAT):
        yield _sse("process_step", {
            "id": "step_respond",
            "label": "Synthesizing grounded response",
            "status": "running",
        })
        sys_prompt = (
            "You are WhistleCode's AI Automation Assistant. Be concise, helpful, and use clean Markdown.\n"
            "CRITICAL RULES:\n"
            "1. Only report integrations, workflows, and recordings that actually exist in the supplied live_context.\n"
            "2. Distinguish clearly between CONNECTED integrations (ready to run) and DISCONNECTED integrations (need connecting in Integration Hub).\n"
            "3. Never claim to have executed actions or changed workflows in this conversational response.\n"
            "4. Never refer to yourself as ChronicleAI; you are WhistleCode."
        )
        safe_history = [
            {"role": m["role"], "content": str(m.get("content", ""))[:4000]}
            for m in history[-12:]
            if m.get("role") in ("user", "assistant")
        ]
        llm_messages = [
            {"role": "system", "content": sys_prompt + "\n\nLive WhistleCode Context:\n" + json.dumps({
                "integrations": context["integrations"],
                "saved_workflows": [{"id": w["workflow_id"], "title": w["title"], "steps": len(w.get("steps", []))} for w in context["saved_workflows"]],
                "saved_recordings": context["saved_recordings"],
                "active_workflow": active_workflow.get("title") if active_workflow else None,
            }, ensure_ascii=False)},
            *safe_history,
            {"role": "user", "content": message},
        ]
        try:
            async for delta in ai_router.stream_text(llm_messages, temperature=0.3, provider=provider):
                if delta:
                    yield _sse("text_delta", {"delta": delta})
            yield _sse("process_step", {
                "id": "step_respond",
                "label": "Synthesizing grounded response",
                "status": "done",
            })
        except Exception as exc:
            yield _sse("process_step", {
                "id": "step_respond",
                "label": "Synthesizing grounded response",
                "status": "failed",
                "detail": str(exc),
            })
            yield _sse("error", {"message": f"LLM provider error: {exc}"})
        yield _sse("done", {})
        return

    # Handler B-0: RECORD_TASK (Browser URL or Desktop App demonstration handoff)
    if intent.operation == AskAiOperation.RECORD_TASK:
        surface = intent.surface or ("desktop" if intent.app_name and not intent.target_url else "browser")
        target_url = intent.target_url or ""
        if not target_url and surface == "browser" and "gemini" in message.lower():
            target_url = "https://gemini.google.com"
        target_hints = {
            "urls": [target_url] if target_url else [],
            "app_names": [intent.app_name] if intent.app_name else [],
            "task_description": intent.summary or message,
        }
        yield _sse("needs_recording", {
            "surface": surface,
            "target_hints": target_hints,
            "reason": (
                f"Ready to record '{intent.summary or message}' on "
                + (f"browser ({target_url})" if surface == "browser" and target_url else f"desktop app ({intent.app_name or 'Windows'})" if surface == "desktop" else "browser")
                + "."
            ),
        })
        yield _sse("text_delta", {
            "delta": (
                f"I've prepared **Recording Studio** for **{intent.summary or message}** "
                + (f"at `{target_url}`" if target_url else f"in **{intent.app_name}**" if intent.app_name else f"on **{surface}**")
                + ".\n\nClick **Launch Recording Studio** below to consent and start demonstrating the steps."
            )
        })
        yield _sse("done", {})
        return

    # Handler B: CONNECT_INTEGRATION
    if intent.operation == AskAiOperation.CONNECT_INTEGRATION:
        target = ", ".join(intent.target_integrations) or "your selected integration"
        yield _sse("capability_result", {
            "outcome": "MISSING_INTEGRATION",
            "severity": "amber",
            "reason": f"Connect {target} in the Integration Hub using OAuth before running automated actions.",
        })
        yield _sse("text_delta", {
            "delta": f"To authorize **{target}**, open the **Integration Hub** and click **Connect**. Once authorized, WhistleCode can execute verified actions on your behalf."
        })
        yield _sse("done", {})
        return

    # Handler C: MODIFY_WORKFLOW
    if intent.operation == AskAiOperation.MODIFY_WORKFLOW:
        yield _sse("process_step", {
            "id": "step_modify",
            "label": "Modifying saved workflow definition",
            "status": "running",
        })
        target_wf_dict = active_workflow
        if not target_wf_dict and context["saved_workflows"]:
            # Pick hinted workflow or most recent
            hint = (intent.target_workflow_hint or "").lower()
            target_wf_dict = next(
                (w for w in context["saved_workflows"] if hint and hint in w.get("title", "").lower()),
                context["saved_workflows"][0],
            )
        if not target_wf_dict:
            yield _sse("process_step", {
                "id": "step_modify",
                "label": "Modifying saved workflow definition",
                "status": "failed",
                "detail": "No existing workflow found to modify.",
            })
            yield _sse("text_delta", {
                "delta": "I couldn't find an existing workflow to modify yet. Create or select a workflow first, and I will update its steps."
            })
            yield _sse("done", {})
            return

        try:
            current_wf = WorkflowDefinition.model_validate(target_wf_dict)
            revised_wf = await _modify_existing_workflow(current_wf, message, context, provider=provider)
            _persist_workflow(revised_wf)
            gov = _build_governance_payload(revised_wf)

            yield _sse("process_step", {
                "id": "step_modify",
                "label": "Modifying saved workflow definition",
                "status": "done",
                "detail": f"Saved v{revised_wf.version} ({len(revised_wf.steps)} steps)",
            })
            yield _sse("capability_result", {
                "outcome": "WORKFLOW_MODIFIED",
                "severity": "green",
                "reason": f"Updated '{revised_wf.title}' to v{revised_wf.version} and persisted changes.",
                "matched_workflow_id": revised_wf.workflow_id,
            })
            yield _sse("workflow_preview", {
                "workflow": revised_wf.model_dump(),
                "is_revision": True,
                "summary": revised_wf.change_summary or f"Updated to v{revised_wf.version}",
            })
            yield _sse("governance_preview", gov)
            yield _sse("text_delta", {
                "delta": (
                    f"I updated **{revised_wf.title}** to **v{revised_wf.version}** ({len(revised_wf.steps)} steps) and saved the new version.\n\n"
                    f"**Change applied:** {revised_wf.change_summary}\n\n"
                    "Review the updated **Workflow** and **Governance** preview before approving execution."
                )
            })
        except Exception as exc:
            yield _sse("process_step", {
                "id": "step_modify",
                "label": "Modifying saved workflow definition",
                "status": "failed",
                "detail": str(exc),
            })
            yield _sse("error", {"message": f"Failed to modify workflow: {exc}"})
        yield _sse("done", {})
        return

    # Handler D: REUSE_RECORDING
    if intent.operation == AskAiOperation.REUSE_RECORDING:
        yield _sse("process_step", {
            "id": "step_rec",
            "label": "Searching saved browser recordings",
            "status": "running",
        })
        if not context["saved_recordings"] and not context["saved_workflows"]:
            yield _sse("process_step", {
                "id": "step_rec",
                "label": "Searching saved browser recordings",
                "status": "done",
                "detail": "No saved browser recordings found",
            })
            yield _sse("needs_recording", {
                "surface": "browser",
                "target_hints": {},
                "reason": "You don't have a saved browser recording yet. Record the task once in Recording Studio to make it reusable.",
            })
            yield _sse("text_delta", {
                "delta": "No saved browser recording was found in your workspace yet. Open **Recording Studio** to demonstrate the task once, and I'll convert it into a reusable workflow."
            })
            yield _sse("done", {})
            return

        # Match existing browser workflow if available
        browser_wf_dict = next(
            (w for w in context["saved_workflows"] if w.get("allowed_origins") or any(s.get("surface") == "browser" for s in w.get("steps", []))),
            context["saved_workflows"][0] if context["saved_workflows"] else None,
        )
        if browser_wf_dict:
            wf = WorkflowDefinition.model_validate(browser_wf_dict)
            gov = _build_governance_payload(wf)
            yield _sse("process_step", {
                "id": "step_rec",
                "label": "Searching saved browser recordings",
                "status": "done",
                "detail": f"Matched workflow '{wf.title}'",
            })
            yield _sse("capability_result", {
                "outcome": "EXISTING_WORKFLOW",
                "severity": "green",
                "reason": f"Found saved browser workflow '{wf.title}' ({len(wf.steps)} steps).",
                "surface": "browser",
                "matched_workflow_id": wf.workflow_id,
            })
            yield _sse("workflow_preview", {
                "workflow": wf.model_dump(),
                "is_revision": False,
                "summary": f"Saved workflow ready to run ({len(wf.steps)} steps)",
            })
            yield _sse("governance_preview", gov)
            yield _sse("text_delta", {
                "delta": f"Found your saved workflow **{wf.title}** ({len(wf.steps)} steps). Review the **Workflow** and **Governance** cards to approve & run it."
            })
        else:
            rec = context["saved_recordings"][0]
            yield _sse("process_step", {
                "id": "step_rec",
                "label": "Searching saved browser recordings",
                "status": "done",
                "detail": f"Found recording {rec['id']} ({rec['event_count']} events)",
            })
            yield _sse("text_delta", {
                "delta": f"Found recording **{rec.get('task_description') or rec['id']}** ({rec['event_count']} captured events). Convert it to a structured workflow in **Recording Studio** to execute it."
            })
        yield _sse("done", {})
        return

    # Handler E: CREATE_WORKFLOW or EXECUTE_WORKFLOW
    yield _sse("process_step", {
        "id": "step_plan",
        "label": "Designing execution plan & checking permissions",
        "status": "running",
    })
    try:
        # Check if any required integrations in the request are disconnected
        msg_lower = message.lower()
        missing_integs = []
        checks = [
            ("trello", "integ_trello", "Trello"),
            ("sheet", "integ_google_sheets", "Google Sheets"),
            ("gmail", "integ_gmail", "Gmail"),
            ("email", "integ_gmail", "Gmail"),
            ("discord", "integ_discord", "Discord"),
            ("github", "integ_github", "GitHub"),
        ]
        integ_map = {i["id"]: i for i in context["integrations"]}
        for keyword, iid, label in checks:
            if keyword in msg_lower or iid in intent.target_integrations:
                if integ_map.get(iid, {}).get("status") != "connected":
                    if (iid, label) not in missing_integs:
                        missing_integs.append((iid, label))

        if intent.operation == AskAiOperation.EXECUTE_WORKFLOW and missing_integs:
            iid, label = missing_integs[0]
            yield _sse("process_step", {
                "id": "step_plan",
                "label": "Designing execution plan & checking permissions",
                "status": "failed",
                "detail": f"{label} is not connected",
            })
            yield _sse("capability_result", {
                "outcome": "MISSING_INTEGRATION",
                "severity": "amber",
                "reason": f"{label} is required to run this action, but it is currently disconnected.",
                "missing_integration": iid,
                "integration": integ_map.get(iid),
            })
            yield _sse("text_delta", {
                "delta": (
                    f"I cannot execute this directly yet because **{label}** is not connected.\n\n"
                    f"Click **Connect in Integration Hub** below to authorize **{label}**, then ask me again and I will run it."
                )
            })
            yield _sse("done", {})
            return

        # Synthesize structured workflow (works for both connected integrations and CREATE_WORKFLOW drafts)
        wf = await _synthesize_multi_step_workflow(message, context, provider=provider)
        _persist_workflow(wf)
        gov = _build_governance_payload(wf)

        yield _sse("process_step", {
            "id": "step_plan",
            "label": "Designing execution plan & checking permissions",
            "status": "done",
            "detail": f"Created '{wf.title}' ({len(wf.steps)} steps)",
        })

        if missing_integs:
            missing_names = ", ".join(name for _, name in missing_integs)
            yield _sse("capability_result", {
                "outcome": "MISSING_INTEGRATION",
                "severity": "amber",
                "reason": f"Workflow draft '{wf.title}' created and saved, but {missing_names} must be connected before running.",
                "missing_integration": missing_integs[0][0],
                "matched_workflow_id": wf.workflow_id,
            })
            extra_note = f"\n\n> ⚠️ **Note:** Connect **{missing_names}** in **Integrations** before running this workflow."
        else:
            yield _sse("capability_result", {
                "outcome": "COMPOSABLE_PLAN",
                "severity": "green",
                "reason": f"Prepared executable workflow '{wf.title}' with {len(wf.steps)} verified step(s).",
                "matched_workflow_id": wf.workflow_id,
            })
            extra_note = "\n\nReview the **Workflow** and **Governance** preview to approve and run."

        yield _sse("workflow_preview", {
            "workflow": wf.model_dump(),
            "is_revision": False,
            "summary": f"Prepared '{wf.title}' ({len(wf.steps)} steps)",
        })
        yield _sse("governance_preview", gov)
        yield _sse("text_delta", {
            "delta": f"I designed and saved workflow **{wf.title}** with **{len(wf.steps)} step(s)**.{extra_note}"
        })
    except Exception as exc:
        yield _sse("process_step", {
            "id": "step_plan",
            "label": "Designing execution plan & checking permissions",
            "status": "failed",
            "detail": str(exc),
        })
        yield _sse("error", {"message": f"Could not prepare workflow: {exc}"})

    yield _sse("done", {})
