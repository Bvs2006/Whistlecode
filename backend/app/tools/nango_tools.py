from __future__ import annotations
import base64
from email.mime.text import MIMEText
from typing import Any, Dict, List, Optional
from pydantic import BaseModel, Field, ValidationError
from app.integrations.nango.client import NangoClient, NangoProxyError


class ToolExecutionError(Exception):
    pass


# ============================================================================
# PYDANTIC INPUT SCHEMAS
# ============================================================================

# 1. Trello
class TrelloCreateCardInput(BaseModel):
    name: str = Field(..., description="Title/name of the card")
    idList: str = Field(..., description="Target list ID where card will be created")
    desc: Optional[str] = Field(None, description="Optional card description")
    due: Optional[str] = Field(None, description="Optional ISO due date string")
    connection_id: Optional[str] = "default_user"


class TrelloUpdateCardInput(BaseModel):
    card_id: str = Field(..., description="Trello card ID to update")
    name: Optional[str] = Field(None, description="Updated card title")
    desc: Optional[str] = Field(None, description="Updated card description")
    closed: Optional[bool] = Field(None, description="Archive (true) or unarchive (false)")
    connection_id: Optional[str] = "default_user"


class TrelloGetBoardsInput(BaseModel):
    filter: Optional[str] = "open"
    connection_id: Optional[str] = "default_user"


class TrelloGetListsInput(BaseModel):
    board_id: str = Field(..., description="Target board ID")
    connection_id: Optional[str] = "default_user"


class TrelloMoveCardInput(BaseModel):
    card_id: str = Field(..., description="Trello card ID to move")
    idList: str = Field(..., description="Destination list ID")
    connection_id: Optional[str] = "default_user"


# 2. Google Sheets
class SheetsReadDataInput(BaseModel):
    spreadsheet_id: str = Field(..., description="Google Sheets ID")
    range: str = Field(..., description="A1 range string e.g. 'Sheet1!A1:D10'")
    connection_id: Optional[str] = "default_user"


class SheetsCreateSheetInput(BaseModel):
    title: str = Field(..., description="Title of the new spreadsheet")
    connection_id: Optional[str] = "default_user"


class SheetsAppendRowInput(BaseModel):
    spreadsheet_id: str = Field(..., description="Google Sheets ID")
    range: str = Field("Sheet1!A1", description="Target range / sheet name")
    values: List[Any] = Field(..., description="Row values to append")
    connection_id: Optional[str] = "default_user"


class SheetsUpdateCellsInput(BaseModel):
    spreadsheet_id: str = Field(..., description="Google Sheets ID")
    range: str = Field(..., description="Target A1 range string")
    values: List[List[Any]] = Field(..., description="2D matrix of cell values")
    connection_id: Optional[str] = "default_user"


# 3. Gmail
class GmailSearchMessagesInput(BaseModel):
    query: str = Field(..., description="Search query string e.g. 'from:example.com'")
    max_results: Optional[int] = Field(10, description="Maximum messages to return")
    connection_id: Optional[str] = "default_user"


class GmailReadEmailInput(BaseModel):
    message_id: str = Field(..., description="Gmail message ID")
    connection_id: Optional[str] = "default_user"


class GmailCreateDraftInput(BaseModel):
    to: str = Field(..., description="Recipient email address")
    subject: str = Field(..., description="Email subject line")
    body: str = Field(..., description="Email body text")
    connection_id: Optional[str] = "default_user"


class GmailSendEmailInput(BaseModel):
    to: str = Field(..., description="Recipient email address")
    subject: str = Field(..., description="Email subject line")
    body: str = Field(..., description="Email body text")
    connection_id: Optional[str] = "default_user"


# 4. Discord
class DiscordSendMessageInput(BaseModel):
    channel_id: str = Field(..., description="Discord channel snowflake ID")
    content: str = Field(..., description="Message text content")
    connection_id: Optional[str] = "default_user"


class DiscordGetChannelsInput(BaseModel):
    guild_id: str = Field(..., description="Discord guild/server ID")
    connection_id: Optional[str] = "default_user"


