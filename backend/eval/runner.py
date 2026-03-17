from anthropic import AsyncAnthropic

from backend.eval.composite import CompositeScorer
from backend.eval.judge import LLMJudge
from backend.eval.test_cases import TestCaseEvaluator
from backend.models.eval_config import EvalConfig


class EvalRunner:
    def __init__(self, client: AsyncAnthropic | None = None):
        self.judge = LLMJudge(client=client)

    async def run(self, config: EvalConfig, task_input: str, skill_output: str) -> dict:
        test_result = {"pass_rate": 1.0, "avg_score": 1.0, "results": []}
        if config.test_cases:
            outputs = [skill_output] * len(config.test_cases)
            test_result = TestCaseEvaluator.evaluate_batch(config.test_cases, outputs)

        judge_result = {"weighted_average": 5.0, "criteria": {}}
        if config.judge.criteria:
            judge_result = await self.judge.evaluate(
                config=config.judge, task_input=task_input, skill_output=skill_output,
            )

        composite = CompositeScorer.compute(
            test_score=test_result["avg_score"],
            judge_score=judge_result["weighted_average"],
            test_weight=config.test_weight,
            judge_weight=config.judge_weight,
        )

        return {
            "composite_score": composite,
            "test_score": test_result["avg_score"],
            "judge_score": judge_result["weighted_average"],
            "test_details": test_result,
            "judge_details": judge_result,
        }
