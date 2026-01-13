import json
from typing import Dict, List
from fastapi import WebSocket

class ConnectionManager:
    def __init__(self):
        # Store clients by job_id
        self.active_connections: Dict[str, List[WebSocket]] = {}

    async def connect(self, websocket: WebSocket, job_id: str):
        await websocket.accept()
        if job_id not in self.active_connections:
            self.active_connections[job_id] = []
        self.active_connections[job_id].append(websocket)

    def disconnect(self, websocket: WebSocket, job_id: str):
        if job_id in self.active_connections:
            self.active_connections[job_id].remove(websocket)
            if not self.active_connections[job_id]:
                del self.active_connections[job_id]

    async def send_ws_update(self, job_id: str, step: str, message: str, result: dict = None):
        print(f"Preparing to send WebSocket update for job_id {job_id} - Step: {step}, Message: {message}")
        if job_id not in self.active_connections:
            print(f"No active connections for job_id {job_id}")
            return

        payload = {"step": step, "message": message}
        if result:
            payload["result"] = result

        to_remove = []
        for connection in self.active_connections[job_id]:
            try:
                await connection.send_text(json.dumps(payload))
            except Exception as e:
                print(f"Failed to send WebSocket update: {e}")
                to_remove.append(connection)

        # Remove dead connections
        for connection in to_remove:
            self.active_connections[job_id].remove(connection)


manager = ConnectionManager()