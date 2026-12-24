import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { buildNetworkBoard } from './network_scene.js';
import { TechASMRSound } from './sfx_engine.js';

const stageEl = document.getElementById('stage');
const seriesTitleEl = document.getElementById('series-title');
const handleEl = document.getElementById('handle-tag');
const progressBarEl = document.getElementById('progress-bar');
const conceptNumEl = document.getElementById('concept-num');
const conceptNameEl = document.getElementById('concept-name');
const conceptSubEl = document.getElementById('concept-sub');
const metric1LabelEl = document.getElementById('m1-label');
const metric1ValEl = document.getElementById('m1-val');
const metric2LabelEl = document.getElementById('m2-label');
const metric2ValEl = document.getElementById('m2-val');
const metric2BoxEl = document.getElementById('m2-box');
const hudTopEl = document.getElementById('hud-top');
const summaryOverlayEl = document.getElementById('summary-overlay');
const summaryGridEl = document.getElementById('summary-grid');
const summaryTaglineEl = document.getElementById('summary-tagline');
const floatingLabelEl = document.getElementById('floating-pill');

const playBtn = document.getElementById('btn-play');
const restartBtn = document.getElementById('btn-restart');
const orbitBtn = document.getElementById('btn-orbit');
const muteBtn = document.getElementById('btn-mute');
const recordBtn = document.getElementById('btn-record');
const scrubber = document.getElementById('scrubber');
const timeLabel = document.getElementById('time-label');
const conceptPillsEl = document.getElementById('concept-pills');
const sideTitleEl = document.getElementById('side-title');
const sideSubEl = document.getElementById('side-sub');

const WIDTH = 720;
const HEIGHT = 1280;
const ASPECT = WIDTH / HEIGHT;

const renderer = new THREE.WebGLRenderer({
  antialias: true,
  powerPreference: 'high-performance',
  preserveDrawingBuffer: true,
});
renderer.setSize(WIDTH, HEIGHT, false);
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
stageEl.prepend(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0c101b);
scene.fog = new THREE.FogExp2(0x0c101b, 0.018);

// True Isometric Orthographic Camera (exact signature of 1gZGwBftJuk!)
const FRUSTUM = 6.2;
const camera = new THREE.OrthographicCamera(
  -FRUSTUM * ASPECT,
  FRUSTUM * ASPECT,
  FRUSTUM,
  -FRUSTUM,
  0.1,
  120
);
// Classic isometric angle offset
const ISO_OFFSET = new THREE.Vector3(14, 14.5, 14);
camera.position.copy(ISO_OFFSET);
camera.lookAt(0, 0, 0);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.enabled = false;

const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
composer.addPass(new UnrealBloomPass(new THREE.Vector2(WIDTH, HEIGHT), 0.36, 0.42, 0.80));
composer.addPass(new OutputPass());

const board = buildNetworkBoard(scene);
const sfx = new TechASMRSound();

// Load active 30-second Computer Networking episode JSON!
let episode = null;
try {
  const res = await fetch('./episodes/active.json');
  if (res.ok) episode = await res.json();
} catch (err) {
  console.warn('Could not load episodes/active.json:', err);
}

