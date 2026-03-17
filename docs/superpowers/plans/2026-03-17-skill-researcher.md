# Skill Researcher Implementation Plan

> **For agentic workers:** REQUIRED: Use superpowers:subagent-driven-development (if subagents available) or superpowers:executing-plans to implement this plan. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a self-improving system for Claude Code skills using autoresearch methodology — single-skill optimization with a real-time web dashboard.

**Architecture:** Python FastAPI backend with async eval workers, git-backed skill versioning, and SQLite experiment ledger. React + Vite frontend with WebSocket real-time updates. Anthropic API for both skill execution and LLM-as-judge evaluation.

**Tech Stack:** Python 3.11+, FastAPI, Anthropic SDK, GitPython, Pydantic, SQLite, React 18, TypeScript, Vite, Tailwind CSS, Recharts, Monaco Editor

**Scope:** Single-skill optimization only. Multi-skill workflows (pipelines, co-optimization) deferred to a separate plan.

---

## File Structure

### Backend (`backend/`)

| File | Responsibility |
|------|---------------|
| `backend/main.py` | FastAPI app, CORS, WebSocket endpoint, router mounting, startup/shutdown |
| `backend/config.py` | App-level settings (Pydantic BaseSettings), API key loading |
| `backend/models/experiment.py` | Pydantic models: Experiment, Iteration, MutationResult, DecisionType |
| `backend/models/eval_config.py` | Pydantic models: EvalConfig, TestCase, JudgeCriteria, CompositeWeights |
| `backend/models/research.py` | Pydantic models: ResearchProgram, Priority, Constraint, SuccessCriteria |
| `backend/models/events.py` | WebSocket event models: IterationEvent, StatusEvent, LogEvent |
| `backend/db/ledger.py` | SQLite experiment ledger: create/read/update experiments and iterations |
| `backend/skills/loader.py` | Parse `.md` skill files: extract frontmatter, body, metadata |
| `backend/skills/store.py` | Git-backed skill versioning: commit, tag, diff, rollback, branch |
| `backend/eval/test_cases.py` | Test case evaluation: contains/not_contains/regex/passes checks |
| `backend/eval/judge.py` | LLM-as-judge: send criteria + input/output to Claude, parse scores |
| `backend/eval/composite.py` | Composite scoring: weighted combination of test + judge scores |
| `backend/eval/runner.py` | Eval orchestration: run all test cases + judge, return composite |
| `backend/engine/mutator.py` | Skill mutation via Claude API: propose changes given skill + history |
| `backend/engine/research.py` | Research program generation and management via Claude API |
| `backend/engine/adapter.py` | ADAPT step: review ledger, adjust exploration strategy every K iterations |
| `backend/engine/loop.py` | Core iteration loop with pause/resume/stop control |
| `backend/routers/experiments.py` | REST endpoints: CRUD for experiments |
| `backend/routers/skills.py` | REST endpoints: list/read/deploy skills |
| `backend/routers/research.py` | REST endpoints: generate/update research programs |
| `backend/routers/control.py` | REST endpoints: start/pause/resume/stop loop + WebSocket |

### Frontend (`frontend/src/`)

| File | Responsibility |
|------|---------------|
| `frontend/src/App.tsx` | Router setup, layout shell |
| `frontend/src/api/client.ts` | REST API client (fetch wrapper) |
| `frontend/src/api/websocket.ts` | WebSocket connection manager |
| `frontend/src/hooks/useWebSocket.ts` | React hook for WebSocket events |
| `frontend/src/hooks/useExperiment.ts` | React hook for experiment state |
| `frontend/src/pages/Home.tsx` | Project list, quick stats, "New Research" |
| `frontend/src/pages/Setup.tsx` | Skill picker, eval builder, hints, research program editor |
| `frontend/src/pages/LiveRun.tsx` | Score chart, live iteration, diff, controls |
| `frontend/src/pages/History.tsx` | Experiment history table, detail view, compare |
| `frontend/src/pages/Library.tsx` | Skill version tree, deploy button |
| `frontend/src/components/ScoreChart.tsx` | Recharts line graph of scores over iterations |
| `frontend/src/components/SkillDiff.tsx` | Side-by-side diff viewer (react-diff-viewer) |
| `frontend/src/components/EvalBreakdown.tsx` | Test case results + judge scores display |
| `frontend/src/components/Controls.tsx` | Play/pause/stop, iteration counter, hint input |
| `frontend/src/components/ResearchEditor.tsx` | Monaco editor for research program markdown |
| `frontend/src/components/Layout.tsx` | App shell: sidebar nav, header, content area |

### Config & Root

| File | Responsibility |
|------|---------------|
| `pyproject.toml` | Python project config, dependencies |
| `frontend/package.json` | Frontend dependencies |
| `frontend/vite.config.ts` | Vite config with API proxy |
| `frontend/tailwind.config.js` | Tailwind config |
| `frontend/tsconfig.json` | TypeScript config |
| `configs/examples/simple.eval.yaml` | Example eval config for testing |
| `tests/conftest.py` | Shared pytest fixtures |

---

## Task 1: Project Scaffolding

**Files:**
- Create: `pyproject.toml`
- Create: `backend/__init__.py`
- Create: `backend/config.py`
- Create: `backend/main.py`
- Create: `tests/__init__.py`
- Create: `tests/conftest.py`

- [ ] **Step 1: Create pyproject.toml with dependencies**

```toml
[project]
name = "skill-researcher"
version = "0.1.0"
requires-python = ">=3.11"
dependencies = [
    "fastapi>=0.115.0",
    "uvicorn[standard]>=0.34.0",
    "anthropic>=0.52.0",
    "gitpython>=3.1.0",
    "pydantic>=2.0.0",
    "pydantic-settings>=2.0.0",
    "pyyaml>=6.0.0",
    "aiosqlite>=0.20.0",
]

[project.optional-dependencies]
dev = [
    "pytest>=8.0.0",
    "pytest-asyncio>=0.24.0",
    "httpx>=0.27.0",
]

[build-system]
requires = ["hatchling"]
build-backend = "hatchling.build"
```

- [ ] **Step 2: Create backend/config.py**

```python
from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    anthropic_api_key: str = ""
    database_url: str = "sqlite+aiosqlite:///skill_researcher.db"
    skill_store_path: str = "./skill_store"
    adapt_interval: int = 5  # ADAPT every K iterations
    plateau_threshold: int = 10  # stop after N iterations without improvement

    model_config = {"env_prefix": "SKILL_RESEARCHER_"}


settings = Settings()
```

- [ ] **Step 3: Create backend/main.py with minimal FastAPI app**

```python
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

app = FastAPI(title="Skill Researcher", version="0.1.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health")
async def health():
    return {"status": "ok"}
```

- [ ] **Step 4: Create empty __init__.py files and conftest.py**

```python
# tests/conftest.py
import pytest


@pytest.fixture
def tmp_skill(tmp_path):
    """Create a temporary skill file for testing."""
    skill_content = """---
name: test-skill
description: A test skill
type: skill
---

You are a helpful assistant. When given a task, complete it concisely.
"""
    skill_file = tmp_path / "test-skill.md"
    skill_file.write_text(skill_content)
    return skill_file
```

- [ ] **Step 5: Install dependencies and verify**

Run: `cd C:/Users/broke/claude-skill-researcher && pip install -e ".[dev]"`
Expected: Successful installation

- [ ] **Step 6: Run health check**

Run: `cd C:/Users/broke/claude-skill-researcher && python -c "from backend.main import app; print(app.title)"`
Expected: `Skill Researcher`

- [ ] **Step 7: Commit**

```bash
git add pyproject.toml backend/ tests/
git commit -m "feat: project scaffolding with FastAPI app and config"
```

---

## Task 2: Pydantic Models

**Files:**
- Create: `backend/models/__init__.py`
- Create: `backend/models/eval_config.py`
- Create: `backend/models/experiment.py`
- Create: `backend/models/research.py`
- Create: `backend/models/events.py`
- Create: `tests/test_models.py`

- [ ] **Step 1: Write tests for eval config models**

```python
# tests/test_models.py
import pytest
import yaml
from backend.models.eval_config import EvalConfig, TestCase, ExpectedOutput, JudgeConfig, JudgeCriteria


def test_eval_config_from_yaml():
    raw = """
test_cases:
  - input: "Refactor to async"
    context: "function fetchData() { return fetch(url).then(r => r.json()) }"
    expected:
      contains: ["async", "await"]
      not_contains: [".then"]
judge:
  model: claude-sonnet-4-6
  criteria:
    - name: accuracy
      weight: 3
      description: "Does the output correctly accomplish the task?"
test_weight: 0.6
judge_weight: 0.4
"""
    data = yaml.safe_load(raw)
    config = EvalConfig(**data)
    assert len(config.test_cases) == 1
    assert config.test_cases[0].expected.contains == ["async", "await"]
    assert config.judge.model == "claude-sonnet-4-6"
    assert len(config.judge.criteria) == 1
    assert config.test_weight == 0.6
    assert config.judge_weight == 0.4


def test_eval_config_default_weights():
    config = EvalConfig(test_cases=[], judge=JudgeConfig(criteria=[]))
    assert config.test_weight == 0.5
    assert config.judge_weight == 0.5


def test_expected_output_minimal():
    expected = ExpectedOutput()
    assert expected.contains == []
    assert expected.not_contains == []
    assert expected.passes is None
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `cd C:/Users/broke/claude-skill-researcher && python -m pytest tests/test_models.py -v`
Expected: FAIL — modules not found

- [ ] **Step 3: Implement eval config models**

```python
# backend/models/eval_config.py
from pydantic import BaseModel, Field


class ExpectedOutput(BaseModel):
    contains: list[str] = Field(default_factory=list)
    not_contains: list[str] = Field(default_factory=list)
    regex: str | None = None
    passes: str | None = None


class TestCase(BaseModel):
    input: str
    context: str = ""
    expected: ExpectedOutput = Field(default_factory=ExpectedOutput)


class JudgeCriteria(BaseModel):
    name: str
    weight: float = 1.0
    description: str


class JudgeConfig(BaseModel):
    model: str = "claude-sonnet-4-6"
    criteria: list[JudgeCriteria]


class EvalConfig(BaseModel):
    test_cases: list[TestCase] = Field(default_factory=list)
    judge: JudgeConfig = Field(default_factory=lambda: JudgeConfig(criteria=[]))
    test_weight: float = 0.5
    judge_weight: float = 0.5
```

- [ ] **Step 4: Add tests for experiment models**

```python
# append to tests/test_models.py
from backend.models.experiment import Experiment, Iteration, DecisionType
from datetime import datetime


def test_experiment_creation():
    exp = Experiment(
        id="exp-001",
        skill_path="/path/to/skill.md",
        status="running",
    )
    assert exp.id == "exp-001"
    assert exp.status == "running"
    assert exp.best_score is None
    assert exp.iterations == []


def test_iteration_creation():
    iteration = Iteration(
        number=1,
        mutation_description="Improved prompt clarity",
        skill_diff="- old line\n+ new line",
        composite_score=0.85,
        test_score=0.9,
        judge_score=0.8,
        decision=DecisionType.KEEP,
        reasoning="Score improved from 0.7 to 0.85",
    )
    assert iteration.decision == DecisionType.KEEP
    assert iteration.composite_score == 0.85
```

- [ ] **Step 5: Implement experiment models**

```python
# backend/models/experiment.py
from enum import Enum
from datetime import datetime
from pydantic import BaseModel, Field


class DecisionType(str, Enum):
    KEEP = "keep"
    DISCARD = "discard"


class ExperimentStatus(str, Enum):
    SETUP = "setup"
    RUNNING = "running"
    PAUSED = "paused"
    COMPLETED = "completed"
    STOPPED = "stopped"


class Iteration(BaseModel):
    number: int
    mutation_description: str
    skill_diff: str
    composite_score: float
    test_score: float
    judge_score: float
    decision: DecisionType
    reasoning: str
    timestamp: datetime = Field(default_factory=datetime.utcnow)
    judge_details: dict = Field(default_factory=dict)
    test_details: dict = Field(default_factory=dict)


class Experiment(BaseModel):
    id: str
    skill_path: str
    status: ExperimentStatus = ExperimentStatus.SETUP
    best_score: float | None = None
    best_iteration: int | None = None
    iterations: list[Iteration] = Field(default_factory=list)
    created_at: datetime = Field(default_factory=datetime.utcnow)
    config: dict = Field(default_factory=dict)
```

- [ ] **Step 6: Add tests for research program models**

```python
# append to tests/test_models.py
from backend.models.research import ResearchProgram, Priority, Constraint


def test_research_program():
    program = ResearchProgram(
        priorities=[
            Priority(name="Improve clarity", description="Make instructions clearer", iteration_budget=20),
            Priority(name="Add examples", description="Add concrete examples", iteration_budget=15),
        ],
        constraints=[
            Constraint(description="Preserve frontmatter format"),
        ],
        success_criteria="Improve composite score above 0.9",
    )
    assert len(program.priorities) == 2
    assert program.priorities[0].iteration_budget == 20
    assert len(program.constraints) == 1
```

- [ ] **Step 7: Implement research program models**

```python
# backend/models/research.py
from pydantic import BaseModel, Field


class Priority(BaseModel):
    name: str
    description: str
    iteration_budget: int = 10
    completed: bool = False


class Constraint(BaseModel):
    description: str


class ResearchProgram(BaseModel):
    priorities: list[Priority] = Field(default_factory=list)
    constraints: list[Constraint] = Field(default_factory=list)
    success_criteria: str = ""
    user_hints: list[str] = Field(default_factory=list)
    raw_markdown: str = ""
```

- [ ] **Step 8: Implement event models**

```python
# backend/models/events.py
from pydantic import BaseModel
from backend.models.experiment import DecisionType


class IterationEvent(BaseModel):
    type: str = "iteration"
    experiment_id: str
    iteration_number: int
    phase: str  # "mutating", "executing", "evaluating", "deciding"
    data: dict = {}


class StatusEvent(BaseModel):
    type: str = "status"
    experiment_id: str
    status: str
    message: str = ""


class LogEvent(BaseModel):
    type: str = "log"
    experiment_id: str
    level: str = "info"
    message: str
