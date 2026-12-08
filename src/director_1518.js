import * as THREE from 'three';

const clamp01 = (v) => Math.max(0, Math.min(1, v));
const easeInOut = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

/**
 * Procedural Renaissance Documentary SFX Engine
 * Synthesizes medieval tavern drum beats, haunting wooden flute notes,
 * parchment rustle, roaring night fire pulse, and solemn church bell!
 */
export class Docu1518SFX {
  constructor() {
    this.ctx = null;
    this.fired = new Set();
  }

  ensure() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  reset() {
    this.fired.clear();
  }

  triggerOnce(id, fn) {
    if (this.fired.has(id)) return;
    this.fired.add(id);
    this.ensure();
    if (!this.ctx) return;
    fn(this.ctx);
  }

  drumBeat(ctx, vol = 0.24) {
    const now = ctx.currentTime;
    [0, 0.35, 0.7, 1.05, 1.4, 1.75].forEach((off, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(idx % 2 === 0 ? 115 : 92, now + off);
      osc.frequency.exponentialRampToValueAtTime(42, now + off + 0.18);
      g.gain.setValueAtTime(vol, now + off);
      g.gain.exponentialRampToValueAtTime(0.001, now + off + 0.22);
      osc.connect(g).connect(ctx.destination);
      osc.start(now + off);
      osc.stop(now + off + 0.24);
    });
  }

