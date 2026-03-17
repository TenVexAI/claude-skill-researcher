import re
from anthropic import AsyncAnthropic
from backend.engine.cost import estimate_cost


class SkillMutator:
    def __init__(self, client: AsyncAnthropic | None = None, model: str = "claude-sonnet-4-6"):
        self.client = client or AsyncAnthropic()
        self.model = model

    async def mutate(self, current_skill: str, research_program: str,
                     history: list[dict], hints: list[str] | None = None,
                     asset_context: str = "") -> dict:
        history_text = self._format_history(history)
        hints_text = "\n".join(f"- {h}" for h in (hints or []))

        prompt = f"""You are improving a Claude Code skill file. Your job is to propose a single, focused mutation that improves the skill.

**Current Skill:**
```markdown
{current_skill}
```

{asset_context}

**Research Program:**
{research_program}

**Experiment History (recent):**
{history_text if history_text else "No prior experiments."}

{"**User Hints:**" + chr(10) + hints_text if hints_text else ""}

**Instructions:**
1. Analyze the current skill and experiment history
2. Propose ONE specific change that is likely to improve the skill
3. Return the COMPLETE modified skill wrapped in a markdown code block
4. After the code block, write **Description:** followed by a one-line description of what you changed and why

Return the full skill content (with frontmatter if present) in a ```markdown code block."""

        response = await self.client.messages.create(
            model=self.model, max_tokens=4096,
            messages=[{"role": "user", "content": prompt}],
        )
        cost = estimate_cost(response)
        text = response.content[0].text
        result = self._parse_response(text)
        result["cost"] = cost
        return result

    def _format_history(self, history: list[dict]) -> str:
        if not history:
            return ""
        lines = []
        for h in history[-10:]:
            decision = h.get("decision", "?")
            score = h.get("score", "?")
            mutation = h.get("mutation", "?")
            lines.append(f"- [{decision}] score={score}: {mutation}")
        return "\n".join(lines)

    def _parse_response(self, text: str) -> dict:
        code_match = re.search(r'```(?:markdown)?\s*\n(.*?)```', text, re.DOTALL)
        mutated_skill = code_match.group(1).strip() if code_match else text.strip()
        desc_match = re.search(r'\*\*Description:\*\*\s*(.+)', text)
        description = desc_match.group(1).strip() if desc_match else "Mutation applied"
        return {"mutated_skill": mutated_skill, "description": description}
