from typing import Dict, List

from fastapi import WebSocket


class ConnectionManager:
    def __init__(self):
        # Store clients by job_id
        self.active_connections: Dict[str, List[WebSocket]] = {}

    async def connect(self, websocket: WebSocket, job_id: str):
        await websocket.accept()
        self.active_connections.setdefault(job_id, []).append(websocket)

    def disconnect(self, websocket: WebSocket, job_id: str):
        connections = self.active_connections.get(job_id, [])
        if websocket in connections:
            connections.remove(websocket)
        if not connections:
            self.active_connections.pop(job_id, None)

    async def send_ws_update(self, job_id: str, step: str, message: str):
        # Copy: a client can disconnect while we are sending.
        for connection in list(self.active_connections.get(job_id, [])):
            try:
                await connection.send_json({"step": step, "message": message})
            except Exception:
                self.disconnect(connection, job_id)


manager = ConnectionManager()
