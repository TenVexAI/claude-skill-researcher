from pydantic import BaseModel, Field


class Priority(BaseModel):
    name: str
    description: str
    iteration_budget: int = 10
    completed: bool = False


class Constraint(BaseModel):
    description: str


class ResearchProgram(BaseModel):
    priorities: list[Priority] = Field(default_factory=list)
    constraints: list[Constraint] = Field(default_factory=list)
    success_criteria: str = ""
    user_hints: list[str] = Field(default_factory=list)
    raw_markdown: str = ""
