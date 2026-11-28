from __future__ import annotations
import json
import sqlite3
import datetime
import os
import secrets
import urllib.parse
import httpx
from typing import List, Optional, Dict, Any
from app.credentials.store import CredentialStoreError, delete_secret, has_secret, put_secret
from app.db.database import get_db
from app.integrations.probes import get_credential_metadata, local_availability, playwright_available, probe_integration
from app.models.integration import IntegrationDefinition, IntegrationStatus, IntegrationToolSchema
from app.tools.filesystem import sandbox_root


INITIAL_INTEGRATIONS = [
    {
        "id": "integ_browser",
        "name": "Browser Automation",
        "description": "Headless and live Chromium browser session control via Playwright for web scraping and portal interaction.",
        "category": "browser",
        "status": IntegrationStatus.DISCONNECTED,
        "icon": "Globe",
        "is_mcp": False,
        "endpoint_or_server": "local://playwright",
        "available_tools": [
            {"name": "navigate_url", "description": "Navigates browser to destination URL", "required_permissions": ["browser_control"]},
            {"name": "click_element", "description": "Clicks on element matching selector or text", "required_permissions": ["browser_control"]},
            {"name": "extract_dom_text", "description": "Reads text and table content from web page", "required_permissions": ["browser_control"]},
            {"name": "capture_screenshot", "description": "Takes a visual screenshot of current viewport", "required_permissions": ["browser_control"]}
        ],
        "required_permissions": ["browser_control", "network_access"],
        "has_credentials": False,
        "config_schema": {"headless": "boolean", "timeout_ms": "number"}
    },
    {
        "id": "integ_gmail",
        "name": "Gmail",
        "description": "Connects to Google Workspace to read, triage, draft, and archive incoming correspondence.",
        "category": "google_workspace",
        "status": IntegrationStatus.DISCONNECTED,
        "icon": "Mail",
        "is_mcp": False,
        "endpoint_or_server": "https://gmail.googleapis.com",
        "available_tools": [
            {"name": "search_messages", "description": "Search inbox by sender, subject, date, or label", "required_permissions": ["read_email"]},
            {"name": "get_attachment", "description": "Download invoice and document attachments", "required_permissions": ["read_email", "write_file"]},
            {"name": "draft_reply", "description": "Prepares drafted response email for user review", "required_permissions": ["draft_email"]}
        ],
        "required_permissions": ["read_email", "draft_email"],
        "has_credentials": False,
        "config_schema": {"mailbox": "string", "sync_interval_mins": "number"}
    },
    {
        "id": "integ_local_desktop",
        "name": "Local Desktop & Filesystem",
        "description": "Controlled file reading, writing, and directory organization in approved workspace folders.",
        "category": "system",
        "status": IntegrationStatus.DISCONNECTED,
        "icon": "Folder",
        "is_mcp": False,
        "endpoint_or_server": "local://filesystem",
        "available_tools": [
            {"name": "read_file", "description": "Reads file contents in safe workspace folder", "required_permissions": ["read_file"]},
            {"name": "write_file", "description": "Writes file contents or moves files", "required_permissions": ["write_file"]},
            {"name": "list_directory", "description": "Lists contents of approved workspace folder", "required_permissions": ["read_file"]}
        ],
        "required_permissions": ["read_file", "write_file"],
        "has_credentials": False,
        "config_schema": {"allowed_directories": "array"}
    },
    {
        "id": "integ_gdrive",
        "name": "Google Drive",
        "description": "Cloud document storage, folder synchronization, and collaborative spreadsheet access.",
        "category": "google_workspace",
        "status": IntegrationStatus.DISCONNECTED,
        "icon": "HardDrive",
        "is_mcp": False,
        "endpoint_or_server": "https://www.googleapis.com/drive/v3",
        "available_tools": [
            {"name": "upload_file", "description": "Uploads local file to target Drive folder", "required_permissions": ["write_drive"]},
            {"name": "search_files", "description": "Searches files and folders in Drive", "required_permissions": ["read_drive"]}
        ],
        "required_permissions": ["read_drive", "write_drive"],
        "has_credentials": False,
        "config_schema": {"root_folder_id": "string"}
    },
    {
        "id": "integ_gcalendar",
        "name": "Google Calendar",
        "description": "Meeting scheduling, conflict resolution, and calendar agenda summaries.",
        "category": "google_workspace",
        "status": IntegrationStatus.DISCONNECTED,
        "icon": "Calendar",
        "is_mcp": False,
        "endpoint_or_server": "https://www.googleapis.com/calendar/v3",
        "available_tools": [
            {"name": "list_events", "description": "Retrieves upcoming calendar meetings", "required_permissions": ["read_calendar"]},
            {"name": "create_event", "description": "Schedules meeting invitation", "required_permissions": ["write_calendar"]}
        ],
        "required_permissions": ["read_calendar", "write_calendar"],
        "has_credentials": False,
        "config_schema": {"calendar_id": "string"}
    },
    {
        "id": "integ_github",
        "name": "GitHub",
        "description": "Issue tracking, PR reviews, workflow CI/CD status inspection, and repository comments.",
        "category": "developer",
        "status": IntegrationStatus.DISCONNECTED,
        "icon": "Github",
        "is_mcp": False,
        "endpoint_or_server": "https://api.github.com",
        "available_tools": [
            {"name": "list_issues", "description": "Fetches repo issues by label or milestone", "required_permissions": ["read_github"]},
            {"name": "create_comment", "description": "Posts reply or label on GitHub issue", "required_permissions": ["write_github"]}
        ],
        "required_permissions": ["read_github", "write_github"],
        "has_credentials": False,
        "config_schema": {"repository": "string", "default_branch": "string"}
    },
    {
        "id": "integ_microsoft",
        "name": "Microsoft 365",
        "description": "Connect Outlook, OneDrive, and Microsoft Calendar through Microsoft identity sign-in.",
        "category": "microsoft_workspace",
        "status": IntegrationStatus.DISCONNECTED,
        "icon": "Calendar",
        "is_mcp": False,
        "endpoint_or_server": "https://graph.microsoft.com",
        "available_tools": [
            {"name": "read_mail", "description": "Reads approved Outlook messages", "required_permissions": ["read_email"]},
            {"name": "list_files", "description": "Lists approved OneDrive files", "required_permissions": ["read_drive"]},
            {"name": "create_event", "description": "Creates a calendar event after approval", "required_permissions": ["write_calendar"]}
        ],
        "required_permissions": ["read_email", "read_drive", "write_calendar"],
        "has_credentials": False,
        "config_schema": {}
    },
    {
        "id": "integ_slack",
        "name": "Slack",
        "description": "Slack workspace connection for posting approved notifications and reading channel metadata.",
        "category": "communication",
        "status": IntegrationStatus.DISCONNECTED,
        "icon": "Mail",
        "is_mcp": False,
        "endpoint_or_server": "https://slack.com/api",
        "available_tools": [
            {"name": "post_message", "description": "Posts a message to an approved Slack channel", "required_permissions": ["write_slack"]},
            {"name": "list_channels", "description": "Lists channels visible to the connected Slack app", "required_permissions": ["read_slack"]}
        ],
        "required_permissions": ["read_slack", "write_slack"],
        "has_credentials": False,
        "config_schema": {"api_key": "secret", "default_channel": "string"}
    },
    {
        "id": "integ_mcp_servers",
        "name": "MCP Server Connector",
        "description": "Model Context Protocol client for connecting any local or remote stdio/SSE MCP server tools.",
        "category": "mcp",
        "status": IntegrationStatus.DISCONNECTED,
        "icon": "Layers",
        "is_mcp": True,
        "endpoint_or_server": "stdio://mcp_runner",
        "available_tools": [
            {"name": "mcp_list_tools", "description": "Dynamically discovers tools from registered MCP servers", "required_permissions": ["mcp_discovery"]},
            {"name": "mcp_call_tool", "description": "Executes MCP tool with typed JSON arguments", "required_permissions": ["mcp_execution"]}
        ],
        "required_permissions": ["mcp_discovery", "mcp_execution"],
        "has_credentials": False,
        "config_schema": {"servers": "array"}
    },
    {
        "id": "integ_gemini",
        "name": "Google Gemini",
        "description": "Primary model provider. Connects only after a stored API key is accepted by Google.",
        "category": "ai_provider",
        "status": IntegrationStatus.DISCONNECTED,
        "icon": "Spark",
        "is_mcp": False,
        "endpoint_or_server": "https://generativelanguage.googleapis.com",
        "available_tools": [
            {"name": "generate_text", "description": "Sends a prompt to Gemini when a key is configured", "required_permissions": ["ai_generate"]}
        ],
        "required_permissions": ["ai_generate"],
        "has_credentials": False,
        "config_schema": {"api_key": "secret", "model": "string"}
    },
    {
        "id": "integ_groq",
        "name": "Groq",
        "description": "Optional fallback model provider. Stays disconnected until a Groq API key passes a live check.",
        "category": "ai_provider",
        "status": IntegrationStatus.DISCONNECTED,
        "icon": "Zap",
        "is_mcp": False,
        "endpoint_or_server": "https://api.groq.com",
        "available_tools": [
            {"name": "generate_text", "description": "Sends a prompt to Groq when a key is configured", "required_permissions": ["ai_generate"]}
        ],
        "required_permissions": ["ai_generate"],
        "has_credentials": False,
        "config_schema": {"api_key": "secret", "model": "string"}
    },
    {
        "id": "integ_grok",
        "name": "Grok",
        "description": "xAI Grok provider for fast conversational and workflow assistance.",
        "category": "ai_provider",
        "status": IntegrationStatus.DISCONNECTED,
        "icon": "Zap",
        "is_mcp": False,
        "endpoint_or_server": "https://api.x.ai/v1",
        "available_tools": [
            {"name": "generate_text", "description": "Sends a prompt to Grok when a key is configured", "required_permissions": ["ai_generate"]}
        ],
        "required_permissions": ["ai_generate"],
        "has_credentials": False,
        "config_schema": {"api_key": "secret", "model": "string"}
    },
    {
        "id": "integ_ollama",
        "name": "Ollama",
        "description": "Optional local model runtime. Status comes from a live request to the local Ollama service.",
        "category": "ai_provider",
        "status": IntegrationStatus.DISCONNECTED,
        "icon": "Cpu",
        "is_mcp": False,
        "endpoint_or_server": "http://127.0.0.1:11434",
        "available_tools": [
            {"name": "generate_text", "description": "Sends a prompt to a local Ollama model", "required_permissions": ["ai_generate"]}
        ],
        "required_permissions": ["ai_generate"],
        "has_credentials": False,
        "config_schema": {"host": "string", "model": "string"}
    },
    {
        "id": "integ_openrouter",
        "name": "OpenRouter",
        "description": "Future provider slot. It is not connected until an OpenRouter key passes a live model-list check.",
        "category": "ai_provider",
        "status": IntegrationStatus.DISCONNECTED,
        "icon": "Route",
        "is_mcp": False,
        "endpoint_or_server": "https://openrouter.ai/api/v1",
        "available_tools": [
            {"name": "generate_text", "description": "Sends a prompt through OpenRouter when a key is configured", "required_permissions": ["ai_generate"]}
        ],
        "required_permissions": ["ai_generate"],
        "has_credentials": False,
        "config_schema": {"api_key": "secret", "model": "string"}
    },
    {
        "id": "integ_trello",
        "name": "Trello",
        "description": "Create and update cards, organize boards, and move tasks across lists.",
        "category": "productivity",
        "status": IntegrationStatus.DISCONNECTED,
        "icon": "Folder",
        "is_mcp": False,
        "endpoint_or_server": "https://api.trello.com",
        "available_tools": [
            {"name": "create_card", "description": "Create a new Trello card in a list", "required_permissions": ["trello_write"]},
            {"name": "update_card", "description": "Update card name, description, or due date", "required_permissions": ["trello_write"]},
            {"name": "get_boards", "description": "Retrieve user's accessible boards", "required_permissions": ["trello_read"]},
            {"name": "get_lists", "description": "Retrieve lists on a target board", "required_permissions": ["trello_read"]},
            {"name": "move_card", "description": "Move a card to another list or position", "required_permissions": ["trello_write"]}
        ],
        "required_permissions": ["trello_read", "trello_write"],
        "has_credentials": False,
        "config_schema": {"provider_config_key": "trello"}
    },
    {
        "id": "integ_google_sheets",
        "name": "Google Sheets",
        "description": "Read spreadsheet ranges, append rows, update cell values, and create sheets.",
        "category": "google_workspace",
        "status": IntegrationStatus.DISCONNECTED,
        "icon": "HardDrive",
        "is_mcp": False,
        "endpoint_or_server": "https://sheets.googleapis.com",
        "available_tools": [
            {"name": "read_data", "description": "Read row values from a spreadsheet range", "required_permissions": ["read_sheets"]},
            {"name": "append_row", "description": "Append row data to a spreadsheet", "required_permissions": ["write_sheets"]},
            {"name": "update_cells", "description": "Update cell values in specified range", "required_permissions": ["write_sheets"]},
            {"name": "create_sheet", "description": "Create a new Google spreadsheet", "required_permissions": ["write_sheets"]}
        ],
        "required_permissions": ["read_sheets", "write_sheets"],
        "has_credentials": False,
        "config_schema": {"provider_config_key": "google-sheet"}
    },
    {
        "id": "integ_discord",
        "name": "Discord",
        "description": "Send channel messages and retrieve server and channel information.",
        "category": "communication",
        "status": IntegrationStatus.DISCONNECTED,
        "icon": "Mail",
        "is_mcp": False,
        "endpoint_or_server": "https://discord.com/api",
        "available_tools": [
            {"name": "send_message", "description": "Send a message to a Discord channel", "required_permissions": ["discord_write"]},
            {"name": "get_channel_info", "description": "Get Discord channel details and topics", "required_permissions": ["discord_read"]},
            {"name": "get_server_info", "description": "Get Discord guild/server details and role counts", "required_permissions": ["discord_read"]}
        ],
        "required_permissions": ["discord_read", "discord_write"],
        "has_credentials": False,
        "config_schema": {"provider_config_key": "discord"}
    }
]

