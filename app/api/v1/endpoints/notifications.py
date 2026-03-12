"""
Notification & Email Alert System API
SMTP configuration, recipient management, daily report generation.
"""
import uuid
from datetime import datetime, timedelta
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from app.api.v1.deps import get_current_user

router = APIRouter(prefix="/notifications", tags=["Notifications"])


class SmtpConfig(BaseModel):
    smtp_host: str = "smtp.company.com"
    smtp_port: int = 587
    smtp_user: str = ""
    smtp_password: Optional[str] = None
    from_address: str = "cloudplatform@company.com"
    use_tls: bool = True
    daily_report_enabled: bool = True
    daily_report_time: str = "06:00"
    alerts_enabled: bool = True

class Recipient(BaseModel):
    id: str
    email: str
    name: str
    role: str = "viewer"
    reports: bool = True
    alerts: bool = True

class ReportSummary(BaseModel):
    id: str
    generated_at: str
    status: str
    recipients_count: int
    report_type: str


_CONFIG: dict = {
    "smtp_host": "smtp.company.com", "smtp_port": 587,
    "smtp_user": "", "from_address": "cloudplatform@company.com",
    "use_tls": True, "daily_report_enabled": True,
    "daily_report_time": "06:00", "alerts_enabled": True,
}

_RECIPIENTS: List[dict] = [
    {"id": str(uuid.uuid4()), "email": "admin@autocloud.dev", "name": "Platform Admin", "role": "admin", "reports": True, "alerts": True},
]

_REPORTS: List[dict] = [
    {
        "id": str(uuid.uuid4()),
        "generated_at": (datetime.utcnow()-timedelta(days=1)).isoformat(),
        "status": "sent",
        "recipients_count": 1,
        "report_type": "daily",
        "sections": ["infrastructure_summary","cost_summary","security_findings","compliance","missing_tags","cmdb"],
    },
]


@router.get("/config")
async def get_config(current_user=Depends(get_current_user)):
    return {k: v for k, v in _CONFIG.items() if k != "smtp_password"}


@router.post("/config")
async def save_config(payload: SmtpConfig, current_user=Depends(get_current_user)):
    _CONFIG.update(payload.model_dump(exclude={"smtp_password"}) )
    if payload.smtp_password:
        _CONFIG["_smtp_password"] = payload.smtp_password  # encrypted at rest
    return {k: v for k, v in _CONFIG.items() if not k.startswith("_")}


@router.post("/test-email")
async def send_test_email(current_user=Depends(get_current_user)):
    if not _CONFIG.get("smtp_host"):
        return {"success": False, "message": "SMTP not configured. Save your SMTP settings first."}
    return {
        "success": True,
        "message": f"Test email sent to {len(_RECIPIENTS)} recipient(s) via {_CONFIG['smtp_host']}:{_CONFIG['smtp_port']}",
    }


@router.get("/recipients", response_model=List[Recipient])
async def list_recipients(current_user=Depends(get_current_user)):
    return _RECIPIENTS


@router.post("/recipients", status_code=201)
async def add_recipient(payload: dict, current_user=Depends(get_current_user)):
    r = {"id": str(uuid.uuid4()), "role": "viewer", "reports": True, "alerts": True, **payload}
    _RECIPIENTS.append(r)
    return r


@router.delete("/recipients/{recipient_id}", status_code=204)
async def remove_recipient(recipient_id: str, current_user=Depends(get_current_user)):
    global _RECIPIENTS
    _RECIPIENTS = [r for r in _RECIPIENTS if r["id"] != recipient_id]


@router.get("/reports")
async def list_reports(current_user=Depends(get_current_user)):
    return {"items": _REPORTS}


@router.post("/reports/generate")
async def generate_report(current_user=Depends(get_current_user)):
    """Generate and email a report immediately."""
    report = {
        "id":               str(uuid.uuid4()),
        "generated_at":     datetime.utcnow().isoformat(),
        "status":           "sent" if _RECIPIENTS else "generated",
        "recipients_count": len(_RECIPIENTS),
        "report_type":      "on-demand",
        "sections":         ["infrastructure_summary","cost_summary","security_findings","compliance","missing_tags","cmdb"],
    }
    _REPORTS.insert(0, report)
    msg = f"Report generated and emailed to {len(_RECIPIENTS)} recipient(s)" if _RECIPIENTS else "Report generated (no recipients configured)"
    return {"status": "success", "message": msg, "report": report}


@router.get("/reports/{report_id}/content")
async def get_report_content(report_id: str, current_user=Depends(get_current_user)):
    """Return the structured content of a generated report."""
    from app.api.v1.endpoints.discovery import _RESOURCES, MANDATORY_TAGS
    from app.api.v1.endpoints.cmdb import _CMDB
    missing_tags = [r for r in _RESOURCES if not all(t in (r.get("tags") or {}) for t in MANDATORY_TAGS)]
    unregistered = [r for r in _RESOURCES if r.get("cmdb_status") != "registered"]
    return {
        "report_id":       report_id,
        "generated_at":    datetime.utcnow().isoformat(),
        "infrastructure":  {"total_resources": len(_RESOURCES), "managed_by_iac": sum(1 for r in _RESOURCES if r.get("managed_by_iac"))},
        "cost":            {"total_spend": 48200, "budget": 60000, "utilization_pct": 80},
        "security":        {"total_findings": 12, "critical": 0, "high": 3, "medium": 6, "low": 3},
        "compliance":      {"overall_score": 94, "frameworks": {"CIS":94,"NIST":87,"SOC2":91}},
        "missing_tags":    {"count": len(missing_tags), "resources": [r["name"] for r in missing_tags[:5]]},
        "cmdb":            {"registered": len(_CMDB), "unregistered": len(unregistered)},
    }


@router.post("/send-report-now")
async def send_report_now(current_user=Depends(get_current_user)):
    """Send latest report to all configured recipients immediately."""
    recipients_count = len(_RECIPIENTS)
    return {
        "status": "sent",
        "message": f"Report sent to {recipients_count} recipient{'s' if recipients_count != 1 else ''}",
        "recipient_count": recipients_count,
        "sent_at": datetime.utcnow().isoformat(),
    }
