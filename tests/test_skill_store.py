import pytest
from pathlib import Path
from backend.skills.store import SkillStore


@pytest.fixture
def store(tmp_path):
    store_path = tmp_path / "skill_store"
    store_path.mkdir()
    s = SkillStore(str(store_path))
    s.initialize()
    return s


def test_initialize_creates_git_repo(store):
    assert (Path(store.path) / ".git").exists()


def test_save_and_get_skill(store):
    store.save_skill("test.md", "---\nname: test\n---\n\nHello world.")
    content = store.get_skill("test.md")
    assert "Hello world" in content


def test_commit_creates_history(store):
    store.save_skill("test.md", "Version 1")
    store.commit("Initial version")
    store.save_skill("test.md", "Version 2")
    store.commit("Updated version")
    log = store.get_log("test.md")
    assert len(log) == 2


def test_diff_between_versions(store):
    store.save_skill("test.md", "Version 1")
    store.commit("v1")
    store.save_skill("test.md", "Version 2")
    store.commit("v2")
    diff = store.diff("test.md", "HEAD~1", "HEAD")
    assert "Version 1" in diff or "Version 2" in diff


def test_tag_best(store):
    store.save_skill("test.md", "Version 1")
    store.commit("v1")
    store.tag_best("exp-001", 1)
    tags = store.repo.tags
    assert any("best" in str(t) for t in tags)


def test_rollback(store):
    store.save_skill("test.md", "Version 1")
    store.commit("v1")
    commit_v1 = store.repo.head.commit.hexsha
    store.save_skill("test.md", "Version 2")
    store.commit("v2")
    store.rollback("test.md", commit_v1)
    content = store.get_skill("test.md")
    assert content == "Version 1"
