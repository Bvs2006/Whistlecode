from __future__ import annotations

from typing import Any, Callable
import inspect

from pydantic import BaseModel, Field

from app.documents.service import DocumentGenerationError, analyze_rows, generate_document
from app.tools.filesystem import FilesystemScopeError, list_directory, read_text, write_text, sandbox_root
from app.tools.nango_tools import (
    ToolExecutionError,
    trello_create_card,
    trello_update_card,
    trello_get_boards,
    trello_get_lists,
    trello_move_card,
    sheets_read_data,
    sheets_create_sheet,
    sheets_append_row,
    sheets_update_cells,
    gmail_search_messages,
    gmail_read_emails,
    gmail_create_draft,
    gmail_send_email,
    discord_send_message,
    discord_get_channels,
    discord_get_server_info,
)


class ToolSpec(BaseModel):
    id: str
    name: str
    description: str
    category: str
    input_schema: dict[str, Any] = Field(default_factory=dict)
    output_schema: dict[str, Any] = Field(default_factory=dict)
    required_permissions: list[str]
    integration_id: str
    timeout_seconds: float = 30
    retry_limit: int = 0
    risk: str
    enabled: bool = True


class ToolPermissionError(Exception):
    def __init__(self, missing: list[str]):
        self.missing = missing
        super().__init__("Missing permissions: " + ", ".join(missing))