```

- [ ] **Step 9: Create models __init__.py**

```python
# backend/models/__init__.py
```

- [ ] **Step 10: Run all model tests**

Run: `cd C:/Users/broke/claude-skill-researcher && python -m pytest tests/test_models.py -v`
Expected: All PASS

- [ ] **Step 11: Commit**

```bash
git add backend/models/ tests/test_models.py
git commit -m "feat: Pydantic models for eval config, experiments, research programs, events"
```

---

## Task 3: SQLite Experiment Ledger

**Files:**
- Create: `backend/db/__init__.py`
- Create: `backend/db/ledger.py`
- Create: `tests/test_ledger.py`

- [ ] **Step 1: Write tests for the ledger**

```python
# tests/test_ledger.py
import pytest
import pytest_asyncio
from backend.db.ledger import Ledger
from backend.models.experiment import DecisionType


@pytest_asyncio.fixture
async def ledger(tmp_path):
    db_path = tmp_path / "test.db"
    led = Ledger(str(db_path))
    await led.initialize()
    yield led
    await led.close()


@pytest.mark.asyncio
async def test_create_experiment(ledger):
    exp_id = await ledger.create_experiment(
        skill_path="/skills/test.md",
        config={"test_weight": 0.6},
    )
    assert exp_id is not None
    exp = await ledger.get_experiment(exp_id)
    assert exp["skill_path"] == "/skills/test.md"
    assert exp["status"] == "setup"


@pytest.mark.asyncio
async def test_log_iteration(ledger):
    exp_id = await ledger.create_experiment(skill_path="/skills/test.md")
    await ledger.log_iteration(
        experiment_id=exp_id,
        number=1,
        mutation_description="Improved clarity",
        skill_diff="- old\n+ new",
        composite_score=0.85,
        test_score=0.9,
        judge_score=0.8,
        decision=DecisionType.KEEP,
        reasoning="Score improved",
    )
    iterations = await ledger.get_iterations(exp_id)
    assert len(iterations) == 1
    assert iterations[0]["composite_score"] == 0.85
    assert iterations[0]["decision"] == "keep"


@pytest.mark.asyncio
async def test_update_experiment_status(ledger):
    exp_id = await ledger.create_experiment(skill_path="/skills/test.md")
    await ledger.update_experiment(exp_id, status="running")
    exp = await ledger.get_experiment(exp_id)
    assert exp["status"] == "running"


@pytest.mark.asyncio
async def test_list_experiments(ledger):
    await ledger.create_experiment(skill_path="/skills/a.md")
    await ledger.create_experiment(skill_path="/skills/b.md")
    experiments = await ledger.list_experiments()
    assert len(experiments) == 2


@pytest.mark.asyncio
async def test_update_best_score(ledger):
    exp_id = await ledger.create_experiment(skill_path="/skills/test.md")
    await ledger.update_experiment(exp_id, best_score=0.85, best_iteration=3)
    exp = await ledger.get_experiment(exp_id)
    assert exp["best_score"] == 0.85
    assert exp["best_iteration"] == 3
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `cd C:/Users/broke/claude-skill-researcher && python -m pytest tests/test_ledger.py -v`
Expected: FAIL — module not found

- [ ] **Step 3: Implement the ledger**

```python
# backend/db/ledger.py
import json
import uuid
from datetime import datetime

import aiosqlite


class Ledger:
    def __init__(self, db_path: str):
        self.db_path = db_path
        self._db: aiosqlite.Connection | None = None

    async def initialize(self):
        self._db = await aiosqlite.connect(self.db_path)
        self._db.row_factory = aiosqlite.Row
        await self._db.executescript("""
            CREATE TABLE IF NOT EXISTS experiments (
                id TEXT PRIMARY KEY,
                skill_path TEXT NOT NULL,
                status TEXT NOT NULL DEFAULT 'setup',
                best_score REAL,
                best_iteration INTEGER,
                config TEXT DEFAULT '{}',
                created_at TEXT NOT NULL
            );
            CREATE TABLE IF NOT EXISTS iterations (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                experiment_id TEXT NOT NULL REFERENCES experiments(id),
                number INTEGER NOT NULL,
                mutation_description TEXT NOT NULL,
                skill_diff TEXT NOT NULL,
                composite_score REAL NOT NULL,
                test_score REAL NOT NULL,
                judge_score REAL NOT NULL,
                decision TEXT NOT NULL,
                reasoning TEXT NOT NULL,
                judge_details TEXT DEFAULT '{}',
                test_details TEXT DEFAULT '{}',
                timestamp TEXT NOT NULL
            );
        """)
        await self._db.commit()

    async def close(self):
        if self._db:
            await self._db.close()

    async def create_experiment(self, skill_path: str, config: dict | None = None) -> str:
        exp_id = str(uuid.uuid4())[:8]
        await self._db.execute(
            "INSERT INTO experiments (id, skill_path, config, created_at) VALUES (?, ?, ?, ?)",
            (exp_id, skill_path, json.dumps(config or {}), datetime.utcnow().isoformat()),
        )
        await self._db.commit()
        return exp_id

    async def get_experiment(self, exp_id: str) -> dict:
        cursor = await self._db.execute("SELECT * FROM experiments WHERE id = ?", (exp_id,))
        row = await cursor.fetchone()
        if row is None:
            raise ValueError(f"Experiment {exp_id} not found")
        return dict(row)

    async def list_experiments(self) -> list[dict]:
        cursor = await self._db.execute("SELECT * FROM experiments ORDER BY created_at DESC")
        rows = await cursor.fetchall()
        return [dict(r) for r in rows]

    async def update_experiment(self, exp_id: str, **kwargs):
        valid_fields = {"status", "best_score", "best_iteration"}
        updates = {k: v for k, v in kwargs.items() if k in valid_fields}
        if not updates:
            return
        set_clause = ", ".join(f"{k} = ?" for k in updates)
        values = list(updates.values()) + [exp_id]
        await self._db.execute(f"UPDATE experiments SET {set_clause} WHERE id = ?", values)
        await self._db.commit()

    async def log_iteration(self, experiment_id: str, number: int,
                            mutation_description: str, skill_diff: str,
                            composite_score: float, test_score: float,
                            judge_score: float, decision, reasoning: str,
                            judge_details: dict | None = None,
                            test_details: dict | None = None):
        decision_str = decision.value if hasattr(decision, "value") else str(decision)
        await self._db.execute(
            """INSERT INTO iterations
               (experiment_id, number, mutation_description, skill_diff,
                composite_score, test_score, judge_score, decision, reasoning,
                judge_details, test_details, timestamp)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)""",
            (experiment_id, number, mutation_description, skill_diff,
             composite_score, test_score, judge_score, decision_str, reasoning,
             json.dumps(judge_details or {}), json.dumps(test_details or {}),
             datetime.utcnow().isoformat()),
        )
        await self._db.commit()

    async def get_iterations(self, experiment_id: str) -> list[dict]:
        cursor = await self._db.execute(
            "SELECT * FROM iterations WHERE experiment_id = ? ORDER BY number",
            (experiment_id,),
        )
        rows = await cursor.fetchall()
        return [dict(r) for r in rows]
```

- [ ] **Step 4: Run tests**

Run: `cd C:/Users/broke/claude-skill-researcher && python -m pytest tests/test_ledger.py -v`
Expected: All PASS

- [ ] **Step 5: Commit**

```bash
git add backend/db/ tests/test_ledger.py
git commit -m "feat: SQLite experiment ledger with async operations"
```

---

## Task 4: Skill Loader

**Files:**
- Create: `backend/skills/__init__.py`
- Create: `backend/skills/loader.py`
- Create: `tests/test_skill_loader.py`

- [ ] **Step 1: Write tests**

```python
# tests/test_skill_loader.py
import pytest
from backend.skills.loader import SkillLoader, SkillFile


def test_parse_skill_with_frontmatter(tmp_path):
    content = """---
name: test-skill
description: A test skill
type: skill
---

You are a helpful assistant. Complete tasks concisely.
"""
    path = tmp_path / "test.md"
    path.write_text(content)
    skill = SkillLoader.load(str(path))
    assert skill.name == "test-skill"
    assert skill.description == "A test skill"
    assert "helpful assistant" in skill.body


def test_parse_skill_without_frontmatter(tmp_path):
    content = "You are a helpful assistant."
    path = tmp_path / "test.md"
    path.write_text(content)
    skill = SkillLoader.load(str(path))
    assert skill.name == "test"
    assert skill.body == "You are a helpful assistant."


def test_skill_to_string(tmp_path):
    content = """---
name: test-skill
description: A test
---

Body content here.
"""
    path = tmp_path / "test.md"
    path.write_text(content)
    skill = SkillLoader.load(str(path))
    output = skill.to_string()
    assert "---" in output
    assert "name: test-skill" in output
    assert "Body content here." in output


def test_skill_update_body(tmp_path):
    content = """---
name: test-skill
---

Original body.
"""
    path = tmp_path / "test.md"
    path.write_text(content)
    skill = SkillLoader.load(str(path))
    skill.body = "Updated body."
    SkillLoader.save(skill, str(path))
    reloaded = SkillLoader.load(str(path))
    assert reloaded.body == "Updated body."
    assert reloaded.name == "test-skill"
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `cd C:/Users/broke/claude-skill-researcher && python -m pytest tests/test_skill_loader.py -v`
Expected: FAIL

- [ ] **Step 3: Implement SkillLoader**

```python
# backend/skills/loader.py
from dataclasses import dataclass, field
from pathlib import Path

import yaml


@dataclass
class SkillFile:
    path: str
    name: str
    description: str = ""
    frontmatter: dict = field(default_factory=dict)
    body: str = ""

    def to_string(self) -> str:
        if self.frontmatter:
            fm = yaml.dump(self.frontmatter, default_flow_style=False).strip()
            return f"---\n{fm}\n---\n\n{self.body}\n"
        return self.body


class SkillLoader:
    @staticmethod
    def load(path: str) -> SkillFile:
        text = Path(path).read_text(encoding="utf-8")
        frontmatter = {}
        body = text

        if text.startswith("---"):
            parts = text.split("---", 2)
            if len(parts) >= 3:
                frontmatter = yaml.safe_load(parts[1]) or {}
                body = parts[2].strip()

        name = frontmatter.get("name", Path(path).stem)
        description = frontmatter.get("description", "")

        return SkillFile(
            path=path,
            name=name,
            description=description,
            frontmatter=frontmatter,
            body=body,
        )

    @staticmethod
    def save(skill: SkillFile, path: str):
        Path(path).write_text(skill.to_string(), encoding="utf-8")
```

- [ ] **Step 4: Run tests**

Run: `cd C:/Users/broke/claude-skill-researcher && python -m pytest tests/test_skill_loader.py -v`
Expected: All PASS

- [ ] **Step 5: Commit**

```bash
git add backend/skills/ tests/test_skill_loader.py
git commit -m "feat: skill file loader with frontmatter parsing"
```

---

## Task 5: Git-Backed Skill Store

**Files:**
- Create: `backend/skills/store.py`
- Create: `tests/test_skill_store.py`

- [ ] **Step 1: Write tests**

```python
# tests/test_skill_store.py
import pytest
from backend.skills.store import SkillStore


@pytest.fixture
def store(tmp_path):
    store_path = tmp_path / "skill_store"
    store_path.mkdir()
    s = SkillStore(str(store_path))
    s.initialize()
    return s


def test_initialize_creates_git_repo(store):
    assert (Path(store.path) / ".git").exists()


def test_save_and_get_skill(store):
    store.save_skill("test.md", "---\nname: test\n---\n\nHello world.")
    content = store.get_skill("test.md")
    assert "Hello world" in content


def test_commit_creates_history(store):
    store.save_skill("test.md", "Version 1")
    store.commit("Initial version")
    store.save_skill("test.md", "Version 2")
    store.commit("Updated version")
    log = store.get_log("test.md")
    assert len(log) == 2


def test_diff_between_versions(store):
    store.save_skill("test.md", "Version 1")
    store.commit("v1")
    store.save_skill("test.md", "Version 2")
    store.commit("v2")
    diff = store.diff("test.md", "HEAD~1", "HEAD")
    assert "Version 1" in diff or "Version 2" in diff


def test_tag_best(store):
    store.save_skill("test.md", "Version 1")
    store.commit("v1")
    store.tag_best("exp-001", 1)
    tags = store.repo.tags
    assert any("best" in str(t) for t in tags)


def test_rollback(store):
    store.save_skill("test.md", "Version 1")
    store.commit("v1")
    commit_v1 = store.repo.head.commit.hexsha
    store.save_skill("test.md", "Version 2")
    store.commit("v2")
    store.rollback("test.md", commit_v1)
    content = store.get_skill("test.md")
    assert content == "Version 1"


from pathlib import Path
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `cd C:/Users/broke/claude-skill-researcher && python -m pytest tests/test_skill_store.py -v`
Expected: FAIL

- [ ] **Step 3: Implement SkillStore**

```python
# backend/skills/store.py
from pathlib import Path

from git import Repo


class SkillStore:
    def __init__(self, path: str):
        self.path = path
        self.repo: Repo | None = None

    def initialize(self):
        path = Path(self.path)
        if not (path / ".git").exists():
            self.repo = Repo.init(self.path)
        else:
            self.repo = Repo(self.path)

    def save_skill(self, name: str, content: str):
        file_path = Path(self.path) / name
        file_path.write_text(content, encoding="utf-8")

    def get_skill(self, name: str) -> str:
        file_path = Path(self.path) / name
        return file_path.read_text(encoding="utf-8")

    def commit(self, message: str):
        self.repo.git.add(A=True)
        self.repo.index.commit(message)

    def get_log(self, name: str) -> list[dict]:
        commits = list(self.repo.iter_commits(paths=name))
        return [
            {"hash": c.hexsha[:8], "message": c.message.strip(), "date": c.committed_datetime.isoformat()}
            for c in commits
        ]

    def diff(self, name: str, ref_a: str, ref_b: str) -> str:
        return self.repo.git.diff(ref_a, ref_b, "--", name)

    def tag_best(self, experiment_id: str, iteration: int):
        tag_name = f"best-{experiment_id}-iter-{iteration}"
        # Remove old best tag for this experiment if exists
        for tag in self.repo.tags:
            if tag.name.startswith(f"best-{experiment_id}"):
                self.repo.delete_tag(tag)
        self.repo.create_tag(tag_name)

    def rollback(self, name: str, commit_hash: str):
        content = self.repo.git.show(f"{commit_hash}:{name}")
        self.save_skill(name, content)

    def get_current_diff(self, name: str) -> str:
        """Get diff of uncommitted changes."""
        return self.repo.git.diff("--", name)
```

