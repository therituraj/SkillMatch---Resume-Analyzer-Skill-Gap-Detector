import asyncio
import json
import logging
from contextlib import asynccontextmanager

import aio_pika
from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.concurrency import run_in_threadpool
from fastapi.middleware.cors import CORSMiddleware

import src.models  # noqa: F401
from src.models.resume_analysis import ResumeAnalysisDB
from src.routes.admin import router as admin_router
from src.routes.auth import router as auth_router
from src.routes.resume_analysis import router as resume_analysis_router, submit_router
from src.routes.resumes import router as resumes_router
from src.utils import config
from src.utils.get_db import SessionLocal
from src.websocket.websocket_manager import manager

logger = logging.getLogger("uvicorn.error")


async def rabbitmq_ws_listener():
    """Forward progress from the Celery workers to the browsers connected to this process."""
    while True:
        try:
            connection = await aio_pika.connect(config.RABBITMQ_URL)
            async with connection:
                channel = await connection.channel()
                exchange = await channel.declare_exchange("job_updates", aio_pika.ExchangeType.FANOUT)
                queue = await channel.declare_queue("", exclusive=True)  # temporary queue
                await queue.bind(exchange)
                async with queue.iterator() as messages:
                    async for message in messages:
                        async with message.process():
                            data = json.loads(message.body)
                            await manager.send_ws_update(data["job_id"], data["step"], data["message"])
        except Exception as error:
            logger.warning("RabbitMQ is not reachable, retrying in 5s: %s", error)
        await asyncio.sleep(5)


@asynccontextmanager
async def lifespan(_: FastAPI):
    listener = asyncio.create_task(rabbitmq_ws_listener())
    yield
    listener.cancel()


app = FastAPI(title="SkillMatch API", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=config.CORS_ORIGINS,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth_router, prefix="/api/auth", tags=["auth"])
app.include_router(submit_router)
app.include_router(resume_analysis_router)
app.include_router(resumes_router)
app.include_router(admin_router)


def _job_status(job_id: str):
    with SessionLocal() as db:
        return db.query(ResumeAnalysisDB.status, ResumeAnalysisDB.message).filter(
            ResumeAnalysisDB.report_id == job_id
        ).first()


@app.websocket("/ws/jobs/{job_id}")
async def websocket_endpoint(websocket: WebSocket, job_id: str):
    """Progress only, never results: the job id is the only credential here."""
    await manager.connect(websocket, job_id)
    try:
        # The worker may have started before the browser connected, so send where it is now.
        job = await run_in_threadpool(_job_status, job_id)
        if job:
            await websocket.send_json({"step": job.status, "message": job.message or ""})
        while True:
            await websocket.receive_text()  # returns only by raising when the client leaves
    except WebSocketDisconnect:
        pass
    finally:
        manager.disconnect(websocket, job_id)


@app.get("/api/health")
def health():
    return {"status": "ok"}