def _specs() -> list[ToolSpec]:
    return [
        ToolSpec(
            id="fs.list_directory",
            name="List sandbox folder",
            description="Lists files inside the approved WhistleCode sandbox.",
            category="filesystem",
            input_schema={"type": "object", "properties": {"path": {"type": "string"}}},
            output_schema={"type": "object", "properties": {"entries": {"type": "array"}}},
            required_permissions=["read_file"],
            integration_id="integ_local_desktop",
            risk="low",
        ),
        ToolSpec(
            id="fs.read_text",
            name="Read sandbox text",
            description="Reads a text file from the approved sandbox, up to 1 MB.",
            category="filesystem",
            input_schema={"type": "object", "properties": {"path": {"type": "string"}}, "required": ["path"]},
            output_schema={"type": "object", "properties": {"text": {"type": "string"}}},
            required_permissions=["read_file"],
            integration_id="integ_local_desktop",
            risk="medium",
        ),
        ToolSpec(
            id="fs.write_text",
            name="Write sandbox text",
            description="Writes a text file inside the approved sandbox.",
            category="filesystem",
            input_schema={"type": "object", "properties": {"path": {"type": "string"}, "text": {"type": "string"}}, "required": ["path", "text"]},
            output_schema={"type": "object", "properties": {"bytes": {"type": "integer"}}},
            required_permissions=["write_file"],
            integration_id="integ_local_desktop",
            risk="high",
        ),
        ToolSpec(
            id="doc.generate_docx",
            name="DOCX generator",
            description="Creates a Word document from the supplied topic and outline.",
            category="documents",
            input_schema={"type": "object", "properties": {"topic": {"type": "string"}, "bullets": {"type": "array"}}, "required": ["topic"]},
            output_schema={"type": "object", "properties": {"download_path": {"type": "string"}}},
            required_permissions=["write_file"],
            integration_id="integ_local_desktop",
            risk="medium",
        ),
        ToolSpec(
            id="doc.generate_pptx",
            name="PPTX generator",
            description="Creates an editable PowerPoint file from the supplied outline.",
            category="documents",
            input_schema={"type": "object", "properties": {"topic": {"type": "string"}, "slide_count": {"type": "integer"}}, "required": ["topic"]},
            output_schema={"type": "object", "properties": {"download_path": {"type": "string"}}},
            required_permissions=["write_file"],
            integration_id="integ_local_desktop",
            risk="medium",
        ),
        ToolSpec(
            id="doc.generate_pdf",
            name="PDF generator",
            description="Creates a PDF from the supplied notes.",
            category="documents",
            input_schema={"type": "object", "properties": {"topic": {"type": "string"}, "bullets": {"type": "array"}}, "required": ["topic"]},
            output_schema={"type": "object", "properties": {"download_path": {"type": "string"}}},
            required_permissions=["write_file"],
            integration_id="integ_local_desktop",
            risk="medium",
        ),
        ToolSpec(
            id="doc.analyze_xlsx",
            name="Excel analyst",
            description="Sums numeric columns in supplied rows and writes an xlsx report.",
            category="documents",
            input_schema={"type": "object", "properties": {"topic": {"type": "string"}, "rows": {"type": "array"}}, "required": ["topic", "rows"]},
            output_schema={"type": "object", "properties": {"analysis": {"type": "object"}}},
            required_permissions=["write_file"],
            integration_id="integ_local_desktop",
            risk="medium",
        ),
        ToolSpec(
            id="browser.navigate",
            name="Open website",
            description="Opens a website in a controlled Chromium session and returns page metadata.",
            category="browser",
            input_schema={"type": "object", "properties": {"url": {"type": "string"}}, "required": ["url"]},
            output_schema={"type": "object", "properties": {"url": {"type": "string"}, "title": {"type": "string"}}},
            required_permissions=["browser_control"],
            integration_id="integ_browser",
            risk="high",
            enabled=True,
        ),
        ToolSpec(
            id="browser.extract",
            name="Extract page text",
            description="Reads visible text from a website after navigating to it.",
            category="browser",
            input_schema={"type": "object", "properties": {"url": {"type": "string"}}, "required": ["url"]},
            output_schema={"type": "object", "properties": {"title": {"type": "string"}, "text": {"type": "string"}}},
            required_permissions=["browser_control", "network_access"],
            integration_id="integ_browser",
            risk="medium",
            enabled=True,
        ),
        ToolSpec(
            id="browser.screenshot",
            name="Capture browser screenshot",
            description="Captures a screenshot of a website in a temporary Chromium session.",
            category="browser",
            input_schema={"type": "object", "properties": {"url": {"type": "string"}}, "required": ["url"]},
            output_schema={"type": "object", "properties": {"download_path": {"type": "string"}}},
            required_permissions=["browser_control", "network_access"],
            integration_id="integ_browser",
            risk="medium",
            enabled=True,
        ),
        ToolSpec(
            id="mcp.call_tool",
            name="Call MCP tool",
            description="Registered but disabled. Newly discovered MCP tools are not executed automatically.",
            category="mcp",
            input_schema={"type": "object", "properties": {"server_id": {"type": "string"}, "tool_name": {"type": "string"}}},
            output_schema={"type": "object"},
            required_permissions=["mcp_execution"],
            integration_id="integ_mcp_servers",
            risk="high",
            enabled=False,
        ),
        # --- TRELLO TOOLS ---
        ToolSpec(
            id="trello.create_card",
            name="Create Trello card",
            description="Creates a new card on a specified Trello list.",
            category="productivity",
            input_schema={"type": "object", "properties": {"name": {"type": "string"}, "idList": {"type": "string"}, "desc": {"type": "string"}, "due": {"type": "string"}}, "required": ["name", "idList"]},
            output_schema={"type": "object", "properties": {"card_id": {"type": "string"}, "name": {"type": "string"}, "url": {"type": "string"}}},
            required_permissions=["trello_write"],
            integration_id="integ_trello",
            risk="medium",
        ),
        ToolSpec(
            id="trello.update_card",
            name="Update Trello card",
            description="Updates an existing card's name, description, or closed status.",
            category="productivity",
            input_schema={"type": "object", "properties": {"card_id": {"type": "string"}, "name": {"type": "string"}, "desc": {"type": "string"}, "closed": {"type": "boolean"}}, "required": ["card_id"]},
            output_schema={"type": "object"},
            required_permissions=["trello_write"],
            integration_id="integ_trello",
            risk="medium",
        ),
        ToolSpec(
            id="trello.get_boards",
            name="Get Trello boards",
            description="Retrieves boards accessible to the connected user.",
            category="productivity",
            input_schema={"type": "object", "properties": {"filter": {"type": "string"}}},
            output_schema={"type": "object", "properties": {"boards": {"type": "array"}}},
            required_permissions=["trello_read"],
            integration_id="integ_trello",
            risk="low",
        ),
        ToolSpec(
            id="trello.get_lists",
            name="Get Trello lists",
            description="Retrieves lists on a specific Trello board.",
            category="productivity",
            input_schema={"type": "object", "properties": {"board_id": {"type": "string"}}, "required": ["board_id"]},
            output_schema={"type": "object", "properties": {"lists": {"type": "array"}}},
            required_permissions=["trello_read"],
            integration_id="integ_trello",
            risk="low",
        ),
        ToolSpec(
            id="trello.move_card",
            name="Move Trello card",
            description="Moves a card to a different list.",
            category="productivity",
            input_schema={"type": "object", "properties": {"card_id": {"type": "string"}, "idList": {"type": "string"}}, "required": ["card_id", "idList"]},
            output_schema={"type": "object"},
            required_permissions=["trello_write"],
            integration_id="integ_trello",
            risk="medium",
        ),
        # --- GOOGLE SHEETS TOOLS ---
        ToolSpec(
            id="sheets.read_data",
            name="Read Google Sheet data",
            description="Reads values from a specified range in a Google Sheet.",
            category="google_workspace",
            input_schema={"type": "object", "properties": {"spreadsheet_id": {"type": "string"}, "range": {"type": "string"}}, "required": ["spreadsheet_id", "range"]},
            output_schema={"type": "object", "properties": {"values": {"type": "array"}}},
            required_permissions=["read_sheets"],
            integration_id="integ_google_sheets",
            risk="low",
        ),
        ToolSpec(
            id="sheets.create_sheet",
            name="Create Google Spreadsheet",
            description="Creates a new Google Spreadsheet with a title.",
            category="google_workspace",
            input_schema={"type": "object", "properties": {"title": {"type": "string"}}, "required": ["title"]},
            output_schema={"type": "object", "properties": {"spreadsheet_id": {"type": "string"}}},
            required_permissions=["write_sheets"],
            integration_id="integ_google_sheets",
            risk="medium",
        ),
        ToolSpec(
            id="sheets.append_row",
            name="Append Google Sheet row",
            description="Appends row data to a Google Spreadsheet.",
            category="google_workspace",
            input_schema={"type": "object", "properties": {"spreadsheet_id": {"type": "string"}, "values": {"type": "array"}, "range": {"type": "string"}}, "required": ["spreadsheet_id", "values"]},
            output_schema={"type": "object", "properties": {"updated_rows": {"type": "integer"}}},
            required_permissions=["write_sheets"],
            integration_id="integ_google_sheets",
            risk="medium",
        ),
        ToolSpec(
            id="sheets.update_cells",
            name="Update Google Sheet cells",
            description="Updates cell values in a specified range.",
            category="google_workspace",
            input_schema={"type": "object", "properties": {"spreadsheet_id": {"type": "string"}, "range": {"type": "string"}, "values": {"type": "array"}}, "required": ["spreadsheet_id", "range", "values"]},
            output_schema={"type": "object", "properties": {"updated_cells": {"type": "integer"}}},
            required_permissions=["write_sheets"],
            integration_id="integ_google_sheets",
            risk="medium",
        ),
        # --- GMAIL TOOLS ---
        ToolSpec(
            id="gmail.search_messages",
            name="Search Gmail messages",
            description="Searches Gmail messages matching a query.",
            category="google_workspace",
            input_schema={"type": "object", "properties": {"query": {"type": "string"}, "max_results": {"type": "integer"}}, "required": ["query"]},
            output_schema={"type": "object", "properties": {"messages": {"type": "array"}}},
            required_permissions=["read_email"],
            integration_id="integ_gmail",
            risk="low",
        ),
        ToolSpec(
            id="gmail.read_emails",
            name="Read Gmail email",
            description="Reads headers and snippet of an email message.",
            category="google_workspace",
            input_schema={"type": "object", "properties": {"message_id": {"type": "string"}}, "required": ["message_id"]},
            output_schema={"type": "object", "properties": {"subject": {"type": "string"}, "from": {"type": "string"}, "snippet": {"type": "string"}}},
            required_permissions=["read_email"],
            integration_id="integ_gmail",
            risk="medium",
        ),
        ToolSpec(
            id="gmail.create_draft",
            name="Create Gmail draft",
            description="Creates an email draft without sending.",
            category="google_workspace",
            input_schema={"type": "object", "properties": {"to": {"type": "string"}, "subject": {"type": "string"}, "body": {"type": "string"}}, "required": ["to", "subject", "body"]},
            output_schema={"type": "object", "properties": {"draft_id": {"type": "string"}}},
            required_permissions=["draft_email"],
            integration_id="integ_gmail",
            risk="medium",
        ),
        ToolSpec(
            id="gmail.send_email",
            name="Send Gmail email",
            description="Sends an email via Gmail. Explicit user approval is required.",
            category="google_workspace",
            input_schema={"type": "object", "properties": {"to": {"type": "string"}, "subject": {"type": "string"}, "body": {"type": "string"}}, "required": ["to", "subject", "body"]},
            output_schema={"type": "object", "properties": {"message_id": {"type": "string"}}},
            required_permissions=["send_email"],
            integration_id="integ_gmail",
            risk="high",
        ),
        # --- DISCORD TOOLS ---
        ToolSpec(
            id="discord.send_message",
            name="Send Discord message",
            description="Posts a text message to an approved Discord channel.",
            category="communication",
            input_schema={"type": "object", "properties": {"channel_id": {"type": "string"}, "content": {"type": "string"}}, "required": ["channel_id", "content"]},
            output_schema={"type": "object", "properties": {"message_id": {"type": "string"}}},
            required_permissions=["discord_write"],
            integration_id="integ_discord",
            risk="medium",
        ),
        ToolSpec(
            id="discord.get_channels",
            name="Get Discord channels",
            description="Lists channels in an authorized Discord server.",
            category="communication",
            input_schema={"type": "object", "properties": {"guild_id": {"type": "string"}}, "required": ["guild_id"]},
            output_schema={"type": "object", "properties": {"channels": {"type": "array"}}},
            required_permissions=["discord_read"],
            integration_id="integ_discord",
            risk="low",
        ),
        ToolSpec(
            id="discord.get_server_info",
            name="Get Discord server info",
            description="Retrieves metadata for an authorized Discord server.",
            category="communication",
            input_schema={"type": "object", "properties": {"guild_id": {"type": "string"}}, "required": ["guild_id"]},
            output_schema={"type": "object", "properties": {"guild_id": {"type": "string"}, "name": {"type": "string"}}},
            required_permissions=["discord_read"],
            integration_id="integ_discord",
            risk="low",
        ),
    ]


