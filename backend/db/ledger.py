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
                total_cost REAL DEFAULT 0.0,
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
                cost REAL DEFAULT 0.0,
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
        valid_fields = {"status", "best_score", "best_iteration", "total_cost"}
        updates = {k: v for k, v in kwargs.items() if k in valid_fields}
        if not updates:
            return
        set_clause = ", ".join(f"{k} = ?" for k in updates)
        values = list(updates.values()) + [exp_id]
        await self._db.execute(f"UPDATE experiments SET {set_clause} WHERE id = ?", values)
        await self._db.commit()

    async def add_cost(self, exp_id: str, cost: float):
        """Atomically add cost to experiment total."""
        await self._db.execute(
            "UPDATE experiments SET total_cost = COALESCE(total_cost, 0) + ? WHERE id = ?",
            (cost, exp_id),
        )
        await self._db.commit()

    async def log_iteration(self, experiment_id: str, number: int,
                            mutation_description: str, skill_diff: str,
                            composite_score: float, test_score: float,
                            judge_score: float, decision, reasoning: str,
                            cost: float = 0.0,
                            judge_details: dict | None = None,
                            test_details: dict | None = None):
        decision_str = decision.value if hasattr(decision, "value") else str(decision)
        await self._db.execute(
            """INSERT INTO iterations
               (experiment_id, number, mutation_description, skill_diff,
                composite_score, test_score, judge_score, decision, reasoning,
                cost, judge_details, test_details, timestamp)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)""",
            (experiment_id, number, mutation_description, skill_diff,
             composite_score, test_score, judge_score, decision_str, reasoning,
             cost, json.dumps(judge_details or {}), json.dumps(test_details or {}),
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
