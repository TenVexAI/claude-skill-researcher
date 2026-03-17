from fastapi import APIRouter
from pydantic import BaseModel

router = APIRouter(prefix="/api/research", tags=["research"])

_generator = None


def set_generator(generator):
    global _generator
    _generator = generator


class GenerateRequest(BaseModel):
    skill_content: str
    eval_criteria: list[str]
    hints: list[str] = []


@router.post("/generate")
async def generate_program(req: GenerateRequest):
    if _generator is None:
        return {"error": "Generator not initialized"}
    program = await _generator.generate(
        skill_content=req.skill_content, eval_criteria=req.eval_criteria, hints=req.hints,
    )
    return program.model_dump()
