import pytest
from unittest.mock import AsyncMock, MagicMock
from backend.engine.adapter import Adapter
from backend.models.research import ResearchProgram, Priority, Constraint


def _make_mock_response(text: str):
    mock_block = MagicMock()
    mock_block.text = text
    mock_response = MagicMock()
    mock_response.content = [mock_block]
    return mock_response


@pytest.fixture
def program():
    return ResearchProgram(
        priorities=[Priority(name="Improve clarity", description="Make clearer", iteration_budget=10), Priority(name="Add examples", description="Add examples", iteration_budget=10)],
        constraints=[Constraint(description="Keep frontmatter")],
        success_criteria="Score > 0.85",
    )


@pytest.mark.asyncio
async def test_adapt_returns_updated_program(program):
    mock_client = AsyncMock()
    mock_client.messages.create = AsyncMock(
        return_value=_make_mock_response('{"analysis": "Clarity improvements plateauing", "suggestion": "Switch to examples", "priority_updates": [{"name": "Improve clarity", "completed": true}]}')
    )
    adapter = Adapter(client=mock_client)
    iterations = [{"number": i, "score": 0.7 + (i * 0.01), "decision": "keep", "mutation": f"change {i}"} for i in range(5)]
    result = await adapter.adapt(program, iterations)
    assert result["analysis"] is not None


@pytest.mark.asyncio
async def test_adapt_should_run(program):
    adapter = Adapter(client=AsyncMock(), adapt_interval=5)
    assert adapter.should_adapt(5) is True
    assert adapter.should_adapt(3) is False
    assert adapter.should_adapt(10) is True
