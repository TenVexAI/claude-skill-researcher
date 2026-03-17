import json
import re
from anthropic import AsyncAnthropic
from backend.models.research import ResearchProgram


class ResearchProgramGenerator:
    def __init__(self, client: AsyncAnthropic | None = None, model: str = "claude-sonnet-4-6"):
        self.client = client or AsyncAnthropic()
        self.model = model

    async def generate(self, skill_content: str, eval_criteria: list[str],
                       hints: list[str] | None = None) -> ResearchProgram:
        hints_text = "\n".join(f"- {h}" for h in (hints or []))
        criteria_text = "\n".join(f"- {c}" for c in eval_criteria)

        prompt = f"""You are designing a research program to improve a Claude Code skill file through iterative experimentation.

**Current Skill:**
```markdown
{skill_content}
```

**Evaluation Criteria:**
{criteria_text}

{"**User Hints:**" + chr(10) + hints_text if hints_text else ""}

Create a research program as a JSON object with this structure:
{{
    "priorities": [{{"name": "...", "description": "...", "iteration_budget": <int>}}],
    "constraints": [{{"description": "..."}}],
    "success_criteria": "..."
}}

Respond with ONLY the JSON object."""

        response = await self.client.messages.create(
            model=self.model, max_tokens=2048,
            messages=[{"role": "user", "content": prompt}],
        )
        text = response.content[0].text.strip()
        return self._parse_response(text, hints or [])

    def _parse_response(self, text: str, hints: list[str]) -> ResearchProgram:
        json_match = re.search(r'\{[\s\S]*\}', text)
        if json_match:
            try:
                data = json.loads(json_match.group())
                program = ResearchProgram(**data)
                program.user_hints = hints
                program.raw_markdown = text
                return program
            except (json.JSONDecodeError, Exception):
                pass
        return ResearchProgram(priorities=[], constraints=[], success_criteria="Improve overall quality", user_hints=hints, raw_markdown=text)
