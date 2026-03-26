# LARK — IoT Smartwatch Dashboard

Real-time IoT dashboard for an ESP32-based smartwatch. Monitors heart rate, SpO₂, GPS location, and gyroscope data with live charts, interactive map, camera feed, and audio playback.

## Architecture

```
┌──────────────┐    WebSocket     ┌──────────────┐    WebSocket     ┌──────────────────┐
│   ESP32      │ ──────────────▶  │   FastAPI     │ ──────────────▶  │   Dashboard      │
│  Smartwatch  │   JSON data      │   Backend     │   broadcast      │   (Browser)      │
└──────────────┘                  │   :8000       │                  │                  │
                                  └──────────────┘                  └──────────────────┘
┌──────────────┐                        │
│  ESP32-CAM   │─ MJPEG stream ─────────┼──────────────────────────▶  Video panel
└──────────────┘                        │
                                   In-memory
                                   history (200)
```

## Quick Start

### 1. Backend

```bash
cd backend
pip install -r requirements.txt
uvicorn main:app --host 0.0.0.0 --port 8000 --reload
```

The backend auto-starts a **simulated data generator** — no ESP32 hardware needed for testing.

### 2. Frontend

Open `frontend/index.html` in your browser. If running the backend on the same machine, the dashboard connects automatically to `ws://localhost:8000/ws/dashboard`.

> **Tip:** For a proper dev server, use Python's built-in HTTP server:
>
> ```bash
> cd frontend
> python -m http.server 5500
> ```
>
> Then open `http://localhost:5500`

### 3. ESP32 Firmware (Optional — for real hardware)

**Prerequisites:**

- ESP32 Dev Board (e.g. ESP32-WROOM-32)
- Arduino IDE with **ESP32 board package** installed (Boards Manager → search "esp32" by Espressif)
- USB cable for flashing

**Setup:**

1. Open `esp32_firmware/smartwatch_firmware.ino` in Arduino IDE
2. Install libraries via Library Manager:
   - **WebSockets** by Markus Sattler
   - **ArduinoJson** by Benoit Blanchon
3. Edit WiFi credentials and backend IP in the sketch:
   ```cpp
   const char* WIFI_SSID    = "YOUR_WIFI_SSID";
   const char* WIFI_PASSWORD = "YOUR_WIFI_PASSWORD";
   const char* WS_HOST       = "192.168.1.100";  // your PC's local IP
   ```
   > **Tip:** Find your PC's local IP by running `ipconfig` in PowerShell and looking for the IPv4 address under your WiFi adapter.
4. Select board **ESP32 Dev Module**, select the correct COM port, then Upload

**Verify Connection:**

Open the Serial Monitor (115200 baud). You should see:

```
=== ESP32 Smartwatch Firmware ===
Connecting to WiFi 'YOUR_WIFI_SSID'...
Connected! IP: 192.168.1.xxx
[WS] Connected to 192.168.1.100:8000/ws/esp32
[TX] {"heart_rate":72.3,"spo2":98.1,"gps":{"lat":28.61,"lng":77.21},...}
```

To stop the built-in simulator once real hardware is connected:

```bash
curl -X POST http://localhost:8000/api/simulate/stop
```

### 4. ESP32-CAM (Optional)

1. Flash the standard **CameraWebServer** example to your ESP32-CAM
2. Get its stream URL (usually `http://<ESP32-CAM-IP>:81/stream`)
3. Enter the URL in the dashboard's video panel and click **Connect**

## API Reference

| Endpoint              | Type      | Description                         |
| --------------------- | --------- | ----------------------------------- |
| `/ws/esp32`           | WebSocket | ESP32 sends JSON sensor data here   |
| `/ws/dashboard`       | WebSocket | Dashboard clients receive live data |
| `/api/history`        | GET       | Returns buffered sensor history     |
| `/api/status`         | GET       | Server status & client count        |
| `/api/simulate/start` | POST      | Start simulated data generator      |
| `/api/simulate/stop`  | POST      | Stop simulated data generator       |

## Sensor Data Format

```json
{
  "heart_rate": 72.3,
  "spo2": 98.1,
  "gps": { "lat": 28.6139, "lng": 77.209 },
  "gyro": { "x": 0.12, "y": -0.34, "z": 9.81 },
  "timestamp": 1234
}
```

## Project Structure

```
LARK_site/
├── esp32_firmware/
│   └── smartwatch_firmware.ino   # Arduino WebSocket client
├── backend/
│   ├── main.py                   # FastAPI server
│   └── requirements.txt
├── frontend/
│   ├── index.html                # Dashboard page
│   ├── css/style.css             # Dark theme styling
│   └── js/
│       ├── app.js                # WebSocket + orchestration
│       ├── charts.js             # Chart.js graphs
│       ├── map.js                # Leaflet GPS map
│       └── audio.js              # Audio upload & playback
└── README.md
```

## Tech Stack

- **Firmware:** Arduino C++ (ESP32)
- **Backend:** Python, FastAPI, uvicorn
- **Frontend:** Vanilla HTML/CSS/JS, Chart.js, Leaflet
- **Communication:** WebSocket (real-time, bidirectional)

## Replacing Simulated Data with Real Sensors

The firmware ships with simulated sensor values for testing. To use real hardware, replace the `updateSimulatedSensors()` function in the `.ino` file with actual sensor reads:

| Sensor            | Module   | Arduino Library   |
| ----------------- | -------- | ----------------- |
| Heart Rate + SpO₂ | MAX30102 | SparkFun MAX3010x |
| Gyroscope         | MPU6050  | Adafruit MPU6050  |
| GPS               | NEO-6M   | TinyGPSPlus       |