TOOLS: dict[str, ToolSpec] = {spec.id: spec for spec in _specs()}

_EXECUTORS: dict[str, Callable[[dict[str, Any]], Any]] = {
    "fs.list_directory": lambda args: list_directory(str(args.get("path") or "")),
    "fs.read_text": lambda args: read_text(str(args.get("path") or "")),
    "fs.write_text": lambda args: write_text(str(args.get("path") or ""), str(args.get("text") or "")),
    "doc.generate_docx": lambda args: generate_document("docx", args),
    "doc.generate_pptx": lambda args: generate_document("pptx", args),
    "doc.generate_pdf": lambda args: generate_document("pdf", args),
    "doc.analyze_xlsx": lambda args: _analyze_and_write(args),
    "browser.navigate": lambda args: _browser_page(args),
    "browser.extract": lambda args: _browser_page(args),
    "browser.screenshot": lambda args: _browser_screenshot(args),
    # Nango Executors
    "trello.create_card": lambda args: trello_create_card(args),
    "trello.update_card": lambda args: trello_update_card(args),
    "trello.get_boards": lambda args: trello_get_boards(args),
    "trello.get_lists": lambda args: trello_get_lists(args),
    "trello.move_card": lambda args: trello_move_card(args),
    "sheets.read_data": lambda args: sheets_read_data(args),
    "sheets.create_sheet": lambda args: sheets_create_sheet(args),
    "sheets.append_row": lambda args: sheets_append_row(args),
    "sheets.update_cells": lambda args: sheets_update_cells(args),
    "gmail.search_messages": lambda args: gmail_search_messages(args),
    "gmail.read_emails": lambda args: gmail_read_emails(args),
    "gmail.create_draft": lambda args: gmail_create_draft(args),
    "gmail.send_email": lambda args: gmail_send_email(args),
    "discord.send_message": lambda args: discord_send_message(args),
    "discord.get_channels": lambda args: discord_get_channels(args),
    "discord.get_server_info": lambda args: discord_get_server_info(args),
}


