import pytest
from unittest.mock import AsyncMock, MagicMock
from backend.engine.research import ResearchProgramGenerator
from backend.models.research import ResearchProgram


def _make_mock_response(text: str):
    mock_block = MagicMock()
    mock_block.text = text
    mock_response = MagicMock()
    mock_response.content = [mock_block]
    return mock_response


SAMPLE_PROGRAM = '{"priorities": [{"name": "Improve clarity", "description": "Make clearer", "iteration_budget": 10}, {"name": "Add examples", "description": "Include examples", "iteration_budget": 8}], "constraints": [{"description": "Preserve frontmatter format"}], "success_criteria": "Achieve composite score above 0.85"}'


@pytest.mark.asyncio
async def test_generate_research_program():
    mock_client = AsyncMock()
    mock_client.messages.create = AsyncMock(return_value=_make_mock_response(SAMPLE_PROGRAM))
    generator = ResearchProgramGenerator(client=mock_client)
    program = await generator.generate(skill_content="Be helpful.", eval_criteria=["accuracy", "conciseness"], hints=["Focus on edge cases"])
    assert isinstance(program, ResearchProgram)
    assert len(program.priorities) == 2
    assert len(program.constraints) == 1


@pytest.mark.asyncio
async def test_generate_includes_hints_in_prompt():
    mock_client = AsyncMock()
    mock_client.messages.create = AsyncMock(return_value=_make_mock_response(SAMPLE_PROGRAM))
    generator = ResearchProgramGenerator(client=mock_client)
    await generator.generate(skill_content="skill", eval_criteria=["accuracy"], hints=["Focus on edge cases", "Reduce verbosity"])
    call_args = mock_client.messages.create.call_args
    prompt = call_args.kwargs["messages"][0]["content"]
    assert "Focus on edge cases" in prompt
    assert "Reduce verbosity" in prompt
