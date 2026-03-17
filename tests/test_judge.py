import pytest
from unittest.mock import AsyncMock, MagicMock
from backend.eval.judge import LLMJudge
from backend.models.eval_config import JudgeCriteria, JudgeConfig


@pytest.fixture
def judge_config():
    return JudgeConfig(
        model="claude-sonnet-4-6",
        criteria=[
            JudgeCriteria(name="accuracy", weight=3, description="Is it correct?"),
            JudgeCriteria(name="conciseness", weight=1, description="Is it concise?"),
        ],
    )


def _make_mock_response(text: str):
    mock_block = MagicMock()
    mock_block.text = text
    mock_response = MagicMock()
    mock_response.content = [mock_block]
    return mock_response


@pytest.mark.asyncio
async def test_judge_returns_scores(judge_config):
    mock_client = AsyncMock()
    mock_client.messages.create = AsyncMock(
        return_value=_make_mock_response('{"score": 8, "reasoning": "Good work"}')
    )
    judge = LLMJudge(client=mock_client)
    result = await judge.evaluate(
        config=judge_config, task_input="Write hello world",
        skill_output="print('hello world')",
    )
    assert "accuracy" in result["criteria"]
    assert "conciseness" in result["criteria"]
    assert 0 <= result["weighted_average"] <= 10


@pytest.mark.asyncio
async def test_judge_handles_malformed_response(judge_config):
    mock_client = AsyncMock()
    mock_client.messages.create = AsyncMock(
        return_value=_make_mock_response("I think this is great!")
    )
    judge = LLMJudge(client=mock_client)
    result = await judge.evaluate(
        config=judge_config, task_input="Write hello world",
        skill_output="print('hello world')",
    )
    assert "weighted_average" in result