def list_tools() -> list[ToolSpec]:
    return list(TOOLS.values())


def get_tool(tool_id: str) -> ToolSpec | None:
    return TOOLS.get(tool_id)


async def execute_tool(tool_id: str, arguments: dict[str, Any] | None, granted_permissions: list[str] | None) -> dict[str, Any]:
    spec = TOOLS.get(tool_id)
    if spec is None:
        raise KeyError(tool_id)
    granted = set(granted_permissions or [])
    missing = [permission for permission in spec.required_permissions if permission not in granted]
    if missing:
        raise ToolPermissionError(missing)
    if not spec.enabled:
        return {
            "status": "disabled",
            "tool_id": tool_id,
            "message": spec.description,
        }
    try:
        result = _EXECUTORS[tool_id](arguments or {})
        if inspect.isawaitable(result):
            result = await result
    except (FilesystemScopeError, DocumentGenerationError, ToolExecutionError) as exc:
        return {"status": "error", "tool_id": tool_id, "message": str(exc)}
    return {"status": "success", "tool_id": tool_id, "result": result}


def _browser_url(arguments: dict[str, Any]) -> str:
    url = str(arguments.get("url") or "").strip()
    if not (url.startswith("http://") or url.startswith("https://")):
        raise DocumentGenerationError("Enter a complete browser URL beginning with http:// or https://.")
    return url