- [ ] **Step 4: Run tests**

Run: `cd C:/Users/broke/claude-skill-researcher && python -m pytest tests/test_skill_store.py -v`
Expected: All PASS

- [ ] **Step 5: Commit**

```bash
git add backend/skills/store.py tests/test_skill_store.py
git commit -m "feat: git-backed skill store with versioning, tagging, rollback"
```

---

## Task 6: Test Case Evaluator

**Files:**
- Create: `backend/eval/__init__.py`
- Create: `backend/eval/test_cases.py`
- Create: `tests/test_eval_test_cases.py`

- [ ] **Step 1: Write tests**

```python
# tests/test_eval_test_cases.py
import pytest
from backend.eval.test_cases import TestCaseEvaluator
from backend.models.eval_config import TestCase, ExpectedOutput


def test_contains_pass():
    tc = TestCase(
        input="test",
        expected=ExpectedOutput(contains=["hello", "world"]),
    )
    result = TestCaseEvaluator.evaluate(tc, "hello beautiful world")
    assert result["passed"] is True
    assert result["score"] == 1.0


def test_contains_partial():
    tc = TestCase(
        input="test",
        expected=ExpectedOutput(contains=["hello", "world", "foo"]),
    )
    result = TestCaseEvaluator.evaluate(tc, "hello world")
    assert result["passed"] is False
    assert abs(result["score"] - 2 / 3) < 0.01


def test_not_contains_pass():
    tc = TestCase(
        input="test",
        expected=ExpectedOutput(not_contains=["error", "bug"]),
    )
    result = TestCaseEvaluator.evaluate(tc, "everything is fine")
    assert result["passed"] is True


def test_not_contains_fail():
    tc = TestCase(
        input="test",
        expected=ExpectedOutput(not_contains=["error"]),
    )
    result = TestCaseEvaluator.evaluate(tc, "there was an error")
    assert result["passed"] is False


def test_regex_match():
    tc = TestCase(
        input="test",
        expected=ExpectedOutput(regex=r"def \w+\("),
    )
    result = TestCaseEvaluator.evaluate(tc, "def hello(x):")
    assert result["passed"] is True


def test_regex_no_match():
    tc = TestCase(
        input="test",
        expected=ExpectedOutput(regex=r"def \w+\("),
    )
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
    assert result["pass_rate"] == 1.0  # all contain their required strings
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `cd C:/Users/broke/claude-skill-researcher && python -m pytest tests/test_eval_test_cases.py -v`
Expected: FAIL

- [ ] **Step 3: Implement TestCaseEvaluator**

```python
# backend/eval/test_cases.py
import re
import subprocess

from backend.models.eval_config import TestCase


class TestCaseEvaluator:
    @staticmethod
    def evaluate(test_case: TestCase, output: str) -> dict:
        checks = []
        details = {}

        expected = test_case.expected

        # Contains checks
        if expected.contains:
            matched = [s for s in expected.contains if s in output]
            score = len(matched) / len(expected.contains)
            passed = score == 1.0
            checks.append({"type": "contains", "passed": passed, "score": score})
            details["contains"] = {"matched": matched, "total": len(expected.contains)}

        # Not-contains checks
        if expected.not_contains:
            violations = [s for s in expected.not_contains if s in output]
            passed = len(violations) == 0
            score = 1.0 - (len(violations) / len(expected.not_contains))
            checks.append({"type": "not_contains", "passed": passed, "score": score})
            details["not_contains"] = {"violations": violations}

        # Regex check
        if expected.regex:
            match = re.search(expected.regex, output)
            passed = match is not None
            checks.append({"type": "regex", "passed": passed, "score": 1.0 if passed else 0.0})
            details["regex"] = {"pattern": expected.regex, "matched": passed}

        # Shell command check
        if expected.passes:
            cmd = expected.passes.replace("{{output}}", output)
            try:
                result = subprocess.run(
                    cmd, shell=True, capture_output=True, text=True, timeout=30
                )
                passed = result.returncode == 0
            except (subprocess.TimeoutExpired, Exception):
                passed = False
            checks.append({"type": "passes", "passed": passed, "score": 1.0 if passed else 0.0})
            details["passes"] = {"command": expected.passes, "passed": passed}

        # No checks means pass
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
```

- [ ] **Step 4: Run tests**

Run: `cd C:/Users/broke/claude-skill-researcher && python -m pytest tests/test_eval_test_cases.py -v`
Expected: All PASS

- [ ] **Step 5: Commit**

```bash
git add backend/eval/ tests/test_eval_test_cases.py
git commit -m "feat: test case evaluator with contains, regex, and shell validation"
```

---

## Task 7: LLM Judge

**Files:**
- Create: `backend/eval/judge.py`
- Create: `tests/test_judge.py`

- [ ] **Step 1: Write tests (mocked API)**

```python
# tests/test_judge.py
import pytest
from unittest.mock import AsyncMock, patch, MagicMock
from backend.eval.judge import LLMJudge
from backend.models.eval_config import JudgeCriteria, JudgeConfig


@pytest.fixture
def judge_config():
    return JudgeConfig(
        model="claude-sonnet-4-6",
        criteria=[
            JudgeCriteria(name="accuracy", weight=3, description="Is it correct?"),
            JudgeCriteria(name="conciseness", weight=1, description="Is it concise?"),
        ],
    )


def _make_mock_response(text: str):
    mock_block = MagicMock()
    mock_block.text = text
    mock_response = MagicMock()
    mock_response.content = [mock_block]
    return mock_response


@pytest.mark.asyncio
async def test_judge_returns_scores(judge_config):
    mock_client = AsyncMock()
    mock_client.messages.create = AsyncMock(
        return_value=_make_mock_response('{"score": 8, "reasoning": "Good work"}')
    )
    judge = LLMJudge(client=mock_client)
    result = await judge.evaluate(
        config=judge_config,
        task_input="Write hello world",
        skill_output="print('hello world')",
    )
    assert "accuracy" in result["criteria"]
    assert "conciseness" in result["criteria"]
    assert 0 <= result["weighted_average"] <= 10


@pytest.mark.asyncio
async def test_judge_handles_malformed_response(judge_config):
    mock_client = AsyncMock()
    mock_client.messages.create = AsyncMock(
        return_value=_make_mock_response("I think this is great!")
    )
    judge = LLMJudge(client=mock_client)
    result = await judge.evaluate(
        config=judge_config,
        task_input="Write hello world",
        skill_output="print('hello world')",
    )
    # Should return a fallback score, not crash
    assert "weighted_average" in result
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `cd C:/Users/broke/claude-skill-researcher && python -m pytest tests/test_judge.py -v`
Expected: FAIL

- [ ] **Step 3: Implement LLMJudge**

```python
# backend/eval/judge.py
import json
import re

from anthropic import AsyncAnthropic

from backend.models.eval_config import JudgeConfig


class LLMJudge:
    def __init__(self, client: AsyncAnthropic | None = None):
        self.client = client or AsyncAnthropic()

    async def evaluate(self, config: JudgeConfig, task_input: str, skill_output: str) -> dict:
        criteria_results = {}
        total_weight = sum(c.weight for c in config.criteria)

        for criterion in config.criteria:
            score, reasoning = await self._judge_criterion(
                config.model, criterion.name, criterion.description,
                task_input, skill_output,
            )
            criteria_results[criterion.name] = {
                "score": score,
                "reasoning": reasoning,
                "weight": criterion.weight,
            }

        weighted_sum = sum(
            criteria_results[c.name]["score"] * c.weight
            for c in config.criteria
        )
        weighted_avg = weighted_sum / total_weight if total_weight > 0 else 0

        return {
            "criteria": criteria_results,
            "weighted_average": weighted_avg,
        }

    async def _judge_criterion(self, model: str, name: str, description: str,
                                task_input: str, skill_output: str) -> tuple[float, str]:
        prompt = f"""You are evaluating an AI skill's output. Rate it on this criterion:

**Criterion:** {name}
**Description:** {description}

**Task Input:** {task_input}

**Skill Output:**
{skill_output}

Respond with ONLY a JSON object: {{"score": <1-10>, "reasoning": "<brief explanation>"}}"""

        try:
            response = await self.client.messages.create(
                model=model,
                max_tokens=256,
                messages=[{"role": "user", "content": prompt}],
            )
            text = response.content[0].text.strip()
            # Try to extract JSON from response
            json_match = re.search(r'\{[^}]+\}', text)
            if json_match:
                data = json.loads(json_match.group())
                score = float(data.get("score", 5))
                score = max(1, min(10, score))
                reasoning = data.get("reasoning", "")
                return score, reasoning
        except Exception:
            pass

        return 5.0, "Failed to parse judge response; using default score"
```

- [ ] **Step 4: Run tests**

Run: `cd C:/Users/broke/claude-skill-researcher && python -m pytest tests/test_judge.py -v`
Expected: All PASS

- [ ] **Step 5: Commit**

```bash
git add backend/eval/judge.py tests/test_judge.py
git commit -m "feat: LLM-as-judge evaluator with per-criterion scoring"
```

---

## Task 8: Composite Scorer & Eval Runner

**Files:**
- Create: `backend/eval/composite.py`
- Create: `backend/eval/runner.py`
- Create: `tests/test_eval_runner.py`

- [ ] **Step 1: Write tests**

```python
# tests/test_eval_runner.py
import pytest
from backend.eval.composite import CompositeScorer


def test_composite_50_50():
    score = CompositeScorer.compute(
        test_score=0.8,
        judge_score=0.6,
        test_weight=0.5,
        judge_weight=0.5,
    )
    assert abs(score - 0.7) < 0.01


def test_composite_all_test():
    score = CompositeScorer.compute(
        test_score=0.9,
        judge_score=0.1,
        test_weight=1.0,
        judge_weight=0.0,
    )
    assert abs(score - 0.9) < 0.01


def test_composite_normalizes_judge_to_0_1():
    """Judge scores are 1-10, should be normalized to 0-1."""
    score = CompositeScorer.compute(
        test_score=0.8,
        judge_score=8.0,  # raw 1-10 scale
        test_weight=0.5,
        judge_weight=0.5,
        judge_scale=10,
    )
    assert abs(score - 0.8) < 0.01
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `cd C:/Users/broke/claude-skill-researcher && python -m pytest tests/test_eval_runner.py -v`
Expected: FAIL

- [ ] **Step 3: Implement CompositeScorer**

```python
# backend/eval/composite.py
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
```

- [ ] **Step 4: Implement EvalRunner**

```python
# backend/eval/runner.py
from anthropic import AsyncAnthropic

from backend.eval.composite import CompositeScorer
from backend.eval.judge import LLMJudge
from backend.eval.test_cases import TestCaseEvaluator
from backend.models.eval_config import EvalConfig


class EvalRunner:
    def __init__(self, client: AsyncAnthropic | None = None):
        self.judge = LLMJudge(client=client)

    async def run(self, config: EvalConfig, task_input: str, skill_output: str) -> dict:
        # Run test cases
        test_result = {"pass_rate": 1.0, "avg_score": 1.0, "results": []}
        if config.test_cases:
            outputs = [skill_output] * len(config.test_cases)
            test_result = TestCaseEvaluator.evaluate_batch(config.test_cases, outputs)

        # Run LLM judge
        judge_result = {"weighted_average": 5.0, "criteria": {}}
        if config.judge.criteria:
            judge_result = await self.judge.evaluate(
                config=config.judge,
                task_input=task_input,
                skill_output=skill_output,
            )

        # Compute composite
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
```

- [ ] **Step 5: Run tests**

Run: `cd C:/Users/broke/claude-skill-researcher && python -m pytest tests/test_eval_runner.py -v`
Expected: All PASS

- [ ] **Step 6: Commit**

```bash
git add backend/eval/composite.py backend/eval/runner.py tests/test_eval_runner.py
git commit -m "feat: composite scorer and eval runner orchestration"
```

---

## Task 9: Skill Mutator

**Files:**
- Create: `backend/engine/__init__.py`
- Create: `backend/engine/mutator.py`
- Create: `tests/test_mutator.py`

- [ ] **Step 1: Write tests (mocked API)**

```python
# tests/test_mutator.py
import pytest
from unittest.mock import AsyncMock, MagicMock
from backend.engine.mutator import SkillMutator


def _make_mock_response(text: str):
    mock_block = MagicMock()
    mock_block.text = text
    mock_response = MagicMock()
    mock_response.content = [mock_block]
    return mock_response


@pytest.mark.asyncio
async def test_mutator_returns_mutation():
    mock_client = AsyncMock()
    mock_client.messages.create = AsyncMock(
        return_value=_make_mock_response("""```markdown
---
name: test-skill
---

Improved body content with better instructions.
```

**Description:** Made the instructions clearer and more specific.""")
    )

    mutator = SkillMutator(client=mock_client)
    result = await mutator.mutate(
        current_skill="---\nname: test-skill\n---\n\nOriginal body.",
        research_program="Focus on clarity",
        history=[],
    )
    assert result["mutated_skill"] is not None
    assert result["description"] is not None


@pytest.mark.asyncio
async def test_mutator_includes_history_context():
    mock_client = AsyncMock()
    mock_client.messages.create = AsyncMock(
        return_value=_make_mock_response("""```markdown
Updated skill
```

**Description:** Changed approach""")
    )

    mutator = SkillMutator(client=mock_client)
    history = [
        {"mutation": "Added examples", "score": 0.7, "decision": "keep"},
        {"mutation": "Made verbose", "score": 0.5, "decision": "discard"},
    ]
    await mutator.mutate(
        current_skill="skill content",
        research_program="Focus on examples",
        history=history,
    )
    call_args = mock_client.messages.create.call_args
    prompt_content = call_args.kwargs["messages"][0]["content"]
    assert "Added examples" in prompt_content
    assert "Made verbose" in prompt_content
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `cd C:/Users/broke/claude-skill-researcher && python -m pytest tests/test_mutator.py -v`
Expected: FAIL