NANGO_PROVIDER_MAP: dict[str, str] = {
    "integ_trello": "trello",
    "integ_google_sheets": "google-sheet",
    "integ_gmail": "google-mail",
    "integ_discord": "discord",
}

SECRET_INTEGRATIONS = {"integ_gemini", "integ_groq", "integ_grok", "integ_openrouter", "integ_github", "integ_slack"}
EXTERNAL_UNREADY = {"integ_gdrive", "integ_gcalendar", "integ_mcp_servers"}
OAUTH_INTEGRATIONS = {
    "integ_gmail": {
        "authorize": "https://accounts.google.com/o/oauth2/v2/auth",
        "token": "https://oauth2.googleapis.com/token",
        "client_id": "GOOGLE_OAUTH_CLIENT_ID",
        "client_secret": "GOOGLE_OAUTH_CLIENT_SECRET",
        "scopes": "openid email https://www.googleapis.com/auth/gmail.modify https://www.googleapis.com/auth/drive https://www.googleapis.com/auth/calendar",
    },
    "integ_github": {
        "authorize": "https://github.com/login/oauth/authorize",
        "token": "https://github.com/login/oauth/access_token",
        "client_id": "GITHUB_OAUTH_CLIENT_ID",
        "client_secret": "GITHUB_OAUTH_CLIENT_SECRET",
        "scopes": "read:user repo",
    },
    "integ_slack": {
        "authorize": "https://slack.com/oauth/v2/authorize",
        "token": "https://slack.com/api/oauth.v2.access",
        "client_id": "SLACK_OAUTH_CLIENT_ID",
        "client_secret": "SLACK_OAUTH_CLIENT_SECRET",
        "scopes": "chat:write,channels:read,users:read",
    },
    "integ_microsoft": {
        "authorize": "https://login.microsoftonline.com/common/oauth2/v2.0/authorize",
        "token": "https://login.microsoftonline.com/common/oauth2/v2.0/token",
        "client_id": "MICROSOFT_OAUTH_CLIENT_ID",
        "client_secret": "MICROSOFT_OAUTH_CLIENT_SECRET",
        "scopes": "offline_access openid profile User.Read Mail.Read Files.ReadWrite Calendars.ReadWrite",
    },
}