// Fallback default if opened directly
if (!episode) {
  episode = {
    slug: 'net-001-core-networking',
    handle: '@moreshorts.net',
    series_title: '6 KHÁI NIỆM MẠNG MÁY TÍNH',
    tagline: 'MỌI KHÁI NIỆM MẠNG TỒN TẠI VÌ CÓ THỨ ĐÃ HỎNG',
    duration: 30.0,
    concept_duration: 4.2,
    broken_duration: 1.75,
    concepts: [
      { id: 1, name: 'DHCP', color: '#4da6ff', broken_text: 'Máy mới vào mạng không có địa chỉ IP', fixed_text: 'DHCP tự động cấp IP trong tích tắc', short_desc: 'Tự cấp phát địa chỉ IP', m1_label: 'THIẾT BỊ', m1_val: '120', m2_label: 'KẾT NỐI', m2_broken: 'NO IP', m2_fixed: '12 ms', pill_broken: 'KHÔNG CÓ IP', pill_fixed: '192.168.1.42' },
      { id: 2, name: 'DNS', color: '#22d3ee', broken_text: 'Không ai nhớ nổi 142.250.190.78', fixed_text: 'DNS dịch tên miền thành IP tự động', short_desc: 'Dịch tên miền sang IP', m1_label: 'TRUY VẤN', m1_val: '5,000', m2_label: 'TÌM ĐÍCH', m2_broken: 'LỖI TÌM', m2_fixed: '8 ms', pill_broken: 'UNKNOWN HOST', pill_fixed: 'google.com → IP' },
      { id: 3, name: 'IP & ROUTER', color: '#a855f7', broken_text: 'Gói tin đi lạc giữa hàng triệu mạng con', fixed_text: 'Router đọc IP và dẫn đường ngắn nhất', short_desc: 'Định tuyến gói tin qua IP', m1_label: 'GÓI TIN', m1_val: '25,000', m2_label: 'MẤT GÓI', m2_broken: '88% RỚT', m2_fixed: '24 ms', pill_broken: 'ĐI LẠC!', pill_fixed: 'ROUTE OK' },
      { id: 4, name: 'TCP HANDSHAKE', color: '#f59e0b', broken_text: 'Gửi dữ liệu ồ ạt làm rớt gói giữa đường', fixed_text: 'Bắt tay 3 bước & tự gửi lại gói mất', short_desc: 'Bắt tay 3 bước chống rớt gói', m1_label: 'KẾT NỐI', m1_val: '100,000', m2_label: 'ĐỘ TIN CẬY', m2_broken: 'RỚT 64%', m2_fixed: '100% ĐỦ', pill_broken: 'PACKET LOSS', pill_fixed: 'SYN → ACK' },
      { id: 5, name: 'NAT GATEWAY', color: '#34d399', broken_text: '4 tỷ địa chỉ IPv4 toàn cầu đã cạn sạch', fixed_text: 'NAT cho trăm máy dùng chung 1 IP thật', short_desc: 'Dùng chung 1 IPv4 công cộng', m1_label: 'MÁY TRẠM', m1_val: '500,000', m2_label: 'IPv4', m2_broken: 'HẾT IP!', m2_fixed: 'SẴN SÀNG', pill_broken: 'IPv4 FULL', pill_fixed: 'LAN → WAN' },
      { id: 6, name: 'HTTPS / TLS', color: '#10b981', broken_text: 'Kẻ nghe lén đọc trộm toàn bộ dữ liệu trần', fixed_text: 'TLS mã hóa đường truyền bằng khóa bí mật', short_desc: 'Mã hóa chống nghe lén', m1_label: 'LƯU LƯỢNG', m1_val: '1,000,000', m2_label: 'BẢO MẬT', m2_broken: 'BỊ LỘ!', m2_fixed: 'AN TOÀN', pill_broken: 'BỊ NGHE LÉN!', pill_fixed: 'TLS 1.3 LOCK' },
    ],
  };
}

const DURATION = episode.duration || 30.0;
const CONCEPT_DUR = episode.concept_duration || 4.2;
const BROKEN_DUR = episode.broken_duration || 1.75;
const SUMMARY_START = episode.concepts.length * CONCEPT_DUR;

scrubber.max = DURATION.toFixed(2);
handleEl.textContent = episode.handle || '@moreshorts.net';
seriesTitleEl.textContent = episode.series_title;
summaryTaglineEl.textContent = episode.tagline || 'HỆ THỐNG MẠNG VẬN HÀNH TRƠN TRU';
if (sideTitleEl) sideTitleEl.textContent = episode.series_title;
if (sideSubEl) sideSubEl.textContent = `Tập: ${episode.slug} · 30 giây học Mạng Máy Tính kiểu Isometric 3D (phong cách 1gZGwBftJuk) + âm thanh ASMR tự động.`;

