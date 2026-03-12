"""
Reporting API — compliance scores, FinOps savings, consolidated reports.
"""
import uuid
import random
from datetime import datetime, timedelta
from typing import List, Optional
from fastapi import APIRouter, Depends
from pydantic import BaseModel
import structlog

from app.api.v1.deps import get_current_user

log = structlog.get_logger(__name__)
router = APIRouter(prefix="/reports", tags=["Reports"])


class ComplianceReportOut(BaseModel):
    generated_at: str
    overall_score: int
    security_score: int
    tagging_score: int
    cmdb_score: int
    iac_coverage: int
    framework_scores: dict
    top_issues: List[str]


@router.get("/compliance-summary", response_model=ComplianceReportOut)
async def compliance_summary(current_user=Depends(get_current_user)):
    try:
        from app.api.v1.endpoints.compliance import router as _  # noqa
        from app.api.v1.endpoints.tagging import _POLICY
        from app.api.v1.endpoints.discovery import _INVENTORY
        tag_compliant = sum(1 for r in _INVENTORY if not r.get("missing_tags"))
        tag_score = int((tag_compliant / len(_INVENTORY)) * 100) if _INVENTORY else 78
        cmdb_registered = sum(1 for r in _INVENTORY if r.get("cmdb_registered"))
        cmdb_score = int((cmdb_registered / len(_INVENTORY)) * 100) if _INVENTORY else 82
    except Exception:
        tag_score, cmdb_score = 78, 82

    security_score = 94
    iac_coverage   = 87
    overall = int((security_score + tag_score + cmdb_score + iac_coverage) / 4)

    return ComplianceReportOut(
        generated_at=datetime.utcnow().isoformat(),
        overall_score=overall,
        security_score=security_score,
        tagging_score=tag_score,
        cmdb_score=cmdb_score,
        iac_coverage=iac_coverage,
        framework_scores={"CIS L2": 94, "NIST 800-53": 87, "SOC 2": 91, "PCI-DSS": 82},
        top_issues=[
            f"Tag compliance: {100-tag_score}% of resources missing mandatory tags",
            f"CMDB gap: {100-cmdb_score}% of resources not registered",
            "2 open CRITICAL security findings",
            "Drift detected in 2 landing zones",
        ],
    )


@router.get("/finops-savings")
async def finops_savings(current_user=Depends(get_current_user)):
    items = [
        {"resource": "ec2-prod-web-cluster",   "cloud":"aws",   "recommendation":"Right-size from m5.2xlarge to m5.xlarge (CPU <20%)",    "savings":420,  "effort":"low"},
        {"resource": "rds-prod-primary",        "cloud":"aws",   "recommendation":"Reserved instance 1yr saves 40% over on-demand",        "savings":840,  "effort":"low"},
        {"resource": "gke-dev-cluster",         "cloud":"gcp",   "recommendation":"Shut down dev cluster 19:00-08:00 weekdays",           "savings":380,  "effort":"medium"},
        {"resource": "azure-vm-test-01",        "cloud":"azure", "recommendation":"Delete unused test VM (0% util, 47 days idle)",         "savings":180,  "effort":"low"},
        {"resource": "s3-logs-archive",         "cloud":"aws",   "recommendation":"Move to Glacier Instant Retrieval (accessed <1/month)", "savings":240,  "effort":"low"},
        {"resource": "azure-sql-dev",           "cloud":"azure", "recommendation":"Scale down to Basic tier during off-peak hours",       "savings":160,  "effort":"medium"},
        {"resource": "gcp-bigquery-datasets",   "cloud":"gcp",   "recommendation":"Enable partition expiry on 3 unpartitioned tables",    "savings":95,   "effort":"low"},
    ]
    return {"items": items, "total_savings": sum(i["savings"] for i in items)}
