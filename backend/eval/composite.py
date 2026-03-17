class CompositeScorer:
    @staticmethod
    def compute(test_score: float, judge_score: float,
                test_weight: float = 0.5, judge_weight: float = 0.5,
                judge_scale: float = 10) -> float:
        normalized_judge = judge_score / judge_scale if judge_scale > 0 else 0
        total_weight = test_weight + judge_weight
        if total_weight == 0:
            return 0.0
        return (test_score * test_weight + normalized_judge * judge_weight) / total_weight
