"""
IoT Smartwatch Dashboard — FastAPI Backend
-------------------------------------------
Endpoints:
  /ws/esp32      — ESP32 connects here to send sensor data
  /ws/dashboard  — Dashboard clients connect here to receive live data
  /api/history   — GET latest sensor readings as JSON
"""

import json
import asyncio
from collections import deque
from datetime import datetime

from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

app = FastAPI(title="IoT Smartwatch Backend")

# CORS — allow everything on the local network
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# --------------- In-memory storage ---------------
MAX_HISTORY = 200
sensor_history: deque = deque(maxlen=MAX_HISTORY)
latest_reading: dict = {}

# --------------- Connected dashboard clients ---------------
dashboard_clients: set[WebSocket] = set()


async def broadcast_to_dashboards(data: dict):
    """Send data to every connected dashboard client."""
    dead = set()
    message = json.dumps(data)
    for ws in dashboard_clients:
        try:
            await ws.send_text(message)
        except Exception:
            dead.add(ws)
    dashboard_clients.difference_update(dead)


# --------------- ESP32 WebSocket ---------------
@app.websocket("/ws/esp32")
async def ws_esp32(websocket: WebSocket):
    await websocket.accept()
    print("[ESP32] Connected")
    try:
        while True:
            raw = await websocket.receive_text()
            try:
                data = json.loads(raw)
            except json.JSONDecodeError:
                continue

            # Stamp server time
            data["server_time"] = datetime.now().isoformat()

            # Store
            sensor_history.append(data)
            latest_reading.update(data)

            # Broadcast to dashboards
            await broadcast_to_dashboards(data)

    except WebSocketDisconnect:
        print("[ESP32] Disconnected")


# --------------- Dashboard WebSocket ---------------
@app.websocket("/ws/dashboard")
async def ws_dashboard(websocket: WebSocket):
    await websocket.accept()
    dashboard_clients.add(websocket)
    print(f"[Dashboard] Client connected  (total: {len(dashboard_clients)})")

    # Send buffered history on connect
    try:
        history_payload = json.dumps({
            "type": "history",
            "data": list(sensor_history)
        })
        await websocket.send_text(history_payload)
    except Exception:
        pass

    try:
        while True:
            # Keep connection alive; ignore any messages from dashboard
            await websocket.receive_text()
    except WebSocketDisconnect:
        dashboard_clients.discard(websocket)
        print(f"[Dashboard] Client disconnected  (total: {len(dashboard_clients)})")


# --------------- REST fallback ---------------
@app.get("/api/history")
async def get_history():
    return JSONResponse(content={
        "latest": latest_reading,
        "history": list(sensor_history)
    })


@app.get("/api/status")
async def status():
    return {
        "status": "running",
        "dashboard_clients": len(dashboard_clients),
        "history_size": len(sensor_history),
    }


# --------------- Simulated data generator (for testing without ESP32) ---------------
import random
import math

_sim_task = None
_sim_running = False


async def _generate_simulated_data():
    """Generates fake sensor data every second — useful for demo/testing."""
    global _sim_running
    _sim_running = True
    t = 0
    lat, lng = 28.6139, 77.2090
    hr = 72.0
    spo2 = 98.0

    while _sim_running:
        hr += random.uniform(-2, 2)
        hr = max(55, min(120, hr))

        spo2 += random.uniform(-0.3, 0.3)
        spo2 = max(90, min(100, spo2))

        lat += random.uniform(-0.0001, 0.0001)
        lng += random.uniform(-0.0001, 0.0001)

        data = {
            "heart_rate": round(hr, 1),
            "spo2": round(spo2, 1),
            "gps": {"lat": round(lat, 6), "lng": round(lng, 6)},
            "gyro": {
                "x": round(math.sin(t * 0.1) * 1.5 + random.uniform(-0.3, 0.3), 2),
                "y": round(math.cos(t * 0.15) * 1.2 + random.uniform(-0.3, 0.3), 2),
                "z": round(9.8 + math.sin(t * 0.05) * 0.3 + random.uniform(-0.1, 0.1), 2),
            },
            "timestamp": t,
            "server_time": datetime.now().isoformat(),
            "simulated": True,
        }

        sensor_history.append(data)
        latest_reading.update(data)
        await broadcast_to_dashboards(data)

        t += 1
        await asyncio.sleep(1)


@app.post("/api/simulate/start")
async def start_simulation():
    global _sim_task, _sim_running
    if _sim_task and not _sim_task.done():
        return {"status": "already running"}
    _sim_running = True
    _sim_task = asyncio.create_task(_generate_simulated_data())
    return {"status": "started"}


@app.post("/api/simulate/stop")
async def stop_simulation():
    global _sim_running
    _sim_running = False
    return {"status": "stopped"}


# --------------- Auto-start simulation on startup ---------------
@app.on_event("startup")
async def on_startup():
    global _sim_task
    print("[OK] IoT Smartwatch Backend running")
    print("   Starting simulated data generator (POST /api/simulate/stop to disable)")
    _sim_task = asyncio.create_task(_generate_simulated_data())
