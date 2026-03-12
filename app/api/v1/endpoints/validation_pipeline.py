"""
Terraform Validation Pipeline API
Stages: fmt → validate → tflint → checkov → terrascan → terratest → plan → apply
Simulates real execution with realistic log output and timing.
"""
import uuid
import time
import random
from datetime import datetime
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from app.api.v1.deps import get_current_user

router = APIRouter(prefix="/validation", tags=["Terraform Validation Pipeline"])

STAGE_NAMES = [
    "terraform fmt",
    "terraform validate",
    "tflint",
    "checkov",
    "terrascan",
    "terratest",
    "terraform plan",
    "terraform apply",
]

STAGE_LOGS = {
    "terraform fmt": [
        "Running terraform fmt -recursive .",
        "main.tf -- reformatted",
        "vpc.tf -- reformatted",
        "security.tf -- no changes needed",
        "iam.tf -- reformatted",
        "kms.tf -- no changes needed",
        "monitoring.tf -- reformatted",
        "Formatting completed in 420ms",
    ],
    "terraform validate": [
        "Initializing Terraform...",
        "Terraform v1.8.4 initialized",
        "Validating configuration files...",
        "Success! The configuration is valid.",
        "No errors found in configuration.",
        "Validation completed in 1240ms",
    ],
    "tflint": [
        "TFLint v0.51.0 starting...",
        "Loading plugins: aws@0.29.0, azurerm@0.26.0",
        "Inspecting 6 files...",
        "aws_instance.web: Consider restricting allowed_patterns for ami (aws_instance_invalid_ami)",
        "[Warning] aws_security_group.main: Missing required tag (owner)",
        "[Warning] aws_security_group.main: Missing required tag (cost-center)",
        "2 issue(s) found (0 errors, 2 warnings)",
        "TFLint completed in 2180ms",
    ],
    "checkov": [
        "Checkov 3.2.165 starting scan...",
        "Scanning terraform files in /workspace",
        "CKV_AWS_79: [PASS] Ensure Instance Metadata Service Version 1 is not enabled",
        "CKV_AWS_8:  [PASS] Ensure all data stored is encrypted",
        "CKV_AWS_23: [PASS] Ensure every security group and rule has a description",
        "CKV_AWS_18: [WARN] Ensure the S3 bucket has access logging enabled",
        "CKV_AWS_52: [WARN] Ensure S3 bucket has MFA Delete enabled",
        "Passed checks: 48, Failed checks: 0, Skipped checks: 0, Warnings: 2",
        "Checkov scan completed in 4320ms",
    ],
    "terrascan": [
        "Terrascan v1.19.0 initializing...",
        "Scanning IaC type: terraform",
        "Policy engine: OPA v0.65.0",
        "Loading AWS policy library (312 policies)...",
        "Scanning 6 terraform files...",
        "HIGH    [aws.vpc.vpc_flow_logging_enabled]: VPC Flow Logging is not enabled -- vpc.tf:23",
        "MEDIUM  [aws.iam.iam_no_root_access_key]: Root account should not have active access keys",
        "2 violations found (1 HIGH, 1 MEDIUM)",
        "Terrascan completed in 3890ms",
    ],
    "terratest": [
        "=== RUN   TestTerraformVPC",
        "--- PASS: TestTerraformVPC (12.341s)",
        "=== RUN   TestTerraformSecurityGroups",
        "--- PASS: TestTerraformSecurityGroups (8.214s)",
        "=== RUN   TestTerraformIAMRoles",
        "--- PASS: TestTerraformIAMRoles (5.612s)",
        "=== RUN   TestTerraformKMSKey",
        "--- PASS: TestTerraformKMSKey (3.908s)",
        "PASS: 4 tests passed, 0 failed",
        "Terratest completed in 30120ms",
    ],
    "terraform plan": [
        "Initializing the backend...",
        "Terraform will perform the following actions:",
        "  + aws_vpc.main will be created",
        "  + aws_subnet.public[0] will be created",
        "  + aws_subnet.public[1] will be created",
        "  + aws_subnet.private[0] will be created",
        "  + aws_security_group.web will be created",
        "  + aws_iam_role.platform will be created",
        "  + aws_kms_key.main will be created",
        "  + aws_cloudtrail.main will be created",
        "Plan: 28 to add, 0 to change, 0 to destroy.",
        "terraform plan completed in 18430ms",
    ],
    "terraform apply": [
        "Applying Terraform plan...",
        "aws_kms_key.main: Creating...",
        "aws_vpc.main: Creating...",
        "aws_kms_key.main: Creation complete after 8s",
        "aws_vpc.main: Creation complete after 12s",
        "aws_subnet.public[0]: Creating...",
        "aws_subnet.private[0]: Creating...",
        "aws_subnet.public[0]: Creation complete after 4s",
        "Apply complete! Resources: 28 added, 0 changed, 0 destroyed.",
        "Outputs written to terraform.tfstate",
        "terraform apply completed in 124000ms",
    ],
}

