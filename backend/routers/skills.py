from fastapi import APIRouter, HTTPException
from pathlib import Path
from pydantic import BaseModel

from backend.skills.loader import SkillLoader

router = APIRouter(prefix="/api/skills", tags=["skills"])

_store = None
_skills_dir: str | None = None


def set_store(store):
    global _store
    _store = store


def set_skills_dir(path: str):
    global _skills_dir
    _skills_dir = path


class LoadFolderRequest(BaseModel):
    path: str


@router.get("")
async def list_skills():
    if _store is None:
        return []
    skill_dir = Path(_store.path)
    return [{"name": f.stem, "path": str(f)} for f in skill_dir.glob("*.md")]


@router.get("/folders")
async def list_skill_folders():
    """List available skill folders from the configured skills directory."""
    if _skills_dir is None:
        return []
    return SkillLoader.list_skill_folders(_skills_dir)


@router.post("/load-folder")
async def load_skill_folder(req: LoadFolderRequest):
    """Load a skill folder and return its contents."""
    try:
        folder = SkillLoader.load_folder(req.path)
        return {
            "name": folder.name,
            "path": folder.path,
            "skill_content": folder.skill.to_string(),
            "assets": {k: v[:500] + ("..." if len(v) > 500 else "") for k, v in folder.assets.items()},
            "asset_count": len(folder.assets),
            "asset_summary_length": len(folder.asset_summary()),
        }
    except FileNotFoundError as e:
        raise HTTPException(status_code=404, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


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