- [ ] **Step 3: Implement SkillMutator**

```python
# backend/engine/mutator.py
import re

from anthropic import AsyncAnthropic


class SkillMutator:
    def __init__(self, client: AsyncAnthropic | None = None, model: str = "claude-sonnet-4-6"):
        self.client = client or AsyncAnthropic()
        self.model = model

    async def mutate(self, current_skill: str, research_program: str,
                     history: list[dict], hints: list[str] | None = None) -> dict:
        history_text = self._format_history(history)
        hints_text = "\n".join(f"- {h}" for h in (hints or []))

        prompt = f"""You are improving a Claude Code skill file. Your job is to propose a single, focused mutation that improves the skill.

**Current Skill:**
```markdown
{current_skill}
```

**Research Program:**
{research_program}

**Experiment History (recent):**
{history_text if history_text else "No prior experiments."}

{f"**User Hints:**{chr(10)}{hints_text}" if hints_text else ""}

**Instructions:**
1. Analyze the current skill and experiment history
2. Propose ONE specific change that is likely to improve the skill
3. Return the COMPLETE modified skill wrapped in a markdown code block
4. After the code block, write **Description:** followed by a one-line description of what you changed and why

Return the full skill content (with frontmatter if present) in a ```markdown code block."""

        response = await self.client.messages.create(
            model=self.model,
            max_tokens=4096,
            messages=[{"role": "user", "content": prompt}],
        )

        text = response.content[0].text
        return self._parse_response(text)

    def _format_history(self, history: list[dict]) -> str:
        if not history:
            return ""
        lines = []
        for h in history[-10:]:  # Last 10 iterations
            decision = h.get("decision", "?")
            score = h.get("score", "?")
            mutation = h.get("mutation", "?")
            lines.append(f"- [{decision}] score={score}: {mutation}")
        return "\n".join(lines)

    def _parse_response(self, text: str) -> dict:
        # Extract markdown code block
        code_match = re.search(r'```(?:markdown)?\s*\n(.*?)```', text, re.DOTALL)
        mutated_skill = code_match.group(1).strip() if code_match else text.strip()

        # Extract description
        desc_match = re.search(r'\*\*Description:\*\*\s*(.+)', text)
        description = desc_match.group(1).strip() if desc_match else "Mutation applied"

        return {
            "mutated_skill": mutated_skill,
            "description": description,
        }
```

- [ ] **Step 4: Run tests**

Run: `cd C:/Users/broke/claude-skill-researcher && python -m pytest tests/test_mutator.py -v`
Expected: All PASS

- [ ] **Step 5: Commit**

```bash
git add backend/engine/ tests/test_mutator.py
git commit -m "feat: skill mutator using Claude API with history context"
```

---

## Task 10: Research Program Generator

**Files:**
- Create: `backend/engine/research.py`
- Create: `tests/test_research.py`

- [ ] **Step 1: Write tests**

```python
# tests/test_research.py
import pytest
from unittest.mock import AsyncMock, MagicMock
from backend.engine.research import ResearchProgramGenerator
from backend.models.research import ResearchProgram


def _make_mock_response(text: str):
    mock_block = MagicMock()
    mock_block.text = text
    mock_response = MagicMock()
    mock_response.content = [mock_block]
    return mock_response


SAMPLE_PROGRAM = """{
    "priorities": [
        {"name": "Improve clarity", "description": "Make instructions clearer", "iteration_budget": 10},
        {"name": "Add examples", "description": "Include concrete examples", "iteration_budget": 8}
    ],
    "constraints": [
        {"description": "Preserve frontmatter format"}
    ],
    "success_criteria": "Achieve composite score above 0.85"
}"""


@pytest.mark.asyncio
async def test_generate_research_program():
    mock_client = AsyncMock()
    mock_client.messages.create = AsyncMock(
        return_value=_make_mock_response(SAMPLE_PROGRAM)
    )

    generator = ResearchProgramGenerator(client=mock_client)
    program = await generator.generate(
        skill_content="---\nname: test\n---\n\nBe helpful.",
        eval_criteria=["accuracy", "conciseness"],
        hints=["Focus on edge cases"],
    )
    assert isinstance(program, ResearchProgram)
    assert len(program.priorities) == 2
    assert len(program.constraints) == 1


@pytest.mark.asyncio
async def test_generate_includes_hints_in_prompt():
    mock_client = AsyncMock()
    mock_client.messages.create = AsyncMock(
        return_value=_make_mock_response(SAMPLE_PROGRAM)
    )

    generator = ResearchProgramGenerator(client=mock_client)
    await generator.generate(
        skill_content="skill",
        eval_criteria=["accuracy"],
        hints=["Focus on edge cases", "Reduce verbosity"],
    )
    call_args = mock_client.messages.create.call_args
    prompt = call_args.kwargs["messages"][0]["content"]
    assert "Focus on edge cases" in prompt
    assert "Reduce verbosity" in prompt
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `cd C:/Users/broke/claude-skill-researcher && python -m pytest tests/test_research.py -v`
Expected: FAIL

- [ ] **Step 3: Implement ResearchProgramGenerator**

```python
# backend/engine/research.py
import json
import re

from anthropic import AsyncAnthropic

from backend.models.research import ResearchProgram


class ResearchProgramGenerator:
    def __init__(self, client: AsyncAnthropic | None = None, model: str = "claude-sonnet-4-6"):
        self.client = client or AsyncAnthropic()
        self.model = model

    async def generate(self, skill_content: str, eval_criteria: list[str],
                       hints: list[str] | None = None) -> ResearchProgram:
        hints_text = "\n".join(f"- {h}" for h in (hints or []))
        criteria_text = "\n".join(f"- {c}" for c in eval_criteria)

        prompt = f"""You are designing a research program to improve a Claude Code skill file through iterative experimentation.

**Current Skill:**
```markdown
{skill_content}
```

**Evaluation Criteria:**
{criteria_text}

{f"**User Hints:**{chr(10)}{hints_text}" if hints_text else ""}

Create a research program as a JSON object with this structure:
{{
    "priorities": [
        {{"name": "...", "description": "...", "iteration_budget": <int>}}
    ],
    "constraints": [
        {{"description": "..."}}
    ],
    "success_criteria": "..."
}}

**Guidelines:**
- Order priorities from most impactful to least
- Set realistic iteration budgets (5-20 per priority)
- Include constraints to prevent breaking the skill's core purpose
- Success criteria should be specific and measurable

