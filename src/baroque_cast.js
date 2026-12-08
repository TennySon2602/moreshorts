import * as THREE from 'three';

/**
 * ORIGINAL 16TH-CENTURY HISTORICAL CAST DRAWN IN DARK-BAROQUE PIXEL ART
 * Keeps ONLY the Blasphemous visual craft (crisp NearestFilter pixels, bold
 * chiaroscuro lighting, rich ink silhouettes, animated 9fps cloth/motion,
 * real 3D cast shadows) while creating 100% ORIGINAL historical characters:
 *  - 'troffea'   : Frau Troffea (1518 Strasbourg woman in linen coif, ochre dress & crimson shawl)
 *  - 'physician' : Renaissance Scholar / City Physician (wide-brimmed black felt hat, brass specs, coat, scroll)
 *  - 'villager'  : Modular Medieval Townsfolk NPC (customizable cloak/hood/dress colors, watching OR dancing!)
 *  - 'musician'  : Hired City Minstrel playing flute or tavern drum
 *  - 'guard'     : 16th-Century City Watchman (kettle-hat steel helmet, breastplate, halberd or torch)
 *  - 'elder'     : Bearded City Council Elder in velvet bonnet & fur robe
 */
export class BaroquePixelActor {
  constructor(config = {}) {
    this.role = config.role || 'villager';
    this.height = config.height || 2.15;
    this.variant = config.variant || 0;
    this.phaseOffset = config.phaseOffset || 0;
    this.instrument = config.instrument || 'flute'; // 'flute' | 'drum'
    this.weapon = config.weapon || 'halberd';       // 'halberd' | 'torch'

    // Rich customizable medieval clothing palettes for crowd variety!
    const palettes = [
      { main: '#3c526b', dark: '#1e2a38', hi: '#6a89ab', trim: '#b88c4a' }, // slate blue
      { main: '#4d5c3b', dark: '#28301e', hi: '#7c9160', trim: '#c29c59' }, // moss green
      { main: '#7a452d', dark: '#422215', hi: '#ad6845', trim: '#d4ae6a' }, // rust ochre
      { main: '#5c3448', dark: '#301824', hi: '#8c536e', trim: '#c9a063' }, // plum wine
      { main: '#4e4842', dark: '#262320', hi: '#7a7168', trim: '#b08b4f' }, // charcoal wool
    ];
    this.palette = config.palette || palettes[this.variant % palettes.length];

    this.pw = 96;
    this.ph = 144;
    this.canvas = document.createElement('canvas');
    this.canvas.width = this.pw;
    this.canvas.height = this.ph;
    this.ctx = this.canvas.getContext('2d');
    this.ctx.imageSmoothingEnabled = false;

    this.texture = new THREE.CanvasTexture(this.canvas);
    this.texture.colorSpace = THREE.SRGBColorSpace;
    this.texture.magFilter = THREE.NearestFilter;
    this.texture.minFilter = THREE.NearestFilter;
    this.texture.generateMipmaps = false;

    const aspect = this.pw / this.ph;
    const geo = new THREE.PlaneGeometry(this.height * aspect, this.height);
    geo.translate(0, this.height * 0.5, 0);

    this.material = new THREE.MeshStandardMaterial({
      map: this.texture,
      alphaTest: 0.5,
      side: THREE.DoubleSide,
      roughness: 0.82,
      metalness: 0.08,
    });

    this.mesh = new THREE.Mesh(geo, this.material);
    this.mesh.castShadow = true;
    this.mesh.receiveShadow = true;

    this.group = new THREE.Group();
    this.group.add(this.mesh);

    this.state = {
      pose: config.pose || 'idle', // 'idle'|'dance'|'watch'|'debate'|'play'|'guard'|'exhausted'
      facing: config.facing || 1,
    };
    this._lastHash = '';
    this.redraw(0);
  }

  setState(patch = {}) {
    Object.assign(this.state, patch);
  }

  update(time, camera) {
    if (camera) {
      const cp = new THREE.Vector3();
      camera.getWorldPosition(cp);
      const mp = new THREE.Vector3();
      this.group.getWorldPosition(mp);
      this.mesh.rotation.y = Math.atan2(cp.x - mp.x, cp.z - mp.z);
    }

    this.mesh.scale.x = this.state.facing;
    const fps = this.state.pose === 'dance' || this.state.pose === 'play' ? 10 : 7;
    const frame = Math.floor((time + this.phaseOffset) * fps);
    const hash = `${this.role}|${this.state.pose}|${frame % 8}`;
    if (hash !== this._lastHash) {
      this._lastHash = hash;
      this.redraw(frame);
    }
  }

