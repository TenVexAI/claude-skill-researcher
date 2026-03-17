import asyncio
import json
from fastapi import APIRouter, WebSocket, WebSocketDisconnect
from pydantic import BaseModel

router = APIRouter(prefix="/api/control", tags=["control"])

_loop = None
_connections: list[WebSocket] = []
_run_task: asyncio.Task | None = None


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
            msg = json.loads(data)
            if msg.get("type") == "hint" and _loop:
                _loop.add_hint(msg["hint"])
    except WebSocketDisconnect:
        _connections.remove(ws)


async def broadcast_event(event: dict):
    dead = []
    for ws in _connections:
        try:
            await ws.send_json(event)
        except Exception:
            dead.append(ws)
    for ws in dead:
        _connections.remove(ws)
