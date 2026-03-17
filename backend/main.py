from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from backend.config import settings
from backend.db.ledger import Ledger
from backend.routers import experiments, skills, research, control, settings as settings_router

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
app.include_router(settings_router.router)


@app.get("/health")
async def health():
    return {"status": "ok"}
