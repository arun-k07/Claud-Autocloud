"""
Cloud Discovery & Inventory API
Discovers resources in AWS/Azure/GCP. Identifies orphan resources,
missing mandatory tags, and unmanaged infrastructure.
"""
import uuid
from datetime import datetime, timedelta
from typing import List, Optional
from fastapi import APIRouter, Depends, Query
from pydantic import BaseModel
from app.api.v1.deps import get_current_user

router = APIRouter(prefix="/discovery", tags=["Cloud Discovery"])

MANDATORY_TAGS = ["environment", "owner", "application", "cost-center", "project"]

_RESOURCES = [
    {"id": str(uuid.uuid4()), "resource_id": "i-0abc123def456789a", "resource_type": "compute",
     "cloud": "aws", "region": "us-east-1", "owner": "platform-team", "cmdb_status": "registered",
     "managed_by_iac": True, "tags": {"environment":"production","owner":"platform-team","application":"api","cost-center":"CC-001","project":"infra"},
     "name": "api-server-01", "discovered_at": (datetime.utcnow()-timedelta(hours=1)).isoformat()},
    {"id": str(uuid.uuid4()), "resource_id": "i-0def456abc789012b", "resource_type": "compute",
     "cloud": "aws", "region": "us-east-1", "owner": None, "cmdb_status": "unregistered",
     "managed_by_iac": False, "tags": {"Name":"test-server"},
     "name": "test-server", "discovered_at": (datetime.utcnow()-timedelta(hours=1)).isoformat()},
    {"id": str(uuid.uuid4()), "resource_id": "vpc-0abc1234def56789", "resource_type": "networking",
     "cloud": "aws", "region": "us-east-1", "owner": "network-team", "cmdb_status": "registered",
     "managed_by_iac": True, "tags": {"environment":"production","owner":"network-team","application":"core-network","cost-center":"CC-002","project":"network"},
     "name": "core-vpc", "discovered_at": (datetime.utcnow()-timedelta(hours=1)).isoformat()},
    {"id": str(uuid.uuid4()), "resource_id": "bucket-prod-logs-20240312", "resource_type": "storage",
     "cloud": "aws", "region": "us-east-1", "owner": None, "cmdb_status": "unregistered",
     "managed_by_iac": False, "tags": {},
     "name": "prod-logs-bucket", "discovered_at": (datetime.utcnow()-timedelta(hours=1)).isoformat()},
    {"id": str(uuid.uuid4()), "resource_id": "aks-cluster-prod-01", "resource_type": "kubernetes",
     "cloud": "azure", "region": "eastus", "owner": "devops-team", "cmdb_status": "registered",
     "managed_by_iac": True, "tags": {"environment":"production","owner":"devops-team","application":"k8s","cost-center":"CC-003","project":"platform"},
     "name": "aks-prod-01", "discovered_at": (datetime.utcnow()-timedelta(hours=1)).isoformat()},
    {"id": str(uuid.uuid4()), "resource_id": "vm-dev-standalone-99", "resource_type": "compute",
     "cloud": "azure", "region": "westeurope", "owner": None, "cmdb_status": "unregistered",
     "managed_by_iac": False, "tags": {"owner":"unknown"},
     "name": "dev-standalone-99", "discovered_at": (datetime.utcnow()-timedelta(hours=1)).isoformat()},
    {"id": str(uuid.uuid4()), "resource_id": "gke-cluster-us-central1", "resource_type": "kubernetes",
     "cloud": "gcp", "region": "us-central1", "owner": "platform-team", "cmdb_status": "registered",
     "managed_by_iac": True, "tags": {"environment":"production","owner":"platform-team","application":"gke","cost-center":"CC-001","project":"k8s"},
     "name": "gke-prod-cluster", "discovered_at": (datetime.utcnow()-timedelta(hours=1)).isoformat()},
    {"id": str(uuid.uuid4()), "resource_id": "sql-instance-legacy-db", "resource_type": "database",
     "cloud": "gcp", "region": "europe-west1", "owner": None, "cmdb_status": "unregistered",
     "managed_by_iac": False, "tags": {"application":"legacy"},
     "name": "legacy-sql", "discovered_at": (datetime.utcnow()-timedelta(hours=1)).isoformat()},
]

_LAST_SCAN: Optional[str] = None


@router.get("/resources")
async def list_resources(
    cloud: Optional[str] = Query(None),
    resource_type: Optional[str] = Query(None),
    current_user=Depends(get_current_user),
):
    items = _RESOURCES
    if cloud:        items = [r for r in items if r["cloud"] == cloud]
    if resource_type: items = [r for r in items if r["resource_type"] == resource_type]
    return {"items": items, "total": len(items), "last_scan": _LAST_SCAN}


@router.get("/orphans")
async def get_orphans(current_user=Depends(get_current_user)):
    """Resources missing mandatory tags, not in CMDB, or unmanaged by IaC."""
    missing_tags = [r for r in _RESOURCES if not all(t in (r.get("tags") or {}) for t in MANDATORY_TAGS)]
    unregistered = [r for r in _RESOURCES if r.get("cmdb_status") != "registered"]
    unmanaged    = [r for r in _RESOURCES if not r.get("managed_by_iac")]
    return {
        "missing_tags": missing_tags,
        "unregistered_cmdb": unregistered,
        "unmanaged_iac": unmanaged,
        "summary": {
            "missing_tags_count":   len(missing_tags),
            "unregistered_count":   len(unregistered),
            "unmanaged_count":      len(unmanaged),
        },
    }


@router.get("/missing-tags")
async def get_missing_tags(current_user=Depends(get_current_user)):
    items = [r for r in _RESOURCES if not all(t in (r.get("tags") or {}) for t in MANDATORY_TAGS)]
    return {"items": items, "mandatory_tags": MANDATORY_TAGS}


@router.get("/unmanaged")
async def get_unmanaged(current_user=Depends(get_current_user)):
    items = [r for r in _RESOURCES if not r.get("managed_by_iac")]
    return {"items": items}


@router.get("/summary")
async def get_summary(current_user=Depends(get_current_user)):
    total = len(_RESOURCES)
    by_cloud = {}
    by_type  = {}
    for r in _RESOURCES:
        by_cloud[r["cloud"]] = by_cloud.get(r["cloud"], 0) + 1
        by_type[r["resource_type"]] = by_type.get(r["resource_type"], 0) + 1
    return {
        "total_resources":     total,
        "managed_by_iac":      sum(1 for r in _RESOURCES if r.get("managed_by_iac")),
        "cmdb_registered":     sum(1 for r in _RESOURCES if r.get("cmdb_status") == "registered"),
        "missing_tags":        sum(1 for r in _RESOURCES if not all(t in (r.get("tags") or {}) for t in MANDATORY_TAGS)),
        "by_cloud":            by_cloud,
        "by_type":             by_type,
        "last_scan":           _LAST_SCAN,
    }


@router.post("/scan")
async def trigger_scan(cloud: Optional[str] = None, current_user=Depends(get_current_user)):
    global _LAST_SCAN
    _LAST_SCAN = datetime.utcnow().isoformat()
    # In production: dispatch Celery task per cloud provider
    return {
        "status":      "scanning",
        "message":     f"Discovery scan triggered for {cloud or 'all clouds'}",
        "job_id":      str(uuid.uuid4())[:8],
        "started_at":  _LAST_SCAN,
        "estimated_duration_seconds": 45,
    }
