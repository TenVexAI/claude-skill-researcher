from fastapi import APIRouter, HTTPException
from pathlib import Path

router = APIRouter(prefix="/api/skills", tags=["skills"])

_store = None


def set_store(store):
    global _store
    _store = store


@router.get("")
async def list_skills():
    if _store is None:
        return []
    skill_dir = Path(_store.path)
    return [{"name": f.stem, "path": str(f)} for f in skill_dir.glob("*.md")]


@router.get("/{name}")
async def get_skill(name: str):
    try:
        content = _store.get_skill(f"{name}.md")
        return {"name": name, "content": content}
    except Exception:
        raise HTTPException(status_code=404, detail="Skill not found")


@router.get("/{name}/history")
async def get_skill_history(name: str):
    return _store.get_log(f"{name}.md")
