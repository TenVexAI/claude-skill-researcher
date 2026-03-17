import pytest
import pytest_asyncio
from httpx import AsyncClient, ASGITransport
from backend.main import app
from backend.db.ledger import Ledger
from backend.routers import experiments


@pytest_asyncio.fixture
async def client(tmp_path):
    ledger = Ledger(str(tmp_path / "test.db"))
    await ledger.initialize()
    experiments.set_ledger(ledger)
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as c:
        yield c
    await ledger.close()


@pytest.mark.asyncio
async def test_health(client):
    resp = await client.get("/health")
    assert resp.status_code == 200
    assert resp.json()["status"] == "ok"


@pytest.mark.asyncio
async def test_list_experiments_empty(client):
    resp = await client.get("/api/experiments")
    assert resp.status_code == 200
    assert isinstance(resp.json(), list)
    assert len(resp.json()) == 0


@pytest.mark.asyncio
async def test_create_experiment(client):
    resp = await client.post("/api/experiments", json={
        "skill_path": "/test/skill.md",
        "config": {"test_weight": 0.6},
    })
    assert resp.status_code == 200
    data = resp.json()
    assert "id" in data
