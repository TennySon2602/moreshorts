import * as THREE from 'three';
import {
  createHalfTimberFacade,
  createCobblestone,
  createTimberPlanks,
  createRoofShingles,
  createBookshelfTexture,
  createGuildBanner,
  createStormSky,
  createDocuBoardTexture,
  createSoftBeamTexture,
  createEmberSprite,
} from './textures_1518.js';
import { BaroquePixelActor } from './baroque_cast.js';

function addInkEdges(mesh, opacity = 0.42, color = 0x0b0709) {
  const edges = new THREE.EdgesGeometry(mesh.geometry, 28);
  mesh.add(new THREE.LineSegments(
    edges,
    new THREE.LineBasicMaterial({ color, transparent: true, opacity })
  ));
}

function makeBarrel(x, z, timberMat, parent, scale = 1) {
  const grp = new THREE.Group();
  grp.position.set(x, 0, z);
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.32 * scale, 0.28 * scale, 0.78 * scale, 12), timberMat);
  body.position.y = 0.39 * scale;
  body.castShadow = true;
  body.receiveShadow = true;
  addInkEdges(body, 0.35);
  grp.add(body);
  const hoopMat = new THREE.MeshStandardMaterial({ color: 0x1c1c22, metalness: 0.65, roughness: 0.45 });
  for (const hy of [0.22, 0.56]) {
    const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.315 * scale, 0.02 * scale, 6, 14), hoopMat);
    hoop.rotation.x = Math.PI / 2;
    hoop.position.y = hy * scale;
    grp.add(hoop);
  }
  parent.add(grp);
}

function makeCrate(x, y, z, s, timberMat, parent, rotY = 0) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(s, s, s), timberMat);
  m.position.set(x, y + s * 0.5, z);
  m.rotation.y = rotY;
  m.castShadow = true;
  m.receiveShadow = true;
  addInkEdges(m, 0.5);
  parent.add(m);
}

function makeStreetLantern(x, y, z, sideDir, parent) {
  const grp = new THREE.Group();
  grp.position.set(x, y, z);
  const iron = new THREE.MeshStandardMaterial({ color: 0x1a171c, metalness: 0.6, roughness: 0.5 });
  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.06, 0.06), iron);
  arm.position.x = sideDir * 0.42;
  grp.add(arm);
  const cage = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.34, 0.26), iron);
  cage.position.set(sideDir * 0.78, -0.22, 0);
  grp.add(cage);
  const glow = new THREE.Mesh(
    new THREE.BoxGeometry(0.18, 0.24, 0.18),
    new THREE.MeshBasicMaterial({ color: 0xffd578 })
  );
  glow.position.set(sideDir * 0.78, -0.22, 0);
  grp.add(glow);
  parent.add(grp);
}

function makeBrazier(x, y, z, parent) {
  const grp = new THREE.Group();
  grp.position.set(x, y, z);
  const iron = new THREE.MeshStandardMaterial({ color: 0x1e1a20, metalness: 0.65, roughness: 0.5 });
  const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.18, 0.85, 8), iron);
  stand.position.y = 0.42;
  grp.add(stand);
  const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.16, 0.32, 8), iron);
  bowl.position.y = 0.92;
  grp.add(bowl);
  const flame = new THREE.Mesh(
    new THREE.ConeGeometry(0.24, 0.62, 8),
    new THREE.MeshBasicMaterial({ color: 0xffae33 })
  );
  flame.position.y = 1.32;
  grp.add(flame);
  parent.add(grp);
  return flame;
}

function makeMedievalHouse(x, z, rotY, facadeTex, roofTex, bannerTex, parent, height = 5.6, width = 3.2) {
  const grp = new THREE.Group();
  grp.position.set(x, 0, z);
  grp.rotation.y = rotY;

  const wallMat = new THREE.MeshStandardMaterial({
    map: facadeTex.map,
    bumpMap: facadeTex.bumpMap,
    bumpScale: 0.045,
    roughness: 0.86,
  });
  const sideMat = new THREE.MeshStandardMaterial({ color: 0x3a2f2a, roughness: 0.9 });

  const body = new THREE.Mesh(
    new THREE.BoxGeometry(width, height, 2.8),
    [sideMat, sideMat, sideMat, sideMat, wallMat, sideMat]
  );
  body.position.y = height * 0.5;
  body.castShadow = true;
  body.receiveShadow = true;
  addInkEdges(body, 0.45);
  grp.add(body);

  // Steep Pitched Terracotta Shingle Roof!
  const roof = new THREE.Mesh(
    new THREE.ConeGeometry(width * 0.78, 2.5, 4),
    new THREE.MeshStandardMaterial({ map: roofTex, roughness: 0.88 })
  );
  roof.position.y = height + 1.25;
  roof.rotation.y = Math.PI / 4;
  addInkEdges(roof, 0.4);
  grp.add(roof);

  // Hanging Strasbourg Guild Banner on upper facade!
  if (bannerTex) {
    const banner = new THREE.Mesh(
      new THREE.PlaneGeometry(0.72, 1.55),
      new THREE.MeshStandardMaterial({ map: bannerTex, side: THREE.DoubleSide, roughness: 0.8 })
    );
    banner.position.set(width * 0.25, height * 0.62, 1.44);
    grp.add(banner);
    grp.userData.banner = banner;
  }

  parent.add(grp);
  return grp;
}