// Build 6-segment color progress bar & summary cheat-sheet cards & sidebar jump pills
const progressSegs = [];
const pillButtons = [];
episode.concepts.forEach((c, idx) => {
  const seg = document.createElement('div');
  seg.className = 'prog-seg';
  seg.style.setProperty('--c', c.color);
  progressBarEl.appendChild(seg);
  progressSegs.push(seg);

  // Summary card item
  const card = document.createElement('div');
  card.className = 'sum-item';
  card.innerHTML = `<span class="sum-num" style="background:${c.color}">${c.id}</span><div><div class="sum-name">${c.name}</div><div class="sum-desc">${c.short_desc}</div></div>`;
  summaryGridEl.appendChild(card);

  // Sidebar quick-jump pill
  const btn = document.createElement('button');
  btn.className = 'shot-pill';
  btn.textContent = `${c.id}. ${c.name}`;
  btn.addEventListener('click', () => seekTo(idx * CONCEPT_DUR + 0.15));
  conceptPillsEl.appendChild(btn);
  pillButtons.push({ idx, btn });
});

// Add Summary quick-jump pill
const sumBtn = document.createElement('button');
sumBtn.className = 'shot-pill';
sumBtn.textContent = '✨ Tổng Kết Toàn Mạng';
sumBtn.addEventListener('click', () => seekTo(SUMMARY_START + 0.35));
conceptPillsEl.appendChild(sumBtn);
pillButtons.push({ idx: 99, btn: sumBtn });

// Optional pre-rendered SFX audio sync if episode provides audio file
const preRenderedAudio = episode.audio ? new Audio(`./${episode.audio}`) : null;
if (preRenderedAudio) preRenderedAudio.preload = 'auto';

let currentTime = 0;
let isPlaying = false;
let lastFrameMs = performance.now();
let freeCam = false;

const params = new URLSearchParams(window.location.search);
if (params.has('t')) {
  currentTime = Math.max(0, Math.min(DURATION, parseFloat(params.get('t')) || 0));
  scrubber.value = currentTime.toFixed(2);
}

// Smooth camera state
const camTarget = new THREE.Vector3(-2, 0, 2.8);
let camZoom = 1.48;

function formatTime(s) {
  return `0:${s.toFixed(1).padStart(4, '0')}`;
}

function projectToStage(worldPos, yOff = 2.0) {
  const v = worldPos.clone();
  v.y += yOff;
  v.project(camera);
  const x = (v.x * 0.5 + 0.5) * 100;
  const y = (-v.y * 0.5 + 0.5) * 100;
  return { x, y };
}

