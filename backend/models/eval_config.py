from pydantic import BaseModel, Field


class ExpectedOutput(BaseModel):
    contains: list[str] = Field(default_factory=list)
    not_contains: list[str] = Field(default_factory=list)
    regex: str | None = None
    passes: str | None = None


class TestCase(BaseModel):
    input: str
    context: str = ""
    expected: ExpectedOutput = Field(default_factory=ExpectedOutput)


class JudgeCriteria(BaseModel):
    name: str
    weight: float = 1.0
    description: str


class JudgeConfig(BaseModel):
    model: str = "claude-sonnet-4-6"
    criteria: list[JudgeCriteria]


class EvalConfig(BaseModel):
    test_cases: list[TestCase] = Field(default_factory=list)
    judge: JudgeConfig = Field(default_factory=lambda: JudgeConfig(criteria=[]))
    test_weight: float = 0.5
    judge_weight: float = 0.5