function createParticles(count, ax, ay, az, sprite, colorHex, size = 0.14) {
  const geo = new THREE.BufferGeometry();
  const pos = new Float32Array(count * 3);
  const vel = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    pos[i * 3] = (Math.random() - 0.5) * ax;
    pos[i * 3 + 1] = Math.random() * ay;
    pos[i * 3 + 2] = (Math.random() - 0.5) * az;
    vel[i * 3] = (Math.random() - 0.4) * 0.35;
    vel[i * 3 + 1] = 0.25 + Math.random() * 0.75;
    vel[i * 3 + 2] = (Math.random() - 0.5) * 0.3;
  }
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const mat = new THREE.PointsMaterial({
    size,
    map: sprite,
    color: colorHex,
    transparent: true,
    opacity: 0.88,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const pts = new THREE.Points(geo, mat);
  pts.userData = { vel, ax, ay, az };
  return pts;
}

function stepParticles(pts, dt, speed = 1, dirY = 1) {
  const pos = pts.geometry.attributes.position.array;
  const { vel, ax, ay } = pts.userData;
  for (let i = 0; i < pos.length / 3; i++) {
    pos[i * 3] += vel[i * 3] * dt * speed;
    pos[i * 3 + 1] += vel[i * 3 + 1] * dt * speed * dirY;
    if (pos[i * 3 + 1] > ay) pos[i * 3 + 1] = 0;
    if (pos[i * 3 + 1] < 0) pos[i * 3 + 1] = ay;
    if (pos[i * 3] > ax * 0.5) pos[i * 3] = -ax * 0.5;
    if (pos[i * 3] < -ax * 0.5) pos[i * 3] = ax * 0.5;
  }
  pts.geometry.attributes.position.needsUpdate = true;
}

/**
 * Helper that builds the dense 16th-century Strasbourg Half-Timbered Street Enclosure
 * (6 detailed houses, cathedral skyline, barrels, crates, wooden cart, lanterns & banners!)
 */
function buildStrasbourgStreetShell(g, assets, isNight = false) {
  const { facades, cobble, timberMat, roofTex, bannerTex, skyTex } = assets;

  // Painted Dusk / Night Sky Backdrop
  const sky = new THREE.Mesh(
    new THREE.PlaneGeometry(34, 22),
    new THREE.MeshBasicMaterial({ map: skyTex })
  );
  sky.position.set(0, 8.2, -16.5);
  g.add(sky);

  // Wet Cobblestone Town Square Ground
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(18, 24),
    new THREE.MeshStandardMaterial({
      map: cobble.map,
      bumpMap: cobble.bumpMap,
      bumpScale: 0.05,
      roughness: 0.62,
      metalness: 0.08,
    })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.z = -3.5;
  ground.receiveShadow = true;
  g.add(ground);

  // 6 Dense Half-Timbered Medieval Houses lining BOTH sides of the narrow square!
  const banners = [];
  const leftHouses = [
    [-4.1, 0.8, Math.PI / 2 - 0.08, 0, 5.4],
    [-4.3, -2.7, Math.PI / 2 + 0.04, 1, 6.1],
    [-4.0, -6.2, Math.PI / 2 - 0.05, 2, 5.7],
  ];
  const rightHouses = [
    [4.1, 0.8, -Math.PI / 2 + 0.08, 1, 5.8],
    [4.3, -2.7, -Math.PI / 2 - 0.04, 2, 5.5],
    [4.0, -6.2, -Math.PI / 2 + 0.05, 0, 6.2],
  ];

  [...leftHouses, ...rightHouses].forEach(([hx, hz, ry, fi, hh], idx) => {
    const h = makeMedievalHouse(hx, hz, ry, facades[fi], roofTex, idx % 2 === 0 ? bannerTex : null, g, hh, 3.3);
    if (h.userData.banner) banners.push(h.userData.banner);
  });

  // Distant Background City Houses & Monumental Strasbourg Cathedral Spire Silhouette!
  const silMat = new THREE.MeshStandardMaterial({ color: isNight ? 0x140d14 : 0x261d24, roughness: 0.95 });
  for (const [bx, bw, bh] of [[-3.4, 3.2, 4.8], [3.5, 3.4, 5.1], [0.1, 4.2, 3.8]]) {
    const bgHouse = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, 2.2), silMat);
    bgHouse.position.set(bx, bh * 0.5, -11.5);
    g.add(bgHouse);
  }
  // Iconic single-spire Strasbourg Cathedral rising behind the rooftops!
  const cathBase = new THREE.Mesh(new THREE.BoxGeometry(3.1, 7.2, 2.4), silMat);
  cathBase.position.set(0.5, 3.6, -13.2);
  g.add(cathBase);
  const cathSpire = new THREE.Mesh(new THREE.ConeGeometry(1.1, 6.4, 6), silMat);
  cathSpire.position.set(0.5, 10.2, -13.2);
  g.add(cathSpire);

  // Street Props & Lived-In Clutter (Barrels, Crates, Wooden Merchant Cart, Lanterns!)
  makeBarrel(-2.35, 1.35, timberMat, g, 1.0);
  makeBarrel(-2.15, 0.65, timberMat, g, 0.88);
  makeCrate(-2.45, 0, -1.8, 0.72, timberMat, g, 0.25);
  makeCrate(-2.35, 0.72, -1.75, 0.52, timberMat, g, -0.3);

  makeBarrel(2.35, -0.95, timberMat, g, 1.05);
  makeCrate(2.45, 0, 1.2, 0.68, timberMat, g, -0.2);

  // 2-Wheeled Wooden Medieval Handcart parked along right side
  const cartGrp = new THREE.Group();
  cartGrp.position.set(2.25, 0, -4.4);
  cartGrp.rotation.y = -0.35;
  const cartBed = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.45, 1.65), timberMat);
  cartBed.position.y = 0.72;
  cartBed.castShadow = true;
  addInkEdges(cartBed, 0.45);
  cartGrp.add(cartBed);
  for (const wx of [-0.62, 0.62]) {
    const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.06, 8, 16), timberMat);
    wheel.rotation.y = Math.PI / 2;
    wheel.position.set(wx, 0.45, 0);
    cartGrp.add(wheel);
  }
  g.add(cartGrp);

  // Hanging Glowing Wrought-Iron Street Lanterns
  makeStreetLantern(-2.65, 3.1, -0.5, 1, g);
  makeStreetLantern(2.65, 3.1, -2.5, -1, g);
  makeStreetLantern(-2.65, 3.1, -5.2, 1, g);

  return banners;
}

