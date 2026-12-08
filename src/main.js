import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { buildAll1518Worlds } from './scenes_1518.js';
import { Director1518, SHOTS_1518 } from './director_1518.js';

const stageEl = document.getElementById('stage');
const captionEl = document.getElementById('caption');
const playBtn = document.getElementById('btn-play');
const restartBtn = document.getElementById('btn-restart');
const orbitBtn = document.getElementById('btn-orbit');
const recordBtn = document.getElementById('btn-record');
const scrubber = document.getElementById('scrubber');
const timeLabel = document.getElementById('time-label');
const shotBadge = document.getElementById('shot-badge');
const shotPillsEl = document.getElementById('shot-pills');
const bgmPillsEl = document.getElementById('bgm-pills');
const bgmVolInput = document.getElementById('bgm-vol');
const bgmVolLabel = document.getElementById('bgm-vol-label');

const WIDTH = 720;
const HEIGHT = 1280;

const renderer = new THREE.WebGLRenderer({
  antialias: true,
  powerPreference: 'high-performance',
  preserveDrawingBuffer: true,
});
renderer.setSize(WIDTH, HEIGHT, false);
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.18;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
stageEl.prepend(renderer.domElement);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(50, WIDTH / HEIGHT, 0.1, 150);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.enabled = false;

const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
composer.addPass(new UnrealBloomPass(new THREE.Vector2(WIDTH, HEIGHT), 0.44, 0.5, 0.75));
composer.addPass(new OutputPass());

// Load active dynamic episode config (if built via scripts/build_episode.py)
let activeEpisode = null;
try {
  const epRes = await fetch('./episodes/active.json');
  if (epRes.ok) activeEpisode = await epRes.json();
} catch (_) {}

if (activeEpisode) {
  const h1 = document.querySelector('#panel h1');
  const tag = document.querySelector('#panel .docu-tag');
  if (h1 && activeEpisode.title_vi) h1.textContent = activeEpisode.title_vi;
  if (tag && activeEpisode.tag_vi) tag.textContent = activeEpisode.tag_vi;
}

const worlds = buildAll1518Worlds(scene, activeEpisode);
const director = new Director1518(scene, camera, worlds);

const audio = new Audio(activeEpisode?.audio ? `./${activeEpisode.audio}` : './assets/audio/narration_1518.mp3');
audio.preload = 'auto';

// Locked Documentary Soundtrack: "Hồ Sơ Huyền Bí" (Dark Mystery Strings & Felt Piano)
const BGM_TRACKS = {
  mystery: activeEpisode?.bgm ? `./${activeEpisode.bgm}` : './assets/audio/bgm_mystery_strings.mp3',
  none: null,
};
let activeBgmKey = 'mystery';
let bgmBaseVol = parseFloat(bgmVolInput?.value || '0.28');
const bgmAudio = new Audio(BGM_TRACKS.mystery);
bgmAudio.preload = 'auto';
bgmAudio.loop = true;
bgmAudio.volume = bgmBaseVol;

function syncBgmTime(t) {
  if (!BGM_TRACKS[activeBgmKey]) return;
  if (!Number.isNaN(bgmAudio.duration) && bgmAudio.duration > 0) {
    bgmAudio.currentTime = t % bgmAudio.duration;
  }
}

if (bgmPillsEl) {
  bgmPillsEl.querySelectorAll('button[data-bgm]').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeBgmKey = btn.dataset.bgm;
      bgmPillsEl.querySelectorAll('button').forEach((b) => b.classList.toggle('active', b === btn));
      const src = BGM_TRACKS[activeBgmKey];
      bgmAudio.pause();
      if (src) {
        bgmAudio.src = src;
        bgmAudio.load();
        bgmAudio.volume = bgmBaseVol;
        if (isPlaying) {
          bgmAudio.addEventListener('loadedmetadata', () => {
            syncBgmTime(currentTime);
            bgmAudio.play().catch(() => {});
          }, { once: true });
        }
      }
    });
  });
}