class DiscordGetServerInfoInput(BaseModel):
    guild_id: str = Field(..., description="Discord guild/server ID")
    connection_id: Optional[str] = "default_user"


# ============================================================================
# DETERMINISTIC EXECUTION & VERIFICATION HANDLERS
# ============================================================================

def _get_client() -> NangoClient:
    client = NangoClient()
    if not client.is_configured():
        raise ToolExecutionError("Nango Integration Hub is not configured on the server. Set NANGO_SECRET_KEY.")
    return client


# --- TRELLO HANDLERS ---

async def trello_create_card(args: Dict[str, Any]) -> Dict[str, Any]:
    try:
        inp = TrelloCreateCardInput(**args)
    except ValidationError as e:
        raise ToolExecutionError(f"Invalid Trello create card arguments: {e}") from e

    client = _get_client()
    payload = {"name": inp.name, "idList": inp.idList}
    if inp.desc:
        payload["desc"] = inp.desc
    if inp.due:
        payload["due"] = inp.due

    res = await client.proxy_request(
        provider_config_key="trello",
        connection_id=inp.connection_id or "default_user",
        endpoint="/1/cards",
        method="POST",
        params=payload,
    )

    card_id = res.get("id")
    if not card_id:
        raise ToolExecutionError(f"Verification failed: Trello did not return a valid card ID. Response: {res}")

    return {
        "verified": True,
        "card_id": card_id,
        "name": res.get("name"),
        "url": res.get("shortUrl") or res.get("url"),
        "idList": res.get("idList"),
        "summary": f"Created Trello card '{res.get('name')}' (ID: {card_id}).",
    }


async def trello_update_card(args: Dict[str, Any]) -> Dict[str, Any]:
    try:
        inp = TrelloUpdateCardInput(**args)
    except ValidationError as e:
        raise ToolExecutionError(f"Invalid Trello update card arguments: {e}") from e

    client = _get_client()
    payload = {}
    if inp.name is not None:
        payload["name"] = inp.name
    if inp.desc is not None:
        payload["desc"] = inp.desc
    if inp.closed is not None:
        payload["closed"] = inp.closed

    res = await client.proxy_request(
        provider_config_key="trello",
        connection_id=inp.connection_id or "default_user",
        endpoint=f"/1/cards/{inp.card_id}",
        method="PUT",
        params=payload,
    )

    if res.get("id") != inp.card_id:
        raise ToolExecutionError(f"Verification failed: Updated card ID does not match {inp.card_id}.")

    return {
        "verified": True,
        "card_id": inp.card_id,
        "name": res.get("name"),
        "closed": res.get("closed"),
        "summary": f"Updated Trello card '{res.get('name')}' (ID: {inp.card_id}).",
    }


async def trello_get_boards(args: Dict[str, Any]) -> Dict[str, Any]:
    try:
        inp = TrelloGetBoardsInput(**args)
    except ValidationError as e:
        raise ToolExecutionError(f"Invalid Trello get boards arguments: {e}") from e

    client = _get_client()
    res = await client.proxy_request(
        provider_config_key="trello",
        connection_id=inp.connection_id or "default_user",
        endpoint="/1/members/me/boards",
        method="GET",
        params={"filter": inp.filter},
    )

    boards = res if isinstance(res, list) else []
    return {
        "verified": True,
        "count": len(boards),
        "boards": [{"id": b.get("id"), "name": b.get("name"), "url": b.get("url")} for b in boards],
        "summary": f"Retrieved {len(boards)} Trello board(s).",
    }


async def trello_get_lists(args: Dict[str, Any]) -> Dict[str, Any]:
    try:
        inp = TrelloGetListsInput(**args)
    except ValidationError as e:
        raise ToolExecutionError(f"Invalid Trello get lists arguments: {e}") from e

    client = _get_client()
    res = await client.proxy_request(
        provider_config_key="trello",
        connection_id=inp.connection_id or "default_user",
        endpoint=f"/1/boards/{inp.board_id}/lists",
        method="GET",
    )

    lists = res if isinstance(res, list) else []
    return {
        "verified": True,
        "board_id": inp.board_id,
        "count": len(lists),
        "lists": [{"id": l.get("id"), "name": l.get("name")} for l in lists],
        "summary": f"Retrieved {len(lists)} list(s) for board {inp.board_id}.",
    }