function renderStateAt(t, dt, livePlay = false) {
  const isSummary = t >= SUMMARY_START;
  const activeIdx = isSummary ? episode.concepts.length - 1 : Math.min(episode.concepts.length - 1, Math.floor(t / CONCEPT_DUR));
  const localT = isSummary ? (t - SUMMARY_START) : (t - activeIdx * CONCEPT_DUR);
  const isFixed = isSummary || localT >= BROKEN_DUR;
  const phaseAge = isSummary ? localT : (isFixed ? localT - BROKEN_DUR : localT);
  const c = episode.concepts[activeIdx];

  // Update 3D Isometric Board & Animated Packets
  board.update(t, activeIdx, isFixed, isSummary, phaseAge);

  // Trigger Live Web Audio ASMR Tech SFX (if no pre-rendered audio playing)
  if (livePlay && (!preRenderedAudio || preRenderedAudio.paused)) {
    if (isSummary) {
      sfx.triggerOnce('finale', (ctx) => sfx.finaleShimmer(ctx));
    } else if (!isFixed) {
      sfx.triggerOnce(`broken_${activeIdx}`, (ctx) => sfx.brokenRumble(ctx));
    } else {
      sfx.triggerOnce(`fixed_${activeIdx}`, (ctx) => sfx.solvedPlucks(ctx, activeIdx));
    }
  }

  // Smooth Isometric Camera Glide between nodes -> Grand Zoom-Out Finale!
  const desiredTarget = isSummary
    ? new THREE.Vector3(-0.35, -2.15, -0.55)
    : board.nodes[board.nodeKeys[activeIdx]].pos.clone().add(new THREE.Vector3(activeIdx === 0 ? -0.45 : 0, 0.55, 0.15));
  const desiredZoom = isSummary ? 0.54 : (isFixed ? 1.38 : 1.46);

  if (!freeCam) {
    // Immediate snap when scrubbed/captured, buttery exponential glide when playing
    const lerpRate = livePlay ? Math.min(1, dt * 5.2) : 1.0;
    camTarget.lerp(desiredTarget, lerpRate);
    camZoom += (desiredZoom - camZoom) * lerpRate;

    // Tiny micro-shake during overloaded broken state
    const shake = (!isSummary && !isFixed) ? Math.sin(t * 52) * 0.035 : 0;
    camera.position.copy(camTarget).add(ISO_OFFSET);
    camera.position.x += shake;
    camera.lookAt(camTarget);
    camera.zoom = camZoom;
    camera.updateProjectionMatrix();
  }

  // Update Segmented Progress Bar
  progressSegs.forEach((seg, idx) => {
    seg.classList.toggle('done', isSummary || idx < activeIdx || (idx === activeIdx && isFixed));
    seg.classList.toggle('active', !isSummary && idx === activeIdx);
  });

  // Update Top HUD vs Final Summary Cheat-Sheet
  if (isSummary) {
    hudTopEl.classList.add('summary-mode');
    summaryOverlayEl.classList.add('visible');
    floatingLabelEl.style.opacity = '0';
  } else {
    hudTopEl.classList.remove('summary-mode');
    summaryOverlayEl.classList.remove('visible');

    conceptNumEl.textContent = c.id;
    conceptNumEl.style.background = c.color;
    conceptNameEl.textContent = c.name;

    conceptSubEl.textContent = isFixed ? c.fixed_text : c.broken_text;
    conceptSubEl.classList.toggle('broken', !isFixed);

    metric1LabelEl.textContent = c.m1_label;
    metric1ValEl.textContent = c.m1_val;
    metric2LabelEl.textContent = c.m2_label;
    metric2ValEl.textContent = isFixed ? c.m2_fixed : c.m2_broken;
    metric2BoxEl.classList.toggle('broken', !isFixed);
    metric2BoxEl.classList.toggle('fixed', isFixed);

    // Floating 3D-projected status pill directly over active hardware block!
    const nd = board.nodes[board.nodeKeys[activeIdx]];
    const proj = projectToStage(nd.pos, nd.labelOffset);
    floatingLabelEl.textContent = isFixed ? c.pill_fixed : c.pill_broken;
    floatingLabelEl.style.left = `${Math.max(16, Math.min(84, proj.x))}%`;
    floatingLabelEl.style.top = `${Math.max(30, Math.min(86, proj.y))}%`;
    floatingLabelEl.classList.toggle('broken', !isFixed);
    floatingLabelEl.classList.toggle('fixed', isFixed);
    floatingLabelEl.style.opacity = '1';
  }

  // Highlight active sidebar pill
  pillButtons.forEach(({ idx, btn }) => {
    btn.classList.toggle('active', isSummary ? idx === 99 : idx === activeIdx);
  });
  timeLabel.textContent = `${formatTime(t)} / ${formatTime(DURATION)}`;

  if (controls.enabled) controls.update();
  composer.render();
}

