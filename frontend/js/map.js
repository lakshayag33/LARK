/* =============================================
   map.js — Leaflet GPS map with path tracking
   ============================================= */

let gpsMap = null;
let gpsMarker = null;
let gpsPath = null;
const pathCoords = [];

function initMap() {
    gpsMap = L.map('map', {
        zoomControl: true,
        attributionControl: false,
    }).setView([28.6139, 77.2090], 15);

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
    }).addTo(gpsMap);

    // Custom marker icon
    const markerIcon = L.divIcon({
        html: `<div style="
            width:18px; height:18px;
            background: linear-gradient(135deg, #00f0ff, #7c3aed);
            border-radius:50%;
            border: 3px solid rgba(255,255,255,0.9);
            box-shadow: 0 0 14px rgba(0,240,255,0.5);
        "></div>`,
        className: '',
        iconSize: [18, 18],
        iconAnchor: [9, 9],
    });

    gpsMarker = L.marker([28.6139, 77.2090], { icon: markerIcon }).addTo(gpsMap);

    gpsPath = L.polyline([], {
        color: '#00f0ff',
        weight: 3,
        opacity: 0.6,
        dashArray: '6,6',
    }).addTo(gpsMap);
}

function updateMapPosition(lat, lng) {
    if (!gpsMap) initMap();

    const latlng = [lat, lng];
    gpsMarker.setLatLng(latlng);

    pathCoords.push(latlng);
    // Keep last 200 points
    if (pathCoords.length > 200) pathCoords.shift();

    gpsPath.setLatLngs(pathCoords);
    gpsMap.panTo(latlng, { animate: true, duration: 0.5 });
}

function loadMapHistory(historyArray) {
    historyArray.forEach(d => {
        if (d.gps) {
            pathCoords.push([d.gps.lat, d.gps.lng]);
        }
    });
    if (pathCoords.length > 0) {
        if (!gpsMap) initMap();
        gpsPath.setLatLngs(pathCoords);
        const last = pathCoords[pathCoords.length - 1];
        gpsMarker.setLatLng(last);
        gpsMap.setView(last, 15);
    }
}

// Initialize on load
document.addEventListener('DOMContentLoaded', initMap);