async def trello_move_card(args: Dict[str, Any]) -> Dict[str, Any]:
    try:
        inp = TrelloMoveCardInput(**args)
    except ValidationError as e:
        raise ToolExecutionError(f"Invalid Trello move card arguments: {e}") from e

    client = _get_client()
    res = await client.proxy_request(
        provider_config_key="trello",
        connection_id=inp.connection_id or "default_user",
        endpoint=f"/1/cards/{inp.card_id}",
        method="PUT",
        params={"idList": inp.idList},
    )

    if res.get("idList") != inp.idList:
        raise ToolExecutionError(f"Verification failed: Card {inp.card_id} was not moved to list {inp.idList}.")

    return {
        "verified": True,
        "card_id": inp.card_id,
        "idList": inp.idList,
        "summary": f"Moved card {inp.card_id} to list {inp.idList}.",
    }


# --- GOOGLE SHEETS HANDLERS ---

async def sheets_read_data(args: Dict[str, Any]) -> Dict[str, Any]:
    try:
        inp = SheetsReadDataInput(**args)
    except ValidationError as e:
        raise ToolExecutionError(f"Invalid Sheets read arguments: {e}") from e

    client = _get_client()
    res = await client.proxy_request(
        provider_config_key="google-sheet",
        connection_id=inp.connection_id or "default_user",
        endpoint=f"/v4/spreadsheets/{inp.spreadsheet_id}/values/{inp.range}",
        method="GET",
    )

    values = res.get("values", [])
    return {
        "verified": True,
        "spreadsheet_id": inp.spreadsheet_id,
        "range": res.get("range") or inp.range,
        "row_count": len(values),
        "values": values,
        "summary": f"Read {len(values)} row(s) from {inp.range}.",
    }


async def sheets_create_sheet(args: Dict[str, Any]) -> Dict[str, Any]:
    try:
        inp = SheetsCreateSheetInput(**args)
    except ValidationError as e:
        raise ToolExecutionError(f"Invalid Sheets create arguments: {e}") from e

    client = _get_client()
    res = await client.proxy_request(
        provider_config_key="google-sheet",
        connection_id=inp.connection_id or "default_user",
        endpoint="/v4/spreadsheets",
        method="POST",
        json_data={"properties": {"title": inp.title}},
    )

    sheet_id = res.get("spreadsheetId")
    if not sheet_id:
        raise ToolExecutionError("Verification failed: Google Sheets did not return a spreadsheetId.")

    return {
        "verified": True,
        "spreadsheet_id": sheet_id,
        "title": inp.title,
        "spreadsheet_url": res.get("spreadsheetUrl"),
        "summary": f"Created new Google Sheet '{inp.title}' (ID: {sheet_id}).",
    }


async def sheets_append_row(args: Dict[str, Any]) -> Dict[str, Any]:
    try:
        inp = SheetsAppendRowInput(**args)
    except ValidationError as e:
        raise ToolExecutionError(f"Invalid Sheets append arguments: {e}") from e

    client = _get_client()
    endpoint = f"/v4/spreadsheets/{inp.spreadsheet_id}/values/{inp.range}:append?valueInputOption=USER_ENTERED"
    res = await client.proxy_request(
        provider_config_key="google-sheet",
        connection_id=inp.connection_id or "default_user",
        endpoint=endpoint,
        method="POST",
        json_data={"values": [inp.values]},
    )

    updates = res.get("updates", {})
    updated_rows = updates.get("updatedRows", 0)
    if updated_rows < 1:
        raise ToolExecutionError("Verification failed: No rows were updated in Google Sheets.")

    return {
        "verified": True,
        "spreadsheet_id": inp.spreadsheet_id,
        "updated_range": updates.get("updatedRange"),
        "updated_rows": updated_rows,
        "summary": f"Appended row to {inp.spreadsheet_id} ({updated_rows} row updated).",
    }