function seekTo(t) {
  currentTime = Math.max(0, Math.min(DURATION, t));
  sfx.reset();
  if (preRenderedAudio && !Number.isNaN(preRenderedAudio.duration)) {
    preRenderedAudio.currentTime = Math.min(currentTime, Math.max(0, preRenderedAudio.duration - 0.05));
  }
  scrubber.value = currentTime.toFixed(2);
  renderStateAt(currentTime, 0.016, false);
}

function togglePlay(forceState) {
  const next = forceState !== undefined ? forceState : !isPlaying;
  if (next) {
    if (currentTime >= DURATION - 0.08) seekTo(0);
    isPlaying = true;
    sfx.ensure();
    if (preRenderedAudio) {
      preRenderedAudio.currentTime = currentTime;
      preRenderedAudio.muted = sfx.muted;
      preRenderedAudio.play().catch(() => {});
    }
    playBtn.textContent = '⏸ Tạm Dừng';
  } else {
    isPlaying = false;
    if (preRenderedAudio) preRenderedAudio.pause();
    playBtn.textContent = '▶ Phát Short 30s';
  }
}

playBtn.addEventListener('click', () => togglePlay());
restartBtn.addEventListener('click', () => { seekTo(0); togglePlay(true); });
orbitBtn.addEventListener('click', () => {
  freeCam = !freeCam;
  controls.enabled = freeCam;
  controls.target.copy(camTarget);
  orbitBtn.classList.toggle('active', freeCam);
  orbitBtn.textContent = freeCam ? '🎥 Về Góc Isometric' : '🌀 Xoay 3D Tự Do';
});
muteBtn.addEventListener('click', () => {
  sfx.muted = !sfx.muted;
  if (preRenderedAudio) preRenderedAudio.muted = sfx.muted;
  muteBtn.textContent = sfx.muted ? '🔇 Đang Tắt Tiếng' : '🔊 Âm Thanh ASMR';
});
scrubber.addEventListener('input', (e) => seekTo(parseFloat(e.target.value)));

window.addEventListener('keydown', (e) => {
  if (e.code === 'Space') { e.preventDefault(); togglePlay(); }
});

// Built-in WebM Canvas Recorder
let recorder = null;
recordBtn.addEventListener('click', () => {
  if (recorder && recorder.state === 'recording') { recorder.stop(); return; }
  const stream = renderer.domElement.captureStream(30);
  const chunks = [];
  const mime = MediaRecorder.isTypeSupported('video/webm;codecs=vp9') ? 'video/webm;codecs=vp9' : 'video/webm';
  recorder = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 6_500_000 });
  recorder.ondataavailable = (ev) => { if (ev.data.size > 0) chunks.push(ev.data); };
  recorder.onstop = () => {
    const blob = new Blob(chunks, { type: mime });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `${episode.slug}.webm`;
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

// Headless deterministic capture mode (?capture=1) for Playwright + FFmpeg MP4 rendering!
const isCaptureMode = params.get('capture') === '1';
if (isCaptureMode) {
  const panelEl = document.getElementById('panel');
  if (panelEl) panelEl.style.display = 'none';
  document.body.style.padding = '0';
  stageEl.style.height = '100vh';
  stageEl.style.borderRadius = '0';
  stageEl.style.boxShadow = 'none';
  window.__renderAtTime = (t) => {
    currentTime = t;
    renderStateAt(t, 1 / 30, false);
  };
}

function animate(now) {
  requestAnimationFrame(animate);
  const dt = Math.min(0.05, (now - lastFrameMs) / 1000);
  lastFrameMs = now;

  if (isPlaying) {
    if (preRenderedAudio && !preRenderedAudio.paused && preRenderedAudio.currentTime > 0) {
      currentTime = preRenderedAudio.currentTime;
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
  renderStateAt(currentTime, dt, isPlaying);
}

renderStateAt(currentTime, 0.016, false);
if (!isCaptureMode) requestAnimationFrame(animate);