async def _browser_page(arguments: dict[str, Any]) -> dict[str, Any]:
    url = _browser_url(arguments)
    try:
        from playwright.async_api import async_playwright
        async with async_playwright() as playwright:
            browser = await playwright.chromium.launch(headless=True)
            try:
                page = await browser.new_page(viewport={"width": 1280, "height": 800})
                await page.goto(url, timeout=20_000, wait_until="domcontentloaded")
                title = await page.title()
                text = await page.evaluate("() => document.body ? document.body.innerText.slice(0, 12000) : ''")
                return {"url": page.url, "title": title, "text": text}
            finally:
                await browser.close()
    except Exception as exc:
        raise DocumentGenerationError(f"Browser action could not be completed: {exc}") from exc


async def _browser_screenshot(arguments: dict[str, Any]) -> dict[str, Any]:
    data = await _browser_page(arguments)
    url = str(data["url"])
    try:
        from playwright.async_api import async_playwright
        import uuid
        root = sandbox_root()
        filename = f"browser-{uuid.uuid4().hex[:10]}.png"
        target = root / filename
        async with async_playwright() as playwright:
            browser = await playwright.chromium.launch(headless=True)
            try:
                page = await browser.new_page(viewport={"width": 1280, "height": 800})
                await page.goto(url, timeout=20_000, wait_until="domcontentloaded")
                await page.screenshot(path=str(target), full_page=True)
            finally:
                await browser.close()
        return {"download_path": f"/api/artifacts/{filename}", "filename": filename, "url": url, "title": data["title"]}
    except Exception as exc:
        raise DocumentGenerationError(f"Screenshot could not be captured: {exc}") from exc


def _analyze_and_write(arguments: dict[str, Any]) -> dict[str, Any]:
    rows = arguments.get("rows")
    if not isinstance(rows, list):
        raise DocumentGenerationError("rows must be a list of rows.")
    analysis = analyze_rows(rows)
    artifact = generate_document("xlsx", arguments)
    artifact["analysis"] = analysis
    return artifact