export function buildAll1518Worlds(rootScene, episodeConfig = null) {
  const worlds = {};

  // Shared richly painted 16th-century Strasbourg textures
  const facades = [
    createHalfTimberFacade({ plaster: '#a89072', plasterDark: '#756048', seed: 101 }),
    createHalfTimberFacade({ plaster: '#8c7d6e', plasterDark: '#5c4f44', windowGlow: '#ffa640', seed: 122 }),
    createHalfTimberFacade({ plaster: '#9c7f68', plasterDark: '#694e3c', windowGlow: '#ffd478', seed: 144 }),
  ];
  const cobble = createCobblestone(3, 4);
  const timber = createTimberPlanks({ rx: 2, ry: 2 });
  const timberMat = new THREE.MeshStandardMaterial({
    map: timber.map,
    bumpMap: timber.bumpMap,
    bumpScale: 0.04,
    roughness: 0.85,
  });
  const roofTex = createRoofShingles(2, 2);
  const bannerTex = createGuildBanner();
  const duskSky = createStormSky('dusk');
  const nightSky = createStormSky('night');
  const bookshelfTex = createBookshelfTexture();
  const docuBoardTex = createDocuBoardTexture(episodeConfig?.board || {});
  const beamTex = createSoftBeamTexture();
  const emberSprite = createEmberSprite();

  // =========================================================================
  // WORLD 1: STRASBOURG TOWN SQUARE (Dense Crowd + Frau Troffea + Contagion!)
  // =========================================================================
  {
    const g = new THREE.Group();
    g.visible = false;
    rootScene.add(g);

    g.add(new THREE.HemisphereLight(0xd4a47e, 0x221b26, 0.72));

    const sunKey = new THREE.DirectionalLight(0xffcb8c, 2.35);
    sunKey.position.set(4.5, 7.5, 5.5);
    sunKey.castShadow = true;
    sunKey.shadow.mapSize.set(2048, 2048);
    sunKey.shadow.camera.left = -7;
    sunKey.shadow.camera.right = 7;
    sunKey.shadow.camera.top = 8;
    sunKey.shadow.camera.bottom = -4;
    sunKey.shadow.bias = -0.0005;
    sunKey.shadow.normalBias = 0.025;
    g.add(sunKey);

    const lanternFill = new THREE.PointLight(0xffa742, 3.8, 12);
    lanternFill.position.set(-1.6, 2.7, -0.5);
    g.add(lanternFill);

    const rightStreetWarm = new THREE.PointLight(0xffb463, 4.2, 14);
    rightStreetWarm.position.set(1.8, 2.9, -2.2);
    g.add(rightStreetWarm);

    const banners = buildStrasbourgStreetShell(g, {
      facades, cobble, timberMat, roofTex, bannerTex, skyTex: duskSky,
    }, false);

    // Original Protagonist: Frau Troffea dancing in center square!
    const troffea = new BaroquePixelActor({ role: 'troffea', height: 2.15, pose: 'dance' });
    troffea.group.position.set(0.0, 0, -0.2);
    g.add(troffea.group);

    // 6 Shocked Townsfolk NPCs (Quần chúng!) lining the street watching & pointing!
    const spectators = [
      { x: -1.65, z: -0.9, v: 0, f: 1 },
      { x: -1.95, z: -2.4, v: 1, f: 1 },
      { x: -1.35, z: -4.2, v: 2, f: 1 },
      { x: 1.65, z: -0.7, v: 3, f: -1 },
      { x: 1.95, z: -2.6, v: 4, f: -1 },
      { x: 1.45, z: -4.6, v: 0, f: -1 },
    ].map((cfg, idx) => {
      const npc = new BaroquePixelActor({
        role: 'villager',
        variant: cfg.v,
        pose: 'watch',
        facing: cfg.f,
        height: 1.98 + (idx % 3) * 0.07,
        phaseOffset: idx * 0.37,
      });
      npc.group.position.set(cfg.x, 0, cfg.z);
      g.add(npc.group);
      return npc;
    });

    // 2 Armored City Watchmen (Guards with Halberds!)
    const guardL = new BaroquePixelActor({ role: 'guard', weapon: 'halberd', height: 2.18, facing: 1 });
    guardL.group.position.set(-2.1, 0, -3.5);
    g.add(guardL.group);
    const guardR = new BaroquePixelActor({ role: 'guard', weapon: 'torch', height: 2.18, facing: -1 });
    guardR.group.position.set(2.15, 0, -1.7);
    g.add(guardR.group);

    // 5 Spreading Contagion Dancers (join Frau Troffea in Shot 2!)
    const spreadDancers = [
      { x: -0.95, z: -1.3, v: 2 },
      { x: 0.92, z: -1.45, v: 0 },
      { x: -0.55, z: -2.85, v: 3 },
      { x: 0.72, z: -3.05, v: 1 },
      { x: 0.05, z: -3.9, v: 4 },
    ].map((cfg, idx) => {
      const d = new BaroquePixelActor({
        role: 'villager',
        variant: cfg.v,
        pose: 'dance',
        height: 2.04,
        phaseOffset: idx * 0.55,
      });
      d.group.position.set(cfg.x, 0, cfg.z);
      d.group.visible = false;
      g.add(d.group);
      return d;
    });

    const dust = createParticles(90, 9, 6, 10, emberSprite, 0xffd7a3, 0.11);
    g.add(dust);

    worlds.square_day = {
      group: g,
      bg: new THREE.Color(0x16141f),
      fog: new THREE.FogExp2(0x241d26, 0.042),
      actors: { troffea, spectators, spreadDancers, guardL, guardR },
      update(t, dt, camera, opts = {}) {
        troffea.group.visible = !opts.emptySquare;
        troffea.update(t, camera);
        spectators.forEach((n) => {
          n.group.visible = !opts.emptySquare;
          n.update(t, camera);
        });
        guardL.update(t, camera);
        guardR.group.visible = !opts.emptySquare;
        guardR.update(t, camera);

        spreadDancers.forEach((d, idx) => {
          d.group.visible = !!opts.spread && !opts.emptySquare;
          if (d.group.visible) {
            d.group.position.x += Math.sin(t * 2.5 + idx) * 0.002;
            d.update(t, camera);
          }
        });

        banners.forEach((b, i) => { b.rotation.y = Math.sin(t * 2.4 + i) * 0.12; });
        stepParticles(dust, dt, 0.65, opts.emptySquare ? -1 : 1);
      },
    };
  }

  // =========================================================================
  // WORLD 2: RENAISSANCE COUNCIL & PHYSICIAN CHAMBER (Packed Library & Table!)
  // =========================================================================
  {
    const g = new THREE.Group();
    g.visible = false;
    rootScene.add(g);

    g.add(new THREE.HemisphereLight(0xd9a870, 0x1c120f, 0.65));
    const winKey = new THREE.DirectionalLight(0xffd496, 2.2);
    winKey.position.set(4.0, 5.5, 3.8);
    winKey.castShadow = true;
    winKey.shadow.mapSize.set(2048, 2048);
    winKey.shadow.bias = -0.0005;
    winKey.shadow.normalBias = 0.025;
    g.add(winKey);

    const candleLight = new THREE.PointLight(0xffa438, 4.6, 10);
    candleLight.position.set(0, 1.85, 0.2);
    g.add(candleLight);

    // Timber Floor & Dark Wood Walls
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(10, 10), timberMat);
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    g.add(floor);

    const backWall = new THREE.Mesh(
      new THREE.PlaneGeometry(10, 5.8),
      new THREE.MeshStandardMaterial({ color: 0x261712, roughness: 0.9 })
    );
    backWall.position.set(0, 2.9, -2.6);
    backWall.receiveShadow = true;
    g.add(backWall);

    // Packed Floor-to-Ceiling Painted Medieval Bookshelves along back & sides!
    const shelfMat = new THREE.MeshStandardMaterial({ map: bookshelfTex, roughness: 0.82 });
    for (const sx of [-2.4, 2.4]) {
      const shelf = new THREE.Mesh(new THREE.BoxGeometry(2.2, 4.4, 0.55), shelfMat);
      shelf.position.set(sx, 2.2, -2.3);
      shelf.castShadow = true;
      shelf.receiveShadow = true;
      addInkEdges(shelf, 0.45);
      g.add(shelf);
    }

    // Center Arched Stained Amber Council Window (Rich dark-leaded glass, no white blowout!)
    const winGlow = new THREE.Mesh(
      new THREE.PlaneGeometry(1.65, 2.45),
      new THREE.MeshStandardMaterial({
        color: 0xa6692e,
        emissive: 0x703b12,
        emissiveIntensity: 0.75,
        roughness: 0.5,
      })
    );
    winGlow.position.set(0, 3.05, -2.52);
    g.add(winGlow);
    // Dark leaded window crossbars
    const barMat = new THREE.MeshBasicMaterial({ color: 0x170e0a });
    const vBar = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.45, 0.04), barMat);
    vBar.position.set(0, 3.05, -2.49);
    g.add(vBar);
    const hBar = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.08, 0.04), barMat);
    hBar.position.set(0, 3.05, -2.49);
    g.add(hBar);

    const ray = new THREE.Mesh(
      new THREE.PlaneGeometry(1.7, 5.8),
      new THREE.MeshBasicMaterial({
        map: beamTex,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
        opacity: 0.34,
      })
    );
    ray.position.set(0, 2.0, -0.7);
    ray.rotation.x = 0.5;
    g.add(ray);

    // Heavy Carved Oak Council Table + Rich Tabletop Props (Compact for 9:16!)
    const table = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.16, 1.35), timberMat);
    table.position.set(0, 0.96, 0.25);
    table.castShadow = true;
    table.receiveShadow = true;
    addInkEdges(table, 0.5);
    g.add(table);
    const runner = new THREE.Mesh(
      new THREE.BoxGeometry(1.05, 0.02, 1.4),
      new THREE.MeshStandardMaterial({ map: bannerTex, roughness: 0.8 })
    );
    runner.position.set(0, 1.05, 0.25);
    g.add(runner);

    // Glowing Candles, Parchment Scroll & Apothecary Potion Flasks framed inside 9:16!
    const waxMat = new THREE.MeshStandardMaterial({ color: 0xebdec2, roughness: 0.8 });
    const flameMat = new THREE.MeshBasicMaterial({ color: 0xffd56e });
    const flames = [];
    for (const cx of [-0.72, 0.72]) {
      const cand = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.28, 8), waxMat);
      cand.position.set(cx, 1.18, 0.35);
      g.add(cand);
      const fl = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.14, 8), flameMat);
      fl.position.set(cx, 1.38, 0.35);
      g.add(fl);
      flames.push(fl);
    }
    const scroll = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.48, 10), waxMat);
    scroll.rotation.z = Math.PI / 2;
    scroll.position.set(0.08, 1.11, 0.45);
    g.add(scroll);
    for (const [bx, col] of [[-0.42, 0x34a86e], [-0.24, 0xc22b38]]) {
      const bottle = new THREE.Mesh(
        new THREE.SphereGeometry(0.085, 10, 10),
        new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.35, roughness: 0.2 })
      );
      bottle.position.set(bx, 1.13, 0.48);
      g.add(bottle);
    }

    // Original Hero 2 (City Physician) + 2 Debating City Elders framed cleanly together!
    const physician = new BaroquePixelActor({ role: 'physician', height: 2.22, pose: 'debate' });
    physician.group.position.set(0.0, 0, -0.78);
    g.add(physician.group);

    const elderL = new BaroquePixelActor({ role: 'elder', height: 2.1, facing: 1, phaseOffset: 0.4 });
    elderL.group.position.set(-0.92, 0, -0.58);
    g.add(elderL.group);

    const elderR = new BaroquePixelActor({ role: 'elder', height: 2.1, facing: -1, phaseOffset: 1.1 });
    elderR.group.position.set(0.92, 0, -0.58);
    g.add(elderR.group);

    worlds.council = {
      group: g,
      bg: new THREE.Color(0x140b09),
      fog: new THREE.FogExp2(0x1c100d, 0.045),
      actors: { physician, elderL, elderR },
      update(t, dt, camera) {
        physician.update(t, camera);
        elderL.update(t, camera);
        elderR.update(t, camera);
        candleLight.intensity = 4.2 + Math.sin(t * 16) * 0.65;
        flames.forEach((f, i) => f.scale.set(1, 0.88 + Math.sin(t * 20 + i) * 0.2, 1));
      },
    };
  }

  // =========================================================================
  // WORLD 3: BLAZING TORCHLIT DANCE STAGE AT NIGHT (14 Characters + Fire!)
  // =========================================================================
  {
    const g = new THREE.Group();
    g.visible = false;
    rootScene.add(g);

    g.add(new THREE.HemisphereLight(0x82555a, 0x1a0b0b, 0.58));

    const stageFireMain = new THREE.PointLight(0xff6b21, 9.5, 18);
    stageFireMain.position.set(0, 3.2, 0.5);
    g.add(stageFireMain);

    const stageKey = new THREE.DirectionalLight(0xffa95c, 2.0);
    stageKey.position.set(3.5, 6.2, 5.2);
    stageKey.castShadow = true;
    stageKey.shadow.mapSize.set(2048, 2048);
    stageKey.shadow.bias = -0.0005;
    stageKey.shadow.normalBias = 0.025;
    g.add(stageKey);

    const banners = buildStrasbourgStreetShell(g, {
      facades, cobble, timberMat, roofTex, bannerTex, skyTex: nightSky,
    }, true);

    // MASSIVE RAISED PAINTED WOODEN DANCE STAGE IN CENTER OF HORSE MARKET!
    const stageDeck = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.65, 3.8), timberMat);
    stageDeck.position.set(0, 0.325, -1.6);
    stageDeck.castShadow = true;
    stageDeck.receiveShadow = true;
    addInkEdges(stageDeck, 0.52);
    g.add(stageDeck);

    // Stage corner timber posts + hanging festive crimson banners overhead
    for (const [px, pz] of [[-2.45, -3.35], [2.45, -3.35], [-2.45, 0.15], [2.45, 0.15]]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.18, 3.2, 0.18), timberMat);
      post.position.set(px, 2.2, pz);
      addInkEdges(post, 0.45);
      g.add(post);
    }
    const crossBar = new THREE.Mesh(new THREE.BoxGeometry(5.3, 0.16, 0.16), timberMat);
    crossBar.position.set(0, 3.7, -3.35);
    g.add(crossBar);

    // 4 Blazing Iron Fire Braziers framed brightly on stage corners!
    const bFlames = [
      makeBrazier(-1.55, 0.65, 0.05, g),
      makeBrazier(1.55, 0.65, 0.05, g),
      makeBrazier(-1.85, 0.65, -3.15, g),
      makeBrazier(1.85, 0.65, -3.15, g),
    ];

    const frontTorchGlow = new THREE.PointLight(0xff8933, 6.5, 14);
    frontTorchGlow.position.set(0, 2.2, 1.2);
    g.add(frontTorchGlow);

    // 2 Hired Town Musicians (Flute & Drum!) visible behind Troffea on stage!
    const piper = new BaroquePixelActor({ role: 'musician', instrument: 'flute', pose: 'play', height: 2.08 });
    piper.group.position.set(-0.85, 0.65, -2.65);
    g.add(piper.group);

    const drummer = new BaroquePixelActor({ role: 'musician', instrument: 'drum', pose: 'play', height: 2.08, phaseOffset: 0.4 });
    drummer.group.position.set(0.85, 0.65, -2.65);
    g.add(drummer.group);

    // Frau Troffea + 9 Frantic Dancing Townspeople Packing the Stage!
    const troffea = new BaroquePixelActor({ role: 'troffea', pose: 'dance', height: 2.12 });
    troffea.group.position.set(0.0, 0.65, -1.05);
    g.add(troffea.group);

    const crowdConfigs = [
      { x: -1.15, y: 0.65, z: -1.35, v: 0 },
      { x: 1.15, y: 0.65, z: -1.25, v: 1 },
      { x: -0.58, y: 0.65, z: -2.0, v: 2 },
      { x: 0.62, y: 0.65, z: -2.0, v: 3 },
      { x: -1.68, y: 0.65, z: -2.2, v: 4 },
      { x: 1.65, y: 0.65, z: -2.15, v: 0 },
      { x: -0.95, y: 0, z: 0.45, v: 2 },
      { x: 0.95, y: 0, z: 0.45, v: 3 },
      { x: 0.05, y: 0, z: 0.65, v: 1 },
    ];
    const dancers = crowdConfigs.map((cfg, idx) => {
      const d = new BaroquePixelActor({
        role: 'villager',
        variant: cfg.v,
        pose: 'dance',
        height: 1.98 + (idx % 3) * 0.06,
        phaseOffset: idx * 0.41,
      });
      d.group.position.set(cfg.x, cfg.y, cfg.z);
      g.add(d.group);
      return d;
    });

    // 2 Watchmen with Blazing Torches on the outer flanks
    const guardL = new BaroquePixelActor({ role: 'guard', weapon: 'torch', height: 2.15, facing: 1 });
    guardL.group.position.set(-2.65, 0, -0.35);
    g.add(guardL.group);
    const guardR = new BaroquePixelActor({ role: 'guard', weapon: 'torch', height: 2.15, facing: -1 });
    guardR.group.position.set(2.65, 0, -0.35);
    g.add(guardR.group);

    // 190 Swirling Glowing Embers Rising Over the Night Square!
    const fireEmbers = createParticles(190, 9, 7.5, 9, emberSprite, 0xff8229, 0.19);
    g.add(fireEmbers);

    worlds.stage_night = {
      group: g,
      bg: new THREE.Color(0x0c070d),
      fog: new THREE.FogExp2(0x1f0c0d, 0.046),
      actors: { troffea, piper, drummer, dancers, guardL, guardR },
      update(t, dt, camera, opts = {}) {
        const frantic = opts.frantic ? 1.45 : 1.0;
        const tAnim = t * frantic;
        troffea.update(tAnim, camera);
        piper.update(tAnim, camera);
        drummer.update(tAnim, camera);
        dancers.forEach((d) => d.update(tAnim, camera));
        guardL.update(t, camera);
        guardR.update(t, camera);

        stageFireMain.intensity = (opts.frantic ? 12.0 : 8.5) + Math.sin(t * 20) * 2.2;
        bFlames.forEach((fl, i) => fl.scale.set(1, 0.85 + Math.sin(t * 22 + i) * 0.25, 1));
        banners.forEach((b, i) => { b.rotation.y = Math.sin(t * 3.2 + i) * 0.16; });
        stepParticles(fireEmbers, dt, opts.frantic ? 2.4 : 1.15, 1);
      },
    };
  }

  // =========================================================================
  // WORLD 4: HISTORICAL DOCUMENTARY EVIDENCE DESK (Ergot Bread vs Hysteria!)
  // =========================================================================
  {
    const g = new THREE.Group();
    g.visible = false;
    rootScene.add(g);

    g.add(new THREE.HemisphereLight(0xffcf8a, 0x1b1218, 0.65));
    const lampLight = new THREE.PointLight(0xffb454, 5.2, 10);
    lampLight.position.set(-1.2, 2.3, 1.2);
    g.add(lampLight);

    const key = new THREE.DirectionalLight(0xffe1ad, 1.85);
    key.position.set(2.5, 4.5, 3.8);
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    g.add(key);

    // Heavy Timber Historian Desk Surface
    const desk = new THREE.Mesh(new THREE.BoxGeometry(8, 0.3, 5), timberMat);
    desk.position.set(0, -0.15, 0);
    desk.receiveShadow = true;
    g.add(desk);

    // Backlit Portrait Archival Documentary Board ("HỒ SƠ LỊCH SỬ · STRASBOURG 1518")
    const boardFrame = new THREE.Mesh(new THREE.BoxGeometry(2.38, 2.74, 0.14), timberMat);
    boardFrame.position.set(0, 1.72, -1.25);
    addInkEdges(boardFrame, 0.5);
    g.add(boardFrame);

    const boardFace = new THREE.Mesh(
      new THREE.PlaneGeometry(2.18, 2.54),
      new THREE.MeshStandardMaterial({ map: docuBoardTex, roughness: 0.78 })
    );
    boardFace.position.set(0, 1.72, -1.16);
    g.add(boardFace);

    // Hero 3D Prop 1: Dark Crusty Medieval Rye Bread Loaf (Left Desk)
    const breadMat = new THREE.MeshStandardMaterial({ color: 0x6b4122, roughness: 0.92 });
    const loaf = new THREE.Mesh(new THREE.SphereGeometry(0.42, 18, 12), breadMat);
    loaf.scale.set(1.3, 0.62, 0.88);
    loaf.position.set(-0.62, 0.24, 0.42);
    loaf.castShadow = true;
    addInkEdges(loaf, 0.25);
    g.add(loaf);

    // Hero 3D Prop 2: Purple-Black Ergot Fungus Rye Wheat Stalks beside bread!
    const stalkMat = new THREE.MeshStandardMaterial({ color: 0xc29e52, roughness: 0.8 });
    const ergotMat = new THREE.MeshStandardMaterial({ color: 0x45124d, emissive: 0x26052e, roughness: 0.5 });
    for (let i = 0; i < 6; i++) {
      const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.018, 0.9, 6), stalkMat);
      stalk.position.set(-0.08 + i * 0.09, 0.14, 0.48 + (i % 2) * 0.14);
      stalk.rotation.z = 1.15 + (i - 2.5) * 0.08;
      stalk.rotation.y = 0.2 * i;
      g.add(stalk);
      const pod = new THREE.Mesh(new THREE.CapsuleGeometry(0.032, 0.09, 4, 8), ergotMat);
      pod.position.set(0.24 + i * 0.07, 0.25 + (i % 2) * 0.06, 0.48 + (i % 2) * 0.14);
      pod.rotation.z = 0.6;
      g.add(pod);
    }

    // Hero 3D Prop 3: Antique Brass Magnifying Glass!
    const brassMat = new THREE.MeshStandardMaterial({ color: 0xc9963b, metalness: 0.72, roughness: 0.35 });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.035, 10, 24), brassMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.set(0.28, 0.12, 0.75);
    g.add(ring);
    const lens = new THREE.Mesh(
      new THREE.CircleGeometry(0.22, 24),
      new THREE.MeshBasicMaterial({ color: 0xbce6ff, transparent: true, opacity: 0.32, side: THREE.DoubleSide })
    );
    lens.rotation.x = -Math.PI / 2;
    lens.position.set(0.28, 0.12, 0.75);
    g.add(lens);
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.035, 0.45, 8), timberMat);
    handle.rotation.z = Math.PI / 2;
    handle.rotation.y = -0.6;
    handle.position.set(0.62, 0.1, 0.94);
    g.add(handle);

    // Glowing Antique Oil Lamp on Left Front
    const lampBase = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.2, 0.24, 12), brassMat);
    lampBase.position.set(-0.98, 0.12, 0.12);
    g.add(lampBase);
    const lampFlame = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), new THREE.MeshBasicMaterial({ color: 0xffe08a }));
    lampFlame.position.set(-0.98, 0.36, 0.12);
    g.add(lampFlame);

    const dust = createParticles(70, 5, 3.5, 4, emberSprite, 0xffe2a8, 0.09);
    g.add(dust);

    worlds.archive = {
      group: g,
      bg: new THREE.Color(0x110b09),
      fog: new THREE.FogExp2(0x170e0b, 0.045),
      update(t, dt) {
        lampLight.intensity = 4.8 + Math.sin(t * 14) * 0.55;
        stepParticles(dust, dt, 0.45, 1);
      },
    };
  }

  return worlds;
}
