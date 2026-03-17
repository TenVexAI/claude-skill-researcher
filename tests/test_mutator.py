import pytest
from unittest.mock import AsyncMock, MagicMock
from backend.engine.mutator import SkillMutator


def _make_mock_response(text: str):
    mock_block = MagicMock()
    mock_block.text = text
    mock_response = MagicMock()
    mock_response.content = [mock_block]
    return mock_response


@pytest.mark.asyncio
async def test_mutator_returns_mutation():
    mock_client = AsyncMock()
    mock_client.messages.create = AsyncMock(
        return_value=_make_mock_response("```markdown\n---\nname: test-skill\n---\n\nImproved body.\n```\n\n**Description:** Made it clearer.")
    )
    mutator = SkillMutator(client=mock_client)
    result = await mutator.mutate(current_skill="original", research_program="Focus on clarity", history=[])
    assert result["mutated_skill"] is not None
    assert result["description"] is not None


@pytest.mark.asyncio
async def test_mutator_includes_history_context():
    mock_client = AsyncMock()
    mock_client.messages.create = AsyncMock(
        return_value=_make_mock_response("```markdown\nUpdated\n```\n\n**Description:** Changed approach")
    )
    mutator = SkillMutator(client=mock_client)
    history = [
        {"mutation": "Added examples", "score": 0.7, "decision": "keep"},
        {"mutation": "Made verbose", "score": 0.5, "decision": "discard"},
    ]
    await mutator.mutate(current_skill="skill", research_program="Focus on examples", history=history)
    call_args = mock_client.messages.create.call_args
    prompt_content = call_args.kwargs["messages"][0]["content"]
    assert "Added examples" in prompt_content
    assert "Made verbose" in prompt_content
