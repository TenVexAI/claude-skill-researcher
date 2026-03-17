from pydantic import BaseModel
from backend.models.experiment import DecisionType


class IterationEvent(BaseModel):
    type: str = "iteration"
    experiment_id: str
    iteration_number: int
    phase: str
    data: dict = {}


class StatusEvent(BaseModel):
    type: str = "status"
    experiment_id: str
    status: str
    message: str = ""


class LogEvent(BaseModel):
    type: str = "log"
    experiment_id: str
    level: str = "info"
    message: str