Respond with ONLY the JSON object."""

        response = await self.client.messages.create(
            model=self.model,
            max_tokens=2048,
            messages=[{"role": "user", "content": prompt}],
        )

        text = response.content[0].text.strip()
        return self._parse_response(text, hints or [])

    def _parse_response(self, text: str, hints: list[str]) -> ResearchProgram:
        # Extract JSON from response
        json_match = re.search(r'\{[\s\S]*\}', text)
        if json_match:
            try:
                data = json.loads(json_match.group())
                program = ResearchProgram(**data)
                program.user_hints = hints
                program.raw_markdown = text
                return program
            except (json.JSONDecodeError, Exception):
                pass

        # Fallback: return a minimal program
        return ResearchProgram(
            priorities=[],
            constraints=[],
            success_criteria="Improve overall quality",
            user_hints=hints,
            raw_markdown=text,
        )
```

- [ ] **Step 4: Run tests**

Run: `cd C:/Users/broke/claude-skill-researcher && python -m pytest tests/test_research.py -v`
Expected: All PASS

- [ ] **Step 5: Commit**

```bash
git add backend/engine/research.py tests/test_research.py
git commit -m "feat: research program generator via Claude API"
```

---

## Task 11: ADAPT Step

**Files:**
- Create: `backend/engine/adapter.py`
- Create: `tests/test_adapter.py`

- [ ] **Step 1: Write tests**

```python
# tests/test_adapter.py
import pytest
from unittest.mock import AsyncMock, MagicMock
from backend.engine.adapter import Adapter
from backend.models.research import ResearchProgram, Priority, Constraint


def _make_mock_response(text: str):
    mock_block = MagicMock()
    mock_block.text = text
    mock_response = MagicMock()
    mock_response.content = [mock_block]
    return mock_response


@pytest.fixture
def program():
    return ResearchProgram(
        priorities=[
            Priority(name="Improve clarity", description="Make clearer", iteration_budget=10),
            Priority(name="Add examples", description="Add examples", iteration_budget=10),
        ],
        constraints=[Constraint(description="Keep frontmatter")],
        success_criteria="Score > 0.85",
    )


@pytest.mark.asyncio
async def test_adapt_returns_updated_program(program):
    mock_client = AsyncMock()
    mock_client.messages.create = AsyncMock(
        return_value=_make_mock_response(
            '{"analysis": "Clarity improvements plateauing", "suggestion": "Switch to examples", "priority_updates": [{"name": "Improve clarity", "completed": true}]}'
        )
    )
    adapter = Adapter(client=mock_client)
    iterations = [
        {"number": i, "score": 0.7 + (i * 0.01), "decision": "keep", "mutation": f"change {i}"}
        for i in range(5)
    ]
    result = await adapter.adapt(program, iterations)
    assert result["analysis"] is not None


@pytest.mark.asyncio
async def test_adapt_should_run(program):
    adapter = Adapter(client=AsyncMock(), adapt_interval=5)
    assert adapter.should_adapt(5) is True
    assert adapter.should_adapt(3) is False
    assert adapter.should_adapt(10) is True
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `cd C:/Users/broke/claude-skill-researcher && python -m pytest tests/test_adapter.py -v`
Expected: FAIL

- [ ] **Step 3: Implement Adapter**

```python
# backend/engine/adapter.py
import json
import re

from anthropic import AsyncAnthropic

from backend.models.research import ResearchProgram


class Adapter:
    def __init__(self, client: AsyncAnthropic | None = None,
                 model: str = "claude-sonnet-4-6", adapt_interval: int = 5):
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
{{
    "analysis": "<what patterns do you see>",
    "suggestion": "<what to try next>",
    "priority_updates": [
        {{"name": "<priority name>", "completed": true/false}}
    ]
}}"""

        response = await self.client.messages.create(
            model=self.model,
            max_tokens=1024,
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
```

- [ ] **Step 4: Run tests**

Run: `cd C:/Users/broke/claude-skill-researcher && python -m pytest tests/test_adapter.py -v`
Expected: All PASS

- [ ] **Step 5: Commit**

```bash
git add backend/engine/adapter.py tests/test_adapter.py
git commit -m "feat: ADAPT step for strategy adjustment every K iterations"
```

---

## Task 12: Core Iteration Loop

**Files:**
- Create: `backend/engine/loop.py`
- Create: `tests/test_loop.py`

- [ ] **Step 1: Write tests**

```python
# tests/test_loop.py
import pytest
from unittest.mock import AsyncMock, MagicMock, patch
from backend.engine.loop import ResearchLoop, LoopState


@pytest.fixture
def mock_deps():
    """Create mocked dependencies for the loop."""
    mutator = AsyncMock()
    mutator.mutate = AsyncMock(return_value={
        "mutated_skill": "improved skill content",
        "description": "Made it better",
    })

    eval_runner = AsyncMock()
    eval_runner.run = AsyncMock(return_value={
        "composite_score": 0.85,
        "test_score": 0.9,
        "judge_score": 7.5,
        "test_details": {},
        "judge_details": {},
    })

    adapter = AsyncMock()
    adapter.should_adapt = MagicMock(return_value=False)
    adapter.adapt = AsyncMock(return_value={"analysis": "ok"})

    ledger = AsyncMock()
    ledger.log_iteration = AsyncMock()
    ledger.update_experiment = AsyncMock()

    store = MagicMock()
    store.save_skill = MagicMock()
    store.commit = MagicMock()
    store.tag_best = MagicMock()
    store.get_skill = MagicMock(return_value="current skill")

    return {
        "mutator": mutator,
        "eval_runner": eval_runner,
        "adapter": adapter,
        "ledger": ledger,
        "store": store,
    }


@pytest.mark.asyncio
async def test_loop_runs_iterations(mock_deps):
    loop = ResearchLoop(**mock_deps)
    loop.state = LoopState(
        experiment_id="exp-001",
        skill_name="test.md",
        current_skill="original skill",
        best_score=0.0,
        max_iterations=3,
        research_program="Focus on clarity",
    )
    on_event = AsyncMock()
    await loop.run(on_event=on_event)
    assert mock_deps["mutator"].mutate.call_count == 3
    assert mock_deps["eval_runner"].run.call_count == 3


@pytest.mark.asyncio
async def test_loop_keeps_improvements(mock_deps):
    scores = [0.7, 0.85, 0.6]
    call_count = 0

    async def varying_eval(*args, **kwargs):
        nonlocal call_count
        score = scores[call_count % len(scores)]
        call_count += 1
        return {
            "composite_score": score, "test_score": score,
            "judge_score": score * 10, "test_details": {}, "judge_details": {},
        }

    mock_deps["eval_runner"].run = varying_eval
    loop = ResearchLoop(**mock_deps)
    loop.state = LoopState(
        experiment_id="exp-001",
        skill_name="test.md",
        current_skill="original",
        best_score=0.0,
        max_iterations=3,
        research_program="Focus on clarity",
    )
    await loop.run(on_event=AsyncMock())
    # Best should have been updated on iterations with score > previous best
    assert mock_deps["store"].tag_best.call_count >= 1


@pytest.mark.asyncio
async def test_loop_respects_pause(mock_deps):
    loop = ResearchLoop(**mock_deps)
    loop.state = LoopState(
        experiment_id="exp-001",
        skill_name="test.md",
        current_skill="original",
        best_score=0.0,
        max_iterations=10,
        research_program="Focus on clarity",
    )

    call_count = 0
    original_mutate = mock_deps["mutator"].mutate

    async def mutate_then_pause(*args, **kwargs):
        nonlocal call_count
        call_count += 1
        if call_count >= 2:
            loop.pause()
        return await original_mutate(*args, **kwargs)

    mock_deps["mutator"].mutate = mutate_then_pause
    await loop.run(on_event=AsyncMock())
    assert call_count == 2
    assert loop.state.paused is True
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `cd C:/Users/broke/claude-skill-researcher && python -m pytest tests/test_loop.py -v`
Expected: FAIL

- [ ] **Step 3: Implement ResearchLoop**

```python
# backend/engine/loop.py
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
    research_program_obj: "ResearchProgram | None" = None  # Structured object for ADAPT
    eval_config: EvalConfig | None = None
    current_iteration: int = 0
    best_iteration: int = 0
    paused: bool = False
    stopped: bool = False
    plateau_count: int = 0
    plateau_threshold: int = 10
    history: list[dict] = field(default_factory=list)
    hints: list[str] = field(default_factory=list)


class ResearchLoop:
    def __init__(self, mutator: SkillMutator, eval_runner: EvalRunner,
                 adapter: Adapter, ledger: Ledger, store):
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

            state.current_iteration += 1
            iteration_num = state.current_iteration

            # 1. MUTATE
            await emit({"type": "iteration", "phase": "mutating", "iteration": iteration_num,
                        "experiment_id": state.experiment_id})
            mutation = await self.mutator.mutate(
                current_skill=state.current_skill,
                research_program=state.research_program,
                history=state.history,
                hints=state.hints if state.hints else None,
            )

            # 2. EXECUTE + 3. EVALUATE
            await emit({"type": "iteration", "phase": "evaluating", "iteration": iteration_num,
                        "experiment_id": state.experiment_id})

            if state.eval_config:
                # Use first test case input as the task input
                task_input = state.eval_config.test_cases[0].input if state.eval_config.test_cases else ""
                eval_result = await self.eval_runner.run(
                    config=state.eval_config,
                    task_input=task_input,
                    skill_output=mutation["mutated_skill"],
                )
            else:
                # No eval config — use defaults (all scores at midpoint)
                eval_result = {
                    "composite_score": 0.5, "test_score": 0.5,
                    "judge_score": 5.0, "test_details": {}, "judge_details": {},
                }

            # 4. DECIDE
            await emit({"type": "iteration", "phase": "deciding", "iteration": iteration_num,
                        "experiment_id": state.experiment_id})

            score = eval_result["composite_score"]
            if score > state.best_score:
                decision = DecisionType.KEEP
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
                reasoning = f"Score improved from {state.best_score - (score - state.best_score):.3f} to {score:.3f}"
            else:
                decision = DecisionType.DISCARD
                state.plateau_count += 1

                self.store.save_skill(state.skill_name, mutation["mutated_skill"])
                self.store.commit(f"[discarded] Iteration {iteration_num}: {mutation['description']}")
                # Revert to best
                self.store.save_skill(state.skill_name, state.current_skill)
                self.store.commit(f"Reverted to best after iteration {iteration_num}")

                reasoning = f"Score {score:.3f} did not improve over best {state.best_score:.3f}"

            # Compute diff for logging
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
```

- [ ] **Step 4: Run tests**

Run: `cd C:/Users/broke/claude-skill-researcher && python -m pytest tests/test_loop.py -v`
Expected: All PASS

- [ ] **Step 5: Commit**

```bash
git add backend/engine/loop.py tests/test_loop.py
git commit -m "feat: core iteration loop with pause/resume/stop and plateau detection"
```

---

## Task 13: REST API Routers

**Files:**
- Create: `backend/routers/__init__.py`
- Create: `backend/routers/experiments.py`
- Create: `backend/routers/skills.py`
- Create: `backend/routers/research.py`
- Create: `backend/routers/control.py`
- Create: `tests/test_api.py`
- Modify: `backend/main.py`

- [ ] **Step 1: Write API tests**

```python
# tests/test_api.py
import pytest
from httpx import AsyncClient, ASGITransport
from backend.main import app


@pytest.fixture
def anyio_backend():
    return "asyncio"


@pytest.mark.asyncio
async def test_health():
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        resp = await client.get("/health")
        assert resp.status_code == 200
        assert resp.json()["status"] == "ok"


@pytest.mark.asyncio
async def test_list_experiments_empty():
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        resp = await client.get("/api/experiments")
        assert resp.status_code == 200
        assert isinstance(resp.json(), list)


@pytest.mark.asyncio
async def test_create_experiment():
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        resp = await client.post("/api/experiments", json={
            "skill_path": "/test/skill.md",
            "config": {"test_weight": 0.6},
        })
        assert resp.status_code == 200
        data = resp.json()
        assert "id" in data
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `cd C:/Users/broke/claude-skill-researcher && python -m pytest tests/test_api.py -v`
Expected: FAIL

- [ ] **Step 3: Implement experiments router**

```python
# backend/routers/experiments.py
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

router = APIRouter(prefix="/api/experiments", tags=["experiments"])

# Will be injected from main.py
_ledger = None


def set_ledger(ledger):
    global _ledger
    _ledger = ledger


class CreateExperimentRequest(BaseModel):
    skill_path: str
    config: dict = {}


@router.get("")
async def list_experiments():
    return await _ledger.list_experiments()


@router.post("")
async def create_experiment(req: CreateExperimentRequest):
    exp_id = await _ledger.create_experiment(
        skill_path=req.skill_path,
        config=req.config,
    )
    return {"id": exp_id}


@router.get("/{exp_id}")
async def get_experiment(exp_id: str):
    try:
        return await _ledger.get_experiment(exp_id)
    except ValueError:
        raise HTTPException(status_code=404, detail="Experiment not found")


@router.get("/{exp_id}/iterations")
async def get_iterations(exp_id: str):
    return await _ledger.get_iterations(exp_id)
```

- [ ] **Step 4: Implement control router with WebSocket**

```python
# backend/routers/control.py
import asyncio
import json
from fastapi import APIRouter, WebSocket, WebSocketDisconnect
from pydantic import BaseModel

router = APIRouter(prefix="/api/control", tags=["control"])

# Will be injected
_loop = None
_connections: list[WebSocket] = []


def set_loop(loop):
    global _loop
    _loop = loop


class StartRequest(BaseModel):
    experiment_id: str
    skill_name: str
    skill_content: str
    research_program: str
    max_iterations: int = 50


class HintRequest(BaseModel):
    hint: str


_run_task: asyncio.Task | None = None


@router.post("/start")
async def start_loop(req: StartRequest):
    global _run_task
    if _loop is None:
        return {"error": "Loop not initialized"}

    from backend.engine.loop import LoopState
    _loop.state = LoopState(
        experiment_id=req.experiment_id,
        skill_name=req.skill_name,
        current_skill=req.skill_content,
        best_score=0.0,
        max_iterations=req.max_iterations,
        research_program=req.research_program,
    )

    async def run_and_broadcast():
        await _loop.run(on_event=broadcast_event)

    _run_task = asyncio.create_task(run_and_broadcast())
    return {"status": "started", "experiment_id": req.experiment_id}


@router.post("/pause")
async def pause_loop():
    if _loop:
        _loop.pause()
    return {"status": "paused"}


@router.post("/resume")
async def resume_loop():
    if _loop:
        _loop.resume()
    return {"status": "resumed"}


@router.post("/stop")
async def stop_loop():
    if _loop:
        _loop.stop()
    return {"status": "stopped"}


@router.post("/hint")
async def add_hint(req: HintRequest):
    if _loop:
        _loop.add_hint(req.hint)
    return {"status": "hint_added", "hint": req.hint}


@router.websocket("/ws")
async def websocket_endpoint(ws: WebSocket):
    await ws.accept()
    _connections.append(ws)
    try:
        while True:
            data = await ws.receive_text()
            # Handle incoming messages from client
            msg = json.loads(data)
            if msg.get("type") == "hint" and _loop:
                _loop.add_hint(msg["hint"])
    except WebSocketDisconnect:
        _connections.remove(ws)


async def broadcast_event(event: dict):
    """Send event to all connected WebSocket clients."""
    dead = []
    for ws in _connections:
        try:
            await ws.send_json(event)
        except Exception:
            dead.append(ws)
    for ws in dead:
        _connections.remove(ws)
```

- [ ] **Step 5: Implement skills and research routers**

```python
# backend/routers/skills.py
from fastapi import APIRouter, HTTPException
from pathlib import Path

router = APIRouter(prefix="/api/skills", tags=["skills"])

_store = None


def set_store(store):
    global _store
    _store = store


@router.get("")
async def list_skills():
    if _store is None:
        return []
    skill_dir = Path(_store.path)
    skills = []
    for f in skill_dir.glob("*.md"):
        skills.append({"name": f.stem, "path": str(f)})
    return skills


@router.get("/{name}")
async def get_skill(name: str):
    try:
        content = _store.get_skill(f"{name}.md")
        return {"name": name, "content": content}
    except Exception:
        raise HTTPException(status_code=404, detail="Skill not found")


@router.get("/{name}/history")
async def get_skill_history(name: str):
    return _store.get_log(f"{name}.md")
```

```python
# backend/routers/research.py
from fastapi import APIRouter
from pydantic import BaseModel

router = APIRouter(prefix="/api/research", tags=["research"])

_generator = None


def set_generator(generator):
    global _generator
    _generator = generator


class GenerateRequest(BaseModel):
    skill_content: str
    eval_criteria: list[str]
    hints: list[str] = []


@router.post("/generate")
async def generate_program(req: GenerateRequest):
    if _generator is None:
        return {"error": "Generator not initialized"}
    program = await _generator.generate(
        skill_content=req.skill_content,
        eval_criteria=req.eval_criteria,
        hints=req.hints,
    )
    return program.model_dump()
```

- [ ] **Step 6: Update main.py to wire everything together**

```python
# backend/main.py
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from backend.config import settings
from backend.db.ledger import Ledger
from backend.routers import experiments, skills, research, control

_ledger: Ledger | None = None


@asynccontextmanager
async def lifespan(app: FastAPI):
    global _ledger
    _ledger = Ledger(settings.database_url.replace("sqlite+aiosqlite:///", ""))
    await _ledger.initialize()
    experiments.set_ledger(_ledger)
    yield
    if _ledger:
        await _ledger.close()


app = FastAPI(title="Skill Researcher", version="0.1.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(experiments.router)
app.include_router(skills.router)
app.include_router(research.router)
app.include_router(control.router)


@app.get("/health")
async def health():
    return {"status": "ok"}
```

- [ ] **Step 7: Run tests**

Run: `cd C:/Users/broke/claude-skill-researcher && python -m pytest tests/test_api.py -v`
Expected: All PASS

- [ ] **Step 8: Commit**

```bash
git add backend/routers/ backend/main.py tests/test_api.py
git commit -m "feat: REST API routers with WebSocket support for real-time events"
```

---

## Task 14: Frontend Scaffolding

**Files:**
- Create: `frontend/package.json`
- Create: `frontend/vite.config.ts`
- Create: `frontend/tsconfig.json`
- Create: `frontend/tsconfig.node.json`
- Create: `frontend/tailwind.config.js`
- Create: `frontend/postcss.config.js`
- Create: `frontend/index.html`
- Create: `frontend/src/main.tsx`
- Create: `frontend/src/App.tsx`
- Create: `frontend/src/index.css`
- Create: `frontend/src/components/Layout.tsx`

- [ ] **Step 1: Create package.json**

```json
{
  "name": "skill-researcher-dashboard",
  "private": true,
  "version": "0.1.0",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "tsc && vite build",
    "preview": "vite preview"
  },
  "dependencies": {
    "react": "^18.3.0",
    "react-dom": "^18.3.0",
    "react-router-dom": "^7.0.0",
    "recharts": "^2.15.0",
    "react-diff-viewer-continued": "^4.0.0",
    "@monaco-editor/react": "^4.7.0"
  },
  "devDependencies": {
    "@types/react": "^18.3.0",
    "@types/react-dom": "^18.3.0",
    "@vitejs/plugin-react": "^4.3.0",
    "autoprefixer": "^10.4.0",
    "postcss": "^8.4.0",
    "tailwindcss": "^3.4.0",
    "typescript": "^5.6.0",
    "vite": "^6.0.0"
  }
}
```

- [ ] **Step 2: Create vite.config.ts with API proxy**

```typescript
// frontend/vite.config.ts
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:8000',
        changeOrigin: true,
      },
      '/api/control/ws': {
        target: 'ws://localhost:8000',
        ws: true,
      },
    },
  },
})
```

- [ ] **Step 3: Create TypeScript configs**

```json
// frontend/tsconfig.json
{
  "compilerOptions": {
    "target": "ES2020",
    "useDefineForClassFields": true,
    "lib": ["ES2020", "DOM", "DOM.Iterable"],
    "module": "ESNext",
    "skipLibCheck": true,
    "moduleResolution": "bundler",
    "allowImportingTsExtensions": true,
    "isolatedModules": true,
    "moduleDetection": "force",
    "noEmit": true,
    "jsx": "react-jsx",
    "strict": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "noFallthroughCasesInSwitch": true,
    "forceConsistentCasingInFileNames": true
  },
  "include": ["src"]
}
```

- [ ] **Step 4: Create Tailwind config**

```javascript
// frontend/tailwind.config.js
/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {},
  },
  plugins: [],
}
```

```javascript
// frontend/postcss.config.js
export default {
  plugins: {
    tailwindcss: {},
    autoprefixer: {},
  },
}
```

- [ ] **Step 5: Create index.html and entry point**

```html
<!-- frontend/index.html -->
<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Skill Researcher</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
```

```typescript
// frontend/src/main.tsx
import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App'
import './index.css'

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </React.StrictMode>,
)
```

```css
/* frontend/src/index.css */
@tailwind base;
@tailwind components;
@tailwind utilities;
```

- [ ] **Step 6: Create Layout component**

```tsx
// frontend/src/components/Layout.tsx
import { Link, useLocation } from 'react-router-dom'

const navItems = [
  { path: '/', label: 'Home', icon: '⌂' },
  { path: '/setup', label: 'Setup', icon: '⚙' },
  { path: '/run', label: 'Live Run', icon: '▶' },
  { path: '/history', label: 'History', icon: '◷' },
  { path: '/library', label: 'Library', icon: '☰' },
]

