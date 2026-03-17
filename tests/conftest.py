import pytest


@pytest.fixture
def tmp_skill(tmp_path):
    """Create a temporary skill file for testing."""
    skill_content = """---
name: test-skill
description: A test skill
type: skill
---

You are a helpful assistant. When given a task, complete it concisely.
"""
    skill_file = tmp_path / "test-skill.md"
    skill_file.write_text(skill_content)
    return skill_file
