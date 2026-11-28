from __future__ import annotations
import os
import logging
from pathlib import Path
from typing import Dict, Any, List, Optional
import httpx
from pydantic import BaseModel

try:
    from dotenv import load_dotenv
    _root_env = Path(__file__).resolve().parent.parent.parent.parent / ".env"
    if _root_env.exists():
        load_dotenv(_root_env)
    else:
        load_dotenv()
except Exception:
    pass
from app.credentials.store import get_secret
from .models import NangoConfig, NangoConnection, NangoSessionResponse

logger = logging.getLogger(__name__)


class NangoError(Exception):
    def __init__(self, message: str, status_code: int = 500, details: Optional[Dict[str, Any]] = None):
        super().__init__(message)
        self.message = message
        self.status_code = status_code
        self.details = details or {}


class NangoAuthError(NangoError):
    pass


class NangoConnectionNotFound(NangoError):
    pass


class NangoProxyError(NangoError):
    pass


class NangoClient:
    """
    Client for the Nango REST API.
    Manages OAuth sessions, connection lifecycle, and transparent proxy requests.
    Secrets are never passed to the frontend or LLM context.
    """

    def __init__(
        self,
        secret_key: Optional[str] = None,
        host: Optional[str] = None,
        client: Optional[httpx.AsyncClient] = None,
    ):
        self._secret_key = secret_key
        self._host = (host or os.getenv("NANGO_HOST", "https://api.nango.dev")).rstrip("/")
        self._client = client

    @property
    def secret_key(self) -> Optional[str]:
        if self._secret_key:
            return self._secret_key
        env_key = os.getenv("NANGO_SECRET_KEY")
        if env_key:
            return env_key.strip()
        try:
            stored_key = get_secret("integ_nango")
            if stored_key:
                return stored_key.strip()
        except Exception:
            pass
        return None

    @property
    def host(self) -> str:
        return self._host

    def is_configured(self) -> bool:
        return bool(self.secret_key)

    def _get_auth_headers(self) -> Dict[str, str]:
        key = self.secret_key
        if not key:
            raise NangoAuthError("Nango secret key is not configured.", 401)
        return {
            "Authorization": f"Bearer {key}",
            "Content-Type": "application/json",
        }

    async def _send_request(self, method: str, url: str, **kwargs) -> httpx.Response:
        timeout = kwargs.pop("timeout", 15.0)
        if self._client:
            try:
                return await self._client.request(method, url, timeout=timeout, **kwargs)
            except httpx.RequestError as exc:
                raise NangoError(f"Failed to reach Nango API: {exc}", 503) from exc

        async with httpx.AsyncClient(timeout=timeout) as client:
            try:
                return await client.request(method, url, **kwargs)
            except httpx.RequestError as exc:
                raise NangoError(f"Failed to reach Nango API: {exc}", 503) from exc

    async def create_connect_session(
        self,
        connection_id: str,
        provider_config_key: str,
        user_id: Optional[str] = None,
    ) -> NangoSessionResponse:
        headers = self._get_auth_headers()
        uid = user_id or connection_id or "default_user"
        payload = {
            "end_user": {
                "id": uid,
            },
            "allowed_integrations": [provider_config_key],
        }

        url = f"{self.host}/connect/sessions"
        response = await self._send_request("POST", url, json=payload, headers=headers)

        if response.status_code == 401 or response.status_code == 403:
            raise NangoAuthError("Invalid Nango Secret Key.", response.status_code)

        if response.status_code >= 400:
            error_msg = response.text
            try:
                data = response.json()
                error_msg = data.get("message") or (data.get("error", {}).get("message") if isinstance(data.get("error"), dict) else error_msg)
            except Exception:
                pass
            raise NangoError(f"Nango session creation failed: {error_msg}", response.status_code)

        data = response.json().get("data", {})
        token = data.get("token") or data.get("connect_token") or ""
        expires_at = data.get("expires_at")
        connect_link = data.get("connect_link")
        connect_url = connect_link or (f"https://connect.nango.dev/?session_token={token}" if token else None)

        return NangoSessionResponse(
            token=token,
            connection_id=connection_id,
            provider_config_key=provider_config_key,
            expires_at=expires_at,
            connect_url=connect_url,
            connect_link=connect_url,
        )

    async def get_connection(
        self,
        connection_id: str,
        provider_config_key: str,
    ) -> Optional[NangoConnection]:
        headers = self._get_auth_headers()
        url = f"{self.host}/connection/{connection_id}"
        params = {"provider_config_key": provider_config_key}

        response = await self._send_request("GET", url, params=params, headers=headers)

        if response.status_code == 404:
            return None

        if response.status_code >= 400:
            raise NangoError(f"Failed to fetch connection: {response.text}", response.status_code)

        data = response.json()
        raw_conn = data.get("data") or data
        return NangoConnection(
            connection_id=connection_id,
            provider_config_key=provider_config_key,
            status="connected",
            created=raw_conn.get("created_at"),
            updated=raw_conn.get("updated_at"),
            metadata=raw_conn.get("metadata", {}),
        )

    async def list_connections(self) -> List[NangoConnection]:
        headers = self._get_auth_headers()
        url = f"{self.host}/connection"

        response = await self._send_request("GET", url, headers=headers)

        if response.status_code >= 400:
            raise NangoError(f"Failed to list connections: {response.text}", response.status_code)

        data = response.json()
        raw_list = data.get("data") or data.get("connections") or []
        results = []
        for c in raw_list:
            results.append(
                NangoConnection(
                    connection_id=c.get("connection_id", ""),
                    provider_config_key=c.get("provider_config_key", ""),
                    status="connected",
                    created=c.get("created_at"),
                    updated=c.get("updated_at"),
                    metadata=c.get("metadata", {}),
                )
            )
        return results

    async def delete_connection(self, connection_id: str, provider_config_key: str) -> bool:
        headers = self._get_auth_headers()
        url = f"{self.host}/connection/{connection_id}"
        params = {"provider_config_key": provider_config_key}

        response = await self._send_request("DELETE", url, params=params, headers=headers)

        if response.status_code == 404:
            return False

        if response.status_code >= 400:
            raise NangoError(f"Failed to delete connection: {response.text}", response.status_code)

        return True

    async def proxy_request(
        self,
        provider_config_key: str,
        connection_id: str,
        endpoint: str,
        method: str = "GET",
        headers: Optional[Dict[str, str]] = None,
        params: Optional[Dict[str, Any]] = None,
        json_data: Optional[Dict[str, Any]] = None,
    ) -> Dict[str, Any]:
        base_headers = self._get_auth_headers()
        base_headers["Provider-Config-Key"] = provider_config_key
        base_headers["Connection-Id"] = connection_id
        if headers:
            base_headers.update(headers)

        clean_endpoint = endpoint if endpoint.startswith("/") else f"/{endpoint}"
        url = f"{self.host}/proxy{clean_endpoint}"

        try:
            response = await self._send_request(
                method.upper(),
                url,
                headers=base_headers,
                params=params,
                json=json_data,
                timeout=30.0,
            )
        except NangoError as exc:
            raise NangoProxyError(str(exc), exc.status_code) from exc

        if response.status_code == 401 or response.status_code == 403:
            raise NangoProxyError(
                f"Unauthorized at provider '{provider_config_key}'. Connection may be expired.",
                response.status_code,
            )

        if response.status_code >= 400:
            err_text = response.text
            try:
                err_json = response.json()
                err_text = err_json.get("message") or err_text
            except Exception:
                pass
            raise NangoProxyError(f"Provider API error ({response.status_code}): {err_text}", response.status_code)

        try:
            return response.json()
        except Exception:
            return {"status": "success", "raw_content": response.text}
