from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

router = APIRouter(prefix="/api/experiments", tags=["experiments"])

_ledger = None


def set_ledger(ledger):
    global _ledger
    _ledger = ledger


class CreateExperimentRequest(BaseModel):
    skill_path: str
    config: dict = {}


@router.get("")
async def list_experiments():
    return await _ledger.list_experiments()


@router.post("")
async def create_experiment(req: CreateExperimentRequest):
    exp_id = await _ledger.create_experiment(skill_path=req.skill_path, config=req.config)
    return {"id": exp_id}


@router.get("/{exp_id}")
async def get_experiment(exp_id: str):
    try:
        return await _ledger.get_experiment(exp_id)
    except ValueError:
        raise HTTPException(status_code=404, detail="Experiment not found")


@router.get("/{exp_id}/iterations")
async def get_iterations(exp_id: str):
    return await _ledger.get_iterations(exp_id)
