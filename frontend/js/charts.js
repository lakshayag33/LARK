/* =============================================
   charts.js — Chart.js real-time graphs
   Heart Rate, SpO2, Gyroscope
   ============================================= */

const CHART_MAX_POINTS = 50;

// Shared chart defaults
Chart.defaults.color = '#94a3b8';
Chart.defaults.font.family = "'Inter', system-ui, sans-serif";
Chart.defaults.font.size = 11;
Chart.defaults.plugins.legend.labels.usePointStyle = true;
Chart.defaults.plugins.legend.labels.pointStyleWidth = 8;
Chart.defaults.animation = { duration: 400, easing: 'easeOutQuart' };

function createGradient(ctx, color1, color2) {
    const g = ctx.createLinearGradient(0, 0, 0, 250);
    g.addColorStop(0, color1);
    g.addColorStop(1, color2);
    return g;
}

// ---- Heart Rate Chart ----
const hrCtx = document.getElementById('chart-hr').getContext('2d');
const hrChart = new Chart(hrCtx, {
    type: 'line',
    data: {
        labels: [],
        datasets: [{
            label: 'BPM',
            data: [],
            borderColor: '#ff4d6d',
            backgroundColor: createGradient(hrCtx, 'rgba(255,77,109,0.25)', 'rgba(255,77,109,0)'),
            borderWidth: 2.5,
            pointRadius: 0,
            pointHoverRadius: 5,
            pointHoverBackgroundColor: '#ff4d6d',
            tension: 0.4,
            fill: true,
        }]
    },
    options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: {
            x: { display: true, grid: { color: 'rgba(148,163,184,0.06)' }, ticks: { maxTicksLimit: 8 } },
            y: { display: true, grid: { color: 'rgba(148,163,184,0.06)' }, suggestedMin: 50, suggestedMax: 130, ticks: { stepSize: 20 } }
        },
        plugins: {
            legend: { display: false },
            tooltip: {
                backgroundColor: 'rgba(15,23,42,0.9)',
                borderColor: 'rgba(255,77,109,0.3)',
                borderWidth: 1,
                padding: 10,
                cornerRadius: 8,
            }
        }
    }
});

// ---- SpO2 Chart ----
const spo2Ctx = document.getElementById('chart-spo2').getContext('2d');
const spo2Chart = new Chart(spo2Ctx, {
    type: 'line',
    data: {
        labels: [],
        datasets: [{
            label: 'SpO₂ %',
            data: [],
            borderColor: '#3b82f6',
            backgroundColor: createGradient(spo2Ctx, 'rgba(59,130,246,0.25)', 'rgba(59,130,246,0)'),
            borderWidth: 2.5,
            pointRadius: 0,
            pointHoverRadius: 5,
            pointHoverBackgroundColor: '#3b82f6',
            tension: 0.4,
            fill: true,
        }]
    },
    options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: {
            x: { display: true, grid: { color: 'rgba(148,163,184,0.06)' }, ticks: { maxTicksLimit: 8 } },
            y: { display: true, grid: { color: 'rgba(148,163,184,0.06)' }, suggestedMin: 88, suggestedMax: 102, ticks: { stepSize: 2 } }
        },
        plugins: {
            legend: { display: false },
            tooltip: {
                backgroundColor: 'rgba(15,23,42,0.9)',
                borderColor: 'rgba(59,130,246,0.3)',
                borderWidth: 1,
                padding: 10,
                cornerRadius: 8,
            }
        }
    }
});

// ---- Gyroscope Chart ----
const gyroCtx = document.getElementById('chart-gyro').getContext('2d');
const gyroChart = new Chart(gyroCtx, {
    type: 'line',
    data: {
        labels: [],
        datasets: [
            {
                label: 'X',
                data: [],
                borderColor: '#00f0ff',
                borderWidth: 2,
                pointRadius: 0,
                tension: 0.35,
                fill: false,
            },
            {
                label: 'Y',
                data: [],
                borderColor: '#7c3aed',
                borderWidth: 2,
                pointRadius: 0,
                tension: 0.35,
                fill: false,
            },
            {
                label: 'Z',
                data: [],
                borderColor: '#f59e0b',
                borderWidth: 2,
                pointRadius: 0,
                tension: 0.35,
                fill: false,
            }
        ]
    },
    options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: {
            x: { display: true, grid: { color: 'rgba(148,163,184,0.06)' }, ticks: { maxTicksLimit: 8 } },
            y: { display: true, grid: { color: 'rgba(148,163,184,0.06)' } }
        },
        plugins: {
            legend: { position: 'top', labels: { padding: 12, boxWidth: 10 } },
            tooltip: {
                backgroundColor: 'rgba(15,23,42,0.9)',
                borderColor: 'rgba(0,240,255,0.3)',
                borderWidth: 1,
                padding: 10,
                cornerRadius: 8,
            }
        }
    }
});


// ---- Public update functions ----

function updateHeartRateChart(label, value) {
    pushChartData(hrChart, label, [value]);
}

function updateSpO2Chart(label, value) {
    pushChartData(spo2Chart, label, [value]);
}

function updateGyroChart(label, x, y, z) {
    pushChartData(gyroChart, label, [x, y, z]);
}

function pushChartData(chart, label, values) {
    chart.data.labels.push(label);
    values.forEach((v, i) => {
        chart.data.datasets[i].data.push(v);
    });

    // Trim excess
    if (chart.data.labels.length > CHART_MAX_POINTS) {
        chart.data.labels.shift();
        chart.data.datasets.forEach(ds => ds.data.shift());
    }

    chart.update('none'); // skip animation for performance
}

// Bulk load history
function loadChartHistory(historyArray) {
    historyArray.forEach((d, i) => {
        const label = d.timestamp != null ? String(d.timestamp) : String(i);
        if (d.heart_rate != null) updateHeartRateChart(label, d.heart_rate);
        if (d.spo2 != null) updateSpO2Chart(label, d.spo2);
        if (d.gyro) updateGyroChart(label, d.gyro.x, d.gyro.y, d.gyro.z);
    });
}
