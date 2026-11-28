# WhistleCode — Nango Integration Guide 🔌

## 1. Overview & Architecture

WhistleCode uses **Nango** as its centralized third-party application integration and authentication layer.

### System Flow
```
 User Prompt in Chat
        │
        ▼
 AI Intent Understanding (backend/app/capabilities/task_understanding.py)
        │
        ▼
 Capability Router (backend/app/capabilities/router.py)
        ├─► If Disconnected ──► Prompts User to Connect via Nango (with Direct Button)
        └─► If Connected ──► Composes Structured Execution Plan
                    │
                    ▼
 Dynamic Tool Registry (backend/app/tools/nango_tools.py & registry.py)
        │
        ▼
 Permission & HMAC Plan Approval Engine (backend/app/approval/service.py)
        │
        ▼
 State Machine Executor (backend/app/executor/state_machine.py)
        │
        ▼
 Nango Proxy Dispatcher (backend/app/integrations/nango/client.py)
        │ (Attaches OAuth Access Token, Handles Refresh Automatically)
        ▼
 External API (Trello, Google Sheets, Gmail, Discord, etc.)
        │
        ▼
 Post-Condition Verification
        │
        ▼
 Verified Result Rendered in UI / Chat
```

---

## 2. Configuration & Secrets

WhistleCode adheres to strict credential security: **API tokens, OAuth credentials, and Nango secret keys NEVER reach the frontend, chat history, or LLM context.**

### Server Environment Variables (`.env`)
```env
# Nango Secret Key (from Nango Cloud Dashboard or Self-Hosted instance)
NANGO_SECRET_KEY=your_nango_secret_key_here

# Optional: Nango Host URL (defaults to https://api.nango.dev for Nango Cloud)
NANGO_HOST=https://api.nango.dev
```

Alternatively, `NANGO_SECRET_KEY` can be securely configured via the WhistleCode Server-Side Vault (`/api/integrations/integ_nango/connect`).

---

## 3. Supported Initial Integrations

| Application | Integration ID | Nango Provider Key | Implemented Tools |
| :--- | :--- | :--- | :--- |
| **Trello** | `integ_trello` | `trello` | `trello.create_card`<br>`trello.update_card`<br>`trello.get_boards`<br>`trello.get_lists`<br>`trello.move_card` |
| **Google Sheets** | `integ_google_sheets` | `google-sheet` | `sheets.read_data`<br>`sheets.create_sheet`<br>`sheets.append_row`<br>`sheets.update_cells` |
| **Gmail** | `integ_gmail` | `google-mail` | `gmail.search_messages`<br>`gmail.read_emails`<br>`gmail.create_draft`<br>`gmail.send_email` *(High risk, requires explicit confirmation)* |
| **Discord** | `integ_discord` | `discord` | `discord.send_message`<br>`discord.get_channels`<br>`discord.get_server_info` |

---

## 4. How to Add a New Integration (e.g., Notion, Jira, Slack)

Adding a new external service requires 4 simple steps:

### Step 1: Map the Provider in `backend/app/integrations/hub.py`
Add the provider to `NANGO_PROVIDER_MAP` and catalog:
```python
NANGO_PROVIDER_MAP["integ_notion"] = "notion"

INITIAL_INTEGRATIONS.append({
    "id": "integ_notion",
    "name": "Notion",
    "description": "Read and write Notion pages and databases.",
    "category": "productivity",
    "status": IntegrationStatus.DISCONNECTED,
    "icon": "Folder",
    "is_mcp": False,
    "endpoint_or_server": "https://api.notion.com",
    "available_tools": [
        {"name": "create_page", "description": "Creates a page in Notion", "required_permissions": ["notion_write"]},
        {"name": "query_database", "description": "Queries a Notion database", "required_permissions": ["notion_read"]}
    ],
    "required_permissions": ["notion_read", "notion_write"],
    "has_credentials": False,
    "config_schema": {"provider_config_key": "notion"}
})
```

### Step 2: Implement Tool Handler in `backend/app/tools/nango_tools.py`
Define Pydantic schema and proxy call:
```python
class NotionCreatePageInput(BaseModel):
    parent_id: str = Field(..., description="Parent database or page ID")
    title: str = Field(..., description="Title of the page")
    content: Optional[str] = None
    connection_id: Optional[str] = "default_user"

async def notion_create_page(args: Dict[str, Any]) -> Dict[str, Any]:
    inp = NotionCreatePageInput(**args)
    client = _get_client()
    res = await client.proxy_request(
        provider_config_key="notion",
        connection_id=inp.connection_id or "default_user",
        endpoint="/v1/pages",
        method="POST",
        json_data={
            "parent": {"database_id": inp.parent_id},
            "properties": {"title": [{"text": {"content": inp.title}}]}
        }
    )
    if not res.get("id"):
        raise ToolExecutionError("Verification failed: Notion did not return page ID.")
    return {
        "verified": True,
        "page_id": res.get("id"),
        "url": res.get("url"),
        "summary": f"Created Notion page '{inp.title}'."
    }
```

### Step 3: Register in `backend/app/tools/registry.py`
Register the `ToolSpec` in `_specs()` and map in `_EXECUTORS`:
```python
ToolSpec(
    id="notion.create_page",
    name="Create Notion page",
    description="Creates a new page in a Notion database.",
    category="productivity",
    input_schema={"type": "object", "properties": {"parent_id": {"type": "string"}, "title": {"type": "string"}}, "required": ["parent_id", "title"]},
    output_schema={"type": "object"},
    required_permissions=["notion_write"],
    integration_id="integ_notion",
    risk="medium"
)
```
And wire the callable:
```python
_EXECUTORS["notion.create_page"] = lambda args: notion_create_page(args)
```

### Step 4: Add Intent Detection in `backend/app/capabilities/router.py`
Add check in `_check_missing_integration` and `_try_compose_plan` so user requests like *"Add a Notion page for project retro"* automatically route to the Notion tool!

---

## 5. Security & Verification Testing

To run the complete automated test suite verifying Nango client, hub, tool execution, and AI routing:
```bash
python -m pytest backend/tests/test_nango_client.py backend/tests/test_nango_hub.py backend/tests/test_nango_tools.py backend/tests/test_nango_ai_routing.py -v
```
To verify the frontend build:
```bash
npm run build
```
