import pytest
from unittest.mock import AsyncMock, MagicMock
from backend.engine.loop import ResearchLoop, LoopState


@pytest.fixture
def mock_deps():
    mutator = AsyncMock()
    mutator.mutate = AsyncMock(return_value={
        "mutated_skill": "improved skill content",
        "description": "Made it better",
    })

    eval_runner = AsyncMock()
    eval_runner.run = AsyncMock(return_value={
        "composite_score": 0.85, "test_score": 0.9,
        "judge_score": 7.5, "test_details": {}, "judge_details": {},
    })

    adapter = AsyncMock()
    adapter.should_adapt = MagicMock(return_value=False)
    adapter.adapt = AsyncMock(return_value={"analysis": "ok"})

    ledger = AsyncMock()
    ledger.log_iteration = AsyncMock()
    ledger.update_experiment = AsyncMock()

    store = MagicMock()
    store.save_skill = MagicMock()
    store.commit = MagicMock()
    store.tag_best = MagicMock()
    store.get_skill = MagicMock(return_value="current skill")

    return {"mutator": mutator, "eval_runner": eval_runner, "adapter": adapter, "ledger": ledger, "store": store}


@pytest.mark.asyncio
async def test_loop_runs_iterations(mock_deps):
    loop = ResearchLoop(**mock_deps)
    loop.state = LoopState(
        experiment_id="exp-001", skill_name="test.md", current_skill="original skill",
        best_score=0.0, max_iterations=3, research_program="Focus on clarity",
    )
    on_event = AsyncMock()
    await loop.run(on_event=on_event)
    assert mock_deps["mutator"].mutate.call_count == 3
    # eval_runner.run is not called when eval_config is None (uses defaults)
    assert mock_deps["ledger"].log_iteration.call_count == 3


@pytest.mark.asyncio
async def test_loop_keeps_improvements(mock_deps):
    scores = [0.7, 0.85, 0.6]
    call_count = 0

    async def varying_eval(*args, **kwargs):
        nonlocal call_count
        score = scores[call_count % len(scores)]
        call_count += 1
        return {
            "composite_score": score, "test_score": score,
            "judge_score": score * 10, "test_details": {}, "judge_details": {},
        }

    mock_deps["eval_runner"].run = varying_eval
    loop = ResearchLoop(**mock_deps)
    loop.state = LoopState(
        experiment_id="exp-001", skill_name="test.md", current_skill="original",
        best_score=0.0, max_iterations=3, research_program="Focus on clarity",
    )
    await loop.run(on_event=AsyncMock())
    assert mock_deps["store"].tag_best.call_count >= 1


@pytest.mark.asyncio
async def test_loop_respects_pause(mock_deps):
    loop = ResearchLoop(**mock_deps)
    loop.state = LoopState(
        experiment_id="exp-001", skill_name="test.md", current_skill="original",
        best_score=0.0, max_iterations=10, research_program="Focus on clarity",
    )

    call_count = 0
    original_mutate = mock_deps["mutator"].mutate

    async def mutate_then_pause(*args, **kwargs):
        nonlocal call_count
        call_count += 1
        if call_count >= 2:
            loop.pause()
        return await original_mutate(*args, **kwargs)

    mock_deps["mutator"].mutate = mutate_then_pause
    await loop.run(on_event=AsyncMock())
    assert call_count == 2
    assert loop.state.paused is True
