import json
import re

from anthropic import AsyncAnthropic

from backend.models.eval_config import JudgeConfig
from backend.engine.cost import estimate_cost


class LLMJudge:
    def __init__(self, client: AsyncAnthropic | None = None):
        self.client = client or AsyncAnthropic()

    async def evaluate(self, config: JudgeConfig, task_input: str, skill_output: str) -> dict:
        criteria_results = {}
        total_weight = sum(c.weight for c in config.criteria)
        total_cost = 0.0

        for criterion in config.criteria:
            score, reasoning, cost = await self._judge_criterion(
                config.model, criterion.name, criterion.description,
                task_input, skill_output,
            )
            criteria_results[criterion.name] = {
                "score": score, "reasoning": reasoning, "weight": criterion.weight,
            }
            total_cost += cost

        weighted_sum = sum(
            criteria_results[c.name]["score"] * c.weight for c in config.criteria
        )
        weighted_avg = weighted_sum / total_weight if total_weight > 0 else 0

        return {"criteria": criteria_results, "weighted_average": weighted_avg, "cost": total_cost}

    async def _judge_criterion(self, model: str, name: str, description: str,
                                task_input: str, skill_output: str) -> tuple[float, str, float]:
        prompt = f"""You are evaluating an AI skill's output. Rate it on this criterion:

**Criterion:** {name}
**Description:** {description}

**Task Input:** {task_input}

**Skill Output:**
{skill_output}

Respond with ONLY a JSON object: {{"score": <1-10>, "reasoning": "<brief explanation>"}}"""

        try:
            response = await self.client.messages.create(
                model=model, max_tokens=256,
                messages=[{"role": "user", "content": prompt}],
            )
            cost = estimate_cost(response)
            text = response.content[0].text.strip()
            json_match = re.search(r'\{[^}]+\}', text)
            if json_match:
                data = json.loads(json_match.group())
                score = float(data.get("score", 5))
                score = max(1, min(10, score))
                reasoning = data.get("reasoning", "")
                return score, reasoning, cost
        except Exception:
            pass
        return 5.0, "Failed to parse judge response; using default score", 0.0
