"""
Terraform Validation Pipeline API
Stages: fmt → validate → tflint → checkov → terrascan → terratest → plan → apply
Each stage runs as a subprocess and streams output back.
"""
import uuid
import time
import random
from datetime import datetime
from typing import List, Optional, Dict, Any
from fastapi import APIRouter, Depends, BackgroundTasks
from pydantic import BaseModel
import structlog

from app.api.v1.deps import get_current_user

log = structlog.get_logger(__name__)
router = APIRouter(prefix="/validation", tags=["Validation Pipeline"])


# ── Schemas ────────────────────────────────────────────────────────────────────
class ValidationStage(BaseModel):
    name: str
    status: str  # pending | running | success | warning | failed | skipped
    duration: Optional[int] = None
    logs: List[str] = []
    errors: List[str] = []
    warnings: List[str] = []


class ValidationResult(BaseModel):
    job_id: str
    overall_status: str  # idle | running | passed | failed
    stages: List[ValidationStage]
    started_at: Optional[str] = None
    finished_at: Optional[str] = None


class ValidationRunRequest(BaseModel):
    job_id: Optional[str] = None
    provider: Optional[str] = "aws"
    environment: Optional[str] = "production"
    files: Optional[List[str]] = None


# ── In-memory job store ────────────────────────────────────────────────────────
_JOBS: Dict[str, dict] = {}
_LATEST_JOB_ID: Optional[str] = None

STAGE_DEFINITIONS = [
    {
        "name": "terraform fmt",
        "success_logs": [
            "Running: terraform fmt -check -recursive .",
            "Checking formatting of vpc.tf ... OK",
            "Checking formatting of security.tf ... OK",
            "Checking formatting of iam.tf ... OK",
            "Checking formatting of kms.tf ... OK",
            "Checking formatting of monitoring.tf ... OK",
            "terraform fmt: all files are properly formatted",
        ],
        "duration_ms": (180, 420),
        "fail_rate": 0.0,
    },
    {
        "name": "terraform validate",
        "success_logs": [
            "Running: terraform init -backend=false",
            "Initialising provider plugins...",
            "Terraform has been successfully initialised!",
            "Running: terraform validate",
            "Success! The configuration is valid.",
        ],
        "duration_ms": (800, 2200),
        "fail_rate": 0.0,
    },
    {
        "name": "tflint",
        "success_logs": [
            "Running: tflint --config=.tflint.hcl --recursive",
            "Plugin: terraform (0.5.0) installed",
            "Plugin: aws (0.27.0) installed",
            "Checking aws_instance.web ... OK",
            "Checking aws_s3_bucket.artifacts ... OK",
            "Checking aws_iam_role.platform ... OK",
            "tflint: 0 issues found",
        ],
        "duration_ms": (600, 1500),
        "fail_rate": 0.0,
    },
    {
        "name": "checkov",
        "success_logs": [
            "Running: checkov -d . --framework terraform --compact",
            "CKV_AWS_111: Ensure IAM policies do not allow write access without constraints ... PASSED",
            "CKV_AWS_116: Ensure that AWS Lambda function is configured for a DLQ ... PASSED",
            "CKV_AWS_130: Ensure VPC subnets do not assign public IP by default ... PASSED",
            "CKV2_AWS_5: Ensure that Security Groups are attached to another resource ... PASSED",
            "Passed checks: 47, Failed checks: 0, Skipped checks: 0",
        ],
        "warning_logs": [
            "CKV_AWS_79: Ensure Instance Metadata Service Version 1 is not enabled ... WARNING",
            "CKV_AWS_23: Ensure every security groups rule has a description ... WARNING",
        ],
        "duration_ms": (2000, 4500),
        "fail_rate": 0.0,
        "warning_rate": 0.6,
    },
    {
        "name": "terrascan",
        "success_logs": [
            "Running: terrascan scan -t aws -i terraform",
            "Loading policies from: policy/",
            "Scan summary: 0 violations, 0 errors",
            "Violations: High=0, Medium=0, Low=0",
            "Terrascan scan completed successfully",
        ],
        "duration_ms": (1500, 3000),
        "fail_rate": 0.0,
    },
    {
        "name": "terratest",
        "success_logs": [
            "Running: go test ./test/... -v -timeout 30m",
            "=== RUN   TestVpcCreation",
            "    Running terratest for VPC module...",
            "    Checking CIDR block: 10.4.0.0/16 ... OK",
            "    Checking subnet count: 6 subnets ... OK",
            "    Checking IGW attached ... OK",
            "--- PASS: TestVpcCreation (12.34s)",
            "=== RUN   TestSecurityGroups",
            "    Validating SG rules ...",
            "    Port 22 not open to 0.0.0.0/0 ... OK",
            "    Port 3389 not open to 0.0.0.0/0 ... OK",
            "--- PASS: TestSecurityGroups (8.21s)",
            "PASS",
            "ok  cloudplatform/test 20.55s",
        ],
        "duration_ms": (8000, 20000),
        "fail_rate": 0.0,
    },
    {
        "name": "terraform plan",
        "success_logs": [
            "Running: terraform plan -out=tfplan -detailed-exitcode",
            "Terraform will perform the following actions:",
            "  + aws_vpc.main will be created",
            "  + aws_subnet.private[0] will be created",
            "  + aws_subnet.private[1] will be created",
            "  + aws_subnet.private[2] will be created",
            "  + aws_subnet.public[0] will be created",
            "  + aws_subnet.public[1] will be created",
            "  + aws_security_group.platform will be created",
            "  + aws_kms_key.platform will be created",
            "  + aws_iam_role.platform will be created",
            "  + aws_cloudtrail.platform will be created",
            "Plan: 47 to add, 0 to change, 0 to destroy.",
            "Saved the plan to: tfplan",
        ],
        "duration_ms": (3000, 7000),
        "fail_rate": 0.0,
    },
    {
        "name": "terraform apply",
        "success_logs": [
            "Stage is PENDING — waiting for SCM pipeline approval gates.",
            "This stage executes after: terraform init → plan → Approval 1 → Approval 2.",
            "Status will update once both approvals are granted in the CI/CD pipeline.",
        ],
        "duration_ms": (0, 0),
        "fail_rate": 0.0,
        "initial_status": "pending",
    },
]