if (bgmVolInput) {
  bgmVolInput.addEventListener('input', (e) => {
    bgmBaseVol = parseFloat(e.target.value);
    if (bgmVolLabel) bgmVolLabel.textContent = `${Math.round(bgmBaseVol * 100)}%`;
    bgmAudio.volume = bgmBaseVol;
  });
}

let timings = { duration: 50.0, captions: [] };
try {
  const res = await fetch(activeEpisode?.timings ? `./${activeEpisode.timings}` : './assets/audio/timings_1518.json');
  if (res.ok) timings = await res.json();
} catch (err) {
  console.warn('Timings fetch skipped:', err);
}

// Dynamically remap the 7 documentary shot ranges to match any new episode's sentence timings!
if (Array.isArray(timings.shot_ranges) && timings.shot_ranges.length === SHOTS_1518.length) {
  timings.shot_ranges.forEach(([s, e], i) => {
    SHOTS_1518[i].start = s;
    SHOTS_1518[i].end = i === SHOTS_1518.length - 1 ? (timings.duration || e + 1.5) : e;
  });
}

const DURATION = timings.duration || 50.0;
scrubber.max = DURATION.toFixed(2);

const pillButtons = [];
SHOTS_1518.forEach((shot) => {
  const btn = document.createElement('button');
  btn.className = 'shot-pill';
  btn.textContent = shot.label;
  btn.addEventListener('click', () => seekTo(shot.start + 0.5));
  shotPillsEl.appendChild(btn);
  pillButtons.push({ id: shot.id, btn });
});

let currentTime = 0;
let isPlaying = false;
let lastFrameMs = performance.now();
let lastCaptionText = '';

const params = new URLSearchParams(window.location.search);
if (params.has('t')) {
  currentTime = Math.max(0, Math.min(DURATION, parseFloat(params.get('t')) || 0));
  scrubber.value = currentTime.toFixed(2);
}

function updateCaption(t) {
  const cap = timings.captions.find((c) => t >= c.start && t <= c.end + 0.12);
  const text = cap ? cap.text : '';
  if (text !== lastCaptionText) {
    lastCaptionText = text;
    captionEl.textContent = text;
    if (text) {
      captionEl.classList.remove('pop');
      void captionEl.offsetWidth;
      captionEl.classList.add('pop');
      captionEl.style.opacity = '1';
    } else {
      captionEl.style.opacity = '0';
    }
  }
}

function formatTime(s) {
  const m = Math.floor(s / 60);
  const sec = (s % 60).toFixed(1).padStart(4, '0');
  return `${m}:${sec}`;
}

function seekTo(t) {
  currentTime = Math.max(0, Math.min(DURATION, t));
  director.sfx.reset();
  if (!Number.isNaN(audio.duration) && audio.readyState >= 1) {
    audio.currentTime = Math.min(currentTime, Math.max(0, audio.duration - 0.05));
  }
  syncBgmTime(currentTime);
  scrubber.value = currentTime.toFixed(2);
  updateCaption(currentTime);
}

function togglePlay(forceState) {
  const next = forceState !== undefined ? forceState : !isPlaying;
  if (next) {
    if (currentTime >= DURATION - 0.1) seekTo(0);
    isPlaying = true;
    director.sfx.ensure();
    audio.currentTime = Math.min(currentTime, audio.duration || currentTime);
    audio.play().catch(() => {});
    if (BGM_TRACKS[activeBgmKey]) {
      syncBgmTime(currentTime);
      bgmAudio.play().catch(() => {});
    }
    playBtn.textContent = '⏸ Tạm Dừng';
  } else {
    isPlaying = false;
    audio.pause();
    bgmAudio.pause();
    playBtn.textContent = '▶ Phát Phim Tài Liệu';
  }
}

