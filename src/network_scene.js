import * as THREE from 'three';

function makeGridTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#0e1320';
  ctx.fillRect(0, 0, 512, 512);
  ctx.strokeStyle = 'rgba(84, 112, 168, 0.14)';
  ctx.lineWidth = 2;
  for (let i = 0; i <= 512; i += 64) {
    ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, 512); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(512, i); ctx.stroke();
  }
  // Subtle micro dots at intersections
  ctx.fillStyle = 'rgba(130, 165, 225, 0.25)';
  for (let x = 0; x <= 512; x += 64) {
    for (let y = 0; y <= 512; y += 64) {
      ctx.fillRect(x - 2, y - 2, 4, 4);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(16, 16);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeArrowTexture(bgHex = '#7c5cff', fgHex = '#ffffff') {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, 256, 256);
  // Circle badge
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  ctx.beginPath(); ctx.arc(128, 128, 84, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = fgHex;
  ctx.lineWidth = 10;
  ctx.stroke();
  // Crisp directional arrow
  ctx.fillStyle = fgHex;
  ctx.beginPath();
  ctx.moveTo(76, 114); ctx.lineTo(138, 114); ctx.lineTo(138, 84);
  ctx.lineTo(192, 128); ctx.lineTo(138, 172); ctx.lineTo(138, 142);
  ctx.lineTo(76, 142); ctx.closePath();
  ctx.fill();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function makeServerFaceTexture(accent = '#4da6ff', num = '1') {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 384;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#252c3d';
  ctx.fillRect(0, 0, 256, 384);
  ctx.strokeStyle = '#121722';
  ctx.lineWidth = 10;
  ctx.strokeRect(5, 5, 246, 374);

  // Horizontal rack drive bays
  for (let i = 0; i < 4; i++) {
    const y = 32 + i * 44;
    ctx.fillStyle = '#141926';
    ctx.fillRect(26, y, 204, 26);
    ctx.fillStyle = i === 0 ? accent : '#4ef2b8';
    ctx.beginPath(); ctx.arc(46, y + 13, 6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.fillRect(68, y + 9, 140, 8);
  }
  // Crisp big hardware number (signature of 1gZGwBftJuk!)
  ctx.fillStyle = '#e8f0ff';
  ctx.font = '900 112px Inter, Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(num, 128, 322);

  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function makeCircuitPad(w, d, colorHex) {
  const grp = new THREE.Group();
  const base = new THREE.Mesh(
    new THREE.BoxGeometry(w, 0.08, d),
    new THREE.MeshStandardMaterial({ color: 0x161d2d, roughness: 0.75, metalness: 0.2 })
  );
  base.position.y = 0.04;
  base.receiveShadow = true;
  grp.add(base);

  const edges = new THREE.EdgesGeometry(new THREE.BoxGeometry(w + 0.04, 0.06, d + 0.04));
  const lineMat = new THREE.LineBasicMaterial({ color: colorHex, transparent: true, opacity: 0.9 });
  const glowBorder = new THREE.LineSegments(edges, lineMat);
  glowBorder.position.y = 0.07;
  grp.add(glowBorder);
  grp.userData.borderMat = lineMat;
  return grp;
}

function makeUserAvatar(x, z, shirtColor) {
  const grp = new THREE.Group();
  grp.position.set(x, 0.08, z);
  const body = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.2, 0.34, 14),
    new THREE.MeshStandardMaterial({ color: shirtColor, roughness: 0.55 })
  );
  body.position.y = 0.17;
  body.castShadow = true;
  grp.add(body);
  const head = new THREE.Mesh(
    new THREE.SphereGeometry(0.145, 16, 14),
    new THREE.MeshStandardMaterial({ color: 0xf4cfa8, roughness: 0.6 })
  );
  head.position.y = 0.46;
  head.castShadow = true;
  grp.add(head);
  return grp;
}

function makeTrack(p1, p2, parent) {
  const v1 = new THREE.Vector3(p1[0], 0.03, p1[2]);
  const v2 = new THREE.Vector3(p2[0], 0.03, p2[2]);
  const dir = new THREE.Vector3().subVectors(v2, v1);
  const len = dir.length();
  const mid = new THREE.Vector3().addVectors(v1, v2).multiplyScalar(0.5);

  const trackMat = new THREE.MeshStandardMaterial({ color: 0x0b0f18, roughness: 0.85, metalness: 0.1 });
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(len, 0.05, 0.42), trackMat);
  mesh.position.copy(mid);
  mesh.rotation.y = -Math.atan2(dir.z, dir.x);
  mesh.receiveShadow = true;
  parent.add(mesh);

  // Subtle glowing rails on edges of conduit
  const railMat = new THREE.MeshBasicMaterial({ color: 0x263552 });
  for (const rz of [-0.21, 0.21]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(len, 0.06, 0.035), railMat);
    rail.position.z = rz;
    mesh.add(rail);
  }
  return { from: v1, to: v2, mesh, railMat };
}

/**
 * Builds the continuous 3D Isometric Computer Networking Diorama (1-of-1 to 1gZGwBftJuk!).
 * Every concept in any 30s episode activates/fixes its dedicated 3D hardware block on the
 * SAME interconnected circuit board, culminating in a full-network zoom-out!
 */
export function buildNetworkBoard(scene) {
  const root = new THREE.Group();
  scene.add(root);

  // Crisp studio isometric lighting (soft cool key + warm fill + subtle rim)
  scene.add(new THREE.HemisphereLight(0xd9e8ff, 0x161c2e, 0.95));

  const keyLight = new THREE.DirectionalLight(0xffffff, 1.55);
  keyLight.position.set(12, 22, 14);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(2048, 2048);
  keyLight.shadow.camera.left = -16;
  keyLight.shadow.camera.right = 16;
  keyLight.shadow.camera.top = 16;
  keyLight.shadow.camera.bottom = -16;
  keyLight.shadow.bias = -0.0005;
  keyLight.shadow.normalBias = 0.025;
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0x63b3ff, 0.75);
  rimLight.position.set(-14, 10, -12);
  scene.add(rimLight);

  // Matte dark isometric blueprint floor
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(60, 60),
    new THREE.MeshStandardMaterial({ map: makeGridTexture(), roughness: 0.92, metalness: 0.05 })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  root.add(floor);

  // 8 Scenic Node Coordinates laid out cleanly in an isometric S-circuit!
  const POS = {
    users:    [-5.2, 0,  2.8],
    node1:    [-2.0, 0,  2.8], // Concept 1 (e.g., DHCP / MAC & ARP / Firewall)
    node2:    [ 1.4, 0,  2.8], // Concept 2 (e.g., DNS / Switch / Rate Limit)
    node3:    [ 1.4, 0, -0.4], // Concept 3 (e.g., Router & IP / VLAN / VPN)
    node4:    [-2.0, 0, -0.4], // Concept 4 (e.g., TCP Handshake / Router / Proxy)
    node5:    [-2.0, 0, -3.6], // Concept 5 (e.g., NAT Gateway / Port / Zero Trust)
    node6:    [ 1.4, 0, -3.6], // Concept 6 (e.g., HTTPS/TLS + Red Hacker Bot)
    server:   [ 4.6, 0, -3.6], // Origin Data Center Server Rack + DB
  };

  // Recessed fiber-optic packet tracks linking all 8 stations
  const links = [
    makeTrack(POS.users, POS.node1, root),
    makeTrack(POS.node1, POS.node2, root),
    makeTrack(POS.node2, POS.node3, root),
    makeTrack(POS.node3, POS.node4, root),
    makeTrack(POS.node4, POS.node5, root),
    makeTrack(POS.node5, POS.node6, root),
    makeTrack(POS.node6, POS.server, root),
  ];

  const nodes = {};

  // --- STATION 0: USER CLUSTER (Cute isometric crowd!) ---
  {
    const g = new THREE.Group();
    g.position.set(...POS.users);
    g.add(makeCircuitPad(2.1, 2.1, 0x7dd3fc));
    const palette = [0x60a5fa, 0xf472b6, 0x34d399, 0xfbbf24, 0xa78bfa, 0xfb7185, 0x38bdf8];
    const offsets = [
      [-0.55, -0.5], [0, -0.55], [0.55, -0.5],
      [-0.55,  0.1], [0,  0.05], [0.55,  0.1],
      [0, 0.62],
    ];
    offsets.forEach(([ox, oz], i) => g.add(makeUserAvatar(ox, oz, palette[i])));
    root.add(g);
    nodes.users = { group: g, pos: new THREE.Vector3(...POS.users), labelOffset: 1.35 };
  }

  // --- CONCEPT NODE 1: SERVER TOWER / DHCP / HARDWARE BLOCK 1 (Blue #4da6ff) ---
  {
    const g = new THREE.Group();
    g.position.set(...POS.node1);
    const pad = makeCircuitPad(1.85, 1.85, 0x4da6ff);
    g.add(pad);
    const matSide = new THREE.MeshStandardMaterial({ color: 0x2c3549, roughness: 0.55, metalness: 0.25 });
    const matTop = new THREE.MeshStandardMaterial({ color: 0x3b4863, roughness: 0.45, metalness: 0.2 });
    const matFace = new THREE.MeshStandardMaterial({ map: makeServerFaceTexture('#4da6ff', '1'), roughness: 0.5 });
    const tower = new THREE.Mesh(
      new THREE.BoxGeometry(1.12, 1.75, 1.12),
      [matFace, matSide, matTop, matSide, matFace, matSide]
    );
    tower.position.y = 0.96;
    tower.castShadow = true;
    tower.receiveShadow = true;
    g.add(tower);
    // Glowing top ring LED
    const ledMat = new THREE.MeshBasicMaterial({ color: 0x4da6ff });
    const led = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.08, 1.16), ledMat);
    led.position.y = 1.84;
    g.add(led);
    root.add(g);
    nodes.node1 = { group: g, hero: tower, pad, ledMat, baseColor: 0x4da6ff, pos: new THREE.Vector3(...POS.node1), labelOffset: 2.35 };
  }

  // --- CONCEPT NODE 2: DNS / RESOLVER GLOBE CUBE (Cyan #22d3ee) ---
  {
    const g = new THREE.Group();
    g.position.set(...POS.node2);
    const pad = makeCircuitPad(1.85, 1.85, 0x22d3ee);
    g.add(pad);
    const hero = new THREE.Group();
    const cubeMat = new THREE.MeshStandardMaterial({ color: 0x1c4b59, roughness: 0.42, metalness: 0.25 });
    const cube = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.95, 1.15), cubeMat);
    cube.position.y = 0.56;
    cube.castShadow = true;
    hero.add(cube);
    const globe = new THREE.Mesh(
      new THREE.SphereGeometry(0.42, 16, 12),
      new THREE.MeshBasicMaterial({ color: 0x5ef2ff, wireframe: true })
    );
    globe.position.y = 1.48;
    hero.add(globe);
    const ledMat = new THREE.MeshBasicMaterial({ color: 0x22d3ee });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.035, 8, 24), ledMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 1.06;
    hero.add(ring);
    g.add(hero);
    root.add(g);
    nodes.node2 = { group: g, hero, globe, pad, ledMat, baseColor: 0x22d3ee, pos: new THREE.Vector3(...POS.node2), labelOffset: 2.25 };
  }

  // --- CONCEPT NODE 3: CORE ROUTER / LOAD BALANCER ARROW PAD (Purple #a855f7) ---
  {
    const g = new THREE.Group();
    g.position.set(...POS.node3);
    const pad = makeCircuitPad(1.9, 1.9, 0xa855f7);
    g.add(pad);
    const hero = new THREE.Group();
    const sideM = new THREE.MeshStandardMaterial({ color: 0x4c2d85, roughness: 0.48, metalness: 0.2 });
    const topM = new THREE.MeshStandardMaterial({ map: makeArrowTexture('#8b5cf6', '#ffffff'), roughness: 0.38 });
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(1.35, 0.62, 1.35),
      [sideM, sideM, topM, sideM, sideM, sideM]
    );
    body.position.y = 0.4;
    body.castShadow = true;
    hero.add(body);
    // 4 subtle router antennas
    const antMat = new THREE.MeshStandardMaterial({ color: 0xd8b4fe, metalness: 0.5, roughness: 0.3 });
    for (const [ax, az] of [[-0.56, -0.56], [0.56, -0.56], [-0.56, 0.56], [0.56, 0.56]]) {
      const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 0.62, 8), antMat);
      ant.position.set(ax, 0.92, az);
      hero.add(ant);
    }
    const ledMat = new THREE.MeshBasicMaterial({ color: 0xa855f7 });
    g.add(hero);
    root.add(g);
    nodes.node3 = { group: g, hero, pad, ledMat, baseColor: 0xa855f7, pos: new THREE.Vector3(...POS.node3), labelOffset: 1.75 };
  }

  // --- CONCEPT NODE 4: TCP BUFFER / HANDSHAKE RADIATOR (Warm Amber #f59e0b) ---
  {
    const g = new THREE.Group();
    g.position.set(...POS.node4);
    const pad = makeCircuitPad(1.9, 1.9, 0xf59e0b);
    g.add(pad);
    const hero = new THREE.Group();
    const baseM = new THREE.MeshStandardMaterial({ color: 0x7c4a1d, roughness: 0.48, metalness: 0.25 });
    const slab = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.32, 1.24), baseM);
    slab.position.y = 0.24;
    slab.castShadow = true;
    hero.add(slab);
    // 4 iconic cooling/memory fins (direct homage to Cache/Memory fins in 1gZGwBftJuk!)
    const finM = new THREE.MeshStandardMaterial({ color: 0xd98a36, roughness: 0.4, metalness: 0.3 });
    for (let i = 0; i < 4; i++) {
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.85, 1.06), finM);
      fin.position.set(-0.42 + i * 0.28, 0.78, 0);
      fin.castShadow = true;
      hero.add(fin);
    }
    const ledMat = new THREE.MeshBasicMaterial({ color: 0xfbbf24 });
    const bar = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.07, 0.14), ledMat);
    bar.position.set(0, 1.24, 0.48);
    hero.add(bar);
    g.add(hero);
    root.add(g);
    nodes.node4 = { group: g, hero, pad, ledMat, baseColor: 0xf59e0b, pos: new THREE.Vector3(...POS.node4), labelOffset: 1.85 };
  }

  // --- CONCEPT NODE 5: NAT GATEWAY BRIDGE / ARCH (Emerald #34d399) ---
  {
    const g = new THREE.Group();
    g.position.set(...POS.node5);
    const pad = makeCircuitPad(1.9, 1.9, 0x34d399);
    g.add(pad);
    const hero = new THREE.Group();
    const archM = new THREE.MeshStandardMaterial({ color: 0x264d47, roughness: 0.45, metalness: 0.3 });
    for (const px of [-0.58, 0.58]) {
      const pil = new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.45, 0.56), archM);
      pil.position.set(px, 0.8, 0);
      pil.castShadow = true;
      hero.add(pil);
    }
    const topBar = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.34, 0.62), archM);
    topBar.position.y = 1.56;
    topBar.castShadow = true;
    hero.add(topBar);
    const ledMat = new THREE.MeshBasicMaterial({ color: 0x34d399 });
    const strip = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.08, 0.66), ledMat);
    strip.position.y = 1.56;
    hero.add(strip);
    g.add(hero);
    root.add(g);
    nodes.node5 = { group: g, hero, pad, ledMat, baseColor: 0x34d399, pos: new THREE.Vector3(...POS.node5), labelOffset: 2.25 };
  }

  // --- CONCEPT NODE 6: SECURITY SHIELD / TLS GATE + RED HACKER BOT! (Rose/Emerald) ---
  {
    const g = new THREE.Group();
    g.position.set(...POS.node6);
    const pad = makeCircuitPad(2.0, 2.0, 0x10b981);
    g.add(pad);

    // Shield Gate (pops in during FIXED phase!)
    const hero = new THREE.Group();
    const shieldM = new THREE.MeshStandardMaterial({
      color: 0x2dd4bf,
      emissive: 0x0d5c4e,
      emissiveIntensity: 0.65,
      roughness: 0.32,
      metalness: 0.35,
    });
    const shieldBody = new THREE.Mesh(new THREE.OctahedronGeometry(0.62, 0), shieldM);
    shieldBody.scale.set(1.15, 1.35, 0.45);
    shieldBody.position.y = 1.05;
    shieldBody.castShadow = true;
    hero.add(shieldBody);
    const ledMat = new THREE.MeshBasicMaterial({ color: 0x34d399 });
    const lockRing = new THREE.Mesh(new THREE.TorusGeometry(0.74, 0.045, 10, 28), ledMat);
    lockRing.position.y = 1.05;
    hero.add(lockRing);
    g.add(hero);

    // Menacing Coral-Red 3D Hacker / MITM Bot (direct homage to red BOT in 1gZGwBftJuk!)
    const bot = new THREE.Group();
    bot.position.set(0.0, 0.08, -1.35);
    const botMat = new THREE.MeshStandardMaterial({ color: 0xd94555, emissive: 0x520b14, roughness: 0.45 });
    const botBody = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.62, 0.56), botMat);
    botBody.position.y = 0.35;
    botBody.castShadow = true;
    bot.add(botBody);
    const botHead = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.44, 0.48), botMat);
    botHead.position.y = 0.92;
    botHead.castShadow = true;
    bot.add(botHead);
    // Glowing angry eyes
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0xfff0a6 });
    for (const ex of [-0.14, 0.14]) {
      const eye = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.08, 0.06), eyeMat);
      eye.position.set(ex, 0.95, 0.24);
      bot.add(eye);
    }
    g.add(bot);
    root.add(g);
    nodes.node6 = { group: g, hero, bot, lockRing, pad, ledMat, baseColor: 0x10b981, pos: new THREE.Vector3(...POS.node6), labelOffset: 2.3 };
  }

  // --- STATION 7: ORIGIN DATA CENTER + DATABASE CYLINDER (Mint/Slate) ---
  {
    const g = new THREE.Group();
    g.position.set(...POS.server);
    const pad = makeCircuitPad(2.2, 2.2, 0x34d399);
    g.add(pad);
    const dbMat = new THREE.MeshStandardMaterial({ color: 0x2b6e61, roughness: 0.42, metalness: 0.25 });
    for (let i = 0; i < 3; i++) {
      const tier = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.34, 24), dbMat);
      tier.position.y = 0.28 + i * 0.42;
      tier.castShadow = true;
      g.add(tier);
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(0.63, 0.025, 8, 28),
        new THREE.MeshBasicMaterial({ color: 0x5ef2c8 })
      );
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 0.43 + i * 0.42;
      g.add(ring);
    }
    root.add(g);
    nodes.server = { group: g, pad, pos: new THREE.Vector3(...POS.server), labelOffset: 2.15 };
  }

  // --- OVERLOAD / ERROR RED GLOW LIGHT (follows active broken node!) ---
  const statusLight = new THREE.PointLight(0xff4455, 0, 8);
  statusLight.position.set(0, 2.5, 0);
  root.add(statusLight);

  // --- EXPANDING NEON FLOOR PULSE RING (fires when each concept is SOLVED!) ---
  const pulseRing = new THREE.Mesh(
    new THREE.RingGeometry(0.95, 1.12, 36),
    new THREE.MeshBasicMaterial({ color: 0x5ef2c8, side: THREE.DoubleSide, transparent: true, opacity: 0 })
  );
  pulseRing.rotation.x = -Math.PI / 2;
  pulseRing.position.y = 0.12;
  root.add(pulseRing);

  // --- 112 ANIMATED 3D DATA PACKET SPHERES STREAMING ALONG THE 7 TRACKS ---
  const packetsPerLink = 16;
  const totalPackets = links.length * packetsPerLink;
  const pktGeo = new THREE.SphereGeometry(0.115, 12, 10);
  const pktMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const packetsMesh = new THREE.InstancedMesh(pktGeo, pktMat, totalPackets);
  root.add(packetsMesh);

  const dummy = new THREE.Object3D();
  const cHealthy1 = new THREE.Color(0x5ef2d6);
  const cHealthy2 = new THREE.Color(0x7dd3fc);
  const cEncrypted = new THREE.Color(0xfbbf24);
  const cBroken = new THREE.Color(0xff4757);
  const cIdle = new THREE.Color(0x28354d);

  // Smooth spring curve for 3D node drop-in pop!
  function springPop(p) {
    if (p <= 0) return 0.001;
    if (p >= 1) return 1.0;
    return 1 + Math.exp(-6.5 * p) * (-Math.cos(11 * p));
  }

  const nodeKeys = ['node1', 'node2', 'node3', 'node4', 'node5', 'node6'];

  function update(t, activeConceptIdx, isFixed, isSummary, phaseAge) {
    // Rotate globe & shield gently for living hardware feel
    if (nodes.node2.globe) nodes.node2.globe.rotation.y = t * 1.1;
    if (nodes.node6.lockRing) nodes.node6.lockRing.rotation.y = t * 1.4;

    // Update every concept node's visibility, pop-in spring & broken/fixed color state
    nodeKeys.forEach((key, idx) => {
      const nd = nodes[key];
      const unlocked = isSummary || idx < activeConceptIdx || (idx === activeConceptIdx && isFixed);
      const isActiveBroken = !isSummary && idx === activeConceptIdx && !isFixed;
      const isActiveFixed = !isSummary && idx === activeConceptIdx && isFixed;

      if (key === 'node6') {
        // Hacker bot appears menacingly during concept 6!
        nd.bot.visible = isSummary || activeConceptIdx >= 5;
        nd.bot.position.y = 0.08 + Math.sin(t * 7) * (isActiveBroken ? 0.1 : 0.03);
      }

      if (isActiveBroken) {
        // Broken state: node shakes & glows crimson red!
        nd.hero.visible = idx === 0; // node1 melts in place; later nodes pop in when fixed!
        if (nd.hero.visible) {
          nd.hero.scale.setScalar(1);
          nd.hero.position.x = Math.sin(t * 58) * 0.055;
        }
        nd.pad.userData.borderMat.color.setHex(0xff4757);
        nd.ledMat.color.setHex(0xff4757);
        statusLight.position.set(nd.pos.x, 2.2, nd.pos.z);
        statusLight.color.setHex(0xff384c);
        statusLight.intensity = 4.5 + Math.sin(t * 24) * 1.8;
      } else if (unlocked) {
        nd.hero.visible = true;
        nd.hero.position.x = 0;
        const popScale = isActiveFixed ? springPop(Math.min(1, phaseAge / 0.45)) : 1.0;
        nd.hero.scale.setScalar(Math.max(0.01, popScale));
        nd.pad.userData.borderMat.color.setHex(nd.baseColor);
        nd.ledMat.color.setHex(nd.baseColor);
        if (isActiveFixed) {
          statusLight.position.set(nd.pos.x, 2.2, nd.pos.z);
          statusLight.color.setHex(nd.baseColor);
          statusLight.intensity = 3.2 * Math.max(0.35, 1 - phaseAge * 0.4);
          // Expanding mint shock ring on fix!
          pulseRing.position.set(nd.pos.x, 0.12, nd.pos.z);
          pulseRing.material.color.setHex(nd.baseColor);
          pulseRing.scale.setScalar(0.8 + phaseAge * 1.6);
          pulseRing.material.opacity = Math.max(0, 0.85 - phaseAge * 0.9);
        }
      } else {
        nd.hero.visible = false;
        nd.pad.userData.borderMat.color.setHex(0x222c42);
      }
    });

    if (isSummary) {
      statusLight.intensity = 0;
      pulseRing.material.opacity = 0;
    }

    // Animate all 112 3D Data Packets along the 7 fiber-optic links!
    let pIndex = 0;
    links.forEach((lnk, linkIdx) => {
      const activeUpTo = isSummary ? 7 : isFixed ? activeConceptIdx + 1 : activeConceptIdx;
      const isBrokenLink = !isSummary && !isFixed && linkIdx === activeConceptIdx;
      const isFlowing = isSummary || linkIdx <= activeUpTo;

      lnk.railMat.color.setHex(isBrokenLink ? 0x9e2432 : isFlowing ? 0x2e6478 : 0x1b2436);

      for (let i = 0; i < packetsPerLink; i++) {
        if (!isFlowing && !isBrokenLink) {
          dummy.scale.setScalar(0.0001);
          dummy.updateMatrix();
          packetsMesh.setMatrixAt(pIndex, dummy.matrix);
          packetsMesh.setColorAt(pIndex, cIdle);
          pIndex++;
          continue;
        }

        const speed = isBrokenLink ? 0.22 : 0.72;
        let prog = (t * speed + i / packetsPerLink) % 1;
        // Pile up / bounce back violently when the link is BROKEN!
        if (isBrokenLink) {
          prog = Math.min(0.68, prog * 0.92);
        }

        dummy.position.lerpVectors(lnk.from, lnk.to, prog);
        dummy.position.y = 0.22 + (isBrokenLink ? Math.abs(Math.sin(t * 18 + i)) * 0.24 : Math.sin(t * 6 + i) * 0.03);
        if (isBrokenLink) {
          dummy.position.x += Math.sin(t * 22 + i * 3) * 0.14;
          dummy.position.z += Math.cos(t * 20 + i * 2) * 0.14;
        }
        dummy.scale.setScalar(isBrokenLink ? 1.15 : 0.92);
        dummy.updateMatrix();
        packetsMesh.setMatrixAt(pIndex, dummy.matrix);

        if (isBrokenLink) {
          packetsMesh.setColorAt(pIndex, cBroken);
        } else if (linkIdx >= 5 && (isSummary || (activeConceptIdx === 5 && isFixed))) {
          packetsMesh.setColorAt(pIndex, cEncrypted); // golden encrypted TLS packets!
        } else {
          packetsMesh.setColorAt(pIndex, i % 2 === 0 ? cHealthy1 : cHealthy2);
        }
        pIndex++;
      }
    });

    packetsMesh.instanceMatrix.needsUpdate = true;
    if (packetsMesh.instanceColor) packetsMesh.instanceColor.needsUpdate = true;
  }

  return { root, nodes, nodeKeys, update };
}