async def sheets_update_cells(args: Dict[str, Any]) -> Dict[str, Any]:
    try:
        inp = SheetsUpdateCellsInput(**args)
    except ValidationError as e:
        raise ToolExecutionError(f"Invalid Sheets update arguments: {e}") from e

    client = _get_client()
    endpoint = f"/v4/spreadsheets/{inp.spreadsheet_id}/values/{inp.range}?valueInputOption=USER_ENTERED"
    res = await client.proxy_request(
        provider_config_key="google-sheet",
        connection_id=inp.connection_id or "default_user",
        endpoint=endpoint,
        method="PUT",
        json_data={"values": inp.values},
    )

    updated_cells = res.get("updatedCells", 0)
    return {
        "verified": True,
        "spreadsheet_id": inp.spreadsheet_id,
        "updated_range": res.get("updatedRange") or inp.range,
        "updated_cells": updated_cells,
        "summary": f"Updated {updated_cells} cell(s) in {inp.range}.",
    }


# --- GMAIL HANDLERS ---

def _build_raw_email(to: str, subject: str, body: str) -> str:
    msg = MIMEText(body)
    msg["to"] = to
    msg["subject"] = subject
    raw_bytes = msg.as_bytes()
    return base64.urlsafe_b64encode(raw_bytes).decode("ascii")


async def gmail_search_messages(args: Dict[str, Any]) -> Dict[str, Any]:
    try:
        inp = GmailSearchMessagesInput(**args)
    except ValidationError as e:
        raise ToolExecutionError(f"Invalid Gmail search arguments: {e}") from e

    client = _get_client()
    res = await client.proxy_request(
        provider_config_key="google-mail",
        connection_id=inp.connection_id or "default_user",
        endpoint="/gmail/v1/users/me/messages",
        method="GET",
        params={"q": inp.query, "maxResults": inp.max_results},
    )

    messages = res.get("messages", [])
    return {
        "verified": True,
        "query": inp.query,
        "count": len(messages),
        "messages": messages,
        "summary": f"Found {len(messages)} email message(s) matching '{inp.query}'.",
    }


async def gmail_read_emails(args: Dict[str, Any]) -> Dict[str, Any]:
    try:
        inp = GmailReadEmailInput(**args)
    except ValidationError as e:
        raise ToolExecutionError(f"Invalid Gmail read arguments: {e}") from e

    client = _get_client()
    res = await client.proxy_request(
        provider_config_key="google-mail",
        connection_id=inp.connection_id or "default_user",
        endpoint=f"/gmail/v1/users/me/messages/{inp.message_id}",
        method="GET",
    )

    msg_id = res.get("id")
    if not msg_id:
        raise ToolExecutionError(f"Verification failed: Message {inp.message_id} not found.")

    snippet = res.get("snippet", "")
    headers = {h.get("name"): h.get("value") for h in res.get("payload", {}).get("headers", [])}
    return {
        "verified": True,
        "message_id": msg_id,
        "subject": headers.get("Subject", ""),
        "from": headers.get("From", ""),
        "date": headers.get("Date", ""),
        "snippet": snippet,
        "summary": f"Read email '{headers.get('Subject', '')}' from {headers.get('From', '')}.",
    }


async def gmail_create_draft(args: Dict[str, Any]) -> Dict[str, Any]:
    try:
        inp = GmailCreateDraftInput(**args)
    except ValidationError as e:
        raise ToolExecutionError(f"Invalid Gmail draft arguments: {e}") from e

    raw_email = _build_raw_email(inp.to, inp.subject, inp.body)
    client = _get_client()
    res = await client.proxy_request(
        provider_config_key="google-mail",
        connection_id=inp.connection_id or "default_user",
        endpoint="/gmail/v1/users/me/drafts",
        method="POST",
        json_data={"message": {"raw": raw_email}},
    )

    draft_id = res.get("id")
    if not draft_id:
        raise ToolExecutionError("Verification failed: Gmail draft was not created.")

    return {
        "verified": True,
        "draft_id": draft_id,
        "to": inp.to,
        "subject": inp.subject,
        "summary": f"Created email draft to '{inp.to}' with subject '{inp.subject}'.",
    }