  px(x, y, w, h, col) {
    this.ctx.fillStyle = col;
    this.ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }

  linePx(x0, y0, x1, y1, col, thick = 2) {
    const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      this.px(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, thick, thick, col);
    }
  }

  redraw(frame) {
    this.ctx.clearRect(0, 0, this.pw, this.ph);
    switch (this.role) {
      case 'troffea': this._drawTroffea(frame); break;
      case 'physician': this._drawPhysician(frame); break;
      case 'musician': this._drawMusician(frame); break;
      case 'guard': this._drawGuard(frame); break;
      case 'elder': this._drawElder(frame); break;
      default: this._drawVillager(frame); break;
    }
    this.texture.needsUpdate = true;
  }

  // =========================================================================
  // 1. ORIGINAL PROTAGONIST: FRAU TROFFEA (1518 Strasbourg Peasant Woman)
  // =========================================================================
  _drawTroffea(frame) {
    const INK = '#0e090c';
    const SKIN_DARK = '#9e7c68';
    const SKIN_MID = '#d6b49c';
    const SKIN_HI = '#f2dcc7';
    const LINEN = '#ded0b6';
    const LINEN_SH = '#9e8f77';
    const DRESS_DARK = '#3b2c1e';
    const DRESS_MID = '#7a5c38';
    const DRESS_HI = '#b08954';
    const SHAWL_DARK = '#380c14';
    const SHAWL_MID = '#7d1b28';
    const SHAWL_HI = '#bf3740';
    const HAIR = '#241815';

    const dancing = this.state.pose === 'dance';
    const exhausted = this.state.pose === 'exhausted';
    const swayX = dancing ? Math.round(Math.sin(frame * 0.9) * 5) : 0;
    const hopY = dancing ? Math.abs(Math.round(Math.cos(frame * 0.9) * 5)) : (frame % 6 < 3 ? 0 : 1);
    const wind = Math.round(Math.sin(frame * 0.85) * 4);
    const cx = 48 + swayX;
    const headY = (exhausted ? 56 : 44) - hopY;

    // Flowing Crimson-Wine Wool Shawl trailing behind shoulders!
    for (let y = headY + 20; y <= 114 - hopY; y += 2) {
      const p = (y - (headY + 20)) / 50;
      const wave = Math.round(Math.sin(p * 3.8 - frame * 0.9) * (3 + p * 6)) + wind;
      const lx = cx - 12 - p * 16 + wave;
      const rx = cx + 10 + p * 8 + wave * 0.4;
      this.px(lx - 2, y, rx - lx + 4, 3, INK);
      this.px(lx, y, rx - lx, 2, SHAWL_DARK);
      this.px(lx + 3, y, (rx - lx) * 0.6, 2, SHAWL_MID);
      this.px(lx + 1, y, 2, 2, SHAWL_HI);
    }

    // Long Pleated Medieval Skirt swaying with dance steps
    const skirtTop = headY + 46;
    const skirtBot = 135 - Math.floor(hopY * 0.5);
    for (let y = skirtTop; y <= skirtBot; y += 2) {
      const p = (y - skirtTop) / Math.max(1, skirtBot - skirtTop);
      const sw = Math.round(Math.sin(frame * 0.9 - p * 1.6) * (dancing ? 5 : 1));
      const hw = Math.round(10 + p * 12);
      this.px(cx - hw - 2 + sw, y, hw * 2 + 4, 3, INK);
      this.px(cx - hw + sw, y, hw * 2, 2, DRESS_DARK);
      this.px(cx - hw + 5 + sw, y, hw * 1.15, 2, DRESS_MID);
      this.px(cx + 2 + sw, y, Math.max(2, hw * 0.42), 2, DRESS_HI);
    }
    // Stepping leather shoes peeking beneath hem
    const stepL = dancing ? (frame % 4 < 2 ? -5 : 2) : 0;
    this.px(cx - 10 + stepL, 134, 7, 5, INK);
    this.px(cx + 4 - stepL, 134, 7, 5, INK);

    // Laced Medieval Bodice + White Linen Apron Front
    this.px(cx - 10, headY + 20, 20, 28, INK);
    this.px(cx - 8, headY + 22, 16, 24, DRESS_MID);
    this.px(cx - 4, headY + 23, 8, 22, LINEN);
    this.px(cx - 2, headY + 25, 4, 16, DRESS_DARK); // bodice lacing
    // Draped crimson shawl across collar
    this.px(cx - 12, headY + 19, 24, 9, INK);
    this.px(cx - 10, headY + 21, 20, 5, SHAWL_MID);
    this.px(cx - 4, headY + 21, 10, 3, SHAWL_HI);

    // Head: Medieval Linen Coif + Dark Hair + Haunted Chiaroscuro Face
    this.px(cx - 11, headY - 2, 22, 22, INK);
    this.px(cx - 9, headY, 18, 18, LINEN_SH);
    this.px(cx - 7, headY + 1, 14, 10, LINEN);
    // Dark braided hair framing face
    this.px(cx - 8, headY + 6, 16, 12, HAIR);
    // Pale shadowed face
    this.px(cx - 6, headY + 7, 12, 12, SKIN_DARK);
    this.px(cx - 4, headY + 8, 9, 10, SKIN_MID);
    this.px(cx, headY + 8, 5, 7, SKIN_HI);
    // Haunted wide trance eyes & open breath mouth
    this.px(cx - 3, headY + 11, 2, 2, INK);
    this.px(cx + 2, headY + 11, 2, 2, INK);
    this.px(cx - 1, headY + 15, 3, 2, '#3d161b');

    // Expressive Dancing Arms (alternating raised trance choreography!)
    if (dancing) {
      const aL = Math.round(Math.sin(frame * 0.9) * 14);
      const aR = Math.round(Math.cos(frame * 0.9) * 14);
      this.linePx(cx - 9, headY + 24, cx - 22, headY + 12 + aL, INK, 5);
      this.linePx(cx - 9, headY + 24, cx - 21, headY + 12 + aL, LINEN, 3);
      this.px(cx - 24, headY + 10 + aL, 4, 4, SKIN_HI);

      this.linePx(cx + 9, headY + 24, cx + 23, headY + 10 - aR, INK, 5);
      this.linePx(cx + 9, headY + 24, cx + 22, headY + 10 - aR, LINEN, 3);
      this.px(cx + 22, headY + 8 - aR, 4, 4, SKIN_HI);
    } else {
      this.linePx(cx - 9, headY + 25, cx - 15, headY + 46, INK, 5);
      this.linePx(cx - 9, headY + 25, cx - 14, headY + 45, LINEN, 3);
      this.linePx(cx + 9, headY + 25, cx + 15, headY + 46, INK, 5);
      this.linePx(cx + 9, headY + 25, cx + 14, headY + 45, LINEN, 3);
    }
  }

  // =========================================================================
  // 2. ORIGINAL HERO 2: RENAISSANCE SCHOLAR / CITY PHYSICIAN (Wide Felt Hat!)
  // =========================================================================
  _drawPhysician(frame) {
    const INK = '#0d090c';
    const COAT_DARK = '#1b2926';
    const COAT_MID = '#2e4741';
    const COAT_HI = '#4d7368';
    const FUR = '#5c4738';
    const HAT = '#1c181d';
    const HAT_HI = '#423b45';
    const GOLD = '#d9a441';
    const SKIN = '#d9b59a';
    const SCROLL = '#ebd8b2';

    const cx = 48;
    const breath = frame % 6 < 3 ? 0 : 1;
    const gest = this.state.pose === 'debate' ? Math.round(Math.sin(frame * 1.1) * 5) : 0;

    // Long Heavy Scholar Coat & Boots
    this.px(cx - 10, 114, 7, 24, INK);
    this.px(cx + 3, 114, 7, 24, INK);
    for (let y = 60 + breath; y <= 122; y += 2) {
      const p = (y - 60) / 62;
      const hw = Math.round(12 + p * 7);
      this.px(cx - hw - 2, y, hw * 2 + 4, 3, INK);
      this.px(cx - hw, y, hw * 2, 2, COAT_DARK);
      this.px(cx - hw + 5, y, hw * 1.2, 2, COAT_MID);
      this.px(cx + 3, y, Math.max(2, hw * 0.4), 2, COAT_HI);
    }
    // Fur collar & brass coat buttons
    this.px(cx - 13, 58 + breath, 26, 9, INK);
    this.px(cx - 11, 60 + breath, 22, 5, FUR);
    for (let by = 70; by <= 106; by += 9) this.px(cx, by + breath, 2, 2, GOLD);

    // Head + Wide-Brimmed Renaissance Scholar Hat (Distinct silhouette!)
    const hy = 40 + breath;
    this.px(cx - 8, hy + 4, 16, 16, INK);
    this.px(cx - 6, hy + 6, 12, 12, SKIN);
    // Pointed scholarly beard
    this.px(cx - 5, hy + 15, 10, 6, '#362c28');
    // Gleaming brass spectacles!
    this.px(cx - 5, hy + 9, 4, 3, GOLD);
    this.px(cx + 1, hy + 9, 4, 3, GOLD);
    this.px(cx - 4, hy + 10, 2, 1, '#fff3cc');
    this.px(cx + 2, hy + 10, 2, 1, '#fff3cc');

    // Wide flat-brimmed Renaissance felt hat
    this.px(cx - 18, hy + 1, 36, 5, INK);
    this.px(cx - 16, hy + 2, 32, 3, HAT);
    this.px(cx - 11, hy - 9, 22, 11, INK);
    this.px(cx - 9, hy - 7, 18, 9, HAT);
    this.px(cx - 5, hy - 6, 10, 4, HAT_HI);
    this.px(cx - 9, hy, 18, 2, GOLD); // gold hatband

    // Left arm gesturing + Right arm holding Parchment Decree Scroll!
    this.linePx(cx - 11, 68 + breath, cx - 23, 62 + gest, INK, 5);
    this.linePx(cx - 11, 68 + breath, cx - 22, 62 + gest, COAT_MID, 3);
    this.px(cx - 25, 60 + gest, 4, 4, SKIN);

    this.linePx(cx + 11, 68 + breath, cx + 22, 74 - gest, INK, 5);
    this.linePx(cx + 11, 68 + breath, cx + 21, 74 - gest, COAT_HI, 3);
    // Unrolled white parchment scroll
    this.px(cx + 19, 64 - gest, 14, 18, INK);
    this.px(cx + 21, 66 - gest, 10, 14, SCROLL);
    this.px(cx + 22, 69 - gest, 7, 1, '#4a3525');
    this.px(cx + 22, 73 - gest, 7, 1, '#4a3525');
    this.px(cx + 22, 77 - gest, 5, 1, '#9c1e22');
  }

  // =========================================================================
  // 3. CROWD NPC: MEDIEVAL VILLAGERS (Watching in Shock OR Hypnotized Dancing!)
  // =========================================================================
  _drawVillager(frame) {
    const INK = '#0e090c';
    const { main, dark, hi, trim } = this.palette;
    const SKIN = '#cfa98f';
    const dancing = this.state.pose === 'dance';
    const watching = this.state.pose === 'watch';

    const sway = dancing ? Math.round(Math.sin(frame * 0.95) * 6) : 0;
    const hop = dancing ? Math.abs(Math.round(Math.cos(frame * 0.95) * 5)) : (frame % 8 < 4 ? 0 : 1);
    const cx = 48 + sway;
    const hy = 46 - hop;

    // Legs / Boots
    const st = dancing ? (frame % 4 < 2 ? -4 : 4) : 0;
    this.px(cx - 9 + st, 106 - hop, 7, 32, INK);
    this.px(cx - 7 + st, 108 - hop, 3, 26, dark);
    this.px(cx + 2 - st, 106 - hop, 7, 32, INK);
    this.px(cx + 4 - st, 108 - hop, 3, 26, main);

    // Medieval Tunic / Cloak Body
    for (let y = hy + 18; y <= 114 - hop; y += 2) {
      const p = (y - (hy + 18)) / 50;
      const hw = Math.round(10 + p * 7);
      this.px(cx - hw - 2, y, hw * 2 + 4, 3, INK);
      this.px(cx - hw, y, hw * 2, 2, dark);
      this.px(cx - hw + 4, y, hw * 1.15, 2, main);
      this.px(cx + 2, y, Math.max(2, hw * 0.38), 2, hi);
    }
    this.px(cx - 10, hy + 42, 20, 3, trim); // leather belt

    // Head + Hood or Medieval Cap
    this.px(cx - 9, hy, 18, 19, INK);
    this.px(cx - 7, hy + 2, 14, 15, main);
    this.px(cx - 5, hy + 6, 10, 10, SKIN);
    this.px(cx - 3, hy + 9, 2, 2, INK);
    this.px(cx + 2, hy + 9, 2, 2, INK);
    if (this.variant % 2 === 0) {
      // Pointed peasant hood fold
      this.px(cx - 10, hy - 3, 18, 8, INK);
      this.px(cx - 8, hy - 1, 14, 5, hi);
    } else {
      // Flat wool cap
      this.px(cx - 12, hy - 2, 24, 6, INK);
      this.px(cx - 10, hy - 1, 20, 4, trim);
    }

    // Arms: Frantic dancing OR shocked pointing/whispering!
    if (dancing) {
      const a = Math.round(Math.sin(frame * 1.0) * 14);
      this.linePx(cx - 10, hy + 24, cx - 22, hy + 12 + a, INK, 5);
      this.linePx(cx - 10, hy + 24, cx - 21, hy + 12 + a, main, 3);
      this.linePx(cx + 10, hy + 24, cx + 22, hy + 12 - a, INK, 5);
      this.linePx(cx + 10, hy + 24, cx + 21, hy + 12 - a, hi, 3);
    } else if (watching) {
      const pt = frame % 6 < 3 ? 0 : -2;
      this.linePx(cx - 10, hy + 24, cx - 16, hy + 44, INK, 5);
      this.linePx(cx + 10, hy + 24, cx + 24, hy + 18 + pt, INK, 5);
      this.linePx(cx + 10, hy + 24, cx + 23, hy + 18 + pt, hi, 3);
      this.px(cx + 23, hy + 17 + pt, 4, 3, SKIN);
    } else {
      this.linePx(cx - 10, hy + 24, cx - 15, hy + 46, INK, 5);
      this.linePx(cx + 10, hy + 24, cx + 15, hy + 46, INK, 5);
    }
  }

  // =========================================================================
  // 4. HIRED CITY MUSICIAN (Flute / Tavern Drum on the 1518 Dance Stage!)
  // =========================================================================
  _drawMusician(frame) {
    const INK = '#0e090c';
    const TUNIC_DARK = '#4d141c';
    const TUNIC_MID = '#8f2430';
    const GOLD = '#deb04b';
    const SKIN = '#d9b59a';
    const bob = frame % 4 < 2 ? 0 : 2;
    const cx = 48;
    const hy = 46 + bob;

    // Legs & Doublet
    this.px(cx - 8, 104, 6, 34, INK);
    this.px(cx + 2, 104, 6, 34, INK);
    this.px(cx - 12, hy + 18, 24, 42, INK);
    this.px(cx - 10, hy + 20, 20, 38, TUNIC_DARK);
    this.px(cx - 6, hy + 21, 14, 35, TUNIC_MID);
    this.px(cx - 10, hy + 42, 20, 4, GOLD);

    // Feathered Minstrel Beret & Face
    this.px(cx - 8, hy + 2, 16, 16, INK);
    this.px(cx - 6, hy + 4, 12, 12, SKIN);
    this.px(cx - 12, hy - 4, 24, 8, INK);
    this.px(cx - 10, hy - 2, 20, 5, TUNIC_MID);
    // Jaunty tall white/gold feather plume!
    this.linePx(cx + 6, hy - 3, cx + 18, hy - 18, GOLD, 3);
    this.linePx(cx + 7, hy - 3, cx + 17, hy - 17, '#fff2cc', 1);

    if (this.instrument === 'drum') {
      // Strapped Medieval Wooden Drum + Animated Drumsticks!
      this.px(cx - 14, hy + 34, 28, 20, INK);
      this.px(cx - 12, hy + 36, 24, 16, '#87572d');
      this.px(cx - 12, hy + 36, 24, 4, '#e6d4b3');
      const hit = frame % 2 === 0 ? -5 : 3;
      this.linePx(cx - 11, hy + 26, cx - 4, hy + 35 + hit, INK, 4);
      this.linePx(cx + 11, hy + 26, cx + 5, hy + 35 - hit, INK, 4);
    } else {
      // Playing Wooden Medieval Pipe / Flute!
      this.linePx(cx - 10, hy + 24, cx + 6, hy + 16, INK, 5);
      this.linePx(cx + 10, hy + 24, cx + 14, hy + 18, INK, 5);
      this.linePx(cx + 2, hy + 13, cx + 28, hy + 22, '#c99753', 3);
    }
  }

  // =========================================================================
  // 5. 16TH-CENTURY CITY WATCHMAN / GUARD (Steel Kettle-Hat + Halberd/Torch)
  // =========================================================================
  _drawGuard(frame) {
    const INK = '#0d0a0d';
    const STEEL_DARK = '#343842';
    const STEEL_MID = '#666e7d';
    const STEEL_HI = '#b5becf';
    const TABARD = '#781d22';
    const SKIN = '#cca88e';
    const cx = 48;
    const breath = frame % 8 < 4 ? 0 : 1;
    const hy = 42 + breath;

    // Armored Legs & Tabard
    this.px(cx - 9, 102, 7, 36, INK);
    this.px(cx - 7, 104, 3, 30, STEEL_MID);
    this.px(cx + 2, 102, 7, 36, INK);
    this.px(cx + 4, 104, 3, 30, STEEL_HI);

    this.px(cx - 13, hy + 20, 26, 44, INK);
    this.px(cx - 11, hy + 22, 22, 40, TABARD);
    // Steel Cuirass Breastplate
    this.px(cx - 10, hy + 22, 20, 22, STEEL_DARK);
    this.px(cx - 7, hy + 24, 14, 18, STEEL_MID);
    this.px(cx - 1, hy + 25, 6, 14, STEEL_HI);

    // Face + Historic Wide-Brimmed Steel Kettle-Hat Helmet!
    this.px(cx - 7, hy + 4, 14, 14, INK);
    this.px(cx - 5, hy + 6, 10, 10, SKIN);
    this.px(cx - 3, hy + 9, 2, 2, INK);
    this.px(cx + 2, hy + 9, 2, 2, INK);
    // Kettle hat dome & wide steel brim
    this.px(cx - 16, hy + 1, 32, 5, INK);
    this.px(cx - 14, hy + 2, 28, 3, STEEL_HI);
    this.px(cx - 10, hy - 8, 20, 10, INK);
    this.px(cx - 8, hy - 6, 16, 8, STEEL_MID);
    this.px(cx - 2, hy - 5, 6, 6, STEEL_HI);

    // Tall Polearm Halberd OR Blazing Watchman Torch!
    const px = cx + 19;
    this.linePx(cx + 11, hy + 28, px, hy + 34, INK, 5);
    this.linePx(cx + 11, hy + 28, px - 1, hy + 34, STEEL_MID, 3);
    if (this.weapon === 'torch') {
      this.px(px - 1, hy + 18, 4, 36, '#472c18');
      const fl = frame % 2 === 0 ? 0 : 2;
      this.px(px - 4, hy + 4 - fl, 10, 14 + fl, '#d93d1a');
      this.px(px - 2, hy + 7 - fl, 6, 9 + fl, '#ffbe3b');
      this.px(px, hy + 10, 2, 5, '#ffffff');
    } else {
      // Tall steel halberd pole & axe blade
      this.px(px - 1, 12, 3, 124, '#3d2817');
      this.px(px - 2, 4, 5, 16, STEEL_HI);
      this.px(px - 10, 14, 10, 12, INK);
      this.px(px - 8, 16, 7, 8, STEEL_HI);
    }
  }

  // =========================================================================
  // 6. BEARDED CITY COUNCIL ELDER (Velvet Cap & Fur-Trimmed Robe)
  // =========================================================================
  _drawElder(frame) {
    const INK = '#0d090c';
    const ROBE_DARK = '#36141a';
    const ROBE_MID = '#63212c';
    const FUR = '#9e8d7a';
    const BEARD = '#c7c0b8';
    const SKIN = '#d4b096';
    const cx = 48;
    const nod = frame % 6 < 3 ? 0 : 1;
    const hy = 42 + nod;

    for (let y = hy + 18; y <= 134; y += 2) {
      const p = (y - (hy + 18)) / 74;
      const hw = Math.round(13 + p * 8);
      this.px(cx - hw - 2, y, hw * 2 + 4, 3, INK);
      this.px(cx - hw, y, hw * 2, 2, ROBE_DARK);
      this.px(cx - hw + 5, y, hw * 1.15, 2, ROBE_MID);
    }
    this.px(cx - 14, hy + 18, 28, 10, INK);
    this.px(cx - 12, hy + 20, 24, 6, FUR);

    this.px(cx - 8, hy + 2, 16, 16, INK);
    this.px(cx - 6, hy + 4, 12, 12, SKIN);
    this.px(cx - 7, hy + 13, 14, 12, BEARD); // stately long beard
    // Velvet Renaissance bonnet
    this.px(cx - 12, hy - 4, 24, 9, INK);
    this.px(cx - 10, hy - 2, 20, 5, '#421622');
    this.px(cx - 10, hy + 2, 20, 2, '#d4a13b');

    // Gesturing debating hand
    const g = Math.round(Math.sin(frame * 1.1) * 4);
    this.linePx(cx + 12, hy + 28, cx + 24, hy + 22 + g, INK, 5);
    this.linePx(cx + 12, hy + 28, cx + 23, hy + 22 + g, ROBE_MID, 3);
  }
}
