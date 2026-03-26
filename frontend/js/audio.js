/* =============================================
   audio.js — Audio upload, playlist & playback
   ============================================= */

const playlist = [];
let currentTrackIndex = -1;

const audioElement   = document.getElementById('audio-element');
const audioPlayer    = document.getElementById('audio-player');
const playlistEl     = document.getElementById('audio-playlist');
const nowPlayingEl   = document.getElementById('now-playing');
const seekBar        = document.getElementById('seek-bar');
const seekCurrent    = document.getElementById('seek-current');
const seekDuration   = document.getElementById('seek-duration');
const volumeBar      = document.getElementById('volume-bar');
const iconPlay       = document.getElementById('icon-play');
const iconPause      = document.getElementById('icon-pause');
const fileInput      = document.getElementById('audio-file-input');

// Volume init
audioElement.volume = 0.8;

// File input handler
fileInput.addEventListener('change', (e) => {
    const files = Array.from(e.target.files);
    files.forEach(file => {
        const url = URL.createObjectURL(file);
        playlist.push({ name: file.name, url });
    });
    renderPlaylist();

    if (playlist.length > 0 && currentTrackIndex === -1) {
        loadTrack(0);
    }

    // Reset input so same file can be re-uploaded
    fileInput.value = '';
});

function renderPlaylist() {
    if (playlist.length === 0) {
        playlistEl.innerHTML = '<p class="playlist-empty">No files uploaded yet</p>';
        audioPlayer.style.display = 'none';
        return;
    }

    audioPlayer.style.display = 'flex';
    playlistEl.innerHTML = playlist.map((track, i) => `
        <div class="playlist-item ${i === currentTrackIndex ? 'active' : ''}"
             onclick="loadTrack(${i}); playAudio();" id="playlist-item-${i}">
            <span>${track.name}</span>
            <span style="color:var(--text-muted);font-size:0.7rem;">${i === currentTrackIndex ? '▶ Playing' : ''}</span>
        </div>
    `).join('');
}

function loadTrack(index) {
    if (index < 0 || index >= playlist.length) return;
    currentTrackIndex = index;
    const track = playlist[index];
    audioElement.src = track.url;
    nowPlayingEl.textContent = track.name;
    renderPlaylist();
}

function playAudio() {
    audioElement.play();
    iconPlay.style.display = 'none';
    iconPause.style.display = 'block';
}

function pauseAudio() {
    audioElement.pause();
    iconPlay.style.display = 'block';
    iconPause.style.display = 'none';
}

function togglePlayPause() {
    if (audioElement.paused) {
        playAudio();
    } else {
        pauseAudio();
    }
}

function prevTrack() {
    if (currentTrackIndex > 0) {
        loadTrack(currentTrackIndex - 1);
        playAudio();
    }
}

function nextTrack() {
    if (currentTrackIndex < playlist.length - 1) {
        loadTrack(currentTrackIndex + 1);
        playAudio();
    }
}

// Seek bar updates
audioElement.addEventListener('timeupdate', () => {
    if (audioElement.duration) {
        const pct = (audioElement.currentTime / audioElement.duration) * 100;
        seekBar.value = pct;
        seekCurrent.textContent = formatTime(audioElement.currentTime);
    }
});

audioElement.addEventListener('loadedmetadata', () => {
    seekDuration.textContent = formatTime(audioElement.duration);
});

audioElement.addEventListener('ended', () => {
    if (currentTrackIndex < playlist.length - 1) {
        nextTrack();
    } else {
        pauseAudio();
    }
});

seekBar.addEventListener('input', () => {
    if (audioElement.duration) {
        audioElement.currentTime = (seekBar.value / 100) * audioElement.duration;
    }
});

volumeBar.addEventListener('input', () => {
    audioElement.volume = volumeBar.value / 100;
});

function formatTime(seconds) {
    if (!seconds || isNaN(seconds)) return '0:00';
    const m = Math.floor(seconds / 60);
    const s = Math.floor(seconds % 60);
    return `${m}:${s.toString().padStart(2, '0')}`;
}
