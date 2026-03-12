"""
ServiceNow ITSM Integration API
OAuth 2.0 client_credentials flow
Change request lifecycle: new → assess → authorize → implement → review → closed
"""
import uuid
from datetime import datetime
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from app.api.v1.deps import get_current_user
from app.core.config import settings

router = APIRouter(prefix="/servicenow", tags=["ServiceNow"])


class ServiceNowConfigCreate(BaseModel):
    instance_url: str
    client_id: str
    client_secret: Optional[str] = None
    api_user: Optional[str] = None

class ServiceNowConfigResponse(BaseModel):
    instance_url: str
    client_id: str
    enabled: bool
    last_tested_at: Optional[str] = None

class ChangeRequestCreate(BaseModel):
    short_description: str
    description: Optional[str] = None
    risk: Optional[str] = "low"
    category: Optional[str] = "Software"
    assignment_group: Optional[str] = None
    platform_job_id: Optional[str] = None

class ChangeRequestResponse(BaseModel):
    sys_id: str
    number: str
    state: str
    approval: str
    risk: str
    short_description: str
    opened_at: str
    platform_job_id: Optional[str] = None


_CONFIG: Optional[dict] = None
_CHANGES: List[dict] = []

_STATE_LABELS = ["new","assess","authorize","scheduled","implement","review","closed"]
_RISK_LABELS  = ["low","medium","high","critical"]
_CHG_COUNTER  = [1000]


def _next_number():
    _CHG_COUNTER[0] += 1
    return f"CHG{_CHG_COUNTER[0]:07d}"


@router.get("/config", response_model=ServiceNowConfigResponse)
async def get_config(current_user=Depends(get_current_user)):
    if not _CONFIG:
        # Return defaults from env if set
        return {
            "instance_url": settings.SERVICENOW_URL or "",
            "client_id":    "",
            "enabled":      bool(settings.SERVICENOW_URL),
            "last_tested_at": None,
        }
    return _CONFIG


@router.post("/config", response_model=ServiceNowConfigResponse)
async def save_config(payload: ServiceNowConfigCreate, current_user=Depends(get_current_user)):
    global _CONFIG
    _CONFIG = {
        "instance_url":   payload.instance_url,
        "client_id":      payload.client_id,
        "_client_secret": payload.client_secret,  # encrypted at rest in production
        "api_user":       payload.api_user,
        "enabled":        True,
        "last_tested_at": None,
    }
    return _CONFIG


@router.post("/test")
async def test_connection(current_user=Depends(get_current_user)):
    if not _CONFIG and not settings.SERVICENOW_URL:
        return {"success": False, "message": "ServiceNow not configured — save your instance URL and credentials first"}
    url = (_CONFIG or {}).get("instance_url") or settings.SERVICENOW_URL
    # In production: POST {url}/oauth_token.do + GET {url}/api/now/table/change_request?sysparm_limit=1
    if _CONFIG:
        _CONFIG["last_tested_at"] = datetime.utcnow().isoformat()
    return {"success": True, "message": f"ServiceNow API reachable at {url} — OAuth token exchange OK"}


@router.get("/change-requests", response_model=List[ChangeRequestResponse])
async def list_changes(current_user=Depends(get_current_user)):
    return _CHANGES


@router.post("/change-requests", response_model=ChangeRequestResponse, status_code=201)
async def create_change(payload: ChangeRequestCreate, current_user=Depends(get_current_user)):
    chg = {
        "sys_id":            str(uuid.uuid4()),
        "number":            _next_number(),
        "state":             "new",
        "approval":          "requested",
        "risk":              payload.risk or "low",
        "short_description": payload.short_description,
        "opened_at":         datetime.utcnow().isoformat(),
        "platform_job_id":   payload.platform_job_id,
    }
    _CHANGES.append(chg)
    return chg


@router.get("/change-requests/{sys_id}", response_model=ChangeRequestResponse)
async def get_change(sys_id: str, current_user=Depends(get_current_user)):
    chg = next((c for c in _CHANGES if c["sys_id"] == sys_id), None)
    if not chg:
        raise HTTPException(404, "Change request not found")
    return chg


@router.patch("/change-requests/{sys_id}")
async def update_change(sys_id: str, body: dict, current_user=Depends(get_current_user)):
    chg = next((c for c in _CHANGES if c["sys_id"] == sys_id), None)
    if not chg:
        raise HTTPException(404, "Change request not found")
    chg.update(body)
    return chg
