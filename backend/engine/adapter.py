import json
import re
from anthropic import AsyncAnthropic
from backend.models.research import ResearchProgram


class Adapter:
    def __init__(self, client: AsyncAnthropic | None = None, model: str = "claude-sonnet-4-6", adapt_interval: int = 5):
        self.client = client or AsyncAnthropic()
        self.model = model
        self.adapt_interval = adapt_interval

    def should_adapt(self, iteration_number: int) -> bool:
        return iteration_number > 0 and iteration_number % self.adapt_interval == 0

    async def adapt(self, program: ResearchProgram, iterations: list[dict]) -> dict:
        history_text = "\n".join(
            f"  #{it['number']}: score={it['score']}, decision={it['decision']}, mutation={it['mutation']}"
            for it in iterations[-20:]
        )
        prompt = f"""You are reviewing the progress of an AI skill improvement experiment.

**Research Program:**
Priorities: {json.dumps([p.model_dump() for p in program.priorities], indent=2)}
Constraints: {json.dumps([c.model_dump() for c in program.constraints], indent=2)}
Success criteria: {program.success_criteria}

**Recent Iterations:**
{history_text}

Analyze the experiment progress and suggest strategy adjustments. Respond with JSON:
{{"analysis": "<what patterns do you see>", "suggestion": "<what to try next>", "priority_updates": [{{"name": "<priority name>", "completed": true}}]}}"""

        response = await self.client.messages.create(
            model=self.model, max_tokens=1024,
            messages=[{"role": "user", "content": prompt}],
        )
        text = response.content[0].text.strip()
        json_match = re.search(r'\{[\s\S]*\}', text)
        if json_match:
            try:
                return json.loads(json_match.group())
            except json.JSONDecodeError:
                pass
        return {"analysis": text, "suggestion": "", "priority_updates": []}
