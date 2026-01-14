import os
import shutil
import aio_pika
import json
from datetime import datetime
from fastapi.middleware.cors import CORSMiddleware
from typing import Optional
from fastapi import FastAPI, File, UploadFile, Form, HTTPException,WebSocket
from src.schema.resume_analyze_schema import AnalysisResult, Suggestion, ReportRequest
from src.queue.queue import push_to_rabbitmq
from src.utils import config
import asyncio
from src.websocket.websocket_manager import manager
from src.routes.auth import router as auth_router
from src.routes.resume_analysis import router as resume_analysis_router

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"]
)

app.include_router(auth_router,prefix="/api/auth",tags=["auth"])
app.include_router(resume_analysis_router)

@app.websocket("/ws/jobs/{job_id}")
async def websocket_endpoint(websocket: WebSocket, job_id: str):
    await manager.connect(websocket, job_id)
    print(f"WebSocket connection established for job_id: {job_id}")
    try:
        # Keep connection alive to allow server to push
        while True:
            await asyncio.sleep(3600)
    except Exception as e:
        print(f"WebSocket disconnected for job_id {job_id}: {e}")
    finally:
        manager.disconnect(websocket, job_id)
        print(f"WebSocket cleanup done for job_id: {job_id}")


async def rabbitmq_ws_listener():
    connection = await aio_pika.connect_robust(config.RABBITMQ_HOST)
    channel = await connection.channel()

    # Declare the same exchange as worker
    exchange = await channel.declare_exchange("job_updates", aio_pika.ExchangeType.FANOUT)
    queue = await channel.declare_queue("", exclusive=True)  # temporary queue
    await queue.bind(exchange)

    async with queue.iterator() as queue_iter:
        async for message in queue_iter:
            async with message.process():
                data = json.loads(message.body)
                job_id = data["job_id"]
                step = data["step"]
                msg = data["message"]
                result = data.get("result")

                # Push to WebSocket clients
                await manager.send_ws_update(job_id, step, msg, result)

@app.on_event("startup")
async def startup_event():
    asyncio.create_task(rabbitmq_ws_listener())


@app.get("/")
def read_root():
    return {"Hello": "World"}

# @app.post("/api/analyze-resume", response_model=AnalysisResult)
@app.post("/api/analyze-resume")
async def analyze_resume(
    resume_file: Optional[UploadFile] = File(None),
    resume_text: str = Form(...),
    job_description: str = Form(...),
    expertise: Optional[str] = Form(None),
    user_id: Optional[str] = Form(None),
    role:str = Form(...),
):
    try:
        file_path = None

        if resume_file:
            timestamp = datetime.now().strftime("%Y%m%d%H%M%S%f")
            filename = f"{timestamp}_{resume_file.filename}"
            os.makedirs(config.TEMP_DIR, exist_ok=True)
            file_path = os.path.join(config.TEMP_DIR, filename)

            with open(file_path, "wb") as f:
                shutil.copyfileobj(resume_file.file, f)

        payload = {
            "user_id": user_id,
            "job_id": timestamp,
            "file_path": file_path,
            "resume_text": resume_text,
            "job_description": job_description,
            "expertise": expertise,
            "role":role
        }

        await push_to_rabbitmq(payload)
        return {"message": "Resume analysis started", "job_id": timestamp}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/roles")
async def get_roles():
    return {"roles": list(config.ROLE_SKILLS.keys())}

@app.post("/api/download-report")
async def download_report(request: ReportRequest):
    print("Received report download request for report_id:", request.report_id)
    return {"message": f"Report download requested for {request.report_id}"}
