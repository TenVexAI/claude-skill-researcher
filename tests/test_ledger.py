import pytest
import pytest_asyncio
from backend.db.ledger import Ledger
from backend.models.experiment import DecisionType


@pytest_asyncio.fixture
async def ledger(tmp_path):
    db_path = tmp_path / "test.db"
    led = Ledger(str(db_path))
    await led.initialize()
    yield led
    await led.close()


@pytest.mark.asyncio
async def test_create_experiment(ledger):
    exp_id = await ledger.create_experiment(
        skill_path="/skills/test.md",
        config={"test_weight": 0.6},
    )
    assert exp_id is not None
    exp = await ledger.get_experiment(exp_id)
    assert exp["skill_path"] == "/skills/test.md"
    assert exp["status"] == "setup"


@pytest.mark.asyncio
async def test_log_iteration(ledger):
    exp_id = await ledger.create_experiment(skill_path="/skills/test.md")
    await ledger.log_iteration(
        experiment_id=exp_id,
        number=1,
        mutation_description="Improved clarity",
        skill_diff="- old\n+ new",
        composite_score=0.85,
        test_score=0.9,
        judge_score=0.8,
        decision=DecisionType.KEEP,
        reasoning="Score improved",
    )
    iterations = await ledger.get_iterations(exp_id)
    assert len(iterations) == 1
    assert iterations[0]["composite_score"] == 0.85
    assert iterations[0]["decision"] == "keep"


@pytest.mark.asyncio
async def test_update_experiment_status(ledger):
    exp_id = await ledger.create_experiment(skill_path="/skills/test.md")
    await ledger.update_experiment(exp_id, status="running")
    exp = await ledger.get_experiment(exp_id)
    assert exp["status"] == "running"


@pytest.mark.asyncio
async def test_list_experiments(ledger):
    await ledger.create_experiment(skill_path="/skills/a.md")
    await ledger.create_experiment(skill_path="/skills/b.md")
    experiments = await ledger.list_experiments()
    assert len(experiments) == 2


@pytest.mark.asyncio
async def test_update_best_score(ledger):
    exp_id = await ledger.create_experiment(skill_path="/skills/test.md")
    await ledger.update_experiment(exp_id, best_score=0.85, best_iteration=3)
    exp = await ledger.get_experiment(exp_id)
    assert exp["best_score"] == 0.85
    assert exp["best_iteration"] == 3
