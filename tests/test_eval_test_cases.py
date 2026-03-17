import pytest
from backend.eval.test_cases import TestCaseEvaluator
from backend.models.eval_config import TestCase, ExpectedOutput


def test_contains_pass():
    tc = TestCase(input="test", expected=ExpectedOutput(contains=["hello", "world"]))
    result = TestCaseEvaluator.evaluate(tc, "hello beautiful world")
    assert result["passed"] is True
    assert result["score"] == 1.0


def test_contains_partial():
    tc = TestCase(input="test", expected=ExpectedOutput(contains=["hello", "world", "foo"]))
    result = TestCaseEvaluator.evaluate(tc, "hello world")
    assert result["passed"] is False
    assert abs(result["score"] - 2 / 3) < 0.01


def test_not_contains_pass():
    tc = TestCase(input="test", expected=ExpectedOutput(not_contains=["error", "bug"]))
    result = TestCaseEvaluator.evaluate(tc, "everything is fine")
    assert result["passed"] is True


def test_not_contains_fail():
    tc = TestCase(input="test", expected=ExpectedOutput(not_contains=["error"]))
    result = TestCaseEvaluator.evaluate(tc, "there was an error")
    assert result["passed"] is False


def test_regex_match():
    tc = TestCase(input="test", expected=ExpectedOutput(regex=r"def \w+\("))
    result = TestCaseEvaluator.evaluate(tc, "def hello(x):")
    assert result["passed"] is True


def test_regex_no_match():
    tc = TestCase(input="test", expected=ExpectedOutput(regex=r"def \w+\("))
    result = TestCaseEvaluator.evaluate(tc, "function hello(x) {")
    assert result["passed"] is False


def test_empty_expected_always_passes():
    tc = TestCase(input="test", expected=ExpectedOutput())
    result = TestCaseEvaluator.evaluate(tc, "anything")
    assert result["passed"] is True
    assert result["score"] == 1.0


def test_evaluate_batch():
    cases = [
        TestCase(input="a", expected=ExpectedOutput(contains=["yes"])),
        TestCase(input="b", expected=ExpectedOutput(contains=["yes"])),
        TestCase(input="c", expected=ExpectedOutput(contains=["no"])),
    ]
    outputs = ["yes here", "yes there", "yes but no"]
    result = TestCaseEvaluator.evaluate_batch(cases, outputs)
    assert result["pass_rate"] == 1.0