async def gmail_send_email(args: Dict[str, Any]) -> Dict[str, Any]:
    try:
        inp = GmailSendEmailInput(**args)
    except ValidationError as e:
        raise ToolExecutionError(f"Invalid Gmail send arguments: {e}") from e

    raw_email = _build_raw_email(inp.to, inp.subject, inp.body)
    client = _get_client()
    res = await client.proxy_request(
        provider_config_key="google-mail",
        connection_id=inp.connection_id or "default_user",
        endpoint="/gmail/v1/users/me/messages/send",
        method="POST",
        json_data={"raw": raw_email},
    )

    sent_id = res.get("id")
    if not sent_id:
        raise ToolExecutionError("Verification failed: Gmail send did not return a message ID.")

    return {
        "verified": True,
        "message_id": sent_id,
        "to": inp.to,
        "subject": inp.subject,
        "summary": f"Sent email to '{inp.to}' with subject '{inp.subject}' (ID: {sent_id}).",
    }


# --- DISCORD HANDLERS ---

async def discord_send_message(args: Dict[str, Any]) -> Dict[str, Any]:
    try:
        inp = DiscordSendMessageInput(**args)
    except ValidationError as e:
        raise ToolExecutionError(f"Invalid Discord send arguments: {e}") from e

    client = _get_client()
    res = await client.proxy_request(
        provider_config_key="discord",
        connection_id=inp.connection_id or "default_user",
        endpoint=f"/channels/{inp.channel_id}/messages",
        method="POST",
        json_data={"content": inp.content},
    )

    msg_id = res.get("id")
    if not msg_id:
        raise ToolExecutionError("Verification failed: Discord did not return a message ID.")

    return {
        "verified": True,
        "message_id": msg_id,
        "channel_id": inp.channel_id,
        "content": inp.content,
        "summary": f"Posted message to Discord channel {inp.channel_id}.",
    }


async def discord_get_channels(args: Dict[str, Any]) -> Dict[str, Any]:
    try:
        inp = DiscordGetChannelsInput(**args)
    except ValidationError as e:
        raise ToolExecutionError(f"Invalid Discord get channels arguments: {e}") from e

    client = _get_client()
    res = await client.proxy_request(
        provider_config_key="discord",
        connection_id=inp.connection_id or "default_user",
        endpoint=f"/guilds/{inp.guild_id}/channels",
        method="GET",
    )

    channels = res if isinstance(res, list) else []
    return {
        "verified": True,
        "guild_id": inp.guild_id,
        "count": len(channels),
        "channels": [{"id": c.get("id"), "name": c.get("name"), "type": c.get("type")} for c in channels],
        "summary": f"Retrieved {len(channels)} channel(s) for server {inp.guild_id}.",
    }


async def discord_get_server_info(args: Dict[str, Any]) -> Dict[str, Any]:
    try:
        inp = DiscordGetServerInfoInput(**args)
    except ValidationError as e:
        raise ToolExecutionError(f"Invalid Discord get server info arguments: {e}") from e

    client = _get_client()
    res = await client.proxy_request(
        provider_config_key="discord",
        connection_id=inp.connection_id or "default_user",
        endpoint=f"/guilds/{inp.guild_id}",
        method="GET",
    )

    guild_id = res.get("id")
    if not guild_id:
        raise ToolExecutionError(f"Verification failed: Discord guild {inp.guild_id} not found.")

    return {
        "verified": True,
        "guild_id": guild_id,
        "name": res.get("name"),
        "approximate_member_count": res.get("approximate_member_count"),
        "summary": f"Retrieved server info for '{res.get('name')}' (ID: {guild_id}).",
    }
