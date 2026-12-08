import * as THREE from 'three';

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function mulberry32(seed) {
  return function () {
    let t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function brushMottle(ctx, w, h, colors, count = 380, seed = 42, alpha = 0.16) {
  const rand = mulberry32(seed);
  ctx.save();
  for (let i = 0; i < count; i++) {
    const x = rand() * w;
    const y = rand() * h;
    const rw = 12 + rand() * 76;
    const rh = 6 + rand() * 30;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate((rand() - 0.5) * 0.65);
    ctx.globalAlpha = alpha * (0.4 + rand() * 0.85);
    ctx.fillStyle = colors[Math.floor(rand() * colors.length)];
    ctx.beginPath();
    ctx.ellipse(0, 0, rw * 0.5, rh * 0.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

function toTex(canvas, rx = 1, ry = 1, isColor = true) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(rx, ry);
  if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

// 1. Alsatian Half-Timbered Medieval House Facade (Fachwerk plaster + dark oak beams + lit windows!)
export function createHalfTimberFacade({
  plaster = '#9e896f',
  plasterDark = '#6e5c48',
  timber = '#261913',
  windowGlow = '#ffbe5c',
  seed = 101,
} = {}) {
  const w = 512, h = 512;
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');
  const b = makeCanvas(w, h);
  const bctx = b.getContext('2d');

  // Aged painted lime plaster base
  ctx.fillStyle = plaster;
  ctx.fillRect(0, 0, w, h);
  brushMottle(ctx, w, h, [plasterDark, '#b5a084', '#4d3e32', '#7a6550'], 420, seed, 0.22);

  bctx.fillStyle = '#7c7c7c';
  bctx.fillRect(0, 0, w, h);

  // Stone foundation along bottom floor
  ctx.fillStyle = '#3b3330';
  ctx.fillRect(0, h * 0.74, w, h * 0.26);
  brushMottle(ctx, w, h * 0.26, ['#544740', '#211c1b', '#69574d'], 140, seed + 8, 0.25);

  // Horizontal & Vertical Heavy Oak Timber Beams (Authentic Strasbourg Fachwerk!)
  const drawBeam = (x, y, bw, bh) => {
    ctx.fillStyle = timber;
    ctx.fillRect(x, y, bw, bh);
    ctx.strokeStyle = '#0e0807';
    ctx.lineWidth = 3;
    ctx.strokeRect(x, y, bw, bh);
    // Warm top edge highlight
    ctx.fillStyle = 'rgba(215, 175, 130, 0.14)';
    ctx.fillRect(x + 2, y + 2, bw - 4, 4);
    bctx.fillStyle = '#c8c8c8';
    bctx.fillRect(x, y, bw, bh);
  };

  for (const y of [0, 165, 340, 376]) drawBeam(0, y, w, 20);
  for (const x of [0, 160, 332, 492]) drawBeam(x, 0, 20, 385);

  // Diagonal timber braces in upper stories
  ctx.strokeStyle = timber;
  ctx.lineWidth = 15;
  ctx.beginPath();
  ctx.moveTo(16, 165); ctx.lineTo(164, 16);
  ctx.moveTo(496, 165); ctx.lineTo(348, 16);
  ctx.moveTo(16, 340); ctx.lineTo(164, 185);
  ctx.moveTo(496, 340); ctx.lineTo(348, 185);
  ctx.stroke();

  // Warm Glowing Multi-Pane Leaded Windows (2 per floor!)
  const drawWindow = (wx, wy, ww, wh, lit = true) => {
    ctx.fillStyle = '#140d0a';
    ctx.fillRect(wx - 7, wy - 7, ww + 14, wh + 14);
    if (lit) {
      const wg = ctx.createRadialGradient(wx + ww * 0.5, wy + wh * 0.5, 8, wx + ww * 0.5, wy + wh * 0.5, ww * 0.75);
      wg.addColorStop(0, '#fff0b3');
      wg.addColorStop(0.55, windowGlow);
      wg.addColorStop(1, '#8c3b19');
      ctx.fillStyle = wg;
    } else {
      ctx.fillStyle = '#1a1c24';
    }
    ctx.fillRect(wx, wy, ww, wh);
    // Mullion grid
    ctx.strokeStyle = '#140c09';
    ctx.lineWidth = 5;
    ctx.strokeRect(wx, wy, ww, wh);
    ctx.beginPath();
    ctx.moveTo(wx + ww / 2, wy); ctx.lineTo(wx + ww / 2, wy + wh);
    ctx.moveTo(wx, wy + wh / 2); ctx.lineTo(wx + ww, wy + wh / 2);
    ctx.stroke();
    // Wooden shutters on sides
    ctx.fillStyle = '#3d2219';
    ctx.fillRect(wx - 24, wy - 4, 20, wh + 8);
    ctx.fillRect(wx + ww + 4, wy - 4, 20, wh + 8);
    ctx.strokeRect(wx - 24, wy - 4, 20, wh + 8);
    ctx.strokeRect(wx + ww + 4, wy - 4, 20, wh + 8);
  };

  drawWindow(202, 46, 108, 92, true);
  drawWindow(52, 212, 82, 92, seed % 2 === 0);
  drawWindow(202, 212, 108, 92, true);
  drawWindow(378, 212, 82, 92, true);

  // Heavy arched wooden medieval street door at ground level
  ctx.fillStyle = '#291710';
  ctx.beginPath();
  ctx.arc(256, 425, 48, Math.PI, 0);
  ctx.lineTo(304, 512);
  ctx.lineTo(208, 512);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#0d0705';
  ctx.lineWidth = 7;
  ctx.stroke();

  return { map: toTex(c, 1, 1, true), bumpMap: toTex(b, 1, 1, false) };
}

// 2. Painterly Medieval Cobblestone Street (damp sheen + mortar bump)
export function createCobblestone(rx = 3, ry = 4, seed = 202) {
  const w = 512, h = 512;
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');
  const b = makeCanvas(w, h);
  const bctx = b.getContext('2d');

  ctx.fillStyle = '#141012';
  ctx.fillRect(0, 0, w, h);
  bctx.fillStyle = '#181818';
  bctx.fillRect(0, 0, w, h);

  const rand = mulberry32(seed);
  const palette = ['#3d3432', '#4c403a', '#2e292d', '#59483e', '#38343c'];
  const rows = 12, cols = 10;
  const rh = h / rows, cw = w / cols;

  for (let r = 0; r < rows; r++) {
    const off = (r % 2) * (cw * 0.5);
    for (let col = -1; col <= cols; col++) {
      const x = col * cw + off + (rand() - 0.5) * 4;
      const y = r * rh + (rand() - 0.5) * 3;
      const sw = cw - 6, sh = rh - 6;
      ctx.fillStyle = palette[Math.floor(rand() * palette.length)];
      ctx.beginPath();
      ctx.roundRect(x + 3, y + 3, sw, sh, 8);
      ctx.fill();
      ctx.fillStyle = 'rgba(235, 200, 165, 0.12)';
      ctx.beginPath();
      ctx.roundRect(x + 6, y + 5, sw - 10, sh * 0.35, 4);
      ctx.fill();

      bctx.fillStyle = '#c4c4c4';
      bctx.beginPath();
      bctx.roundRect(x + 4, y + 4, sw - 2, sh - 2, 8);
      bctx.fill();
    }
  }
  brushMottle(ctx, w, h, ['#171217', '#664e3d', '#24212b'], 220, seed + 17, 0.18);

  return { map: toTex(c, rx, ry, true), bumpMap: toTex(b, rx, ry, false) };
}

// 3. Weathered Medieval Timber Planks (Stage, Barrels, Carts, Council Table)
export function createTimberPlanks({ base = '#5c3c24', dark = '#362113', hi = '#7d5435', rx = 2, ry = 2, seed = 303 } = {}) {
  const w = 512, h = 512;
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');
  const b = makeCanvas(w, h);
  const bctx = b.getContext('2d');

  ctx.fillStyle = base;
  ctx.fillRect(0, 0, w, h);
  brushMottle(ctx, w, h, [dark, hi, '#472c1a', '#8c6240'], 340, seed, 0.22);

  bctx.fillStyle = '#888888';
  bctx.fillRect(0, 0, w, h);

  const planks = 8;
  const ph = h / planks;
  for (let i = 0; i < planks; i++) {
    const y = i * ph;
    ctx.strokeStyle = '#170d07';
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
    bctx.strokeStyle = '#202020';
    bctx.lineWidth = 5;
    bctx.beginPath(); bctx.moveTo(0, y); bctx.lineTo(w, y); bctx.stroke();

    // Nail heads
    ctx.fillStyle = '#140c08';
    for (const nx of [28, w - 28, w * 0.5]) {
      ctx.beginPath(); ctx.arc(nx, y + ph * 0.5, 4, 0, Math.PI * 2); ctx.fill();
    }
  }
  return { map: toTex(c, rx, ry, true), bumpMap: toTex(b, rx, ry, false) };
}

// 4. Scalloped Terracotta Roof Shingles
export function createRoofShingles(rx = 2, ry = 2) {
  const w = 512, h = 512;
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#4f241c';
  ctx.fillRect(0, 0, w, h);
  const rand = mulberry32(404);
  const cols = ['#6b3022', '#522219', '#7d3a27', '#3b1814', '#8a482c'];
  for (let r = 0; r < 14; r++) {
    for (let col = 0; col < 10; col++) {
      const x = col * 54 + (r % 2) * 26 - 10;
      const y = r * 38;
      ctx.fillStyle = cols[Math.floor(rand() * cols.length)];
      ctx.beginPath();
      ctx.arc(x + 25, y + 20, 26, 0, Math.PI);
      ctx.lineTo(x - 1, y);
      ctx.lineTo(x + 51, y);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#1c0b09';
      ctx.lineWidth = 3;
      ctx.stroke();
    }
  }
  return toTex(c, rx, ry, true);
}

// 5. Packed Renaissance Library Bookshelves (for Council Chamber!)
export function createBookshelfTexture() {
  const w = 512, h = 512;
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#24140d';
  ctx.fillRect(0, 0, w, h);

  const rand = mulberry32(505);
  const bookColors = ['#7a1f22', '#264234', '#2c3859', '#754e24', '#522938', '#453528', '#8c6223'];
  const shelves = 5;
  const sh = h / shelves;

  for (let s = 0; s < shelves; s++) {
    const sy = s * sh;
    // Wooden shelf board
    ctx.fillStyle = '#472c1c';
    ctx.fillRect(0, sy + sh - 16, w, 16);
    ctx.strokeStyle = '#120905';
    ctx.lineWidth = 3;
    ctx.strokeRect(0, sy + sh - 16, w, 16);

    let bx = 12;
    while (bx < w - 28) {
      const bw = 16 + Math.floor(rand() * 20);
      const bh = sh * (0.58 + rand() * 0.24);
      const by = sy + sh - 16 - bh;
      ctx.fillStyle = bookColors[Math.floor(rand() * bookColors.length)];
      ctx.fillRect(bx, by, bw - 2, bh);
      ctx.strokeStyle = '#0e0705';
      ctx.lineWidth = 2;
      ctx.strokeRect(bx, by, bw - 2, bh);
      // Gilded spine bands
      ctx.fillStyle = '#cfa048';
      ctx.fillRect(bx + 2, by + 10, bw - 6, 3);
      ctx.fillRect(bx + 2, by + bh - 14, bw - 6, 3);
      bx += bw;
    }
  }
  brushMottle(ctx, w, h, ['#0d0705', '#6e4926'], 120, 509, 0.14);
  return toTex(c, 1, 1, true);
}

// 6. Strasbourg Heraldic City Guild Banner
export function createGuildBanner() {
  const w = 128, h = 256;
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#7d161d';
  ctx.fillRect(0, 0, w, h);
  brushMottle(ctx, w, h, ['#4f0c12', '#a82329', '#30070a'], 90, 606, 0.22);

  // Diagonal cream Strasbourg heraldic band + antique gold border
  ctx.fillStyle = '#e6d2aa';
  ctx.beginPath();
  ctx.moveTo(0, 45); ctx.lineTo(w, 165); ctx.lineTo(w, 205); ctx.lineTo(0, 85);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = '#d4a13b';
  ctx.lineWidth = 10;
  ctx.strokeRect(6, 6, w - 12, h - 12);
  return toTex(c, 1, 1, true);
}

// 7. Brooding Painted Stormy Dusk Sky (with warm amber horizon)
export function createStormSky(mode = 'dusk') {
  const w = 512, h = 512;
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, h);
  if (mode === 'night') {
    g.addColorStop(0, '#090a14');
    g.addColorStop(0.45, '#1d111a');
    g.addColorStop(0.78, '#4f1e1a');
    g.addColorStop(1, '#1c0c0d');
  } else {
    g.addColorStop(0, '#141a2b');
    g.addColorStop(0.42, '#3a2b36');
    g.addColorStop(0.76, '#9c5b3b');
    g.addColorStop(1, '#4a251d');
  }
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  brushMottle(ctx, w, h, ['#1c2236', '#5e3c3b', '#c77a48', '#21131a', '#804130'], 360, mode === 'night' ? 711 : 707, 0.22);
  return toTex(c, 1, 1, true);
}

// 8. Documentary Historical Evidence Board (Dynamic Per-Episode Portrait 9:16 + Crisp Vietnamese!)
export function createDocuBoardTexture(board = {}) {
  const b = {
    header: board.header || 'HỒ SƠ LỊCH SỬ · 1518',
    subtitle: board.subtitle || 'STRASBOURG',
    theory1_title: board.theory1_title || 'NẤM CỰA GÀ',
    theory1_line1: board.theory1_line1 || 'Độc tố gây ảo giác trong',
    theory1_line2: board.theory1_line2 || 'bánh mì lúa mạch ẩm mốc',
    theory2_title: board.theory2_title || 'CUỒNG LOẠN TẬP THỂ',
    theory2_line1: board.theory2_line1 || 'Ám ảnh lời nguyền sau',
    theory2_line2: board.theory2_line2 || 'nhiều năm đói kém & dịch bệnh',
    stamp: board.stamp || '1518',
  };
  const w = 720, h = 840;
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');

  // Aged parchment base
  ctx.fillStyle = '#d9c39a';
  ctx.fillRect(0, 0, w, h);
  brushMottle(ctx, w, h, ['#bfa373', '#ebd9b5', '#8f7248', '#a68758'], 360, 818, 0.22);

  // Double dark-ink archival border
  ctx.strokeStyle = '#24160e';
  ctx.lineWidth = 10;
  ctx.strokeRect(20, 20, w - 40, h - 40);
  ctx.lineWidth = 3;
  ctx.strokeRect(34, 34, w - 68, h - 68);

  // Header
  ctx.fillStyle = '#631417';
  ctx.textAlign = 'center';
  ctx.font = '800 30px "Segoe UI", Arial, sans-serif';
  ctx.fillText(b.header, w / 2, 92);
  ctx.fillStyle = '#24160e';
  ctx.font = '900 38px "Segoe UI", Arial, sans-serif';
  ctx.fillText(b.subtitle, w / 2, 140);

  ctx.strokeStyle = '#631417';
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(90, 162); ctx.lineTo(w - 90, 162); ctx.stroke();

  // Top Card: Theory 1
  ctx.fillStyle = 'rgba(48, 18, 56, 0.10)';
  ctx.fillRect(62, 192, w - 124, 275);
  ctx.strokeStyle = '#3b1542';
  ctx.lineWidth = 4;
  ctx.strokeRect(62, 192, w - 124, 275);

  ctx.fillStyle = '#4c1854';
  ctx.font = '800 24px "Segoe UI", Arial, sans-serif';
  ctx.fillText('GIẢ THUYẾT 1', w / 2, 236);
  ctx.fillStyle = '#1f130d';
  ctx.font = '900 34px "Segoe UI", Arial, sans-serif';
  ctx.fillText(b.theory1_title, w / 2, 286);
  ctx.font = '600 24px "Segoe UI", Arial, sans-serif';
  ctx.fillStyle = '#362319';
  ctx.fillText(b.theory1_line1, w / 2, 336);
  ctx.fillText(b.theory1_line2, w / 2, 372);

  ctx.strokeStyle = '#3b2414';
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(w / 2 - 55, 424); ctx.lineTo(w / 2 + 55, 424); ctx.stroke();
  ctx.fillStyle = '#4c1854';
  for (let i = 0; i < 5; i++) {
    ctx.beginPath();
    ctx.ellipse(w / 2 - 38 + i * 20, 424 + (i % 2 === 0 ? -12 : 12), 11, 5, i % 2 === 0 ? -0.4 : 0.4, 0, Math.PI * 2);
    ctx.fill();
  }

  // Bottom Card: Theory 2
  ctx.fillStyle = 'rgba(130, 22, 26, 0.10)';
  ctx.fillRect(62, 496, w - 124, 275);
  ctx.strokeStyle = '#6e161a';
  ctx.lineWidth = 4;
  ctx.strokeRect(62, 496, w - 124, 275);

  ctx.fillStyle = '#8a191d';
  ctx.font = '800 24px "Segoe UI", Arial, sans-serif';
  ctx.fillText('GIẢ THUYẾT 2', w / 2, 540);
  ctx.fillStyle = '#1f130d';
  ctx.font = '900 34px "Segoe UI", Arial, sans-serif';
  ctx.fillText(b.theory2_title, w / 2, 590);
  ctx.font = '600 24px "Segoe UI", Arial, sans-serif';
  ctx.fillStyle = '#362319';
  ctx.fillText(b.theory2_line1, w / 2, 640);
  ctx.fillText(b.theory2_line2, w / 2, 676);

  // Red archival wax stamp
  ctx.fillStyle = '#9c1b20';
  ctx.beginPath(); ctx.arc(w / 2, 728, 30, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#4a0b0e';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = '#f5d99d';
  ctx.font = '900 20px "Segoe UI", Arial, sans-serif';
  ctx.fillText(b.stamp, w / 2, 735);

  return toTex(c, 1, 1, true);
}

export function createSoftBeamTexture() {
  const w = 256, h = 512;
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, 'rgba(255, 212, 140, 0.48)');
  g.addColorStop(0.55, 'rgba(225, 152, 84, 0.16)');
  g.addColorStop(1, 'rgba(180, 95, 45, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  ctx.globalCompositeOperation = 'destination-in';
  const hg = ctx.createLinearGradient(0, 0, w, 0);
  hg.addColorStop(0, 'rgba(255,255,255,0)');
  hg.addColorStop(0.25, 'rgba(255,255,255,1)');
  hg.addColorStop(0.75, 'rgba(255,255,255,1)');
  hg.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = hg;
  ctx.fillRect(0, 0, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function createEmberSprite() {
  const c = makeCanvas(64, 64);
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255, 240, 185, 1)');
  g.addColorStop(0.38, 'rgba(255, 128, 42, 0.85)');
  g.addColorStop(1, 'rgba(180, 20, 12, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
