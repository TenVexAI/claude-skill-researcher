# Skill Researcher: Self-Improving Claude Code Skills

A system that applies Karpathy's autoresearch methodology to iteratively improve Claude Code skill files (`.md` prompts). The user provides a skill, eval criteria, and optional hints. The system generates a research program, then autonomously mutates, evaluates, and improves the skill through a structured feedback loop.

## Architecture

Four components:

### 1. Research Engine (Python, FastAPI)

The orchestrator. Manages:

- **Research Programs** — generated from user-provided eval criteria and hints via Claude API. The user reviews, edits, and approves before execution begins. Structured as a document with exploration priorities, constraints, success criteria, and iteration budgets per priority.
- **Iteration Loop** — the core cycle: mutate → execute → evaluate → keep/discard → repeat.
- **Experiment Ledger** — SQLite database logging every iteration: mutation applied, skill diff, eval scores, keep/discard decision, Claude's reasoning.
- **Control API** — REST + WebSocket endpoints for start, pause, resume, stop, adjust iteration count, intervene mid-run.

### 2. Eval Workers (Python, async)

Stateless async workers handling two jobs:

- **Skill Execution** — sends the skill prompt + test inputs to the Anthropic API, captures outputs.
- **Scoring** — runs test-case checks (exact match, regex, shell command validation) and LLM-as-judge assessments, returns a composite score.

Workers are async to allow parallel evaluation (multiple test cases, pipeline stages).

### 3. Skill Store (Git-backed)

Every skill mutation is a git commit. Provides:

- Full history of every version tried
- Rollback to any prior version
- Diff views for the dashboard
- Branch-per-experiment for parallel exploration
- The "best so far" is always tagged

### 4. Dashboard (React + Vite)

Web-based UI connecting to the Research Engine via WebSocket (real-time) and REST (CRUD). Five views described in the Dashboard section below.

### Communication

- Dashboard ↔ Engine: WebSocket for real-time events, REST for CRUD
- Engine → Workers: async task queue (in-process, no external broker)
- Engine ↔ Skill Store: GitPython
- Engine ↔ Anthropic API: via workers using the Anthropic SDK

## Iteration Loop

### Phase 1: Setup

1. User selects a skill file (or set of skills for pipeline/co-optimization)
2. User provides eval criteria + optional hints (e.g., "improve edge case handling," "make output more concise")
3. System calls Claude API to generate a Research Program:
   - Exploration priorities (ordered list)
   - Constraints (what NOT to change)
   - Success criteria (how to weight eval dimensions)
   - Estimated iteration budget per priority
4. User reviews, tweaks, approves the Research Program

### Phase 2: Iteration

```
for each iteration:
  1. MUTATE  — Claude reads current skill + research program + experiment history
              and proposes a specific change with reasoning
  2. EXECUTE — Workers send test inputs through the modified skill via API
  3. EVALUATE — Workers score outputs:
              - Test cases: pass/fail + match scores
              - LLM judge: rates on user-defined criteria (1-10)
              - Composite score: weighted combination
  4. DECIDE  — If composite score > best: KEEP (commit, tag as new best)
              If score <= best: DISCARD (commit for history, revert working copy)
  5. LOG     — Record everything to experiment ledger
  6. ADAPT   — Every K iterations, Claude reviews the ledger and updates
              its exploration strategy within Research Program bounds
```

### Phase 3: Convergence

The loop ends when:

- User-set iteration limit reached
- User manually stops/pauses
- Score plateaus (no improvement in N consecutive iterations, configurable)
- Research Program priorities exhausted

### User Intervention

At any time during the loop, the user can:

- **Pause** — freeze after current iteration completes
- **Steer** — add a new hint or modify the research program
- **Accept/Reject** — override a keep/discard decision
- **Fork** — branch the experiment to explore two directions
- **Rollback** — revert to any prior "best" and continue from there

## Eval System

Three layers:

### Layer 1: Test Cases

Input/output pairs with flexible matching:

```yaml
test_cases:
  - input: "Refactor this function to use async/await"
    context: "function fetchData() { return fetch(url).then(r => r.json()) }"
    expected:
      contains: ["async", "await"]
      not_contains: [".then"]
      passes: "node -c {{output}}"
```

Test cases produce binary pass/fail plus a match percentage. The `passes` field runs arbitrary shell commands for validation (linting, compilation, test execution).

### Layer 2: LLM Judge

User-defined criteria scored by a separate Claude call:

```yaml
judge:
  model: claude-sonnet-4-6
  criteria:
    - name: accuracy
      weight: 3
      description: "Does the output correctly accomplish the task?"
    - name: conciseness
      weight: 2
      description: "Is the output focused without unnecessary verbosity?"
    - name: conventions
      weight: 1
      description: "Does it follow project coding conventions?"
```

Each criterion gets a 1-10 score with reasoning. The judge sees input and output but NOT the skill prompt (to avoid bias).

### Layer 3: Composite Score

```
composite = (test_case_pass_rate * test_weight) + (weighted_judge_avg * judge_weight)
```

User controls `test_weight` vs `judge_weight`. Default 50/50.

### Eval Config

All configuration lives in a single YAML file per skill:

