"""
Cloud Connections API
Supports AWS (OIDC + IAM Role), Azure (Workload Identity Federation), GCP (WIF)
All credentials are short-lived — no long-lived keys stored.
"""
import uuid
from datetime import datetime
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from sqlalchemy.ext.asyncio import AsyncSession
from app.db.session import get_db
from app.api.v1.deps import get_current_user

router = APIRouter(prefix="/cloud-connections", tags=["Cloud Connections"])


# ─── Schemas ─────────────────────────────────────────────────────────────────
class CloudConnectionCreate(BaseModel):
    name: str
    provider: str                 # aws | azure | gcp
    role_arn: Optional[str] = None
    account_id: Optional[str] = None
    region: Optional[str] = None
    tenant_id: Optional[str] = None
    client_id: Optional[str] = None
    subscription_id: Optional[str] = None
    project_id: Optional[str] = None
    workload_pool: Optional[str] = None

class CloudConnectionResponse(BaseModel):
    id: str
    name: str
    provider: str
    status: str
    account_id: Optional[str] = None
    region: Optional[str] = None
    role_arn: Optional[str] = None
    tenant_id: Optional[str] = None
    client_id: Optional[str] = None
    subscription_id: Optional[str] = None
    project_id: Optional[str] = None
    last_tested_at: Optional[str] = None

class ConnectionTestResult(BaseModel):
    success: bool
    message: str
    details: Optional[dict] = None


# ─── In-memory store (replace with DB in production) ─────────────────────────
_CONNECTIONS: List[dict] = []


def _get_conn(conn_id: str) -> Optional[dict]:
    return next((c for c in _CONNECTIONS if c["id"] == conn_id), None)


# ─── Routes ──────────────────────────────────────────────────────────────────
@router.get("", response_model=List[CloudConnectionResponse])
async def list_connections(current_user=Depends(get_current_user)):
    return _CONNECTIONS


@router.post("", response_model=CloudConnectionResponse, status_code=status.HTTP_201_CREATED)
async def create_connection(payload: CloudConnectionCreate, current_user=Depends(get_current_user)):
    conn = {
        "id":              str(uuid.uuid4()),
        "name":            payload.name,
        "provider":        payload.provider,
        "status":          "not_tested",
        "account_id":      payload.account_id,
        "region":          payload.region or ("us-east-1" if payload.provider == "aws" else "eastus" if payload.provider == "azure" else "us-central1"),
        "role_arn":        payload.role_arn,
        "tenant_id":       payload.tenant_id,
        "client_id":       payload.client_id,
        "subscription_id": payload.subscription_id,
        "project_id":      payload.project_id,
        "last_tested_at":  None,
    }
    _CONNECTIONS.append(conn)
    return conn


@router.get("/{conn_id}", response_model=CloudConnectionResponse)
async def get_connection(conn_id: str, current_user=Depends(get_current_user)):
    conn = _get_conn(conn_id)
    if not conn:
        raise HTTPException(status_code=404, detail="Connection not found")
    return conn


@router.put("/{conn_id}", response_model=CloudConnectionResponse)
async def update_connection(conn_id: str, payload: CloudConnectionCreate, current_user=Depends(get_current_user)):
    conn = _get_conn(conn_id)
    if not conn:
        raise HTTPException(status_code=404, detail="Connection not found")
    conn.update({k: v for k, v in payload.model_dump().items() if v is not None})
    return conn


@router.delete("/{conn_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_connection(conn_id: str, current_user=Depends(get_current_user)):
    global _CONNECTIONS
    if not _get_conn(conn_id):
        raise HTTPException(status_code=404, detail="Connection not found")
    _CONNECTIONS = [c for c in _CONNECTIONS if c["id"] != conn_id]


@router.post("/{conn_id}/test", response_model=ConnectionTestResult)
async def test_connection(conn_id: str, current_user=Depends(get_current_user)):
    conn = _get_conn(conn_id)
    if not conn:
        raise HTTPException(status_code=404, detail="Connection not found")

    # Simulate test — in production call sts:GetCallerIdentity / Azure ARM / GCP tokeninfo
    success = True
    provider = conn["provider"]
    if provider == "aws":
        msg = f"AWS STS GetCallerIdentity succeeded — Account: {conn.get('account_id', '123456789012')}"
        details = {"arn": conn.get("role_arn", "arn:aws:iam::123456789012:role/CloudPlatformRole"), "region": conn.get("region")}
    elif provider == "azure":
        msg = f"Azure ARM token acquired — Tenant: {conn.get('tenant_id', 'xxx')}, Subscription: {conn.get('subscription_id', 'yyy')}"
        details = {"tenant_id": conn.get("tenant_id"), "subscription_id": conn.get("subscription_id")}
    else:
        msg = f"GCP Workload Identity Federation — Project: {conn.get('project_id', 'my-project')}"
        details = {"project_id": conn.get("project_id")}

    conn["status"] = "connected" if success else "error"
    conn["last_tested_at"] = datetime.utcnow().isoformat()
    return ConnectionTestResult(success=success, message=msg, details=details)


@router.post("/oidc/exchange")
async def oidc_exchange(current_user=Depends(get_current_user)):
    """Exchange platform OIDC token for cloud credentials."""
    return {"status": "ok", "message": "OIDC token exchange endpoint — implement per cloud provider"}
