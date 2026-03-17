import asyncio
from dataclasses import dataclass, field
from typing import Callable, Awaitable

from backend.engine.adapter import Adapter
from backend.engine.mutator import SkillMutator
from backend.eval.runner import EvalRunner
from backend.db.ledger import Ledger
from backend.models.experiment import DecisionType
from backend.models.eval_config import EvalConfig


@dataclass
class LoopState:
    experiment_id: str
    skill_name: str
    current_skill: str
    best_score: float
    max_iterations: int
    research_program: str
    research_program_obj: object = None
    eval_config: EvalConfig | None = None
    current_iteration: int = 0
    best_iteration: int = 0
    paused: bool = False
    stopped: bool = False
    plateau_count: int = 0
    plateau_threshold: int = 10
    max_cost: float = 0.0  # 0 = no limit
    total_cost: float = 0.0
    history: list[dict] = field(default_factory=list)
    hints: list[str] = field(default_factory=list)


class ResearchLoop:
    def __init__(self, mutator, eval_runner, adapter, ledger, store):
        self.mutator = mutator
        self.eval_runner = eval_runner
        self.adapter = adapter
        self.ledger = ledger
        self.store = store
        self.state: LoopState | None = None

    def pause(self):
        if self.state:
            self.state.paused = True

    def resume(self):
        if self.state:
            self.state.paused = False

    def stop(self):
        if self.state:
            self.state.stopped = True

    def add_hint(self, hint: str):
        if self.state:
            self.state.hints.append(hint)

    async def run(self, on_event: Callable[[dict], Awaitable[None]] | None = None):
        state = self.state
        if not state:
            raise ValueError("Loop state not initialized")

        async def emit(event: dict):
            if on_event:
                await on_event(event)

        await emit({"type": "status", "status": "running", "experiment_id": state.experiment_id})

        while state.current_iteration < state.max_iterations:
            if state.stopped:
                await emit({"type": "status", "status": "stopped", "experiment_id": state.experiment_id})
                break

            if state.paused:
                await emit({"type": "status", "status": "paused", "experiment_id": state.experiment_id})
                break

            # Check max cost before starting iteration
            if state.max_cost > 0 and state.total_cost >= state.max_cost:
                await emit({"type": "status", "status": "cost_limit",
                            "experiment_id": state.experiment_id,
                            "message": f"Cost limit ${state.max_cost:.2f} reached (spent ${state.total_cost:.4f})"})
                break

            state.current_iteration += 1
            iteration_num = state.current_iteration
            iteration_cost = 0.0

            # 1. MUTATE
            await emit({"type": "iteration", "phase": "mutating", "iteration": iteration_num,
                        "experiment_id": state.experiment_id})
            mutation = await self.mutator.mutate(
                current_skill=state.current_skill,
                research_program=state.research_program,
                history=state.history,
                hints=state.hints if state.hints else None,
            )
            iteration_cost += mutation.get("cost", 0.0)

            # 2. EXECUTE + 3. EVALUATE
            await emit({"type": "iteration", "phase": "evaluating", "iteration": iteration_num,
                        "experiment_id": state.experiment_id})

            if state.eval_config:
                task_input = state.eval_config.test_cases[0].input if state.eval_config.test_cases else ""
                eval_result = await self.eval_runner.run(
                    config=state.eval_config,
                    task_input=task_input,
                    skill_output=mutation["mutated_skill"],
                )
            else:
                eval_result = {
                    "composite_score": 0.5, "test_score": 0.5,
                    "judge_score": 5.0, "test_details": {}, "judge_details": {},
                }
            iteration_cost += eval_result.get("judge_details", {}).get("cost", 0.0)

            # Update running cost
            state.total_cost += iteration_cost
            await self.ledger.add_cost(state.experiment_id, iteration_cost)

            # 4. DECIDE
            await emit({"type": "iteration", "phase": "deciding", "iteration": iteration_num,
                        "experiment_id": state.experiment_id})

            score = eval_result["composite_score"]
            if score > state.best_score:
                decision = DecisionType.KEEP
                prev_best = state.best_score
                state.best_score = score
                state.best_iteration = iteration_num
                state.current_skill = mutation["mutated_skill"]
                state.plateau_count = 0

                self.store.save_skill(state.skill_name, mutation["mutated_skill"])
                self.store.commit(f"Iteration {iteration_num}: {mutation['description']}")
                self.store.tag_best(state.experiment_id, iteration_num)

                await self.ledger.update_experiment(
                    state.experiment_id,
                    best_score=score,
                    best_iteration=iteration_num,
                )
                reasoning = f"Score improved from {prev_best:.3f} to {score:.3f}"
            else:
                decision = DecisionType.DISCARD
                state.plateau_count += 1

                self.store.save_skill(state.skill_name, mutation["mutated_skill"])
                self.store.commit(f"[discarded] Iteration {iteration_num}: {mutation['description']}")
                self.store.save_skill(state.skill_name, state.current_skill)
                self.store.commit(f"Reverted to best after iteration {iteration_num}")

                reasoning = f"Score {score:.3f} did not improve over best {state.best_score:.3f}"

            skill_diff = f"mutation: {mutation['description']}"

            # 5. LOG
            await self.ledger.log_iteration(
                experiment_id=state.experiment_id,
                number=iteration_num,
                mutation_description=mutation["description"],
                skill_diff=skill_diff,
                composite_score=score,
                test_score=eval_result["test_score"],
                judge_score=eval_result["judge_score"],
                decision=decision,
                reasoning=reasoning,
                cost=iteration_cost,
                judge_details=eval_result.get("judge_details"),
                test_details=eval_result.get("test_details"),
            )

            state.history.append({
                "number": iteration_num,
                "mutation": mutation["description"],
                "score": score,
                "decision": decision.value,
            })

            await emit({
                "type": "iteration_complete",
                "experiment_id": state.experiment_id,
                "iteration": iteration_num,
                "score": score,
                "best_score": state.best_score,
                "decision": decision.value,
                "description": mutation["description"],
                "iteration_cost": iteration_cost,
                "total_cost": state.total_cost,
            })

            # 6. ADAPT
            if self.adapter.should_adapt(iteration_num) and state.research_program_obj:
                await emit({"type": "iteration", "phase": "adapting", "iteration": iteration_num,
                            "experiment_id": state.experiment_id})
                adapt_result = await self.adapter.adapt(
                    program=state.research_program_obj,
                    iterations=state.history,
                )
                await emit({"type": "adapt", "experiment_id": state.experiment_id,
                            "analysis": adapt_result.get("analysis", "")})

            # Check plateau
            if state.plateau_count >= state.plateau_threshold:
                await emit({"type": "status", "status": "plateau",
                            "experiment_id": state.experiment_id,
                            "message": f"No improvement in {state.plateau_threshold} iterations"})
                break

        if not state.paused and not state.stopped:
            await emit({"type": "status", "status": "completed", "experiment_id": state.experiment_id})