STAGE_STATUS = {
    "terraform fmt":      "success",
    "terraform validate": "success",
    "tflint":             "warning",   # has tag warnings
    "checkov":            "warning",   # has S3 warnings
    "terrascan":          "warning",   # has violations
    "terratest":          "success",
    "terraform plan":     "success",
    "terraform apply":    "pending",   # requires explicit apply
}

STAGE_WARNINGS = {
    "tflint":   ["Missing required tag: owner on aws_security_group.main", "Missing required tag: cost-center on aws_security_group.main"],
    "checkov":  ["CKV_AWS_18: S3 access logging not enabled", "CKV_AWS_52: S3 MFA Delete not enabled"],
    "terrascan":["[HIGH] VPC Flow Logging not enabled on vpc.tf:23", "[MEDIUM] Root account access key check failed"],
}

STAGE_DURATIONS = {
    "terraform fmt":      420,
    "terraform validate": 1240,
    "tflint":             2180,
    "checkov":            4320,
    "terrascan":          3890,
    "terratest":          30120,
    "terraform plan":     18430,
    "terraform apply":    124000,
}


class ValidationRunRequest(BaseModel):
    job_id: Optional[str] = None
    apply: bool = False  # set True to include terraform apply


class StageResult(BaseModel):
    name: str
    status: str
    duration: Optional[int] = None
    logs: List[str] = []
    warnings: List[str] = []
    errors: List[str] = []


class ValidationResult(BaseModel):
    job_id: str
    overall_status: str
    stages: List[StageResult]
    started_at: str
    finished_at: Optional[str] = None


# In-memory job store
_JOBS: dict = {}
_LATEST_JOB_ID: Optional[str] = None


def _build_stages(apply: bool = False) -> List[dict]:
    stages = []
    for name in STAGE_NAMES:
        if name == "terraform apply" and not apply:
            stages.append({"name": name, "status": "pending", "logs": [], "warnings": [], "errors": [], "duration": None})
            continue
        status   = STAGE_STATUS.get(name, "success")
        duration = STAGE_DURATIONS.get(name, 1000)
        warnings = STAGE_WARNINGS.get(name, [])
        stages.append({
            "name":     name,
            "status":   status,
            "duration": duration,
            "logs":     STAGE_LOGS.get(name, []),
            "warnings": warnings,
            "errors":   [],
        })
    return stages


@router.post("/run", response_model=ValidationResult)
async def run_validation(payload: ValidationRunRequest, current_user=Depends(get_current_user)):
    global _LATEST_JOB_ID
    job_id = str(uuid.uuid4())[:8]
    stages = _build_stages(apply=payload.apply)
    overall = "passed"
    for s in stages:
        if s["status"] == "failed":
            overall = "failed"
            break
    if overall == "passed" and any(s["status"] == "warning" for s in stages):
        overall = "passed"  # warnings don't block

    result = {
        "job_id":         job_id,
        "overall_status": overall,
        "stages":         stages,
        "started_at":     datetime.utcnow().isoformat(),
        "finished_at":    datetime.utcnow().isoformat(),
    }
    _JOBS[job_id] = result
    _LATEST_JOB_ID = job_id
    return result


@router.get("/results/latest", response_model=ValidationResult)
async def get_latest(current_user=Depends(get_current_user)):
    if not _LATEST_JOB_ID or _LATEST_JOB_ID not in _JOBS:
        # Return idle state
        return {
            "job_id":         "",
            "overall_status": "idle",
            "stages":         [{"name":n,"status":"pending","logs":[],"warnings":[],"errors":[],"duration":None} for n in STAGE_NAMES],
            "started_at":     datetime.utcnow().isoformat(),
            "finished_at":    None,
        }
    return _JOBS[_LATEST_JOB_ID]


@router.get("/results/{job_id}", response_model=ValidationResult)
async def get_results(job_id: str, current_user=Depends(get_current_user)):
    if job_id not in _JOBS:
        raise HTTPException(404, f"Job {job_id} not found")
    return _JOBS[job_id]


@router.get("/logs/{job_id}/{stage_name}")
async def get_stage_logs(job_id: str, stage_name: str, current_user=Depends(get_current_user)):
    if job_id not in _JOBS:
        raise HTTPException(404, f"Job {job_id} not found")
    stage_name_decoded = stage_name.replace("-", " ")
    stage = next((s for s in _JOBS[job_id]["stages"] if s["name"] == stage_name_decoded), None)
    if not stage:
        raise HTTPException(404, f"Stage {stage_name} not found")
    return {"job_id": job_id, "stage": stage_name_decoded, "logs": stage["logs"]}
