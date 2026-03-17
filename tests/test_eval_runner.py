import pytest
from backend.eval.composite import CompositeScorer


def test_composite_50_50():
    score = CompositeScorer.compute(test_score=0.8, judge_score=6.0, test_weight=0.5, judge_weight=0.5)
    assert abs(score - 0.7) < 0.01


def test_composite_all_test():
    score = CompositeScorer.compute(test_score=0.9, judge_score=1.0, test_weight=1.0, judge_weight=0.0)
    assert abs(score - 0.9) < 0.01


def test_composite_normalizes_judge_to_0_1():
    score = CompositeScorer.compute(test_score=0.8, judge_score=8.0, test_weight=0.5, judge_weight=0.5, judge_scale=10)
    assert abs(score - 0.8) < 0.01