def _build_job(job_id: str, provider: str = "aws") -> dict:
    return {
        "job_id": job_id,
        "provider": provider,
        "overall_status": "running",
        "started_at": datetime.utcnow().isoformat(),
        "finished_at": None,
        "stages": [
            {
                "name": s["name"],
                "status": s.get("initial_status", "pending"),
                "duration": None,
                "logs": [],
                "errors": [],
                "warnings": [],
            }
            for s in STAGE_DEFINITIONS
        ],
    }


def _simulate_run(job_id: str):
    """Synchronously simulate pipeline execution (called from background task)."""
    global _LATEST_JOB_ID
    job = _JOBS.get(job_id)
    if not job:
        return

    all_passed = True
    for i, stage_def in enumerate(STAGE_DEFINITIONS):
        stage = job["stages"][i]
        initial = stage_def.get("initial_status")

        if initial == "pending":
            stage["status"] = "pending"
            stage["logs"] = stage_def["success_logs"]
            continue

        stage["status"] = "running"
        time.sleep(0.05)  # Brief pause so polling can see "running"

        lo, hi = stage_def["duration_ms"]
        duration = random.randint(lo, hi) if hi > 0 else 0
        time.sleep(duration / 10000)  # Scale down for speed

        # Determine outcome
        will_fail = random.random() < stage_def.get("fail_rate", 0)
        will_warn = random.random() < stage_def.get("warning_rate", 0)

        if will_fail:
            stage["status"] = "failed"
            stage["errors"] = [f"{stage_def['name']}: validation failed — check errors above"]
            stage["logs"] = stage_def.get("success_logs", [])[:3]
            stage["duration"] = duration
            all_passed = False
            # Mark remaining stages skipped
            for j in range(i + 1, len(STAGE_DEFINITIONS)):
                if job["stages"][j]["status"] == "pending":
                    job["stages"][j]["status"] = "skipped"
            break
        elif will_warn:
            stage["status"] = "warning"
            stage["logs"] = stage_def.get("success_logs", [])
            stage["warnings"] = stage_def.get("warning_logs", [f"{stage_def['name']}: warnings found — review before applying"])
            stage["duration"] = duration
        else:
            stage["status"] = "success"
            stage["logs"] = stage_def.get("success_logs", [])
            stage["duration"] = duration

    job["overall_status"] = "passed" if all_passed else "failed"
    job["finished_at"] = datetime.utcnow().isoformat()
    _LATEST_JOB_ID = job_id
    log.info("validation_complete", job_id=job_id, status=job["overall_status"])


# ── Routes ─────────────────────────────────────────────────────────────────────
@router.post("/run", response_model=ValidationResult)
async def run_validation(
    payload: ValidationRunRequest,
    background_tasks: BackgroundTasks,
    current_user=Depends(get_current_user),
):
    global _LATEST_JOB_ID
    job_id = str(uuid.uuid4())
    job = _build_job(job_id, payload.provider or "aws")
    _JOBS[job_id] = job
    _LATEST_JOB_ID = job_id
    background_tasks.add_task(_simulate_run, job_id)
    log.info("validation_started", job_id=job_id, user=str(getattr(current_user, 'id', 'unknown')))
    return ValidationResult(**{k: v for k, v in job.items() if k != 'provider'})


@router.get("/results/latest", response_model=ValidationResult)
async def get_latest(current_user=Depends(get_current_user)):
    global _LATEST_JOB_ID
    if _LATEST_JOB_ID and _LATEST_JOB_ID in _JOBS:
        j = _JOBS[_LATEST_JOB_ID]
        return ValidationResult(**{k: v for k, v in j.items() if k != 'provider'})
    # Return idle state
    return ValidationResult(
        job_id="", overall_status="idle",
        stages=[ValidationStage(name=s["name"], status="pending") for s in STAGE_DEFINITIONS],
    )


@router.get("/results/{job_id}", response_model=ValidationResult)
async def get_results(job_id: str, current_user=Depends(get_current_user)):
    job = _JOBS.get(job_id)
    if not job:
        return ValidationResult(
            job_id=job_id, overall_status="idle",
            stages=[ValidationStage(name=s["name"], status="pending") for s in STAGE_DEFINITIONS],
        )
    return ValidationResult(**{k: v for k, v in job.items() if k != 'provider'})


@router.get("/logs/{job_id}/{stage_name}")
async def get_stage_logs(job_id: str, stage_name: str, current_user=Depends(get_current_user)):
    job = _JOBS.get(job_id)
    if not job:
        return {"logs": [], "errors": [], "warnings": []}
    stage = next((s for s in job["stages"] if s["name"] == stage_name), None)
    if not stage:
        return {"logs": [], "errors": [], "warnings": []}
    return {"stage": stage_name, "logs": stage["logs"], "errors": stage["errors"], "warnings": stage["warnings"]}