```
skill-name.eval.yaml
```

The dashboard provides a visual builder for these configs.

## Multi-Skill Workflows

### Pipelines (A → B)

A chain of skills where one's output feeds the next.

```yaml
name: brainstorm-to-plan
steps:
  - skill: brainstorming.md
    optimize: true
  - skill: writing-plans.md
    optimize: true
eval: pipeline.eval.yaml
strategy: round-robin  # or: first-only, last-only, simultaneous
```

- Eval runs against the final output of the chain
- System optimizes one skill at a time by default (hold others fixed, rotate)
- Each skill has its own eval file; a pipeline eval scores end-to-end quality

### Co-optimization (A ↔ B)

Two skills that need to work well together.

```yaml
name: writer-reviewer
skills:
  - role: producer
    skill: code-writer.md
  - role: evaluator
    skill: code-reviewer.md
interaction: producer-then-evaluator
eval: co-optimize.eval.yaml
mutation_strategy: alternating  # or: simultaneous, producer-first
```

- Both skills run in a paired loop
- Mutations alternate between skills
- Composite score reflects interaction quality
- Research program specifies co-optimization constraints

Both modes reuse the same iteration loop. Single-skill optimization is a pipeline of length 1.

## Dashboard

### 1. Home / Project List

- List of research projects (past and active)
- Quick stats: best score, iterations run, status
- "New Research" button

### 2. Research Setup

- Skill picker (browse plugins directory or drag-and-drop)
- Eval config builder: test cases, judge criteria presets, weight sliders
- Hints input (freeform text)
- "Generate Research Program" → editable markdown panel
- Pipeline/co-optimization config for multi-skill
- "Start Research" button

### 3. Live Run View

- **Score chart** — line graph of composite score over iterations, best-so-far highlighted
- **Current iteration** — mutation being tried, live status
- **Skill diff** — side-by-side diff of current mutation vs best version
- **Eval breakdown** — test case results and judge scores
- **Log stream** — Claude's reasoning, decisions, ADAPT notes
- **Controls bar** — play/pause/stop, iteration counter, "Add Hint", speed controls

### 4. Experiment History

- Table of all iterations: number, mutation summary, score, decision, timestamp
- Click to expand: full diff, eval breakdown, reasoning
- Filter by: kept only, score range, date range
- Compare any two iterations side-by-side
- "Fork from here" button

### 5. Skill Library

- All skill versions tracked by the system
- Git-style version tree visualization
- "Deploy" button to copy best version to plugins directory
- Export/import for sharing

### Tech

- React 18 + TypeScript, Vite
- Tailwind CSS
- Recharts for score graphs
- Monaco Editor for skill/research program editing
- react-diff-viewer for diffs
- WebSocket for real-time, REST for CRUD
- Desktop-first, responsive

## Tech Stack

### Backend

- Python 3.11+
- FastAPI (REST + WebSocket)
- Anthropic SDK
- GitPython
- Pydantic
- SQLite
- uvicorn

### Frontend

- React 18 + TypeScript
- Vite
- Tailwind CSS
- Recharts
- Monaco Editor
- react-diff-viewer

## Project Structure

```
claude-skill-researcher/
├── backend/
│   ├── main.py              # FastAPI app, WebSocket, startup
│   ├── engine/
│   │   ├── loop.py          # Core iteration loop
│   │   ├── mutator.py       # Skill mutation via Claude API
│   │   ├── research.py      # Research program generation/management
│   │   └── adapter.py       # ADAPT step logic
│   ├── eval/
│   │   ├── runner.py        # Eval orchestration
│   │   ├── test_cases.py    # Test case evaluation
│   │   ├── judge.py         # LLM-as-judge scoring
│   │   └── composite.py     # Score aggregation
│   ├── skills/
│   │   ├── store.py         # Git-backed skill versioning
│   │   ├── loader.py        # Skill file parsing
│   │   └── pipeline.py      # Pipeline/co-optimization execution
│   ├── models/
│   │   ├── experiment.py    # Pydantic models for experiments
│   │   ├── eval_config.py   # Eval YAML schema
│   │   └── research.py      # Research program schema
│   └── db/
│       └── ledger.py        # SQLite experiment ledger
├── frontend/
│   ├── src/
│   │   ├── App.tsx
│   │   ├── pages/
│   │   │   ├── Home.tsx
│   │   │   ├── Setup.tsx
│   │   │   ├── LiveRun.tsx
│   │   │   ├── History.tsx
│   │   │   └── Library.tsx
│   │   ├── components/
│   │   │   ├── ScoreChart.tsx
│   │   │   ├── SkillDiff.tsx
│   │   │   ├── EvalBreakdown.tsx
│   │   │   ├── Controls.tsx
│   │   │   └── ResearchEditor.tsx
│   │   └── hooks/
│   │       ├── useWebSocket.ts
│   │       └── useExperiment.ts
│   └── ...
├── configs/
│   └── examples/            # Example eval configs
├── pyproject.toml
└── README.md
```

## Running

```bash
# Backend
cd backend && uvicorn main:app --reload

# Frontend
cd frontend && npm run dev
```

Target: a single `skill-researcher start` CLI command that launches both.
