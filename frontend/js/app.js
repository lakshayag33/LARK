/* =============================================
   app.js — WebSocket connection & orchestration
   ============================================= */

// ---- Configuration ----
const WS_HOST = window.location.hostname || 'localhost';
const WS_PORT = 8000;
const WS_URL  = `ws://${WS_HOST}:${WS_PORT}/ws/dashboard`;
const RECONNECT_INTERVAL = 3000;

let ws = null;
let reconnectTimer = null;
let messageCount = 0;

// ---- DOM refs ----
const statusBadge = document.getElementById('connection-status');
const statusText  = statusBadge.querySelector('.status-text');
const headerTime  = document.getElementById('header-time');

const valHR   = document.getElementById('val-hr');
const valSpO2 = document.getElementById('val-spo2');
const valGPS  = document.getElementById('val-gps');
const valGyro = document.getElementById('val-gyro');

const trendHR   = document.getElementById('trend-hr');
const trendSpO2 = document.getElementById('trend-spo2');

// ---- Clock ----
function updateClock() {
    const now = new Date();
    headerTime.textContent = now.toLocaleTimeString('en-US', { hour12: false });
}
setInterval(updateClock, 1000);
updateClock();

// ---- WebSocket ----
function connect() {
    if (ws && (ws.readyState === WebSocket.OPEN || ws.readyState === WebSocket.CONNECTING)) return;

    ws = new WebSocket(WS_URL);

    ws.onopen = () => {
        console.log('[WS] Connected to backend');
        setConnectionStatus(true);
        clearTimeout(reconnectTimer);
    };

    ws.onclose = () => {
        console.log('[WS] Disconnected');
        setConnectionStatus(false);
        scheduleReconnect();
    };

    ws.onerror = (err) => {
        console.warn('[WS] Error', err);
        ws.close();
    };

    ws.onmessage = (event) => {
        try {
            const msg = JSON.parse(event.data);

            // History payload (sent on connect)
            if (msg.type === 'history' && Array.isArray(msg.data)) {
                console.log(`[WS] Received history: ${msg.data.length} points`);
                loadChartHistory(msg.data);
                loadMapHistory(msg.data);
                if (msg.data.length > 0) {
                    updateStatCards(msg.data[msg.data.length - 1]);
                }
                return;
            }

            // Live data point
            handleSensorData(msg);
        } catch (e) {
            console.warn('[WS] Parse error', e);
        }
    };
}

function scheduleReconnect() {
    clearTimeout(reconnectTimer);
    reconnectTimer = setTimeout(connect, RECONNECT_INTERVAL);
}

function setConnectionStatus(connected) {
    if (connected) {
        statusBadge.className = 'status-badge connected';
        statusText.textContent = 'Connected';
    } else {
        statusBadge.className = 'status-badge disconnected';
        statusText.textContent = 'Disconnected';
    }
}

// ---- Data handlers ----
let prevHR = null;
let prevSpO2 = null;

function handleSensorData(data) {
    messageCount++;
    const label = data.timestamp != null ? String(data.timestamp) : String(messageCount);

    // Update charts
    if (data.heart_rate != null) updateHeartRateChart(label, data.heart_rate);
    if (data.spo2 != null)      updateSpO2Chart(label, data.spo2);
    if (data.gyro)              updateGyroChart(label, data.gyro.x, data.gyro.y, data.gyro.z);

    // Update map
    if (data.gps) updateMapPosition(data.gps.lat, data.gps.lng);

    // Update stat cards
    updateStatCards(data);
}

function updateStatCards(data) {
    if (data.heart_rate != null) {
        flashValue(valHR, Math.round(data.heart_rate));
        updateTrend(trendHR, data.heart_rate, prevHR);
        prevHR = data.heart_rate;
    }

    if (data.spo2 != null) {
        flashValue(valSpO2, data.spo2.toFixed(1));
        updateTrend(trendSpO2, data.spo2, prevSpO2);
        prevSpO2 = data.spo2;
    }

    if (data.gps) {
        valGPS.textContent = `${data.gps.lat.toFixed(4)}, ${data.gps.lng.toFixed(4)}`;
    }

    if (data.gyro) {
        valGyro.textContent = `${data.gyro.x.toFixed(1)}, ${data.gyro.y.toFixed(1)}, ${data.gyro.z.toFixed(1)}`;
    }
}

function flashValue(el, value) {
    el.textContent = value;
    el.classList.remove('value-updated');
    // Force reflow
    void el.offsetWidth;
    el.classList.add('value-updated');
}

function updateTrend(el, current, previous) {
    if (previous == null) { el.textContent = ''; return; }
    const diff = current - previous;
    if (Math.abs(diff) < 0.1) {
        el.textContent = '—';
        el.style.color = 'var(--text-muted)';
    } else if (diff > 0) {
        el.textContent = `▲ ${diff.toFixed(1)}`;
        el.style.color = 'var(--green)';
    } else {
        el.textContent = `▼ ${Math.abs(diff).toFixed(1)}`;
        el.style.color = 'var(--red)';
    }
}

// ---- Camera ----
function connectCamera() {
    const urlInput = document.getElementById('cam-url');
    const url = urlInput.value.trim();
    if (!url) return;

    const img = document.getElementById('cam-stream');
    const placeholder = document.getElementById('video-placeholder');

    img.src = url;
    img.style.display = 'block';
    placeholder.style.display = 'none';

    img.onerror = () => {
        img.style.display = 'none';
        placeholder.style.display = 'flex';
        placeholder.querySelector('p').textContent = 'Failed to load stream';
    };
}

// ---- Init ----
document.addEventListener('DOMContentLoaded', () => {
    connect();
});
