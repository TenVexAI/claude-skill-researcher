import re
import subprocess

from backend.models.eval_config import TestCase


class TestCaseEvaluator:
    @staticmethod
    def evaluate(test_case: TestCase, output: str) -> dict:
        checks = []
        details = {}
        expected = test_case.expected

        if expected.contains:
            matched = [s for s in expected.contains if s in output]
            score = len(matched) / len(expected.contains)
            passed = score == 1.0
            checks.append({"type": "contains", "passed": passed, "score": score})
            details["contains"] = {"matched": matched, "total": len(expected.contains)}

        if expected.not_contains:
            violations = [s for s in expected.not_contains if s in output]
            passed = len(violations) == 0
            score = 1.0 - (len(violations) / len(expected.not_contains))
            checks.append({"type": "not_contains", "passed": passed, "score": score})
            details["not_contains"] = {"violations": violations}

        if expected.regex:
            match = re.search(expected.regex, output)
            passed = match is not None
            checks.append({"type": "regex", "passed": passed, "score": 1.0 if passed else 0.0})
            details["regex"] = {"pattern": expected.regex, "matched": passed}

        if expected.passes:
            cmd = expected.passes.replace("{{output}}", output)
            try:
                result = subprocess.run(cmd, shell=True, capture_output=True, text=True, timeout=30)
                passed = result.returncode == 0
            except (subprocess.TimeoutExpired, Exception):
                passed = False
            checks.append({"type": "passes", "passed": passed, "score": 1.0 if passed else 0.0})
            details["passes"] = {"command": expected.passes, "passed": passed}

        if not checks:
            return {"passed": True, "score": 1.0, "details": {}}

        all_passed = all(c["passed"] for c in checks)
        avg_score = sum(c["score"] for c in checks) / len(checks)
        return {"passed": all_passed, "score": avg_score, "details": details}

    @staticmethod
    def evaluate_batch(test_cases: list[TestCase], outputs: list[str]) -> dict:
        results = []
        for tc, output in zip(test_cases, outputs):
            results.append(TestCaseEvaluator.evaluate(tc, output))
        passed_count = sum(1 for r in results if r["passed"])
        total = len(results) if results else 1
        return {
            "pass_rate": passed_count / total,
            "avg_score": sum(r["score"] for r in results) / total,
            "results": results,
        }
