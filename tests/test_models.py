import pytest
import yaml
from backend.models.eval_config import EvalConfig, TestCase, ExpectedOutput, JudgeConfig, JudgeCriteria


def test_eval_config_from_yaml():
    raw = """
test_cases:
  - input: "Refactor to async"
    context: "function fetchData() { return fetch(url).then(r => r.json()) }"
    expected:
      contains: ["async", "await"]
      not_contains: [".then"]
judge:
  model: claude-sonnet-4-6
  criteria:
    - name: accuracy
      weight: 3
      description: "Does the output correctly accomplish the task?"
test_weight: 0.6
judge_weight: 0.4
"""
    data = yaml.safe_load(raw)
    config = EvalConfig(**data)
    assert len(config.test_cases) == 1
    assert config.test_cases[0].expected.contains == ["async", "await"]
    assert config.judge.model == "claude-sonnet-4-6"
    assert len(config.judge.criteria) == 1
    assert config.test_weight == 0.6
    assert config.judge_weight == 0.4


def test_eval_config_default_weights():
    config = EvalConfig(test_cases=[], judge=JudgeConfig(criteria=[]))
    assert config.test_weight == 0.5
    assert config.judge_weight == 0.5


def test_expected_output_minimal():
    expected = ExpectedOutput()
    assert expected.contains == []
    assert expected.not_contains == []
    assert expected.passes is None


from backend.models.experiment import Experiment, Iteration, DecisionType
from datetime import datetime


def test_experiment_creation():
    exp = Experiment(
        id="exp-001",
        skill_path="/path/to/skill.md",
        status="running",
    )
    assert exp.id == "exp-001"
    assert exp.status == "running"
    assert exp.best_score is None
    assert exp.iterations == []


def test_iteration_creation():
    iteration = Iteration(
        number=1,
        mutation_description="Improved prompt clarity",
        skill_diff="- old line\n+ new line",
        composite_score=0.85,
        test_score=0.9,
        judge_score=0.8,
        decision=DecisionType.KEEP,
        reasoning="Score improved from 0.7 to 0.85",
    )
    assert iteration.decision == DecisionType.KEEP
    assert iteration.composite_score == 0.85


from backend.models.research import ResearchProgram, Priority, Constraint


def test_research_program():
    program = ResearchProgram(
        priorities=[
            Priority(name="Improve clarity", description="Make instructions clearer", iteration_budget=20),
            Priority(name="Add examples", description="Add concrete examples", iteration_budget=15),
        ],
        constraints=[
            Constraint(description="Preserve frontmatter format"),
        ],
        success_criteria="Improve composite score above 0.9",
    )
    assert len(program.priorities) == 2
    assert program.priorities[0].iteration_budget == 20
    assert len(program.constraints) == 1