export default function Layout({ children }: { children: React.ReactNode }) {
  const location = useLocation()

  return (
    <div className="flex h-screen bg-gray-950 text-gray-100">
      <aside className="w-56 bg-gray-900 border-r border-gray-800 flex flex-col">
        <div className="p-4 border-b border-gray-800">
          <h1 className="text-lg font-bold text-white">Skill Researcher</h1>
          <p className="text-xs text-gray-500 mt-1">autoresearch for skills</p>
        </div>
        <nav className="flex-1 p-2">
          {navItems.map(item => (
            <Link
              key={item.path}
              to={item.path}
              className={`flex items-center gap-3 px-3 py-2 rounded-lg text-sm mb-1 transition-colors ${
                location.pathname === item.path
                  ? 'bg-blue-600/20 text-blue-400'
                  : 'text-gray-400 hover:bg-gray-800 hover:text-gray-200'
              }`}
            >
              <span>{item.icon}</span>
              {item.label}
            </Link>
          ))}
        </nav>
      </aside>
      <main className="flex-1 overflow-auto p-6">
        {children}
      </main>
    </div>
  )
}
```

- [ ] **Step 7: Create App with routing**

```tsx
// frontend/src/App.tsx
import { Routes, Route } from 'react-router-dom'
import Layout from './components/Layout'

function Placeholder({ name }: { name: string }) {
  return (
    <div className="flex items-center justify-center h-64">
      <p className="text-gray-500 text-lg">{name} — coming soon</p>
    </div>
  )
}

export default function App() {
  return (
    <Layout>
      <Routes>
        <Route path="/" element={<Placeholder name="Home" />} />
        <Route path="/setup" element={<Placeholder name="Research Setup" />} />
        <Route path="/run" element={<Placeholder name="Live Run" />} />
        <Route path="/history" element={<Placeholder name="History" />} />
        <Route path="/library" element={<Placeholder name="Library" />} />
      </Routes>
    </Layout>
  )
}
```

- [ ] **Step 8: Install dependencies and verify**

Run: `cd C:/Users/broke/claude-skill-researcher/frontend && npm install`
Expected: Successful install

Run: `cd C:/Users/broke/claude-skill-researcher/frontend && npx vite build`
Expected: Successful build

- [ ] **Step 9: Commit**

```bash
git add frontend/
git commit -m "feat: frontend scaffolding with React, Vite, Tailwind, routing"
```

---

## Task 15: API Client & WebSocket Hook

**Files:**
- Create: `frontend/src/api/client.ts`
- Create: `frontend/src/api/websocket.ts`
- Create: `frontend/src/hooks/useWebSocket.ts`
- Create: `frontend/src/hooks/useExperiment.ts`

- [ ] **Step 1: Implement API client**

```typescript
// frontend/src/api/client.ts
const BASE = '/api'

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  })
  if (!res.ok) {
    throw new Error(`API error: ${res.status} ${res.statusText}`)
  }
  return res.json()
}

export const api = {
  experiments: {
    list: () => request<any[]>('/experiments'),
    get: (id: string) => request<any>(`/experiments/${id}`),
    create: (data: { skill_path: string; config?: any }) =>
      request<{ id: string }>('/experiments', { method: 'POST', body: JSON.stringify(data) }),
    iterations: (id: string) => request<any[]>(`/experiments/${id}/iterations`),
  },
  skills: {
    list: () => request<any[]>('/skills'),
    get: (name: string) => request<any>(`/skills/${name}`),
  },
  research: {
    generate: (data: { skill_content: string; eval_criteria: string[]; hints?: string[] }) =>
      request<any>('/research/generate', { method: 'POST', body: JSON.stringify(data) }),
  },
  control: {
    start: (data: { experiment_id: string; max_iterations?: number }) =>
      request<any>('/control/start', { method: 'POST', body: JSON.stringify(data) }),
    pause: () => request<any>('/control/pause', { method: 'POST' }),
    resume: () => request<any>('/control/resume', { method: 'POST' }),
    stop: () => request<any>('/control/stop', { method: 'POST' }),
    hint: (hint: string) =>
      request<any>('/control/hint', { method: 'POST', body: JSON.stringify({ hint }) }),
  },
}
```

- [ ] **Step 2: Implement WebSocket manager**

```typescript
// frontend/src/api/websocket.ts
type EventHandler = (event: any) => void

export class WebSocketManager {
  private ws: WebSocket | null = null
  private handlers: Set<EventHandler> = new Set()
  private reconnectTimer: number | null = null

  connect() {
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:'
    const url = `${protocol}//${window.location.host}/api/control/ws`
    this.ws = new WebSocket(url)

    this.ws.onmessage = (event) => {
      const data = JSON.parse(event.data)
      this.handlers.forEach(h => h(data))
    }

    this.ws.onclose = () => {
      this.reconnectTimer = window.setTimeout(() => this.connect(), 3000)
    }

    this.ws.onerror = () => {
      this.ws?.close()
    }
  }

  disconnect() {
    if (this.reconnectTimer) clearTimeout(this.reconnectTimer)
    this.ws?.close()
    this.ws = null
  }

  subscribe(handler: EventHandler) {
    this.handlers.add(handler)
    return () => this.handlers.delete(handler)
  }

  send(data: any) {
    if (this.ws?.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(data))
    }
  }
}

export const wsManager = new WebSocketManager()
```

- [ ] **Step 3: Implement hooks**

```typescript
// frontend/src/hooks/useWebSocket.ts
import { useEffect, useState, useCallback } from 'react'
import { wsManager } from '../api/websocket'

export function useWebSocket() {
  const [connected, setConnected] = useState(false)
  const [events, setEvents] = useState<any[]>([])

  useEffect(() => {
    wsManager.connect()
    setConnected(true)

    const unsub = wsManager.subscribe((event) => {
      setEvents(prev => [...prev.slice(-100), event])  // Keep last 100
    })

    return () => {
      unsub()
      wsManager.disconnect()
      setConnected(false)
    }
  }, [])

  const sendHint = useCallback((hint: string) => {
    wsManager.send({ type: 'hint', hint })
  }, [])

  return { connected, events, sendHint }
}
```

```typescript
// frontend/src/hooks/useExperiment.ts
import { useState, useEffect, useCallback } from 'react'
import { api } from '../api/client'

export function useExperiment(id: string | null) {
  const [experiment, setExperiment] = useState<any>(null)
  const [iterations, setIterations] = useState<any[]>([])
  const [loading, setLoading] = useState(false)

  const refresh = useCallback(async () => {
    if (!id) return
    setLoading(true)
    try {
      const [exp, iters] = await Promise.all([
        api.experiments.get(id),
        api.experiments.iterations(id),
      ])
      setExperiment(exp)
      setIterations(iters)
    } finally {
      setLoading(false)
    }
  }, [id])

  useEffect(() => {
    refresh()
  }, [refresh])

  return { experiment, iterations, loading, refresh }
}
```

- [ ] **Step 4: Commit**

```bash
git add frontend/src/api/ frontend/src/hooks/
git commit -m "feat: API client, WebSocket manager, and React hooks"
```

---

## Task 16: Home Page

**Files:**
- Modify: `frontend/src/App.tsx`
- Create: `frontend/src/pages/Home.tsx`

- [ ] **Step 1: Implement Home page**

```tsx
// frontend/src/pages/Home.tsx
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../api/client'