  medievalFlute(ctx) {
    // Haunting Dorian medieval pipe phrase
    const notes = [440, 523.25, 493.88, 392, 440, 587.33];
    const now = ctx.currentTime;
    notes.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      const t0 = now + idx * 0.26;
      osc.frequency.setValueAtTime(f, t0);
      g.gain.setValueAtTime(0.001, t0);
      g.gain.linearRampToValueAtTime(0.09, t0 + 0.04);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.24);
      osc.connect(g).connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + 0.25);
    });
  }

  distantBell(ctx, freq = 130.8, vol = 0.22) {
    const now = ctx.currentTime;
    [[1, 1, 3.6], [2, 0.45, 2.8], [2.4, 0.3, 2.2]].forEach(([r, a, d]) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq * r, now);
      g.gain.setValueAtTime(vol * a, now);
      g.gain.exponentialRampToValueAtTime(0.0008, now + d);
      osc.connect(g).connect(ctx.destination);
      osc.start(now);
      osc.stop(now + d + 0.05);
    });
  }

  whoosh(ctx) {
    const dur = 0.22;
    const buf = ctx.createBuffer(1, ctx.sampleRate * dur, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const f = ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.setValueAtTime(280, ctx.currentTime);
    f.frequency.exponentialRampToValueAtTime(1100, ctx.currentTime + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.14, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    src.connect(f).connect(g).connect(ctx.destination);
    src.start();
  }
}

export const SHOTS_1518 = [
  {
    id: 'shot1_troffea_square',
    label: '1. Strasbourg 1518',
    start: 0.0,
    end: 7.82,
    world: 'square_day',
    camFrom: [0.65, 1.85, 4.45],
    camTo: [-0.35, 1.55, 2.95],
    lookFrom: [0.0, 1.45, -0.8],
    lookTo: [0.0, 1.4, -0.3],
    fov: 50,
  },
  {
    id: 'shot2_contagion_spreads',
    label: '2. Đám Đông Bị Cuốn Theo',
    start: 7.82,
    end: 16.87,
    world: 'square_day',
    camFrom: [-0.85, 1.65, 3.15],
    camTo: [0.95, 2.35, 4.75],
    lookFrom: [0.0, 1.35, -1.2],
    lookTo: [0.0, 1.65, -2.5],
    fov: 52,
  },
  {
    id: 'shot3_council_decision',
    label: '3. Hội Đồng Thành Phố',
    start: 16.87,
    end: 21.70,
    world: 'council',
    camFrom: [0.35, 1.82, 4.15],
    camTo: [-0.25, 1.72, 3.45],
    lookFrom: [0.0, 1.48, -0.55],
    lookTo: [0.0, 1.52, -0.65],
    fov: 50,
  },
  {
    id: 'shot4_wooden_stage',
    label: '4. Sân Khấu & Nhạc Công',
    start: 21.70,
    end: 27.48,
    world: 'stage_night',
    camFrom: [-0.75, 2.25, 5.15],
    camTo: [0.45, 2.15, 4.15],
    lookFrom: [0.0, 1.65, -1.7],
    lookTo: [0.0, 1.55, -1.5],
    fov: 52,
  },
  {
    id: 'shot5_night_madness',
    label: '5. Đêm Rực Lửa Điên Cuồng',
    start: 27.48,
    end: 33.34,
    world: 'stage_night',
    camFrom: [0.75, 1.85, 4.35],
    camTo: [-0.75, 2.45, 5.55],
    lookFrom: [0.0, 1.5, -1.1],
    lookTo: [0.0, 1.75, -1.7],
    fov: 54,
    shakeAt: 28.2,
    shakeDur: 3.5,
    shakeAmp: 0.09,
  },
  {
    id: 'shot6_science_debate',
    label: '6. Nấm Cựa Gà hay Cuồng Loạn?',
    start: 33.34,
    end: 41.86,
    world: 'archive',
    camFrom: [-0.15, 1.78, 4.35],
    camTo: [0.15, 1.68, 3.85],
    lookFrom: [0.0, 1.15, -0.45],
    lookTo: [0.0, 1.25, -0.65],
    fov: 50,
  },
  {
    id: 'shot7_silent_mystery',
    label: '7. Biến Mất Không Lời Giải',
    start: 41.86,
    end: 51.15,
    world: 'square_day',
    camFrom: [0.0, 1.75, 2.65],
    camTo: [0.0, 2.55, 5.15],
    lookFrom: [0.0, 1.85, -3.5],
    lookTo: [0.0, 2.8, -6.5],
    fov: 50,
  },
];

export class Director1518 {
  constructor(scene, camera, worlds) {
    this.scene = scene;
    this.camera = camera;
    this.worlds = worlds;
    this.sfx = new Docu1518SFX();
    this.activeWorldKey = null;
    this.lastShotId = null;
    this.freeCam = false;
  }

  getShotAt(t) {
    for (let i = 0; i < SHOTS_1518.length; i++) {
      if (t >= SHOTS_1518[i].start && t < SHOTS_1518[i].end) return SHOTS_1518[i];
    }
    return SHOTS_1518[SHOTS_1518.length - 1];
  }

  update(t, dt, isPlaying = false) {
    const shot = this.getShotAt(t);
    const localT = clamp01((t - shot.start) / Math.max(0.01, shot.end - shot.start));
    const eased = easeInOut(localT);

    if (this.activeWorldKey !== shot.world) {
      for (const [k, w] of Object.entries(this.worlds)) {
        w.group.visible = k === shot.world;
      }
      const active = this.worlds[shot.world];
      this.scene.background = active.bg;
      this.scene.fog = active.fog;
      this.activeWorldKey = shot.world;
    }

    if (isPlaying && this.lastShotId && this.lastShotId !== shot.id) {
      this.sfx.triggerOnce(`cut_${shot.id}`, (ctx) => this.sfx.whoosh(ctx));
    }
    this.lastShotId = shot.id;

    if (!this.freeCam) {
      const px = THREE.MathUtils.lerp(shot.camFrom[0], shot.camTo[0], eased);
      const py = THREE.MathUtils.lerp(shot.camFrom[1], shot.camTo[1], eased);
      const pz = THREE.MathUtils.lerp(shot.camFrom[2], shot.camTo[2], eased);
      const lx = THREE.MathUtils.lerp(shot.lookFrom[0], shot.lookTo[0], eased);
      const ly = THREE.MathUtils.lerp(shot.lookFrom[1], shot.lookTo[1], eased);
      const lz = THREE.MathUtils.lerp(shot.lookFrom[2], shot.lookTo[2], eased);

      const driftX = Math.sin(t * 1.2) * 0.025;
      const driftY = Math.cos(t * 1.5) * 0.02;

      let sx = 0, sy = 0;
      if (shot.shakeAt !== undefined && t >= shot.shakeAt && t <= shot.shakeAt + shot.shakeDur) {
        const decay = 1 - (t - shot.shakeAt) / shot.shakeDur;
        sx = Math.sin(t * 75) * shot.shakeAmp * decay;
        sy = Math.cos(t * 88) * shot.shakeAmp * decay;
      }

      this.camera.position.set(px + driftX + sx, py + driftY + sy, pz);
      this.camera.lookAt(lx + sx * 0.3, ly + sy * 0.3, lz);
      if (this.camera.fov !== shot.fov) {
        this.camera.fov = shot.fov;
        this.camera.updateProjectionMatrix();
      }
    }

    if (shot.world === 'square_day') {
      const spread = shot.id === 'shot2_contagion_spreads';
      const emptySquare = shot.id === 'shot7_silent_mystery';
      if (isPlaying && shot.id === 'shot1_troffea_square' && t > 0.3) {
        this.sfx.triggerOnce('bell_open', (ctx) => this.sfx.distantBell(ctx, 130.8, 0.16));
      }
      if (isPlaying && emptySquare) {
        this.sfx.triggerOnce('bell_close', (ctx) => this.sfx.distantBell(ctx, 110, 0.22));
      }
      this.worlds.square_day.update(t, dt, this.camera, { spread, emptySquare });
    } else if (shot.world === 'council') {
      this.worlds.council.update(t, dt, this.camera);
    } else if (shot.world === 'stage_night') {
      const frantic = shot.id === 'shot5_night_madness';
      if (isPlaying && shot.id === 'shot4_wooden_stage') {
        this.sfx.triggerOnce('stage_drums', (ctx) => this.sfx.drumBeat(ctx, 0.2));
        this.sfx.triggerOnce('stage_flute', (ctx) => this.sfx.medievalFlute(ctx));
      }
      if (isPlaying && frantic) {
        this.sfx.triggerOnce('madness_drums', (ctx) => this.sfx.drumBeat(ctx, 0.28));
      }
      this.worlds.stage_night.update(t, dt, this.camera, { frantic });
    } else if (shot.world === 'archive') {
      this.worlds.archive.update(t, dt, this.camera);
    }

    return shot;
  }
}
