import pytest
from backend.skills.loader import SkillLoader, SkillFile


def test_parse_skill_with_frontmatter(tmp_path):
    content = """---
name: test-skill
description: A test skill
type: skill
---

You are a helpful assistant. Complete tasks concisely.
"""
    path = tmp_path / "test.md"
    path.write_text(content)
    skill = SkillLoader.load(str(path))
    assert skill.name == "test-skill"
    assert skill.description == "A test skill"
    assert "helpful assistant" in skill.body


def test_parse_skill_without_frontmatter(tmp_path):
    content = "You are a helpful assistant."
    path = tmp_path / "test.md"
    path.write_text(content)
    skill = SkillLoader.load(str(path))
    assert skill.name == "test"
    assert skill.body == "You are a helpful assistant."


def test_skill_to_string(tmp_path):
    content = """---
name: test-skill
description: A test
---

Body content here.
"""
    path = tmp_path / "test.md"
    path.write_text(content)
    skill = SkillLoader.load(str(path))
    output = skill.to_string()
    assert "---" in output
    assert "name: test-skill" in output
    assert "Body content here." in output


def test_skill_update_body(tmp_path):
    content = """---
name: test-skill
---

Original body.
"""
    path = tmp_path / "test.md"
    path.write_text(content)
    skill = SkillLoader.load(str(path))
    skill.body = "Updated body."
    SkillLoader.save(skill, str(path))
    reloaded = SkillLoader.load(str(path))
    assert reloaded.body == "Updated body."
    assert reloaded.name == "test-skill"