export default function Home() {
  const [experiments, setExperiments] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.experiments.list()
      .then(setExperiments)
      .catch(() => setExperiments([]))
      .finally(() => setLoading(false))
  }, [])

  return (
    <div>
      <div className="flex items-center justify-between mb-8">
        <div>
          <h2 className="text-2xl font-bold text-white">Research Projects</h2>
          <p className="text-gray-500 mt-1">Self-improving skill experiments</p>
        </div>
        <Link
          to="/setup"
          className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-sm font-medium transition-colors"
        >
          New Research
        </Link>
      </div>

      {loading ? (
        <p className="text-gray-500">Loading...</p>
      ) : experiments.length === 0 ? (
        <div className="text-center py-20 text-gray-600">
          <p className="text-lg mb-2">No experiments yet</p>
          <p className="text-sm">Start a new research project to improve a skill</p>
        </div>
      ) : (
        <div className="grid gap-4">
          {experiments.map((exp) => (
            <Link
              key={exp.id}
              to={`/run?id=${exp.id}`}
              className="block bg-gray-900 border border-gray-800 rounded-lg p-4 hover:border-gray-700 transition-colors"
            >
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-medium text-white">{exp.skill_path}</h3>
                  <p className="text-sm text-gray-500 mt-1">ID: {exp.id}</p>
                </div>
                <div className="text-right">
                  <span className={`inline-block px-2 py-1 rounded text-xs font-medium ${
                    exp.status === 'running' ? 'bg-green-900/50 text-green-400' :
                    exp.status === 'completed' ? 'bg-blue-900/50 text-blue-400' :
                    exp.status === 'paused' ? 'bg-yellow-900/50 text-yellow-400' :
                    'bg-gray-800 text-gray-400'
                  }`}>
                    {exp.status}
                  </span>
                  {exp.best_score != null && (
                    <p className="text-sm text-gray-400 mt-1">
                      Best: {(exp.best_score * 100).toFixed(1)}%
                    </p>
                  )}
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
```

- [ ] **Step 2: Update App.tsx to use real pages**

Replace the Home placeholder in `frontend/src/App.tsx`:

```tsx
// frontend/src/App.tsx
import { Routes, Route } from 'react-router-dom'
import Layout from './components/Layout'
import Home from './pages/Home'

function Placeholder({ name }: { name: string }) {
  return (
    <div className="flex items-center justify-center h-64">
      <p className="text-gray-500 text-lg">{name} — coming soon</p>
    </div>
  )
}

export default function App() {
  return (
    <Layout>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/setup" element={<Placeholder name="Research Setup" />} />
        <Route path="/run" element={<Placeholder name="Live Run" />} />
        <Route path="/history" element={<Placeholder name="History" />} />
        <Route path="/library" element={<Placeholder name="Library" />} />
      </Routes>
    </Layout>
  )
}
```

- [ ] **Step 3: Verify build**

Run: `cd C:/Users/broke/claude-skill-researcher/frontend && npx vite build`
Expected: Successful build

- [ ] **Step 4: Commit**

```bash
git add frontend/src/pages/Home.tsx frontend/src/App.tsx
git commit -m "feat: Home page with experiment list and status badges"
```

---

## Task 17: Setup Page

**Files:**
- Create: `frontend/src/pages/Setup.tsx`
- Modify: `frontend/src/App.tsx`

- [ ] **Step 1: Implement Setup page**

```tsx
// frontend/src/pages/Setup.tsx
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../api/client'

export default function Setup() {
  const navigate = useNavigate()
  const [skillPath, setSkillPath] = useState('')
  const [skillContent, setSkillContent] = useState('')
  const [criteria, setCriteria] = useState([
    { name: 'accuracy', weight: 3, description: 'Does the output correctly accomplish the task?' },
    { name: 'conciseness', weight: 2, description: 'Is the output focused without unnecessary verbosity?' },
  ])
  const [hints, setHints] = useState('')
  const [testWeight, setTestWeight] = useState(50)
  const [researchProgram, setResearchProgram] = useState('')
  const [generating, setGenerating] = useState(false)
  const [step, setStep] = useState<'config' | 'program' | 'ready'>('config')

  const handleGenerateProgram = async () => {
    setGenerating(true)
    try {
      const result = await api.research.generate({
        skill_content: skillContent,
        eval_criteria: criteria.map(c => c.name),
        hints: hints.split('\n').filter(h => h.trim()),
      })
      setResearchProgram(JSON.stringify(result, null, 2))
      setStep('program')
    } catch (err) {
      console.error('Failed to generate research program:', err)
    } finally {
      setGenerating(false)
    }
  }

  const handleStart = async () => {
    const exp = await api.experiments.create({
      skill_path: skillPath,
      config: {
        test_weight: testWeight / 100,
        judge_weight: 1 - testWeight / 100,
        criteria,
      },
    })
    navigate(`/run?id=${exp.id}`)
  }

  const addCriterion = () => {
    setCriteria([...criteria, { name: '', weight: 1, description: '' }])
  }

  const updateCriterion = (idx: number, field: string, value: any) => {
    setCriteria(criteria.map((c, i) => i === idx ? { ...c, [field]: value } : c))
  }

  const removeCriterion = (idx: number) => {
    setCriteria(criteria.filter((_, i) => i !== idx))
  }

  return (
    <div className="max-w-3xl">
      <h2 className="text-2xl font-bold text-white mb-6">New Research</h2>

      {step === 'config' && (
        <div className="space-y-6">
          {/* Skill Selection */}
          <section className="bg-gray-900 border border-gray-800 rounded-lg p-5">
            <h3 className="text-sm font-medium text-gray-300 mb-3">Skill File</h3>
            <input
              type="text"
              value={skillPath}
              onChange={e => setSkillPath(e.target.value)}
              placeholder="Path to .md skill file"
              className="w-full bg-gray-800 border border-gray-700 rounded px-3 py-2 text-sm text-white placeholder-gray-500"
            />
            <textarea
              value={skillContent}
              onChange={e => setSkillContent(e.target.value)}
              placeholder="Paste skill content here (or load from path above)"
              rows={8}
              className="w-full mt-3 bg-gray-800 border border-gray-700 rounded px-3 py-2 text-sm text-white placeholder-gray-500 font-mono"
            />
          </section>

          {/* Judge Criteria */}
          <section className="bg-gray-900 border border-gray-800 rounded-lg p-5">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-medium text-gray-300">Judge Criteria</h3>
              <button onClick={addCriterion} className="text-xs text-blue-400 hover:text-blue-300">
                + Add criterion
              </button>
            </div>
            <div className="space-y-3">
              {criteria.map((c, i) => (
                <div key={i} className="flex gap-2 items-start">
                  <input
                    value={c.name}
                    onChange={e => updateCriterion(i, 'name', e.target.value)}
                    placeholder="Name"
                    className="w-32 bg-gray-800 border border-gray-700 rounded px-2 py-1 text-sm text-white"
                  />
                  <input
                    type="number"
                    value={c.weight}
                    onChange={e => updateCriterion(i, 'weight', Number(e.target.value))}
                    min={1}
                    max={10}
                    className="w-16 bg-gray-800 border border-gray-700 rounded px-2 py-1 text-sm text-white"
                  />
                  <input
                    value={c.description}
                    onChange={e => updateCriterion(i, 'description', e.target.value)}
                    placeholder="Description"
                    className="flex-1 bg-gray-800 border border-gray-700 rounded px-2 py-1 text-sm text-white"
                  />
                  <button onClick={() => removeCriterion(i)} className="text-gray-600 hover:text-red-400 text-sm px-1">
                    ×
                  </button>
                </div>
              ))}
            </div>
          </section>

          {/* Weights */}
          <section className="bg-gray-900 border border-gray-800 rounded-lg p-5">
            <h3 className="text-sm font-medium text-gray-300 mb-3">Score Weights</h3>
            <div className="flex items-center gap-4">
              <span className="text-sm text-gray-400 w-24">Tests: {testWeight}%</span>
              <input
                type="range"
                min={0}
                max={100}
                value={testWeight}
                onChange={e => setTestWeight(Number(e.target.value))}
                className="flex-1"
              />
              <span className="text-sm text-gray-400 w-24">Judge: {100 - testWeight}%</span>
            </div>
          </section>

          {/* Hints */}
          <section className="bg-gray-900 border border-gray-800 rounded-lg p-5">
            <h3 className="text-sm font-medium text-gray-300 mb-3">Hints (optional)</h3>
            <textarea
              value={hints}
              onChange={e => setHints(e.target.value)}
              placeholder="One hint per line, e.g.:\nFocus on edge case handling\nMake the output more concise"
              rows={4}
              className="w-full bg-gray-800 border border-gray-700 rounded px-3 py-2 text-sm text-white placeholder-gray-500"
            />
          </section>

          <button
            onClick={handleGenerateProgram}
            disabled={!skillContent || generating}
            className="w-full py-3 bg-blue-600 hover:bg-blue-500 disabled:bg-gray-700 disabled:text-gray-500 text-white rounded-lg font-medium transition-colors"
          >
            {generating ? 'Generating Research Program...' : 'Generate Research Program'}
          </button>
        </div>
      )}

      {step === 'program' && (
        <div className="space-y-6">
          <section className="bg-gray-900 border border-gray-800 rounded-lg p-5">
            <h3 className="text-sm font-medium text-gray-300 mb-3">Research Program</h3>
            <p className="text-xs text-gray-500 mb-3">Review and edit the generated research program</p>
            <textarea
              value={researchProgram}
              onChange={e => setResearchProgram(e.target.value)}
              rows={20}
              className="w-full bg-gray-800 border border-gray-700 rounded px-3 py-2 text-sm text-white font-mono"
            />
          </section>

          <div className="flex gap-3">
            <button
              onClick={() => setStep('config')}
              className="flex-1 py-3 bg-gray-800 hover:bg-gray-700 text-gray-300 rounded-lg font-medium transition-colors"
            >
              Back
            </button>
            <button
              onClick={handleStart}
              className="flex-1 py-3 bg-green-600 hover:bg-green-500 text-white rounded-lg font-medium transition-colors"
            >
              Start Research
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
```

- [ ] **Step 2: Update App.tsx import**

Replace the Setup placeholder in `frontend/src/App.tsx` with:

```tsx
import Setup from './pages/Setup'
// ... in Routes:
<Route path="/setup" element={<Setup />} />
```

- [ ] **Step 3: Verify build**

Run: `cd C:/Users/broke/claude-skill-researcher/frontend && npx vite build`
Expected: Successful build

- [ ] **Step 4: Commit**

```bash
git add frontend/src/pages/Setup.tsx frontend/src/App.tsx
git commit -m "feat: Setup page with eval config builder and research program generator"
```

---

## Task 18: Live Run Page + Components

**Files:**
- Create: `frontend/src/pages/LiveRun.tsx`
- Create: `frontend/src/components/ScoreChart.tsx`
- Create: `frontend/src/components/SkillDiff.tsx`
- Create: `frontend/src/components/EvalBreakdown.tsx`
- Create: `frontend/src/components/Controls.tsx`
- Modify: `frontend/src/App.tsx`

- [ ] **Step 1: Implement ScoreChart**

```tsx
// frontend/src/components/ScoreChart.tsx
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine } from 'recharts'

interface Props {
  iterations: Array<{ number: number; composite_score: number; decision: string }>
  bestScore: number | null
}

export default function ScoreChart({ iterations, bestScore }: Props) {
  const data = iterations.map(it => ({
    iteration: it.number,
    score: (it.composite_score * 100),
    kept: it.decision === 'keep',
  }))

  return (
    <div className="bg-gray-900 border border-gray-800 rounded-lg p-4">
      <h3 className="text-sm font-medium text-gray-300 mb-3">Score Over Time</h3>
      <ResponsiveContainer width="100%" height={250}>
        <LineChart data={data}>
          <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
          <XAxis dataKey="iteration" stroke="#6b7280" fontSize={12} />
          <YAxis stroke="#6b7280" fontSize={12} domain={[0, 100]} />
          <Tooltip
            contentStyle={{ backgroundColor: '#1f2937', border: '1px solid #374151', borderRadius: '8px' }}
            labelStyle={{ color: '#9ca3af' }}
          />
          {bestScore != null && (
            <ReferenceLine y={bestScore * 100} stroke="#22c55e" strokeDasharray="5 5" label="" />
          )}
          <Line
            type="monotone"
            dataKey="score"
            stroke="#3b82f6"
            strokeWidth={2}
            dot={(props: any) => {
              const { cx, cy, payload } = props
              return (
                <circle
                  cx={cx}
                  cy={cy}
                  r={4}
                  fill={payload.kept ? '#22c55e' : '#ef4444'}
                  stroke="none"
                />
              )
            }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}
```

- [ ] **Step 2: Implement EvalBreakdown**

```tsx
// frontend/src/components/EvalBreakdown.tsx
interface Props {
  testScore: number
  judgeScore: number
  compositeScore: number
  testDetails?: any
  judgeDetails?: any
}

export default function EvalBreakdown({ testScore, judgeScore, compositeScore, judgeDetails }: Props) {
  const criteria = judgeDetails?.criteria || {}

  return (
    <div className="bg-gray-900 border border-gray-800 rounded-lg p-4">
      <h3 className="text-sm font-medium text-gray-300 mb-3">Eval Breakdown</h3>
      <div className="grid grid-cols-3 gap-3 mb-4">
        <ScoreBox label="Composite" value={compositeScore} />
        <ScoreBox label="Test Cases" value={testScore} />
        <ScoreBox label="Judge Avg" value={judgeScore / 10} />
      </div>
      {Object.keys(criteria).length > 0 && (
        <div className="space-y-2">
          {Object.entries(criteria).map(([name, data]: [string, any]) => (
            <div key={name} className="flex items-center justify-between text-sm">
              <span className="text-gray-400">{name}</span>
              <div className="flex items-center gap-2">
                <div className="w-24 h-2 bg-gray-800 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-blue-500 rounded-full"
                    style={{ width: `${(data.score / 10) * 100}%` }}
                  />
                </div>
                <span className="text-gray-300 w-8 text-right">{data.score}/10</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

function ScoreBox({ label, value }: { label: string; value: number }) {
  const pct = (value * 100).toFixed(1)
  const color = value >= 0.8 ? 'text-green-400' : value >= 0.6 ? 'text-yellow-400' : 'text-red-400'
  return (
    <div className="text-center p-3 bg-gray-800/50 rounded-lg">
      <p className="text-xs text-gray-500 mb-1">{label}</p>
      <p className={`text-xl font-bold ${color}`}>{pct}%</p>
    </div>
  )
}
```

- [ ] **Step 3: Implement Controls**

```tsx
// frontend/src/components/Controls.tsx
import { useState } from 'react'
import { api } from '../api/client'

interface Props {
  status: string
  iteration: number
  maxIterations: number
}

export default function Controls({ status, iteration, maxIterations }: Props) {
  const [hint, setHint] = useState('')

  const handleHint = async () => {
    if (hint.trim()) {
      await api.control.hint(hint.trim())
      setHint('')
    }
  }

  return (
    <div className="bg-gray-900 border border-gray-800 rounded-lg p-4">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <span className={`inline-block w-2 h-2 rounded-full ${
            status === 'running' ? 'bg-green-400 animate-pulse' :
            status === 'paused' ? 'bg-yellow-400' :
            'bg-gray-600'
          }`} />
          <span className="text-sm font-medium text-gray-300 capitalize">{status}</span>
          <span className="text-sm text-gray-500">
            Iteration {iteration} / {maxIterations}
          </span>
        </div>
        <div className="flex gap-2">
          {status === 'running' && (
            <button
              onClick={() => api.control.pause()}
              className="px-3 py-1.5 bg-yellow-600/20 text-yellow-400 hover:bg-yellow-600/30 rounded text-sm transition-colors"
            >
              Pause
            </button>
          )}
          {status === 'paused' && (
            <button
              onClick={() => api.control.resume()}
              className="px-3 py-1.5 bg-green-600/20 text-green-400 hover:bg-green-600/30 rounded text-sm transition-colors"
            >
              Resume
            </button>
          )}
          <button
            onClick={() => api.control.stop()}
            className="px-3 py-1.5 bg-red-600/20 text-red-400 hover:bg-red-600/30 rounded text-sm transition-colors"
          >
            Stop
          </button>
        </div>
      </div>

      {/* Progress bar */}
      <div className="w-full h-1.5 bg-gray-800 rounded-full mb-4 overflow-hidden">
        <div
          className="h-full bg-blue-500 rounded-full transition-all duration-300"
          style={{ width: `${(iteration / maxIterations) * 100}%` }}
        />
      </div>

      {/* Hint input */}
      <div className="flex gap-2">
        <input
          value={hint}
          onChange={e => setHint(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && handleHint()}
          placeholder="Add a hint to steer the research..."
          className="flex-1 bg-gray-800 border border-gray-700 rounded px-3 py-1.5 text-sm text-white placeholder-gray-500"
        />
        <button
          onClick={handleHint}
          disabled={!hint.trim()}
          className="px-3 py-1.5 bg-blue-600/20 text-blue-400 hover:bg-blue-600/30 disabled:opacity-50 rounded text-sm transition-colors"
        >
          Send
        </button>
      </div>
    </div>
  )
}
```

- [ ] **Step 4: Implement SkillDiff (simple version without Monaco for now)**

```tsx
// frontend/src/components/SkillDiff.tsx
interface Props {
  oldContent: string
  newContent: string
  title?: string
}

export default function SkillDiff({ oldContent, newContent, title }: Props) {
  const oldLines = oldContent.split('\n')
  const newLines = newContent.split('\n')

  return (
    <div className="bg-gray-900 border border-gray-800 rounded-lg p-4">
      <h3 className="text-sm font-medium text-gray-300 mb-3">{title || 'Skill Diff'}</h3>
      <div className="grid grid-cols-2 gap-2 font-mono text-xs">
        <div>
          <p className="text-red-400 text-xs mb-2 font-sans">Previous</p>
          <div className="bg-gray-950 rounded p-3 overflow-auto max-h-64">
            {oldLines.map((line, i) => (
              <div key={i} className="text-gray-400 whitespace-pre">{line}</div>
            ))}
          </div>
        </div>
        <div>
          <p className="text-green-400 text-xs mb-2 font-sans">Current</p>
          <div className="bg-gray-950 rounded p-3 overflow-auto max-h-64">
            {newLines.map((line, i) => (
              <div key={i} className="text-gray-400 whitespace-pre">{line}</div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
```

- [ ] **Step 5: Implement LiveRun page**

```tsx
// frontend/src/pages/LiveRun.tsx
import { useSearchParams } from 'react-router-dom'
import { useExperiment } from '../hooks/useExperiment'
import { useWebSocket } from '../hooks/useWebSocket'
import { useEffect, useState } from 'react'
import ScoreChart from '../components/ScoreChart'
import EvalBreakdown from '../components/EvalBreakdown'
import Controls from '../components/Controls'
import SkillDiff from '../components/SkillDiff'

export default function LiveRun() {
  const [params] = useSearchParams()
  const expId = params.get('id')
  const { experiment, iterations, refresh } = useExperiment(expId)
  const { events } = useWebSocket()
  const [logs, setLogs] = useState<string[]>([])
  const [status, setStatus] = useState('setup')

  // Update from WebSocket events
  useEffect(() => {
    const latest = events[events.length - 1]
    if (!latest || latest.experiment_id !== expId) return

    if (latest.type === 'status') {
      setStatus(latest.status)
    }
    if (latest.type === 'iteration_complete') {
      refresh()
    }
    if (latest.type === 'log' || latest.type === 'adapt') {
      setLogs(prev => [...prev.slice(-50), latest.message || latest.analysis || JSON.stringify(latest)])
    }
  }, [events, expId, refresh])

  const latestIteration = iterations[iterations.length - 1]

  if (!expId) {
    return <p className="text-gray-500">No experiment selected. Go to Home to pick one.</p>
  }

  return (
    <div className="space-y-4">
      <h2 className="text-2xl font-bold text-white">
        Live Run
        {experiment && <span className="text-gray-500 text-base ml-3">{experiment.skill_path}</span>}
      </h2>

      <Controls
        status={status}
        iteration={iterations.length}
        maxIterations={experiment?.config ? JSON.parse(experiment.config).max_iterations || 50 : 50}
      />

      <div className="grid grid-cols-2 gap-4">
        <ScoreChart
          iterations={iterations}
          bestScore={experiment?.best_score}
        />
        {latestIteration && (
          <EvalBreakdown
            testScore={latestIteration.test_score}
            judgeScore={latestIteration.judge_score}
            compositeScore={latestIteration.composite_score}
            judgeDetails={latestIteration.judge_details ? JSON.parse(latestIteration.judge_details) : {}}
          />
        )}
      </div>

      {latestIteration && (
        <SkillDiff
          oldContent={latestIteration.skill_diff || ''}
          newContent={latestIteration.mutation_description || ''}
          title={`Iteration ${latestIteration.number}: ${latestIteration.mutation_description}`}
        />
      )}

      {/* Log Stream */}
      <div className="bg-gray-900 border border-gray-800 rounded-lg p-4">
        <h3 className="text-sm font-medium text-gray-300 mb-3">Log Stream</h3>
        <div className="bg-gray-950 rounded p-3 font-mono text-xs text-gray-400 h-48 overflow-auto">
          {logs.length === 0 ? (
            <p className="text-gray-600">Waiting for events...</p>
          ) : (
            logs.map((log, i) => <div key={i} className="mb-1">{log}</div>)
          )}
        </div>
      </div>
    </div>
  )
}
```

- [ ] **Step 6: Update App.tsx**

```tsx
// Add import and route for LiveRun
import LiveRun from './pages/LiveRun'
// ... in Routes:
<Route path="/run" element={<LiveRun />} />
```

- [ ] **Step 7: Verify build**

Run: `cd C:/Users/broke/claude-skill-researcher/frontend && npx vite build`
Expected: Successful build

- [ ] **Step 8: Commit**

```bash
git add frontend/src/pages/LiveRun.tsx frontend/src/components/ frontend/src/App.tsx
git commit -m "feat: Live Run page with score chart, eval breakdown, controls, and log stream"
```

---

## Task 19: History Page

**Files:**
- Create: `frontend/src/pages/History.tsx`
- Modify: `frontend/src/App.tsx`

- [ ] **Step 1: Implement History page**

```tsx
// frontend/src/pages/History.tsx
import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { api } from '../api/client'

export default function History() {
  const [params] = useSearchParams()
  const expId = params.get('id')
  const [experiments, setExperiments] = useState<any[]>([])
  const [selectedExp, setSelectedExp] = useState<string | null>(expId)
  const [iterations, setIterations] = useState<any[]>([])
  const [selectedIteration, setSelectedIteration] = useState<any>(null)
  const [filter, setFilter] = useState<'all' | 'kept'>('all')

  useEffect(() => {
    api.experiments.list().then(setExperiments)
  }, [])

  useEffect(() => {
    if (selectedExp) {
      api.experiments.iterations(selectedExp).then(setIterations)
    }
  }, [selectedExp])

  const filtered = filter === 'kept'
    ? iterations.filter(it => it.decision === 'keep')
    : iterations

  return (
    <div>
      <h2 className="text-2xl font-bold text-white mb-6">Experiment History</h2>

      <div className="flex gap-4 mb-4">
        <select
          value={selectedExp || ''}
          onChange={e => setSelectedExp(e.target.value || null)}
          className="bg-gray-800 border border-gray-700 rounded px-3 py-2 text-sm text-white"
        >
          <option value="">Select experiment...</option>
          {experiments.map(exp => (
            <option key={exp.id} value={exp.id}>{exp.id} — {exp.skill_path}</option>
          ))}
        </select>
        <div className="flex gap-1">
          <button
            onClick={() => setFilter('all')}
            className={`px-3 py-2 rounded text-sm ${filter === 'all' ? 'bg-blue-600 text-white' : 'bg-gray-800 text-gray-400'}`}
          >
            All
          </button>
          <button
            onClick={() => setFilter('kept')}
            className={`px-3 py-2 rounded text-sm ${filter === 'kept' ? 'bg-green-600 text-white' : 'bg-gray-800 text-gray-400'}`}
          >
            Kept Only
          </button>
        </div>
      </div>

      {selectedExp && (
        <div className="grid grid-cols-3 gap-4">
          <div className="col-span-2">
            <div className="bg-gray-900 border border-gray-800 rounded-lg overflow-hidden">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-800 text-gray-500 text-xs">
                    <th className="text-left p-3">#</th>
                    <th className="text-left p-3">Mutation</th>
                    <th className="text-right p-3">Score</th>
                    <th className="text-center p-3">Decision</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map(it => (
                    <tr
                      key={it.number}
                      onClick={() => setSelectedIteration(it)}
                      className={`border-b border-gray-800/50 cursor-pointer hover:bg-gray-800/50 transition-colors ${
                        selectedIteration?.number === it.number ? 'bg-blue-900/20' : ''
                      }`}
                    >
                      <td className="p-3 text-gray-400">{it.number}</td>
                      <td className="p-3 text-gray-300">{it.mutation_description}</td>
                      <td className="p-3 text-right text-gray-300">{(it.composite_score * 100).toFixed(1)}%</td>
                      <td className="p-3 text-center">
                        <span className={`text-xs font-medium ${
                          it.decision === 'keep' ? 'text-green-400' : 'text-red-400'
                        }`}>
                          {it.decision}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div>
            {selectedIteration ? (
              <div className="bg-gray-900 border border-gray-800 rounded-lg p-4 space-y-3">
                <h3 className="font-medium text-white">Iteration {selectedIteration.number}</h3>
                <div className="text-sm text-gray-400">
                  <p><span className="text-gray-500">Score:</span> {(selectedIteration.composite_score * 100).toFixed(1)}%</p>
                  <p><span className="text-gray-500">Test:</span> {(selectedIteration.test_score * 100).toFixed(1)}%</p>
                  <p><span className="text-gray-500">Judge:</span> {selectedIteration.judge_score}/10</p>
                  <p><span className="text-gray-500">Decision:</span> {selectedIteration.decision}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-500 mb-1">Reasoning</p>
                  <p className="text-sm text-gray-300">{selectedIteration.reasoning}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-500 mb-1">Diff</p>
                  <pre className="text-xs text-gray-400 bg-gray-950 rounded p-2 overflow-auto max-h-48">
                    {selectedIteration.skill_diff}
                  </pre>
                </div>
              </div>
            ) : (
              <p className="text-gray-600 text-sm">Click an iteration to view details</p>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
```

- [ ] **Step 2: Update App.tsx**

```tsx
import History from './pages/History'
// ... in Routes:
<Route path="/history" element={<History />} />
```

- [ ] **Step 3: Verify build**

Run: `cd C:/Users/broke/claude-skill-researcher/frontend && npx vite build`
Expected: Successful build

- [ ] **Step 4: Commit**

```bash
git add frontend/src/pages/History.tsx frontend/src/App.tsx
git commit -m "feat: History page with iteration table, filtering, and detail panel"
```

---

## Task 20: Library Page

**Files:**
- Create: `frontend/src/pages/Library.tsx`
- Modify: `frontend/src/App.tsx`

- [ ] **Step 1: Implement Library page**

```tsx
// frontend/src/pages/Library.tsx
import { useEffect, useState } from 'react'
import { api } from '../api/client'

export default function Library() {
  const [skills, setSkills] = useState<any[]>([])
  const [selectedSkill, setSelectedSkill] = useState<any>(null)
  const [history, setHistory] = useState<any[]>([])

  useEffect(() => {
    api.skills.list().then(setSkills)
  }, [])

  const selectSkill = async (name: string) => {
    const [skill, hist] = await Promise.all([
      api.skills.get(name),
      fetch(`/api/skills/${name}/history`).then(r => r.json()),
    ])
    setSelectedSkill(skill)
    setHistory(hist)
  }

  return (
    <div>
      <h2 className="text-2xl font-bold text-white mb-6">Skill Library</h2>

      <div className="grid grid-cols-3 gap-4">
        <div>
          <div className="bg-gray-900 border border-gray-800 rounded-lg overflow-hidden">
            {skills.length === 0 ? (
              <p className="p-4 text-gray-600 text-sm">No skills in the store yet</p>
            ) : (
              skills.map(skill => (
                <button
                  key={skill.name}
                  onClick={() => selectSkill(skill.name)}
                  className={`w-full text-left p-3 border-b border-gray-800/50 hover:bg-gray-800/50 transition-colors ${
                    selectedSkill?.name === skill.name ? 'bg-blue-900/20' : ''
                  }`}
                >
                  <p className="text-sm font-medium text-gray-300">{skill.name}</p>
                  <p className="text-xs text-gray-600 truncate">{skill.path}</p>
                </button>
              ))
            )}
          </div>
        </div>

        <div className="col-span-2">
          {selectedSkill ? (
            <div className="space-y-4">
              <div className="bg-gray-900 border border-gray-800 rounded-lg p-4">
                <h3 className="text-sm font-medium text-gray-300 mb-3">Current Version</h3>
                <pre className="text-xs text-gray-400 bg-gray-950 rounded p-3 overflow-auto max-h-64 font-mono">
                  {selectedSkill.content}
                </pre>
              </div>

              <div className="bg-gray-900 border border-gray-800 rounded-lg p-4">
                <h3 className="text-sm font-medium text-gray-300 mb-3">Version History</h3>
                {history.length === 0 ? (
                  <p className="text-gray-600 text-sm">No history</p>
                ) : (
                  <div className="space-y-2">
                    {history.map((entry: any, i: number) => (
                      <div key={i} className="flex items-center gap-3 text-sm">
                        <span className="text-gray-600 font-mono text-xs">{entry.hash}</span>
                        <span className="text-gray-400 flex-1">{entry.message}</span>
                        <span className="text-gray-600 text-xs">{new Date(entry.date).toLocaleDateString()}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ) : (
            <p className="text-gray-600 text-sm">Select a skill to view details</p>
          )}
        </div>
      </div>
    </div>
  )
}
```

- [ ] **Step 2: Update App.tsx**

```tsx
import Library from './pages/Library'
// ... in Routes:
<Route path="/library" element={<Library />} />
```

- [ ] **Step 3: Verify build**

Run: `cd C:/Users/broke/claude-skill-researcher/frontend && npx vite build`
Expected: Successful build

- [ ] **Step 4: Commit**

```bash
git add frontend/src/pages/Library.tsx frontend/src/App.tsx
git commit -m "feat: Library page with skill viewer and version history"
```

---

## Task 21: Example Eval Config & End-to-End Smoke Test

**Files:**
- Create: `configs/examples/simple.eval.yaml`
- Create: `tests/test_smoke.py`

- [ ] **Step 1: Create example eval config**

```yaml
# configs/examples/simple.eval.yaml
# Example eval config for a simple coding skill
test_cases:
  - input: "Write a Python function that adds two numbers"
    expected:
      contains: ["def ", "return"]
      regex: "def \\w+\\(.*\\):"
  - input: "Write a hello world program in Python"
    expected:
      contains: ["print"]

judge:
  model: claude-sonnet-4-6
  criteria:
    - name: correctness
      weight: 3
      description: "Does the code actually work and produce the correct output?"
    - name: clarity
      weight: 2
      description: "Is the code easy to read and understand?"
    - name: best_practices
      weight: 1
      description: "Does it follow Python best practices?"

test_weight: 0.5
judge_weight: 0.5
```

- [ ] **Step 2: Write smoke test (no API calls)**

```python
# tests/test_smoke.py
"""End-to-end smoke test using mocked API calls."""
import pytest
import yaml
from pathlib import Path

from backend.models.eval_config import EvalConfig
from backend.skills.loader import SkillLoader
from backend.eval.test_cases import TestCaseEvaluator


def test_load_example_eval_config():
    config_path = Path("configs/examples/simple.eval.yaml")
    data = yaml.safe_load(config_path.read_text())
    config = EvalConfig(**data)
    assert len(config.test_cases) == 2
    assert len(config.judge.criteria) == 3
    assert config.test_weight == 0.5


def test_full_eval_flow_with_test_cases():
    config_path = Path("configs/examples/simple.eval.yaml")
    data = yaml.safe_load(config_path.read_text())
    config = EvalConfig(**data)

    # Simulate skill output
    output = "def add(a, b):\n    return a + b"
    result = TestCaseEvaluator.evaluate(config.test_cases[0], output)
    assert result["passed"] is True  # contains def and return, matches regex


def test_skill_roundtrip(tmp_path):
    content = """---
name: coding-assistant
description: Helps write code
---

You are a coding assistant. When asked to write code, produce clean, working code."""

    path = tmp_path / "coding.md"
    path.write_text(content)

    skill = SkillLoader.load(str(path))
    assert skill.name == "coding-assistant"

    skill.body = "Updated: You are an expert coding assistant."
    SkillLoader.save(skill, str(path))

    reloaded = SkillLoader.load(str(path))
    assert "expert coding assistant" in reloaded.body
    assert reloaded.name == "coding-assistant"
```

- [ ] **Step 3: Run all tests**

Run: `cd C:/Users/broke/claude-skill-researcher && python -m pytest tests/ -v`
Expected: All PASS

- [ ] **Step 4: Commit**

```bash
git add configs/ tests/test_smoke.py
git commit -m "feat: example eval config and end-to-end smoke tests"
```

---

## Task 22: Final App.tsx Assembly & Build Verification

**Files:**
- Modify: `frontend/src/App.tsx` (final version with all imports)

- [ ] **Step 1: Write final App.tsx**

```tsx
// frontend/src/App.tsx
import { Routes, Route } from 'react-router-dom'
import Layout from './components/Layout'
import Home from './pages/Home'
import Setup from './pages/Setup'
import LiveRun from './pages/LiveRun'
import History from './pages/History'
import Library from './pages/Library'

export default function App() {
  return (
    <Layout>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/setup" element={<Setup />} />
        <Route path="/run" element={<LiveRun />} />
        <Route path="/history" element={<History />} />
        <Route path="/library" element={<Library />} />
      </Routes>
    </Layout>
  )
}
```

- [ ] **Step 2: Full backend test suite**

Run: `cd C:/Users/broke/claude-skill-researcher && python -m pytest tests/ -v --tb=short`
Expected: All tests PASS

- [ ] **Step 3: Full frontend build**

Run: `cd C:/Users/broke/claude-skill-researcher/frontend && npm run build`
Expected: Successful build with no errors

- [ ] **Step 4: Commit**

```bash
git add frontend/src/App.tsx
git commit -m "feat: final App assembly with all page routes"
```

- [ ] **Step 5: Add .gitignore**

```
# .gitignore
__pycache__/
*.pyc
*.egg-info/
dist/
build/
node_modules/
.env
*.db
skill_store/
.superpowers/
frontend/dist/
```

```bash
git add .gitignore
git commit -m "chore: add .gitignore"
```
