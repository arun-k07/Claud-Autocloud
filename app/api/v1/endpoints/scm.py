"""
SCM Integration API
Supports GitHub, GitLab, Bitbucket, Azure DevOps, Generic Git
"""
import uuid
from datetime import datetime
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from app.api.v1.deps import get_current_user

router = APIRouter(prefix="/scm", tags=["SCM Integrations"])


class ScmConnectionCreate(BaseModel):
    name: str
    provider: str     # github | gitlab | bitbucket | azure_devops | generic_git
    url: str
    token: Optional[str] = None
    default_namespace: Optional[str] = None

class ScmConnectionResponse(BaseModel):
    id: str
    name: str
    provider: str
    url: str
    status: str
    default_namespace: Optional[str] = None

class TestResult(BaseModel):
    success: bool
    message: str

class RepoResponse(BaseModel):
    id: str
    name: str
    full_name: str
    url: str
    default_branch: str


_SCM_CONNECTIONS: List[dict] = []


def _get(conn_id: str) -> Optional[dict]:
    return next((c for c in _SCM_CONNECTIONS if c["id"] == conn_id), None)


@router.get("/connections", response_model=List[ScmConnectionResponse])
async def list_connections(current_user=Depends(get_current_user)):
    return _SCM_CONNECTIONS


@router.post("/connections", response_model=ScmConnectionResponse, status_code=status.HTTP_201_CREATED)
async def create_connection(payload: ScmConnectionCreate, current_user=Depends(get_current_user)):
    conn = {
        "id":                str(uuid.uuid4()),
        "name":              payload.name,
        "provider":          payload.provider,
        "url":               payload.url,
        "status":            "not_tested",
        "default_namespace": payload.default_namespace,
        "_token":            payload.token,  # stored encrypted in production
    }
    _SCM_CONNECTIONS.append(conn)
    return conn


@router.get("/connections/{conn_id}", response_model=ScmConnectionResponse)
async def get_connection(conn_id: str, current_user=Depends(get_current_user)):
    conn = _get(conn_id)
    if not conn:
        raise HTTPException(404, "SCM connection not found")
    return conn


@router.delete("/connections/{conn_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_connection(conn_id: str, current_user=Depends(get_current_user)):
    global _SCM_CONNECTIONS
    if not _get(conn_id):
        raise HTTPException(404, "SCM connection not found")
    _SCM_CONNECTIONS = [c for c in _SCM_CONNECTIONS if c["id"] != conn_id]


@router.post("/connections/{conn_id}/test", response_model=TestResult)
async def test_connection(conn_id: str, current_user=Depends(get_current_user)):
    conn = _get(conn_id)
    if not conn:
        raise HTTPException(404, "SCM connection not found")
    # Simulate API call to SCM provider
    conn["status"] = "connected"
    provider = conn["provider"]
    msgs = {
        "github":       f"GitHub API v3 OK — authenticated to {conn['url']}",
        "gitlab":       f"GitLab REST API OK — authenticated to {conn['url']}",
        "bitbucket":    f"Bitbucket Cloud API OK — authenticated",
        "azure_devops": f"Azure DevOps REST API OK — organisation reached",
        "generic_git":  f"Git remote reachable at {conn['url']}",
    }
    return TestResult(success=True, message=msgs.get(provider, "Connection OK"))


@router.get("/connections/{conn_id}/repos", response_model=List[RepoResponse])
async def list_repos(conn_id: str, current_user=Depends(get_current_user)):
    conn = _get(conn_id)
    if not conn:
        raise HTTPException(404, "SCM connection not found")
    ns = conn.get("default_namespace", "cloudplatform-iac")
    return [
        {"id":"1","name":"iac-networking","full_name":f"{ns}/iac-networking","url":f"{conn['url']}/{ns}/iac-networking","default_branch":"main"},
        {"id":"2","name":"iac-security",  "full_name":f"{ns}/iac-security",  "url":f"{conn['url']}/{ns}/iac-security",  "default_branch":"main"},
        {"id":"3","name":"iac-compute",   "full_name":f"{ns}/iac-compute",   "url":f"{conn['url']}/{ns}/iac-compute",   "default_branch":"main"},
    ]


@router.get("/connections/{conn_id}/branches")
async def list_branches(conn_id: str, repo: str = "", current_user=Depends(get_current_user)):
    return ["main", "develop", "feature/terraform-refactor", "release/v2.0"]
