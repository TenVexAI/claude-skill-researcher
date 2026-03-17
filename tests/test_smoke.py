"""End-to-end smoke test using mocked API calls."""
import pytest
import yaml
from pathlib import Path

from backend.models.eval_config import EvalConfig
from backend.skills.loader import SkillLoader
from backend.eval.test_cases import TestCaseEvaluator


def test_load_example_eval_config():
    config_path = Path("configs/examples/simple.eval.yaml")
    data = yaml.safe_load(config_path.read_text())
    config = EvalConfig(**data)
    assert len(config.test_cases) == 2
    assert len(config.judge.criteria) == 3
    assert config.test_weight == 0.5


def test_full_eval_flow_with_test_cases():
    config_path = Path("configs/examples/simple.eval.yaml")
    data = yaml.safe_load(config_path.read_text())
    config = EvalConfig(**data)
    output = "def add(a, b):\n    return a + b"
    result = TestCaseEvaluator.evaluate(config.test_cases[0], output)
    assert result["passed"] is True


def test_skill_roundtrip(tmp_path):
    content = """---
name: coding-assistant
description: Helps write code
---

You are a coding assistant. When asked to write code, produce clean, working code."""
    path = tmp_path / "coding.md"
    path.write_text(content)
    skill = SkillLoader.load(str(path))
    assert skill.name == "coding-assistant"
    skill.body = "Updated: You are an expert coding assistant."
    SkillLoader.save(skill, str(path))
    reloaded = SkillLoader.load(str(path))
    assert "expert coding assistant" in reloaded.body
    assert reloaded.name == "coding-assistant"