playBtn.addEventListener('click', () => togglePlay());
restartBtn.addEventListener('click', () => { seekTo(0); togglePlay(true); });

orbitBtn.addEventListener('click', () => {
  director.freeCam = !director.freeCam;
  controls.enabled = director.freeCam;
  orbitBtn.classList.toggle('active', director.freeCam);
  orbitBtn.textContent = director.freeCam ? '🎥 Về Góc Đạo Diễn' : '🌀 Xoay 3D Tự Do';
});

scrubber.addEventListener('input', (e) => seekTo(parseFloat(e.target.value)));

window.addEventListener('keydown', (e) => {
  if (e.code === 'Space') {
    e.preventDefault();
    togglePlay();
  }
});

let recorder = null;
recordBtn.addEventListener('click', () => {
  if (recorder && recorder.state === 'recording') {
    recorder.stop();
    return;
  }
  const stream = renderer.domElement.captureStream(30);
  const chunks = [];
  const mime = MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
    ? 'video/webm;codecs=vp9'
    : 'video/webm';
  recorder = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 6_500_000 });
  recorder.ondataavailable = (ev) => { if (ev.data.size > 0) chunks.push(ev.data); };
  recorder.onstop = () => {
    const blob = new Blob(chunks, { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'strasbourg-1518-baroque-3d-short.webm';
    a.click();
    recordBtn.textContent = '⏺ Xuất WebM';
    recordBtn.classList.remove('recording');
  };
  seekTo(0);
  togglePlay(true);
  recorder.start();
  recordBtn.textContent = '⏹ Dừng & Lưu';
  recordBtn.classList.add('recording');
});

function animate(now) {
  requestAnimationFrame(animate);
  const dt = Math.min(0.05, (now - lastFrameMs) / 1000);
  lastFrameMs = now;

  if (isPlaying) {
    if (!audio.paused && !Number.isNaN(audio.currentTime) && audio.currentTime > 0) {
      currentTime = audio.currentTime;
    } else {
      currentTime += dt;
    }
    if (currentTime >= DURATION) {
      currentTime = DURATION;
      togglePlay(false);
      if (recorder && recorder.state === 'recording') recorder.stop();
    }
    scrubber.value = currentTime.toFixed(2);
  }

  const shot = director.update(currentTime, dt, isPlaying);
  updateCaption(currentTime);

  // Documentary Auto-Ducking: subtly lower BGM when narrator speaks, swell in pauses!
  if (isPlaying && BGM_TRACKS[activeBgmKey]) {
    const isSpeaking = Boolean(lastCaptionText);
    const targetVol = isSpeaking ? bgmBaseVol * 0.72 : bgmBaseVol;
    bgmAudio.volume += (targetVol - bgmAudio.volume) * Math.min(1, dt * 6);
  }

  timeLabel.textContent = `${formatTime(currentTime)} / ${formatTime(DURATION)}`;
  shotBadge.textContent = shot.label;
  pillButtons.forEach(({ id, btn }) => btn.classList.toggle('active', id === shot.id));

  if (controls.enabled) controls.update();
  composer.render();
}

// Support headless deterministic capture mode (?capture=1) for automated MP4 rendering!
const isCaptureMode = params.get('capture') === '1';
if (isCaptureMode) {
  const panelEl = document.getElementById('panel');
  if (panelEl) panelEl.style.display = 'none';
  if (shotBadge) shotBadge.style.display = 'none';
  document.body.style.padding = '0';
  stageEl.style.height = '100vh';
  stageEl.style.borderRadius = '0';
  stageEl.style.boxShadow = 'none';
  window.__renderAtTime = (t) => {
    currentTime = t;
    director.update(t, 1 / 24, false);
    updateCaption(t);
    composer.render();
  };
}

director.update(currentTime, 0.016, false);
updateCaption(currentTime);
if (!isCaptureMode) requestAnimationFrame(animate);
