/*
 * ESP32 Smartwatch Firmware
 * --------------------------
 * Sends sensor data (heart rate, SpO2, GPS, gyroscope) over WebSocket
 * to a local FastAPI backend server.
 *
 * Libraries required (install via Arduino Library Manager):
 *   - WebSockets by Markus Sattler
 *   - ArduinoJson by Benoit Blanchon
 *   - Wire (built-in)
 *
 * For real hardware, replace the simulated sensor readings
 * with actual sensor library calls (MAX30102, MPU6050, NEO-6M, etc.)
 */

#include <WiFi.h>
#include <WebSocketsClient.h>
#include <ArduinoJson.h>

// ===== CONFIGURATION — CHANGE THESE =====
const char* WIFI_SSID     = "YOUR_WIFI_SSID";
const char* WIFI_PASSWORD  = "YOUR_WIFI_PASSWORD";
const char* WS_HOST        = "192.168.1.100";   // Backend server IP
const uint16_t WS_PORT     = 8000;
const char* WS_PATH        = "/ws/esp32";
const unsigned long SEND_INTERVAL_MS = 1000;     // Send every 1 second
// =========================================

WebSocketsClient webSocket;
unsigned long lastSendTime = 0;
bool wsConnected = false;

// ---------- Simulated sensor state ----------
float heartRate   = 72.0;
float spo2        = 98.0;
float gpsLat      = 28.6139;
float gpsLng      = 77.2090;
float gyroX       = 0.0;
float gyroY       = 0.0;
float gyroZ       = 9.8;

// ---------- Simulated sensor helpers ----------
float randomFloat(float minVal, float maxVal) {
  return minVal + (float)random(0, 10000) / 10000.0 * (maxVal - minVal);
}

void updateSimulatedSensors() {
  // Heart rate: wander around 60-100 bpm
  heartRate += randomFloat(-2.0, 2.0);
  heartRate = constrain(heartRate, 55.0, 120.0);

  // SpO2: stay near 95-100
  spo2 += randomFloat(-0.5, 0.5);
  spo2 = constrain(spo2, 90.0, 100.0);

  // GPS: small random walk
  gpsLat += randomFloat(-0.0001, 0.0001);
  gpsLng += randomFloat(-0.0001, 0.0001);

  // Gyroscope: simulate slight motion
  gyroX = randomFloat(-2.0, 2.0);
  gyroY = randomFloat(-2.0, 2.0);
  gyroZ = 9.8 + randomFloat(-0.5, 0.5);
}

// ---------- Build JSON payload ----------
String buildPayload() {
  StaticJsonDocument<256> doc;

  doc["heart_rate"] = round(heartRate * 10.0) / 10.0;
  doc["spo2"]       = round(spo2 * 10.0) / 10.0;

  JsonObject gps = doc.createNestedObject("gps");
  gps["lat"] = gpsLat;
  gps["lng"] = gpsLng;

  JsonObject gyro = doc.createNestedObject("gyro");
  gyro["x"] = round(gyroX * 100.0) / 100.0;
  gyro["y"] = round(gyroY * 100.0) / 100.0;
  gyro["z"] = round(gyroZ * 100.0) / 100.0;

  doc["timestamp"] = millis() / 1000;

  String output;
  serializeJson(doc, output);
  return output;
}

// ---------- WebSocket event handler ----------
void webSocketEvent(WStype_t type, uint8_t* payload, size_t length) {
  switch (type) {
    case WStype_DISCONNECTED:
      Serial.println("[WS] Disconnected");
      wsConnected = false;
      break;

    case WStype_CONNECTED:
      Serial.printf("[WS] Connected to %s:%d%s\n", WS_HOST, WS_PORT, WS_PATH);
      wsConnected = true;
      break;

    case WStype_TEXT:
      Serial.printf("[WS] Received: %s\n", payload);
      break;

    case WStype_ERROR:
      Serial.println("[WS] Error");
      break;

    default:
      break;
  }
}

// ---------- Setup ----------
void setup() {
  Serial.begin(115200);
  delay(100);
  Serial.println("\n=== ESP32 Smartwatch Firmware ===");

  // Connect to WiFi
  WiFi.mode(WIFI_STA);
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);
  Serial.printf("Connecting to WiFi '%s'", WIFI_SSID);
  while (WiFi.status() != WL_CONNECTED) {
    delay(500);
    Serial.print(".");
  }
  Serial.printf("\nConnected! IP: %s\n", WiFi.localIP().toString().c_str());

  // Init WebSocket
  webSocket.begin(WS_HOST, WS_PORT, WS_PATH);
  webSocket.onEvent(webSocketEvent);
  webSocket.setReconnectInterval(3000);

  // Seed random
  randomSeed(analogRead(0));
}

// ---------- Loop ----------
void loop() {
  webSocket.loop();

  unsigned long now = millis();
  if (wsConnected && (now - lastSendTime >= SEND_INTERVAL_MS)) {
    lastSendTime = now;

    updateSimulatedSensors();
    String payload = buildPayload();

    webSocket.sendTXT(payload);
    Serial.printf("[TX] %s\n", payload.c_str());
  }
}
