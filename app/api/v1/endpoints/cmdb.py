"""
CMDB Integration API
Resources created by Terraform automatically register here.
Fields: resource_id, cloud, owner, environment, application, deployment_date, iac_link.
"""
import uuid
from datetime import datetime, timedelta
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from app.api.v1.deps import get_current_user

router = APIRouter(prefix="/cmdb", tags=["CMDB"])


class CmdbEntryCreate(BaseModel):
    resource_id: str
    resource_type: str
    cloud: str
    region: str
    owner: str
    environment: str
    application: str
    cost_center: Optional[str] = None
    project: Optional[str] = None
    iac_repo_url: Optional[str] = None
    tags: Optional[dict] = None

class CmdbEntry(CmdbEntryCreate):
    id: str
    deployment_date: str
    cmdb_status: str = "registered"
    last_updated: str


_CMDB: List[dict] = [
    {
        "id": str(uuid.uuid4()), "resource_id": "vpc-0abc1234def56789",
        "resource_type": "networking", "cloud": "aws", "region": "us-east-1",
        "owner": "network-team", "environment": "production",
        "application": "core-network", "cost_center": "CC-002",
        "project": "network", "iac_repo_url": "https://gitlab.com/cloudplatform-iac/infrastructure-networking",
        "tags": {"environment":"production","owner":"network-team","application":"core-network"},
        "deployment_date": (datetime.utcnow()-timedelta(days=30)).isoformat(),
        "cmdb_status": "registered",
        "last_updated": (datetime.utcnow()-timedelta(days=30)).isoformat(),
    },
    {
        "id": str(uuid.uuid4()), "resource_id": "i-0abc123def456789a",
        "resource_type": "compute", "cloud": "aws", "region": "us-east-1",
        "owner": "platform-team", "environment": "production",
        "application": "api", "cost_center": "CC-001",
        "project": "infra", "iac_repo_url": "https://gitlab.com/cloudplatform-iac/infrastructure-compute",
        "tags": {"environment":"production","owner":"platform-team","application":"api"},
        "deployment_date": (datetime.utcnow()-timedelta(days=14)).isoformat(),
        "cmdb_status": "registered",
        "last_updated": (datetime.utcnow()-timedelta(days=14)).isoformat(),
    },
]


@router.get("/entries")
async def list_entries(
    cloud: Optional[str] = None, environment: Optional[str] = None,
    application: Optional[str] = None, current_user=Depends(get_current_user),
):
    items = _CMDB
    if cloud:        items = [e for e in items if e["cloud"] == cloud]
    if environment:  items = [e for e in items if e["environment"] == environment]
    if application:  items = [e for e in items if e["application"] == application]
    return {"items": items, "total": len(items)}


@router.post("/entries", status_code=201)
async def create_entry(payload: CmdbEntryCreate, current_user=Depends(get_current_user)):
    entry = {
        **payload.model_dump(),
        "id":              str(uuid.uuid4()),
        "deployment_date": datetime.utcnow().isoformat(),
        "cmdb_status":     "registered",
        "last_updated":    datetime.utcnow().isoformat(),
    }
    _CMDB.append(entry)
    return entry


@router.get("/entries/{entry_id}")
async def get_entry(entry_id: str, current_user=Depends(get_current_user)):
    e = next((x for x in _CMDB if x["id"] == entry_id or x["resource_id"] == entry_id), None)
    if not e:
        raise HTTPException(404, "CMDB entry not found")
    return e


@router.put("/entries/{entry_id}")
async def update_entry(entry_id: str, payload: dict, current_user=Depends(get_current_user)):
    e = next((x for x in _CMDB if x["id"] == entry_id), None)
    if not e:
        raise HTTPException(404, "CMDB entry not found")
    e.update(payload)
    e["last_updated"] = datetime.utcnow().isoformat()
    return e


@router.delete("/entries/{entry_id}", status_code=204)
async def delete_entry(entry_id: str, current_user=Depends(get_current_user)):
    global _CMDB
    _CMDB = [e for e in _CMDB if e["id"] != entry_id]


@router.get("/stats")
async def get_stats(current_user=Depends(get_current_user)):
    by_cloud = {}
    by_env   = {}
    by_app   = {}
    for e in _CMDB:
        by_cloud[e["cloud"]]        = by_cloud.get(e["cloud"], 0) + 1
        by_env[e["environment"]]    = by_env.get(e["environment"], 0) + 1
        by_app[e["application"]]    = by_app.get(e["application"], 0) + 1
    return {
        "total":    len(_CMDB),
        "by_cloud": by_cloud,
        "by_env":   by_env,
        "by_app":   by_app,
    }


@router.post("/sync")
async def sync_from_cloud(current_user=Depends(get_current_user)):
    """Import newly discovered resources from cloud discovery into CMDB."""
    try:
        from app.api.v1.endpoints.discovery import _RESOURCES as _disc
        newly_registered = 0
        existing_ids = {e["resource_id"] for e in _CMDB}
        import uuid as _uuid
        for r in _disc:
            if r["resource_id"] not in existing_ids:
                _CMDB.append({
                    "id":              str(_uuid.uuid4()),
                    "resource_id":     r["resource_id"],
                    "resource_type":   r["resource_type"],
                    "cloud":           r["cloud"],
                    "region":          r.get("region", ""),
                    "owner":           r.get("owner") or (r.get("tags") or {}).get("owner", "unassigned"),
                    "environment":     (r.get("tags") or {}).get("environment", "unknown"),
                    "application":     (r.get("tags") or {}).get("application", "unknown"),
                    "cost_center":     (r.get("tags") or {}).get("cost-center", ""),
                    "project":         (r.get("tags") or {}).get("project", ""),
                    "iac_repo_url":    None,
                    "tags":            r.get("tags", {}),
                    "deployment_date": datetime.utcnow().isoformat(),
                    "last_updated":    datetime.utcnow().isoformat(),
                })
                newly_registered += 1
    except Exception as e:
        newly_registered = 0

    return {
        "status": "complete",
        "newly_registered": newly_registered,
        "total": len(_CMDB),
        "synced_at": datetime.utcnow().isoformat(),
    }
