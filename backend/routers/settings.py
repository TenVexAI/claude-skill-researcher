from fastapi import APIRouter
from pydantic import BaseModel

from backend.config import settings

router = APIRouter(prefix="/api/settings", tags=["settings"])


class ApiKeyRequest(BaseModel):
    api_key: str


class SettingsResponse(BaseModel):
    has_api_key: bool
    skill_store_path: str
    adapt_interval: int
    plateau_threshold: int


@router.get("")
async def get_settings() -> SettingsResponse:
    return SettingsResponse(
        has_api_key=bool(settings.anthropic_api_key),
        skill_store_path=settings.skill_store_path,
        adapt_interval=settings.adapt_interval,
        plateau_threshold=settings.plateau_threshold,
    )


@router.post("/api-key")
async def set_api_key(req: ApiKeyRequest):
    settings.anthropic_api_key = req.api_key
    return {"status": "ok", "has_api_key": bool(req.api_key)}
