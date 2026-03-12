"""
CI/CD Pipeline Visibility API
Tracks SCM pipelines triggered by the platform.
Two-approval gate enforced before terraform apply.
"""
import uuid
import random
from datetime import datetime, timedelta
from typing import List, Optional, Dict
from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
import structlog

from app.api.v1.deps import get_current_user

log = structlog.get_logger(__name__)
router = APIRouter(prefix="/cicd", tags=["CI/CD Pipelines"])

SCM_PROVIDERS = ["github", "gitlab", "bitbucket", "azure_devops"]
REPOS = ["infrastructure-networking", "infrastructure-security", "infrastructure-compute", "platform-iac", "lz-production"]

PIPELINE_STAGE_TEMPLATE = [
    {"name": "terraform init",  "status": "success",          "duration": 45},
    {"name": "terraform plan",  "status": "success",          "duration": 120},
    {"name": "Approval 1",      "status": "pending_approval", "duration": None},
    {"name": "Approval 2",      "status": "pending_approval", "duration": None},
    {"name": "terraform apply", "status": "wait",             "duration": None},
]


class PipelineStageOut(BaseModel):
    name: str
    status: str
    duration: Optional[int] = None


class CiCDPipelineOut(BaseModel):
    id: str
    pipeline_id: str
    scm_provider: str
    repository: str
    branch: str
    status: str
    started_at: Optional[str] = None
    duration: Optional[int] = None
    scm_url: Optional[str] = None
    stages: List[PipelineStageOut] = []
    approval_count: int = 0
    required_approvals: int = 2


class ApprovalRequest(BaseModel):
    stage: str
    comment: Optional[str] = None


class CiCDStats(BaseModel):
    total: int
    running: int
    pending_approval: int
    success_24h: int
    failed_24h: int


# ── Seed demo data ─────────────────────────────────────────────────────────────
def _seed_pipelines() -> List[dict]:
    now = datetime.utcnow()
    pipelines = []
    statuses = ["success", "running", "pending_approval", "failed", "pending_approval", "success"]
    for i, st in enumerate(statuses):
        provider = random.choice(SCM_PROVIDERS)
        repo = random.choice(REPOS)
        started = now - timedelta(hours=i * 3 + random.randint(0, 2))
        dur = random.randint(180, 600) if st == "success" else None
        stages = []
        for tmpl in PIPELINE_STAGE_TEMPLATE:
            s = dict(tmpl)
            if st == "success":
                s["status"] = "success"
            elif st == "running" and tmpl["name"] == "terraform plan":
                s["status"] = "running"
            elif st == "failed" and tmpl["name"] == "terraform plan":
                s["status"] = "failed"
            stages.append(s)
        pipelines.append({
            "id":               str(uuid.uuid4()),
            "pipeline_id":      str(3420 + i),
            "scm_provider":     provider,
            "repository":       repo,
            "branch":           "main" if i % 2 == 0 else "feature/infra-update",
            "status":           st,
            "started_at":       started.isoformat(),
            "duration":         dur,
            "scm_url":          f"https://{provider}.com/cloudplatform/{repo}/-/pipelines/{3420+i}",
            "stages":           stages,
            "approval_count":   2 if st == "success" else 0,
            "required_approvals": 2,
        })
    return pipelines


_PIPELINES: List[dict] = _seed_pipelines()


def _find(pid: str) -> Optional[dict]:
    return next((p for p in _PIPELINES if p["id"] == pid), None)


# ── Routes ─────────────────────────────────────────────────────────────────────
@router.get("/pipelines", response_model=Dict)
async def list_pipelines(status: Optional[str] = None, current_user=Depends(get_current_user)):
    items = _PIPELINES
    if status:
        items = [p for p in items if p["status"] == status]
    return {"items": items, "total": len(items)}


@router.get("/pipelines/{pipeline_id}", response_model=CiCDPipelineOut)
async def get_pipeline(pipeline_id: str, current_user=Depends(get_current_user)):
    p = _find(pipeline_id)
    if not p:
        raise HTTPException(404, "Pipeline not found")
    return p


@router.post("/pipelines/{pipeline_id}/approve")
async def approve_stage(pipeline_id: str, body: ApprovalRequest, current_user=Depends(get_current_user)):
    p = _find(pipeline_id)
    if not p:
        raise HTTPException(404, "Pipeline not found")

    # Find and approve the stage
    approved = False
    for stage in p["stages"]:
        if stage["name"] == body.stage and stage["status"] == "pending_approval":
            stage["status"] = "success"
            stage["duration"] = 0
            p["approval_count"] = p.get("approval_count", 0) + 1
            approved = True
            break

    if not approved:
        raise HTTPException(400, f"Stage '{body.stage}' is not pending approval")

    # If both approvals done, unblock terraform apply
    if p["approval_count"] >= p["required_approvals"]:
        for stage in p["stages"]:
            if stage["name"] == "terraform apply" and stage["status"] in ("wait", "pending_approval"):
                stage["status"] = "running"
                p["status"] = "running"
                break

    log.info("pipeline_approved", pipeline_id=pipeline_id, stage=body.stage,
             approvals=p["approval_count"], user=str(getattr(current_user, 'id', 'unknown')))
    return {"message": f"Stage '{body.stage}' approved", "approval_count": p["approval_count"]}


@router.post("/pipelines/{pipeline_id}/reject")
async def reject_stage(pipeline_id: str, body: ApprovalRequest, current_user=Depends(get_current_user)):
    p = _find(pipeline_id)
    if not p:
        raise HTTPException(404, "Pipeline not found")
    for stage in p["stages"]:
        if stage["name"] == body.stage:
            stage["status"] = "failed"
            break
    p["status"] = "failed"
    log.info("pipeline_rejected", pipeline_id=pipeline_id, stage=body.stage)
    return {"message": f"Stage '{body.stage}' rejected"}


@router.get("/stats", response_model=CiCDStats)
async def get_stats(current_user=Depends(get_current_user)):
    return CiCDStats(
        total=len(_PIPELINES),
        running=sum(1 for p in _PIPELINES if p["status"] == "running"),
        pending_approval=sum(1 for p in _PIPELINES if p["status"] == "pending_approval"),
        success_24h=sum(1 for p in _PIPELINES if p["status"] == "success"),
        failed_24h=sum(1 for p in _PIPELINES if p["status"] == "failed"),
    )
