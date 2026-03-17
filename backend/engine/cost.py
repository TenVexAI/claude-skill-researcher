"""API cost tracking based on Anthropic API response usage metadata."""

# Pricing per million tokens (as of 2025)
MODEL_PRICING = {
    "claude-opus-4-6": {"input": 15.0, "output": 75.0},
    "claude-sonnet-4-6": {"input": 3.0, "output": 15.0},
    "claude-haiku-4-5": {"input": 0.80, "output": 4.0},
}

# Fallback for unknown models
DEFAULT_PRICING = {"input": 3.0, "output": 15.0}


def estimate_cost(response) -> float:
    """Extract token usage from an Anthropic API response and estimate cost in USD."""
    try:
        usage = response.usage
        input_tokens = getattr(usage, "input_tokens", 0)
        output_tokens = getattr(usage, "output_tokens", 0)
        model = getattr(response, "model", "")

        pricing = DEFAULT_PRICING
        for model_prefix, prices in MODEL_PRICING.items():
            if model_prefix in model:
                pricing = prices
                break

        cost = (input_tokens * pricing["input"] + output_tokens * pricing["output"]) / 1_000_000
        return round(cost, 6)
    except Exception:
        return 0.0


def format_cost(cost_usd: float) -> str:
    """Format a USD cost for display."""
    if cost_usd < 0.01:
        return f"${cost_usd:.4f}"
    return f"${cost_usd:.2f}"
