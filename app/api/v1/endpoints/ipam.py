"""IPAM API Endpoints"""
from typing import List, Optional
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.v1.deps import CurrentUser, get_current_user, get_db, require_roles
from app.schemas.ipam_schemas import (
    CIDRConflictResponse,
    IPAMBlockCreate,
    IPAMBlockResponse,
    IPAMSubnetCreate,
    IPAMSubnetResponse,
    SubnetPlanResponse,
    UtilizationResponse,
)
from app.services.ipam_service import IPAMService

router = APIRouter(prefix="/ipam", tags=["IPAM"])


@router.get("/blocks", response_model=List[IPAMBlockResponse])
async def list_blocks(
    provider: Optional[str] = Query(None),
    environment: Optional[str] = Query(None),
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(get_current_user),
):
    svc = IPAMService(db)
    return await svc.list_blocks(
        tenant_id=str(current_user.tenant_id),
        provider=provider,
        environment=environment,
    )


@router.post("/blocks", response_model=IPAMBlockResponse, status_code=201)
async def create_block(
    payload: IPAMBlockCreate,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(require_roles(["network_admin", "platform_admin"])),
):
    svc = IPAMService(db)
    return await svc.create_block(str(current_user.tenant_id), payload)


@router.post("/blocks/{block_id}/subnets", response_model=IPAMSubnetResponse, status_code=201)
async def create_subnet(
    block_id: UUID,
    payload: IPAMSubnetCreate,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(require_roles(["network_admin", "platform_admin"])),
):
    svc = IPAMService(db)
    return await svc.create_subnet(str(current_user.tenant_id), str(block_id), payload)


@router.get("/blocks/{block_id}/subnets/suggest", response_model=SubnetPlanResponse)
async def suggest_subnets(
    block_id: UUID,
    prefix_length: int = Query(ge=16, le=30),
    count: int = Query(default=5, ge=1, le=20),
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(get_current_user),
):
    svc = IPAMService(db)
    from app.models.ipam_models import IPAMBlock
    block = await db.get(IPAMBlock, block_id)
    if not block or str(block.tenant_id) != str(current_user.tenant_id):
        raise HTTPException(status_code=404, detail="Block not found")
    return await svc.suggest_subnets(block.cidr, prefix_length, count)


@router.get("/conflict-check", response_model=CIDRConflictResponse)
async def check_conflict(
    cidr: str = Query(description="CIDR to check, e.g. 10.0.0.0/16"),
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(get_current_user),
):
    svc = IPAMService(db)
    return await svc.check_conflict(str(current_user.tenant_id), cidr)


@router.get("/utilization", response_model=UtilizationResponse)
async def get_utilization(
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(get_current_user),
):
    svc = IPAMService(db)
    return await svc.get_utilization(str(current_user.tenant_id))


@router.get("/suggest")
async def suggest_cidr(prefix_length: int = 24, environment: str = "production", current_user=Depends(get_current_user)):
    """Suggest next available CIDR block of given prefix length."""
    import ipaddress as _ip
    used_cidrs = [b["cidr"] for b in _BLOCKS]
    candidates = []
    base = _ip.ip_network("10.0.0.0/8", strict=False)
    # Walk /16 supernets, suggest the first unused one in target prefix
    for i in range(0, 256):
        for j in range(0, 256, max(1, 2**(24 - prefix_length))):
            candidate = f"10.{i}.{j}.0/{prefix_length}"
            try:
                net = _ip.ip_network(candidate, strict=False)
                overlap = any(_ip.ip_network(u, strict=False).overlaps(net) for u in used_cidrs)
                if not overlap:
                    candidates.append(candidate)
                    break
            except Exception:
                pass
        if candidates:
            break
    suggested = candidates[0] if candidates else f"10.99.0.0/{prefix_length}"
    return {"suggested_cidr": suggested, "prefix_length": prefix_length, "environment": environment, "available": True}


@router.delete("/blocks/{block_id}", status_code=204)
async def delete_block(block_id: str, current_user=Depends(get_current_user)):
    global _BLOCKS
    _BLOCKS = [b for b in _BLOCKS if b["id"] != block_id]
