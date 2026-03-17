from enum import Enum
from datetime import datetime
from pydantic import BaseModel, Field


class DecisionType(str, Enum):
    KEEP = "keep"
    DISCARD = "discard"


class ExperimentStatus(str, Enum):
    SETUP = "setup"
    RUNNING = "running"
    PAUSED = "paused"
    COMPLETED = "completed"
    STOPPED = "stopped"


class Iteration(BaseModel):
    number: int
    mutation_description: str
    skill_diff: str
    composite_score: float
    test_score: float
    judge_score: float
    decision: DecisionType
    reasoning: str
    timestamp: datetime = Field(default_factory=datetime.utcnow)
    judge_details: dict = Field(default_factory=dict)
    test_details: dict = Field(default_factory=dict)


class Experiment(BaseModel):
    id: str
    skill_path: str
    status: ExperimentStatus = ExperimentStatus.SETUP
    best_score: float | None = None
    best_iteration: int | None = None
    iterations: list[Iteration] = Field(default_factory=list)
    created_at: datetime = Field(default_factory=datetime.utcnow)
    config: dict = Field(default_factory=dict)
