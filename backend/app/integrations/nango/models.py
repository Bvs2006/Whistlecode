from __future__ import annotations
from typing import Dict, Any, List, Optional
from pydantic import BaseModel, Field


class NangoConfig(BaseModel):
    secret_key: Optional[str] = None
    host: str = "https://api.nango.dev"
    public_key: Optional[str] = None


class NangoConnection(BaseModel):
    connection_id: str
    provider_config_key: str
    status: str = "connected"
    created: Optional[str] = None
    updated: Optional[str] = None
    metadata: Dict[str, Any] = Field(default_factory=dict)


class NangoSessionResponse(BaseModel):
    token: str
    connection_id: str
    provider_config_key: str
    expires_at: Optional[str] = None
    connect_url: Optional[str] = None
    connect_link: Optional[str] = None


class NangoProviderInfo(BaseModel):
    id: str
    name: str
    provider_config_key: str
    description: str
    category: str
    icon: str
    docs_url: Optional[str] = None