class IntegrationConfigError(Exception):
    def __init__(self, message: str, status_code: int = 409):
        super().__init__(message)
        self.status_code = status_code


class IntegrationHubService:
    @staticmethod
    def oauth_redirect_uri() -> str:
        return os.getenv(
            "WHISTLECODE_OAUTH_REDIRECT_URI",
            "http://127.0.0.1:8000/api/integrations/oauth/callback",
        )

    @classmethod
    def create_oauth_authorization(cls, integ_id: str) -> str:
        config = OAUTH_INTEGRATIONS.get(integ_id)
        current = cls.get_integration(integ_id)
        if not current:
            raise IntegrationConfigError(f"Integration '{integ_id}' not found.", 404)
        if not config:
            raise IntegrationConfigError(f"{current.name} does not support OAuth in this configuration.")
        client_id = os.getenv(config["client_id"])
        client_secret = os.getenv(config["client_secret"])
        if not client_id or not client_secret:
            raise IntegrationConfigError(
                f"{current.name} OAuth is not configured. Set {config['client_id']} and {config['client_secret']} on the server."
            )
        state = secrets.token_urlsafe(32)
        now = datetime.datetime.now(datetime.timezone.utc)
        conn = get_db()
        conn.execute(
            "INSERT INTO integration_oauth_states (state, integration_id, created_at, expires_at) VALUES (?, ?, ?, ?)",
            (state, integ_id, now.isoformat(), (now + datetime.timedelta(minutes=10)).isoformat()),
        )
        conn.commit()
        conn.close()
        params = {
            "client_id": client_id,
            "redirect_uri": cls.oauth_redirect_uri(),
            "response_type": "code",
            "state": state,
            "scope": config["scopes"],
        }
        if integ_id == "integ_gmail":
            params["access_type"] = "offline"
            params["prompt"] = "consent"
        return config["authorize"] + "?" + urllib.parse.urlencode(params)

    @classmethod
    async def complete_oauth(cls, code: str, state: str) -> IntegrationDefinition:
        conn = get_db()
        row = conn.execute(
            "SELECT integration_id, expires_at FROM integration_oauth_states WHERE state = ?",
            (state,),
        ).fetchone()
        conn.execute("DELETE FROM integration_oauth_states WHERE state = ?", (state,))
        conn.commit()
        conn.close()
        if not row or datetime.datetime.fromisoformat(row["expires_at"]) <= datetime.datetime.now(datetime.timezone.utc):
            raise IntegrationConfigError("OAuth state is invalid or expired.", 400)
        integ_id = row["integration_id"]
        config = OAUTH_INTEGRATIONS.get(integ_id)
        client_id = os.getenv(config["client_id"]) if config else None
        client_secret = os.getenv(config["client_secret"]) if config else None
        if not config or not client_id or not client_secret:
            raise IntegrationConfigError("OAuth provider configuration is incomplete.", 503)
        async with httpx.AsyncClient(timeout=20.0) as client:
            response = await client.post(config["token"], data={
                "client_id": client_id,
                "client_secret": client_secret,
                "code": code,
                "redirect_uri": cls.oauth_redirect_uri(),
                "grant_type": "authorization_code",
            }, headers={"Accept": "application/json"})
        if response.status_code >= 400:
            raise IntegrationConfigError("The provider rejected the OAuth sign-in.", 502)
        payload = response.json()
        access_token = payload.get("access_token")
        if not access_token:
            raise IntegrationConfigError("OAuth completed without an access token.", 502)
        put_secret(integ_id, access_token)
        cls._set_status(integ_id, IntegrationStatus.CONNECTED, has_credentials=True)
        result = cls.get_integration(integ_id)
        if not result:
            raise IntegrationConfigError("Connected integration could not be loaded.", 500)
        return result

    @staticmethod
    def _row_to_integration(row: sqlite3.Row) -> IntegrationDefinition:
        tools = []
        if row["available_tools_json"]:
            try:
                raw_tools = json.loads(row["available_tools_json"])
                tools = [IntegrationToolSchema(**t) for t in raw_tools]
            except Exception:
                pass

        return IntegrationDefinition(
            id=row["id"],
            name=row["name"],
            description=row["description"] or "",
            category=row["category"],
            status=IntegrationStatus(row["status"]) if row["status"] in [s.value for s in IntegrationStatus] else IntegrationStatus.DISCONNECTED,
            icon=row["icon"],
            is_mcp=bool(row["is_mcp"]),
            endpoint_or_server=row["endpoint_or_server"],
            available_tools=tools,
            required_permissions=json.loads(row["required_permissions_json"]) if row["required_permissions_json"] else [],
            config_schema=json.loads(row["config_schema_json"]) if row["config_schema_json"] else {},
            has_credentials=bool(row["has_credentials"]),
            last_tested_at=row["last_tested_at"],
            created_at=row["created_at"],
            updated_at=row["updated_at"]
        )

    @classmethod
    def _insert_catalog_item(cls, cursor, item: dict, now: str) -> None:
        cursor.execute("""
            INSERT INTO integrations (
                id, name, description, category, status, icon, is_mcp,
                endpoint_or_server, available_tools_json, required_permissions_json,
                config_schema_json, has_credentials, last_tested_at, created_at, updated_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, (
            item["id"],
            item["name"],
            item["description"],
            item["category"],
            item["status"].value,
            item["icon"],
            1 if item["is_mcp"] else 0,
            item["endpoint_or_server"],
            json.dumps(item["available_tools"]),
            json.dumps(item["required_permissions"]),
            json.dumps(item["config_schema"]),
            1 if item["has_credentials"] else 0,
            None,
            now,
            now
        ))

    @classmethod
    def seed_default_integrations(cls):
        conn = get_db()
        cursor = conn.cursor()
        now = datetime.datetime.now(datetime.timezone.utc).isoformat()
        cursor.execute("SELECT id FROM integrations")
        existing = {row["id"] for row in cursor.fetchall()}
        valid_ids = {item["id"] for item in INITIAL_INTEGRATIONS}
        for obs_id in existing - valid_ids:
            cursor.execute("DELETE FROM integrations WHERE id = ?", (obs_id,))
        for item in INITIAL_INTEGRATIONS:
            if item["id"] not in existing:
                cls._insert_catalog_item(cursor, item, now)
        conn.commit()
        conn.close()
        cls.reconcile_false_connections()

    @classmethod
    def reconcile_false_connections(cls):
        """Clears catalog rows that were marked connected without a real credential or runtime."""
        conn = get_db()
        cursor = conn.cursor()
        now = datetime.datetime.now(datetime.timezone.utc).isoformat()
        for integration_id in SECRET_INTEGRATIONS | EXTERNAL_UNREADY:
            if has_secret(integration_id):
                continue
            cursor.execute("""
                UPDATE integrations
                SET status = 'disconnected', has_credentials = 0, updated_at = ?
                WHERE id = ? AND (status = 'connected' OR has_credentials = 1)
            """, (now, integration_id))
        from app.integrations.nango.client import NangoClient
        if not NangoClient().is_configured():
            for integration_id in NANGO_PROVIDER_MAP:
                cursor.execute("""
                    UPDATE integrations
                    SET status = 'disconnected', has_credentials = 0, updated_at = ?
                    WHERE id = ? AND status = 'connected'
                """, (now, integration_id))
        cursor.execute("""
            UPDATE integrations
            SET has_credentials = 0, updated_at = ?
            WHERE id IN ('integ_browser', 'integ_local_desktop', 'integ_ollama') AND has_credentials = 1
        """, (now,))
        if not playwright_available():
            cursor.execute("""
                UPDATE integrations
                SET status = 'disconnected', updated_at = ?
                WHERE id = 'integ_browser' AND status = 'connected'
            """, (now,))
        conn.commit()
        conn.close()

    @classmethod
    async def sync_live_nango_connections(cls, user_id: str = "default_user") -> None:
        """Dynamically syncs the status of all Nango integrations from the live Nango API."""
        from app.integrations.nango.client import NangoClient
        client = NangoClient()
        if not client.is_configured():
            return
        try:
            conns = await client.list_connections()
            connected_providers = {
                c.provider_config_key for c in conns 
                if getattr(c, "status", None) == "connected" and getattr(c, "connection_id", None) == user_id
            }
            conn = get_db()
            cursor = conn.cursor()
            now = datetime.datetime.now(datetime.timezone.utc).isoformat()
            for integ_id, provider_key in NANGO_PROVIDER_MAP.items():
                target_status = IntegrationStatus.CONNECTED if provider_key in connected_providers else IntegrationStatus.DISCONNECTED
                cursor.execute(
                    "UPDATE integrations SET status = ?, updated_at = ? WHERE id = ?",
                    (target_status.value, now, integ_id)
                )
            conn.commit()
            conn.close()
        except Exception as exc:
            logger.warning(f"Failed to sync live Nango connections: {exc}")

    @classmethod
    def _annotate(cls, integration: IntegrationDefinition) -> IntegrationDefinition:
        availability, detail = local_availability(integration.id)
        integration.availability = availability
        integration.status_detail = detail
        meta = get_credential_metadata(integration.id)
        integration.has_credentials = meta["has_credentials"]
        integration.credential_source = meta["source"]
        integration.masked_credential = meta["masked"]
        if integration.id in EXTERNAL_UNREADY and integration.status == IntegrationStatus.CONNECTED:
            integration.status = IntegrationStatus.DISCONNECTED
        return integration

    @classmethod
    def list_integrations(cls) -> List[IntegrationDefinition]:
        cls.seed_default_integrations()
        conn = get_db()
        cursor = conn.cursor()
        cursor.execute("SELECT * FROM integrations ORDER BY id ASC")
        rows = cursor.fetchall()
        integrations = [cls._annotate(cls._row_to_integration(r)) for r in rows]
        conn.close()
        return integrations

    @classmethod
    def get_integration(cls, integ_id: str) -> Optional[IntegrationDefinition]:
        cls.seed_default_integrations()
        conn = get_db()
        cursor = conn.cursor()
        cursor.execute("SELECT * FROM integrations WHERE id = ?", (integ_id,))
        row = cursor.fetchone()
        conn.close()
        if not row:
            return None
        return cls._annotate(cls._row_to_integration(row))

    @classmethod
    def connect_integration(cls, integ_id: str, config: Optional[Dict[str, Any]] = None) -> Optional[IntegrationDefinition]:
        current = cls.get_integration(integ_id)
        if not current:
            return None
        config = config or {}
        if integ_id in OAUTH_INTEGRATIONS:
            raise IntegrationConfigError(f"{current.name} must be connected using OAuth sign-in.")
        if integ_id in EXTERNAL_UNREADY:
            raise IntegrationConfigError(
                f"{current.name} is not connected. OAuth or an approved MCP server is not configured, so no external call was made."
            )
        if integ_id == "integ_local_desktop":
            sandbox_root()
            cls._set_status(integ_id, IntegrationStatus.CONNECTED, has_credentials=False)
            return cls.get_integration(integ_id)
        if integ_id == "integ_browser":
            if not playwright_available():
                raise IntegrationConfigError("Playwright is not installed, so browser automation cannot be enabled.", 503)
            cls._set_status(integ_id, IntegrationStatus.CONNECTED, has_credentials=False)
            return cls.get_integration(integ_id)
        if integ_id == "integ_ollama":
            cls._set_status(integ_id, IntegrationStatus.CONFIGURING, has_credentials=False)
            return cls.get_integration(integ_id)
        if integ_id in SECRET_INTEGRATIONS:
            api_key = str(config.get("api_key") or config.get("token") or "").strip()
            if api_key:
                try:
                    put_secret(integ_id, api_key)
                except CredentialStoreError as exc:
                    raise IntegrationConfigError(str(exc), 422) from exc
            elif not has_secret(integ_id):
                raise IntegrationConfigError(f"{current.name} needs an API token before it can be connected.")
            cls._set_status(integ_id, IntegrationStatus.CONFIGURING, has_credentials=True)
            return cls.get_integration(integ_id)
        raise IntegrationConfigError(f"{current.name} cannot be marked connected without a live check.")

    @classmethod
    def disconnect_integration(cls, integ_id: str) -> Optional[IntegrationDefinition]:
        delete_secret(integ_id)
        conn = get_db()
        cursor = conn.cursor()
        now = datetime.datetime.now(datetime.timezone.utc).isoformat()
        cursor.execute("""
            UPDATE integrations
            SET status = 'disconnected', has_credentials = 0, updated_at = ?
            WHERE id = ?
        """, (now, integ_id))
        conn.commit()
        conn.close()
        return cls.get_integration(integ_id)

    @classmethod
    def _set_status(cls, integ_id: str, status: IntegrationStatus, has_credentials: bool, tested_at: Optional[str] = None) -> None:
        conn = get_db()
        cursor = conn.cursor()
        now = datetime.datetime.now(datetime.timezone.utc).isoformat()
        cursor.execute("""
            UPDATE integrations
            SET status = ?, has_credentials = ?, last_tested_at = COALESCE(?, last_tested_at), updated_at = ?
            WHERE id = ?
        """, (status.value, 1 if has_credentials else 0, tested_at, now, integ_id))
        conn.commit()
        conn.close()

    @classmethod
    async def test_connection(cls, integ_id: str) -> Dict[str, Any]:
        integ = cls.get_integration(integ_id)
        if not integ:
            return {"status": "error", "code": "not_found", "message": f"Integration {integ_id} not found."}
        result = await probe_integration(integ_id)
        now = datetime.datetime.now(datetime.timezone.utc).isoformat()
        status_value = result.get("status")
        if status_value == "success":
            next_status = IntegrationStatus.CONNECTED
        elif status_value == "error":
            next_status = IntegrationStatus.ERROR
        else:
            next_status = IntegrationStatus.DISCONNECTED
        cls._set_status(integ_id, next_status, has_secret(integ_id), tested_at=now)
        return {
            "status": status_value,
            "integration_id": integ_id,
            "name": integ.name,
            "latency_ms": result.get("latency_ms"),
            "message": result.get("message"),
            "endpoint": result.get("endpoint") or integ.endpoint_or_server,
            "tools_count": len(integ.available_tools),
            "tested_at": now,
        }

    @classmethod
    async def create_nango_session(cls, integ_id: str, user_id: str = "default_user"):
        from app.integrations.nango.client import NangoClient, NangoError
        if integ_id not in NANGO_PROVIDER_MAP:
            raise IntegrationConfigError(f"Integration '{integ_id}' is not managed via Nango.", 400)
        client = NangoClient()
        if not client.is_configured():
            raise IntegrationConfigError(
                "Nango Integration Hub is not configured. Please set NANGO_SECRET_KEY in server environment or vault.",
                503
            )
        provider_config_key = NANGO_PROVIDER_MAP[integ_id]
        try:
            return await client.create_connect_session(
                connection_id=user_id,
                provider_config_key=provider_config_key,
                user_id=user_id,
            )
        except NangoError as exc:
            raise IntegrationConfigError(f"Failed to create Nango Connect session: {exc.message}", exc.status_code) from exc

    @classmethod
    async def disconnect_nango(cls, integ_id: str, user_id: str = "default_user") -> bool:
        from app.integrations.nango.client import NangoClient
        if integ_id not in NANGO_PROVIDER_MAP:
            return False
        client = NangoClient()
        provider_config_key = NANGO_PROVIDER_MAP[integ_id]
        if client.is_configured():
            try:
                await client.delete_connection(connection_id=user_id, provider_config_key=provider_config_key)
            except Exception:
                pass
        cls._set_status(integ_id, IntegrationStatus.DISCONNECTED, has_credentials=False)
        return True
