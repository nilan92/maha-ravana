import * as THREE from 'three';
import { attachWaves } from '../engine/realism.js';
import { buildMoonlitTank } from './moonTank.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

// 10 Iconic Detailed Sri Lankan Landmarks across Heladiva (Flyable, Landable, Walkable & Explorable Ravana Cave!)
export function buildSriLankanLandmarks(world) {
  const { scene, physics, mats } = world;
  const {
    sigiriyaRock,
    sigiriyaBrick,
    templeFloor,
    goldArmor,
    pondWater,
    foliageBright,
    foliageDeep,
    palmBark,
    glowMap
  } = mats;

  // Procedural wind-rippled Sri Lankan golden beach sand texture (rich grain + soft shore ripples!)
  const sandC = document.createElement('canvas');
  sandC.width = 256;
  sandC.height = 256;
  const sctx = sandC.getContext('2d');
  sctx.fillStyle = '#dfc084';
  sctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 6) {
    sctx.fillStyle = y % 12 === 0 ? 'rgba(255,244,210,0.22)' : 'rgba(155,112,56,0.16)';
    sctx.fillRect(0, y, 256, 3);
  }
  for (let i = 0; i < 3200; i++) {
    const sx = (i * 73) % 256;
    const sy = (i * 151) % 256;
    sctx.fillStyle = i % 3 === 0 ? 'rgba(255,250,230,0.32)' : 'rgba(136,96,48,0.22)';
    sctx.fillRect(sx, sy, 2, 2);
  }
  const sandTex = new THREE.CanvasTexture(sandC);
  sandTex.wrapS = THREE.RepeatWrapping;
  sandTex.wrapT = THREE.RepeatWrapping;
  sandTex.repeat.set(9, 4);
  sandTex.colorSpace = THREE.SRGBColorSpace;

  const whiteLime = mats.whiteStucco;
  const roofClay = new THREE.MeshStandardMaterial({ color: 0xa83c24, roughness: 0.72, metalness: 0.08 });
  const sandMat = new THREE.MeshStandardMaterial({ map: sandTex, color: 0xf4dca8, roughness: 0.88 });
  const wetSandMat = new THREE.MeshStandardMaterial({ map: sandTex, color: 0xc8a06a, roughness: 0.36, metalness: 0.16 });
  world.beachMats = [sandMat, wetSandMat];
  const thatchMat = new THREE.MeshStandardMaterial({ color: 0x9b6e35, roughness: 0.88 });
  const tropicalSeaMat = new THREE.MeshStandardMaterial({
    color: 0x147f98,
    emissive: 0x042430,
    emissiveIntensity: 0.22,
    normalMap: mats.waterNormal,
    normalScale: new THREE.Vector2(0.85, 0.85),
    roughness: 0.1,
    metalness: 0.38,
    envMapIntensity: 1.45
  });
  attachWaves(tropicalSeaMat, 0.07);
  // Feathered organic breaking sea-foam gradient texture so ocean waves look like natural white surf!
  const foamC = document.createElement('canvas');
  foamC.width = 256;
  foamC.height = 64;
  const fctx = foamC.getContext('2d');
  const fg = fctx.createLinearGradient(0, 0, 0, 64);
  fg.addColorStop(0.0, 'rgba(255,255,255,0)');
  fg.addColorStop(0.28, 'rgba(245,252,255,0.88)');
  fg.addColorStop(0.52, 'rgba(255,255,255,0.96)');
  fg.addColorStop(0.78, 'rgba(225,248,255,0.38)');
  fg.addColorStop(1.0, 'rgba(225,248,255,0)');
  fctx.fillStyle = fg;
  fctx.fillRect(0, 0, 256, 64);
  for (let i = 0; i < 42; i++) {
    const fx = (i * 47) % 256;
    const fy = 16 + ((i * 23) % 28);
    fctx.fillStyle = 'rgba(255,255,255,0.55)';
    fctx.beginPath();
    fctx.ellipse(fx, fy, 8 + (i % 7) * 2, 4 + (i % 4), 0, 0, Math.PI * 2);
    fctx.fill();
  }
  const foamTex = new THREE.CanvasTexture(foamC);
  foamTex.wrapS = THREE.RepeatWrapping;
  foamTex.repeat.set(6, 1);

  const surfFoamMat = new THREE.MeshBasicMaterial({
    map: foamTex,
    color: 0xffffff,
    transparent: true,
    opacity: 0.85,
    depthWrite: false
  });
  const sailMat = new THREE.MeshStandardMaterial({ color: 0xfaf2df, roughness: 0.82, side: THREE.DoubleSide });
  const darkMetal = new THREE.MeshStandardMaterial({ color: 0x2c2a30, roughness: 0.45, metalness: 0.75 });
  const trainBlue = new THREE.MeshStandardMaterial({ color: 0x1b68b3, roughness: 0.35, metalness: 0.3 });
  const trainRed = new THREE.MeshStandardMaterial({ color: 0xc22828, roughness: 0.38, metalness: 0.25 });

  const animated = {
    trainGroup: null,
    trainCenter: new THREE.Vector3(-118, -16, 48),
    lighthouseBeam: null,
    sriPadaBell: null,
    caveYantra: null,
    waterfallTex: null,
    waterfallPlunge: [],
    surfWaves: [],
    boats: []
  };

  // Multi-layered frothy streaming waterfall texture with soft alpha-feathered vertical edges!
  const wfC = document.createElement('canvas');
  wfC.width = 256;
  wfC.height = 512;
  const wfCtx = wfC.getContext('2d');
  const wfG = wfCtx.createLinearGradient(0, 0, 256, 0);
  wfG.addColorStop(0.0, 'rgba(180,238,255,0.0)');
  wfG.addColorStop(0.14, 'rgba(205,244,255,0.68)');
  wfG.addColorStop(0.35, 'rgba(242,252,255,0.92)');
  wfG.addColorStop(0.5, 'rgba(255,255,255,0.98)');
  wfG.addColorStop(0.65, 'rgba(242,252,255,0.92)');
  wfG.addColorStop(0.86, 'rgba(205,244,255,0.68)');
  wfG.addColorStop(1.0, 'rgba(180,238,255,0.0)');
  wfCtx.fillStyle = wfG;
  wfCtx.fillRect(0, 0, 256, 512);
  // Turbulent vertical foam ribbons & aerated white spray streaks
  for (let i = 0; i < 160; i++) {
    const sx = 24 + ((i * 61) % 208);
    const sy = (i * 89) % 512;
    const sw = 2 + (i % 5);
    const sh = 28 + (i % 64);
    wfCtx.fillStyle =
      i % 3 === 0 ? 'rgba(255,255,255,0.85)' : i % 3 === 1 ? 'rgba(190,242,255,0.52)' : 'rgba(128,218,242,0.34)';
    wfCtx.fillRect(sx, sy, sw, sh);
    if (sy + sh > 512) wfCtx.fillRect(sx, sy - 512, sw, sh);
  }
  const waterfallTex = new THREE.CanvasTexture(wfC);
  waterfallTex.wrapS = THREE.RepeatWrapping;
  waterfallTex.wrapT = THREE.RepeatWrapping;
  waterfallTex.repeat.set(1, 2.0);
  animated.waterfallTex = waterfallTex;
  const waterfallMat = new THREE.MeshBasicMaterial({
    map: waterfallTex,
    color: 0xdff8ff,
    transparent: true,
    opacity: 0.84,
    depthWrite: false,
    side: THREE.DoubleSide
  });
  const waterfallVeilMat = new THREE.MeshBasicMaterial({
    map: waterfallTex,
    color: 0xc8f0ff,
    transparent: true,
    opacity: 0.24,
    depthWrite: false,
    side: THREE.DoubleSide
  });

  // Helper: Register walkable plateau + landmark discovery entry
  const addWalkablePad = (x, topY, z, sx, sy, sz) => {
    physics.addStaticBox(x, topY - sy * 0.5, z, sx, sy, sz, { isFloor: true, solidWall: false });
  };

  // Surrounding Shimmering Turquoise Indian Ocean encircling Heladiva Island!
  const ocean = new THREE.Mesh(
    new THREE.RingGeometry(205, 420, 48).rotateX(-Math.PI / 2),
    pondWater
  );
  ocean.position.set(0, -16.15, -10);
  scene.add(ocean);

  // Mark Sigiriya itself as Landmark #1 (discovered on start)
  world.landmarks.push({
    si: 'සීගිරිය',
    en: 'Sigiriya Lion Rock',
    pos: new THREE.Vector3(0, 12, -56),
    discovered: true
  });

  // ===========================================================================
  // 2. PIDURANGALA ROCK & SKY SANCTUARY (පිදුරංගල) — NE (96, 16, -126)
  // ===========================================================================
  {
    const p = new THREE.Vector3(96, 16, -126);
    const rock = new THREE.Mesh(new THREE.CylinderGeometry(18, 27, 32, 14), sigiriyaRock);
    rock.position.set(p.x, 0, p.z);
    rock.castShadow = true;
    rock.receiveShadow = true;
    scene.add(rock);
    // Stacked flared rock colliders so Ravana cannot clip into the angled lower cliff skirt!
    physics.addStaticCylinder(p.x, p.z, -16, -1.0, 26.2, 'pidurangala_base');
    physics.addStaticCylinder(p.x, p.z, -1.0, 15.2, 21.5, 'pidurangala_rock');

    const plateau = new THREE.Mesh(new THREE.CylinderGeometry(17.5, 18.2, 1.2, 18), templeFloor);
    plateau.position.set(p.x, 15.5, p.z);
    plateau.receiveShadow = true;
    scene.add(plateau);
    addWalkablePad(p.x, 16.1, p.z, 30, 3.2, 30);

    // Rock-shelter sanctuary pavilion + golden oil lamps overlooking Sigiriya!
    for (const [ox, oz] of [[-5, -5], [5, -5], [-5, 5], [5, 5]]) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.52, 6.0, 8), templeFloor);
      col.position.set(p.x + ox, 19.1, p.z + oz);
      col.castShadow = true;
      scene.add(col);
      physics.addStaticCylinder(p.x + ox, p.z + oz, 16.0, 22.5, 0.56, 'col');
      world._addTorch(p.x + ox, 22.3, p.z + oz, false);
    }
    const roof = new THREE.Mesh(new THREE.ConeGeometry(8.6, 3.4, 4), goldArmor);
    roof.position.set(p.x, 23.8, p.z);
    roof.rotation.y = Math.PI / 4;
    scene.add(roof);

    // Reclining Sanctuary Terrace Statue Silhouette in warm brick & gold
    const dais = new THREE.Mesh(new THREE.BoxGeometry(9.0, 1.0, 2.6), sigiriyaBrick);
    dais.position.set(p.x + 8, 16.5, p.z - 6);
    scene.add(dais);
    const shrine = new THREE.Mesh(new THREE.CapsuleGeometry(0.95, 5.2, 8, 12).rotateZ(Math.PI / 2), goldArmor);
    shrine.position.set(p.x + 8, 17.8, p.z - 6);
    scene.add(shrine);
    physics.addStaticBox(p.x + 8, 17.5, p.z - 6, 9.2, 3.0, 2.8, { isFloor: false, solidWall: true });

    world._addAraliyaTree(p.x - 10, 16.0, p.z + 7);
    world.landmarks.push({ si: 'පිදුරංගල', en: 'Pidurangala Peak', pos: p, discovered: false });
  }

  // ===========================================================================
  // 3. SRI DALADA MALIGAWA & KANDY LAKE (ශ්‍රී දළදා මාලිගාව) — East (88, -16, 12)
  // ===========================================================================
  {
    const k = new THREE.Vector3(88, -16, 12);
    // Serene Kandy Lake (Bogambara Wewa) + Royal Bathing Island
    const lake = new THREE.Mesh(new THREE.BoxGeometry(46, 0.2, 34), pondWater);
    lake.position.set(k.x, -15.85, k.z + 24);
    scene.add(lake);

    // White Cloud-Pattern Walakulu Bamma low wall ringing the lake!
    const wall = new THREE.Mesh(new THREE.BoxGeometry(47.2, 1.1, 0.8), whiteLime);
    wall.position.set(k.x, -15.4, k.z + 7);
    scene.add(wall);
    physics.addStaticBox(k.x, -15.3, k.z + 7, 47.2, 1.4, 0.9, { isFloor: false, solidWall: true });

    // Central Island on Kandy Lake with Palm
    const isl = new THREE.Mesh(new THREE.CylinderGeometry(5.5, 6.8, 1.0, 14), sigiriyaBrick);
    isl.position.set(k.x, -15.6, k.z + 24);
    scene.add(isl);
    world._addCoconutPalm(k.x, -15.1, k.z + 24, 1.0);

    // Temple Stone Courtyard Terrace + Walkable West Stair-Ramp & Solid Base Walls!
    const court = new THREE.Mesh(new THREE.BoxGeometry(36, 1.4, 24), templeFloor);
    court.position.set(k.x, -15.3, k.z - 6);
    court.receiveShadow = true;
    scene.add(court);
    addWalkablePad(k.x, -14.6, k.z - 6, 36, 1.6, 24);
    // Solid north/east/south base sides; west entrance ramp lets you walk right up!
    physics.addStaticBox(k.x + 2, -15.4, k.z - 6, 32, 1.3, 23.6, { isFloor: false, solidWall: true });
    const kRamp = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.4, 4.4), templeFloor);
    kRamp.position.set(k.x - 19.6, -15.3, k.z - 6);
    kRamp.rotation.z = Math.atan2(1.4, 4.2);
    scene.add(kRamp);
    // Smooth continuous X-axis ramp right onto Dalada Maligawa courtyard!
    physics.addRampX(k.z - 8.6, k.z - 3.4, k.x - 18.0, -14.6, k.x - 22.8, -16.0);

    // ICONIC PATTHIRIPPUWA (Octagonal Pavilion) with double-tiered Kandyan roof & golden pinnacle!
    const octBase = new THREE.Mesh(new THREE.CylinderGeometry(6.8, 7.2, 2.2, 8), whiteLime);
    octBase.position.set(k.x - 7, -13.5, k.z - 4);
    octBase.castShadow = true;
    scene.add(octBase);
    physics.addStaticCylinder(k.x - 7, k.z - 4, -14.6, -4.5, 7.2, 'patthirippuwa');

    const octUpper = new THREE.Mesh(new THREE.CylinderGeometry(5.6, 5.8, 4.2, 8), whiteLime);
    octUpper.position.set(k.x - 7, -10.3, k.z - 4);
    octUpper.castShadow = true;
    scene.add(octUpper);

    const octRoof1 = new THREE.Mesh(new THREE.ConeGeometry(8.4, 3.2, 8), roofClay);
    octRoof1.position.set(k.x - 7, -7.0, k.z - 4);
    scene.add(octRoof1);

    const octRoof2 = new THREE.Mesh(new THREE.ConeGeometry(5.2, 3.4, 8), roofClay);
    octRoof2.position.set(k.x - 7, -4.4, k.z - 4);
    scene.add(octRoof2);

    const octPinnacle = new THREE.Mesh(new THREE.ConeGeometry(0.65, 2.6, 8), goldArmor);
    octPinnacle.position.set(k.x - 7, -1.6, k.z - 4);
    scene.add(octPinnacle);

    // Main Golden-Roofed Sacred Tooth Relic Hall beside Patthirippuwa
    const hall = new THREE.Mesh(new THREE.BoxGeometry(16, 6.2, 11), whiteLime);
    hall.position.set(k.x + 6, -11.5, k.z - 7);
    hall.castShadow = true;
    scene.add(hall);
    physics.addStaticBox(k.x + 6, -11.5, k.z - 7, 16.2, 6.4, 11.2, { isFloor: false, solidWall: true });
    const goldenCanopy = new THREE.Mesh(new THREE.ConeGeometry(11.5, 4.2, 4), goldArmor);
    goldenCanopy.position.set(k.x + 6, -6.5, k.z - 7);
    goldenCanopy.rotation.y = Math.PI / 4;
    scene.add(goldenCanopy);

    world._addAraliyaTree(k.x + 16, -15.8, k.z + 2);
    world.landmarks.push({ si: 'ශ්‍රී දළදා මාලිගාව', en: 'Temple of the Tooth • Kandy', pos: k, discovered: false });
  }

  // ===========================================================================
  // 4. NINE ARCH BRIDGE & ELLA TRAIN (ආරුක්කු නවයේ පාලම) — SW (-118, -16, 48)
  // ===========================================================================
  {
    const e = new THREE.Vector3(-118, -16, 48);
    const bridgeY = -3.0;
    const bridgeLen = 68;
    // Lush Terraced Tea Hills + Authentic Arched Railway Tunnel Portals at BOTH ends of Nine Arch Bridge!
    for (const side of [-1, 1]) {
      const hill = new THREE.Mesh(new THREE.SphereGeometry(24, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), foliageBright);
      hill.position.set(e.x + side * 42, -16, e.z);
      hill.scale.set(1.15, 0.92, 1.35);
      scene.add(hill);
      // Stone tunnel arch portal framing the Ella Hill-Country Railway!
      const portal = new THREE.Mesh(new THREE.TorusGeometry(3.1, 0.75, 6, 12, Math.PI).rotateY(Math.PI / 2), sigiriyaRock);
      portal.position.set(e.x + side * 34.2, bridgeY + 0.8, e.z);
      scene.add(portal);
      const tunnelDark = new THREE.Mesh(
        new THREE.CircleGeometry(2.8, 12).rotateY(side > 0 ? -Math.PI / 2 : Math.PI / 2),
        new THREE.MeshBasicMaterial({ color: 0x101218 })
      );
      tunnelDark.position.set(e.x + side * 34.4, bridgeY + 2.1, e.z);
      scene.add(tunnelDark);
    }

    // 9 Iconic Tall Stone Viaduct Arches spanning the gorge!
    const deck = new THREE.Mesh(new THREE.BoxGeometry(bridgeLen, 1.4, 5.2), templeFloor);
    deck.position.set(e.x, bridgeY, e.z);
    deck.castShadow = true;
    deck.receiveShadow = true;
    scene.add(deck);
    addWalkablePad(e.x, bridgeY + 0.7, e.z, bridgeLen, 1.6, 5.4);

    // 10 Tall Stone Piers + 9 Rounded Arches MERGED into 2 draw calls (saves 17 draw calls!)
    const pierGeos = [];
    const archGeos = [];
    for (let i = 0; i <= 9; i++) {
      const px = e.x - bridgeLen * 0.5 + i * (bridgeLen / 9);
      const pg = new THREE.BoxGeometry(1.9, 13.5, 4.6);
      pg.translate(px, bridgeY - 7.0, e.z);
      pierGeos.push(pg);
      physics.addStaticBox(px, bridgeY - 7.0, e.z, 2.0, 13.4, 4.7, { isFloor: false, solidWall: true });

      if (i < 9) {
        const ag = new THREE.TorusGeometry(bridgeLen / 18 - 0.55, 0.55, 6, 12, Math.PI);
        ag.translate(px + bridgeLen / 18, bridgeY - 4.2, e.z);
        archGeos.push(ag);
      }
    }
    const piersMesh = new THREE.Mesh(mergeGeometries(pierGeos), sigiriyaRock);
    piersMesh.castShadow = true;
    scene.add(piersMesh);
    const archesMesh = new THREE.Mesh(mergeGeometries(archGeos), sigiriyaBrick);
    scene.add(archesMesh);
    pierGeos.forEach((g) => g.dispose());
    archGeos.forEach((g) => g.dispose());

    // Low stone bridge parapets on both sides of Nine Arch deck!
    for (const pz of [-2.45, 2.45]) {
      const para = new THREE.Mesh(new THREE.BoxGeometry(bridgeLen, 0.75, 0.35), sigiriyaBrick);
      para.position.set(e.x, bridgeY + 1.05, e.z + pz);
      scene.add(para);
      physics.addStaticBox(e.x, bridgeY + 1.1, e.z + pz, bridgeLen, 1.2, 0.45, { isFloor: false, solidWall: true });
    }

    // Twin Steel Railway Tracks along top of Nine Arch Bridge
    for (const rz of [-1.0, 1.0]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(bridgeLen + 8, 0.16, 0.18), darkMetal);
      rail.position.set(e.x, bridgeY + 0.78, e.z + rz);
      scene.add(rail);
    }

    // Animated Classic Sri Lankan Blue/Red Hill-Country Ella Train!
    const train = new THREE.Group();
    train.position.set(e.x, bridgeY + 2.0, e.z);
    const loco = new THREE.Mesh(new THREE.BoxGeometry(5.6, 2.4, 2.4), trainRed);
    loco.castShadow = true;
    train.add(loco);
    for (let c = 1; c <= 3; c++) {
      const car = new THREE.Mesh(new THREE.BoxGeometry(5.2, 2.2, 2.3), trainBlue);
      car.position.x = -c * 5.8;
      car.castShadow = true;
      train.add(car);
    }
    scene.add(train);
    animated.trainGroup = train;

    world.landmarks.push({ si: 'ආරුක්කු නවයේ පාලම', en: 'Nine Arch Bridge • Ella', pos: new THREE.Vector3(e.x, bridgeY + 1, e.z), discovered: false });
  }

  // ===========================================================================
  // 5. RUWANWELISAYA & JAYA SRI MAHA BODHI (රුවන්වැලිසෑය) — NW (-96, -16, -138)
  // ===========================================================================
  {
    const r = new THREE.Vector3(-96, -16, -138);
    // Grand Salapathala Maluwa Terrace + South Entrance Steps & Solid Perimeter Base!
    const terrace = new THREE.Mesh(new THREE.BoxGeometry(44, 1.8, 44), templeFloor);
    terrace.position.set(r.x, -15.1, r.z);
    terrace.receiveShadow = true;
    scene.add(terrace);
    addWalkablePad(r.x, -14.2, r.z, 44, 2.0, 44);
    // Solid terrace walls leaving south entrance (x=-4..4, z=+22) open for smooth ramp entry!
    physics.addStaticBox(r.x - 13, -15.15, r.z, 18, 1.65, 43.8, { isFloor: false, solidWall: true });
    physics.addStaticBox(r.x + 13, -15.15, r.z, 18, 1.65, 43.8, { isFloor: false, solidWall: true });
    physics.addStaticBox(r.x, -15.15, r.z - 2, 8, 1.65, 39.8, { isFloor: false, solidWall: true });
    const rSteps = new THREE.Mesh(new THREE.BoxGeometry(7.2, 1.0, 4.2), templeFloor);
    rSteps.position.set(r.x, -15.3, r.z + 23.8);
    rSteps.rotation.x = Math.atan2(1.8, 4.2);
    scene.add(rSteps);
    physics.addRamp(r.x - 3.6, r.x + 3.6, r.z + 21.8, -14.2, r.z + 26.0, -16.0);

    // Iconic Elephant Wall (Eth Pawura) MERGED into 1 draw call (saves 27 draw calls!)
    const eleGeos = [];
    for (let s = 0; s < 4; s++) {
      for (let i = -3; i <= 3; i++) {
        if (s === 0 && i === 0) continue; // open south gateway!
        const eg = new THREE.BoxGeometry(1.6, 1.8, 1.4);
        const off = i * 5.2;
        if (s === 0) eg.translate(r.x + off, -13.4, r.z + 21.2);
        else if (s === 1) eg.translate(r.x + off, -13.4, r.z - 21.2);
        else if (s === 2) eg.translate(r.x - 21.2, -13.4, r.z + off);
        else eg.translate(r.x + 21.2, -13.4, r.z + off);
        eleGeos.push(eg);
      }
    }
    const eleWall = new THREE.Mesh(mergeGeometries(eleGeos), whiteLime);
    scene.add(eleWall);
    eleGeos.forEach((g) => g.dispose());

    // Accurate 3-Tiered Pesa Walalu Basal Rings + Snow-White Bubbulakara Bubble Dome + Hatharas/Devatha Kotuwa + Golden Kotha!
    const pesa1 = new THREE.Mesh(new THREE.CylinderGeometry(16.0, 16.8, 1.0, 28), whiteLime);
    pesa1.position.set(r.x, -13.7, r.z);
    scene.add(pesa1);
    const pesa2 = new THREE.Mesh(new THREE.CylinderGeometry(15.1, 15.8, 1.0, 28), whiteLime);
    pesa2.position.set(r.x, -12.7, r.z);
    scene.add(pesa2);
    const pesa3 = new THREE.Mesh(new THREE.CylinderGeometry(14.3, 14.9, 0.9, 28), whiteLime);
    pesa3.position.set(r.x, -11.75, r.z);
    scene.add(pesa3);

    const dome = new THREE.Mesh(new THREE.SphereGeometry(14.2, 28, 18, 0, Math.PI * 2, 0, Math.PI * 0.52), whiteLime);
    dome.position.set(r.x, -11.4, r.z);
    dome.castShadow = true;
    scene.add(dome);

    const hatharas = new THREE.Mesh(new THREE.BoxGeometry(5.2, 2.5, 5.2), goldArmor);
    hatharas.position.set(r.x, 3.0, r.z);
    scene.add(hatharas);

    const devatha = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 2.0, 2.0, 16), goldArmor);
    devatha.position.set(r.x, 5.2, r.z);
    scene.add(devatha);

    const kotha = new THREE.Mesh(new THREE.ConeGeometry(2.1, 10.5, 16), goldArmor);
    kotha.position.set(r.x, 11.4, r.z);
    scene.add(kotha);
    const chuda = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.65, 0),
      new THREE.MeshBasicMaterial({ color: 0xfff8cc })
    );
    chuda.position.set(r.x, 17.0, r.z);
    scene.add(chuda);
    physics.addStaticCylinder(r.x, r.z, -14.2, 6.0, 16.5, 'stupa');

    // Sacred Jaya Sri Maha Bodhi Shrine right beside the Stupa (Golden Fence + Ancient Bo Tree!)
    const bodhiPos = new THREE.Vector3(r.x + 30, -15.4, r.z + 8);
    const bodhiBase = new THREE.Mesh(new THREE.BoxGeometry(11, 1.4, 11), templeFloor);
    bodhiBase.position.copy(bodhiPos);
    scene.add(bodhiBase);
    const goldenFence = new THREE.Mesh(new THREE.BoxGeometry(10.2, 1.4, 10.2), goldArmor);
    goldenFence.position.set(bodhiPos.x, bodhiPos.y + 1.0, bodhiPos.z);
    scene.add(goldenFence);
    physics.addStaticBox(bodhiPos.x, bodhiPos.y + 1.2, bodhiPos.z, 10.8, 2.8, 10.8, { isFloor: false, solidWall: true });
    const boTrunk = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.4, 5.5, 9), palmBark);
    boTrunk.position.set(bodhiPos.x, bodhiPos.y + 3.8, bodhiPos.z);
    scene.add(boTrunk);
    const boCanopy = new THREE.Mesh(new THREE.DodecahedronGeometry(5.6, 1), foliageBright);
    boCanopy.position.set(bodhiPos.x, bodhiPos.y + 7.8, bodhiPos.z);
    boCanopy.scale.set(1.3, 0.72, 1.3);
    scene.add(boCanopy);

    world.landmarks.push({ si: 'රුවන්වැලිසෑය', en: 'Ruwanwelisaya • Anuradhapura', pos: new THREE.Vector3(r.x, -14, r.z), discovered: false });
    buildMoonlitTank(scene, physics, mats, world, r);
  }

  // ===========================================================================
  // 6. SRI PADA / ADAM'S PEAK (ශ්‍රී පාදය) — Real 4-Stage Walkable Pilgrim Ascent!
  // ===========================================================================
  {
    const sp = new THREE.Vector3(-168, 42, 128);
    // Sculpted Craggy Sacred Conical Peak rising seamlessly into the Summit Terrace (truncated cone -> ZERO mushroom overhang!)
    const peakGeo = new THREE.CylinderGeometry(11.6, 54, 58, 28, 12);
    const pPos = peakGeo.attributes.position;
    for (let i = 0; i < pPos.count; i++) {
      let vx = pPos.getX(i);
      let vy = pPos.getY(i);
      let vz = pPos.getZ(i);
      const hn = (vy + 29) / 58; // 0..1
      const ang = Math.atan2(vz, vx);
      // Carve a clean recessed mountain stair groove along the east pilgrim ridge so rock NEVER pokes through the steps!
      const isEastTrail = vx > 2 && Math.abs(vz) < 7.5;
      if (isEastTrail && hn > 0.04 && hn < 0.96) {
        const groove = Math.cos((vz / 7.5) * Math.PI * 0.5);
        vx -= groove * 2.2;
      } else if (!isEastTrail && hn > 0.04 && hn < 0.94) {
        const crag = 1.0 + Math.sin(ang * 7 + hn * 4.2) * 0.075 + Math.cos(ang * 13 - hn * 5.0) * 0.045;
        vx *= crag;
        vz *= crag;
      }
      pPos.setXYZ(i, vx, vy, vz);
    }
    peakGeo.computeVertexNormals();
    const peak = new THREE.Mesh(peakGeo, sigiriyaRock);
    peak.position.set(sp.x, 13, sp.z);
    peak.castShadow = true;
    peak.receiveShadow = true;
    scene.add(peak);

    // Solid mountain-slope colliders protecting West, North & South faces while keeping East Pilgrim Stairs 100% open!
    physics.addStaticCylinder(sp.x - 16, sp.z, -16, 40.5, 22.0, 'sripada_west_core');
    physics.addStaticCylinder(sp.x + 10, sp.z - 22, -16, 22.0, 16.5, 'sripada_north_flank');
    physics.addStaticCylinder(sp.x + 10, sp.z + 22, -16, 22.0, 16.5, 'sripada_south_flank');

    // Summit Sanctuary Terrace (Stage 4: Sri Pada Maluwa — Landable on Dandu Monara OR Climbed on Foot!)
    const pad = new THREE.Mesh(new THREE.CylinderGeometry(11.6, 12.6, 1.8, 22), templeFloor);
    pad.position.set(sp.x, sp.y - 0.9, sp.z);
    pad.receiveShadow = true;
    scene.add(pad);
    addWalkablePad(sp.x, sp.y, sp.z, 23.0, 2.2, 23.0);

    // Sacred Summit Maluwa Shrine + Golden Roof!
    const shrine = new THREE.Mesh(new THREE.BoxGeometry(6.8, 4.4, 6.8), whiteLime);
    shrine.position.set(sp.x - 1.5, sp.y + 2.2, sp.z);
    scene.add(shrine);
    physics.addStaticBox(sp.x - 1.5, sp.y + 2.2, sp.z, 7.0, 4.6, 7.0, { isFloor: false, solidWall: true });
    const sRoof = new THREE.Mesh(new THREE.ConeGeometry(6.0, 3.6, 4), goldArmor);
    sRoof.position.set(sp.x - 1.5, sp.y + 6.0, sp.z);
    sRoof.rotation.y = Math.PI / 4;
    scene.add(sRoof);

    // ---- REAL 4-STAGE WALKABLE PILGRIM TRAIL (East Face along z = 128) ----
    // Stage 1: Makara Thorana Gate (-104, -16) -> Flight 1 -> Stage 2: Seetha Gangula (-126.5, +2)
    // -> Flight 2 -> Stage 3: Indikatupana (-146.8, +22) -> Flight 3 (Mahagiridamba) -> Stage 4: Summit (-158.5..168, +42)!
    const stepStoneGeos = [];
    const stepBrickGeos = [];
    const railPostGeos = [];

    const addPilgrimFlight = (xStart, yStart, xEnd, yEnd, stepsCount, isChainZone = false) => {
      const dx = xEnd - xStart;
      const dy = yEnd - yStart;
      for (let i = 0; i < stepsCount; i++) {
        const t = (i + 0.5) / stepsCount;
        const sx = xStart + dx * t;
        const sy = yStart + dy * t;
        const stepRun = Math.abs(dx) / stepsCount + 0.25;
        const tread = new THREE.BoxGeometry(stepRun, 0.42, 4.8);
        tread.translate(sx, sy - 0.16, sp.z);
        stepStoneGeos.push(tread);

        // Grounded masonry support column seating each step solidly into the mountainside!
        const supportH = 4.2;
        const sup = new THREE.BoxGeometry(stepRun + 0.1, supportH, 5.1);
        sup.translate(sx, sy - 0.36 - supportH * 0.5, sp.z);
        stepBrickGeos.push(sup);

        // Handrail / Iron-Chain Posts + Warm Glowing Pilgrim Trail Lanterns every few steps!
        if (i % (isChainZone ? 3 : 4) === 0 || i === stepsCount - 1) {
          for (const side of [-1, 1]) {
            const post = new THREE.CylinderGeometry(0.08, 0.1, 1.35, 6);
            post.translate(sx, sy + 0.65, sp.z + side * 2.45);
            railPostGeos.push(post);
          }
          if (i % 6 === 0) {
            const lantern = new THREE.Sprite(
              new THREE.SpriteMaterial({
                map: glowMap,
                color: isChainZone ? 0xffd278 : 0xffe498,
                transparent: true,
                opacity: 0.9,
                blending: THREE.AdditiveBlending
              })
            );
            lantern.position.set(sx, sy + 1.55, sp.z + (i % 12 === 0 ? -2.45 : 2.45));
            lantern.scale.set(2.2, 2.2, 1);
            scene.add(lantern);
          }
        }
      }
      // Smooth continuous X-axis ramp + solid side curbs so Ravana glides smoothly upward with ZERO slip or jitter!
      physics.addRampX(sp.z - 2.6, sp.z + 2.6, xStart, yStart, xEnd, yEnd);
      const midX = (xStart + xEnd) * 0.5;
      const midY = (yStart + yEnd) * 0.5;
      const spanX = Math.abs(dx) + 0.8;
      const spanY = Math.abs(dy) + 3.2;
      for (const side of [-1, 1]) {
        physics.addStaticBox(midX, midY, sp.z + side * 2.85, spanX, spanY, 0.65, {
          isFloor: false,
          solidWall: true,
          tag: 'sripada_rail'
        });
      }
    };

    // STAGE 1: Makara Thorana Gateway Trailhead (x = -102, y = -16) — Proudly aligned on the truncated mountain slope!
    const gateX = -102.0;
    const gateApron = new THREE.BoxGeometry(8.5, 0.5, 8.2);
    gateApron.translate(gateX, -16.1, sp.z);
    stepStoneGeos.push(gateApron);
    addWalkablePad(gateX, -15.85, sp.z, 8.8, 0.8, 8.4);

    for (const side of [-1, 1]) {
      const gCol = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.66, 6.2, 10), whiteLime);
      gCol.position.set(gateX + 1.5, -12.9, sp.z + side * 3.4);
      gCol.castShadow = true;
      scene.add(gCol);
      physics.addStaticCylinder(gateX + 1.5, sp.z + side * 3.4, -16, -9.5, 0.72, 'makara_col');
      world._addTorch(gateX + 1.5, -9.6, sp.z + side * 3.4, false);
    }
    const makaraArch = new THREE.Mesh(
      new THREE.TorusGeometry(3.4, 0.55, 8, 18, Math.PI).rotateY(Math.PI / 2),
      goldArmor
    );
    makaraArch.position.set(gateX + 1.5, -10.2, sp.z);
    scene.add(makaraArch);
    const makaraCrest = new THREE.Mesh(new THREE.ConeGeometry(1.1, 2.2, 6), roofClay);
    makaraCrest.position.set(gateX + 1.5, -5.8, sp.z);
    scene.add(makaraCrest);

    // FLIGHT 1: Makara Thorana (-105.4, -15.9) -> Seetha Gangula (-121.2, +2.0)
    addPilgrimFlight(-105.4, -15.9, -121.2, 2.0, 22, false);

    // STAGE 2: Seetha Gangula (සීත ගඟුල — Cold Mountain Stream Rest Terrace at x = -124.2, y = +2.0)
    const s2X = -124.2;
    const s2Pad = new THREE.BoxGeometry(7.2, 1.4, 8.4);
    s2Pad.translate(s2X, 1.3, sp.z);
    stepStoneGeos.push(s2Pad);
    const s2Base = new THREE.BoxGeometry(7.6, 12.0, 8.8);
    s2Base.translate(s2X, -5.4, sp.z);
    stepBrickGeos.push(s2Base);
    addWalkablePad(s2X, 2.0, sp.z, 7.6, 1.8, 8.6);
    // Shimmering mountain stream ribbon crossing cleanly inside the Seetha Gangula terrace!
    const streamRibbon = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 8.2).rotateX(-Math.PI / 2), pondWater);
    streamRibbon.position.set(s2X, 2.04, sp.z);
    scene.add(streamRibbon);
    world._addTorch(s2X - 2.4, 2.8, sp.z - 3.4, false);
    world._addTorch(s2X - 2.4, 2.8, sp.z + 3.4, false);

    // FLIGHT 2: Seetha Gangula (-127.2, +2.0) -> Indikatupana (-137.4, +22.0)
    addPilgrimFlight(-127.2, 2.0, -137.4, 22.0, 22, false);

    // STAGE 3: Indikatupana (ඉඳිකටුපාන — Needle-Thread Misty Ridge Rest Terrace at x = -140.2, y = +22.0)
    const s3X = -140.2;
    const s3Pad = new THREE.BoxGeometry(6.8, 1.4, 8.4);
    s3Pad.translate(s3X, 21.3, sp.z);
    stepStoneGeos.push(s3Pad);
    const s3Base = new THREE.BoxGeometry(7.2, 14.0, 8.8);
    s3Base.translate(s3X, 13.6, sp.z);
    stepBrickGeos.push(s3Base);
    addWalkablePad(s3X, 22.0, sp.z, 7.2, 1.8, 8.6);
    // Iconic White Thread Pilgrim Offering Posts + Swirling Highland Cloud Mist!
    for (const side of [-1, 1]) {
      const threadPost = new THREE.CylinderGeometry(0.12, 0.14, 2.4, 8);
      threadPost.translate(s3X + 0.8, 23.2, sp.z + side * 3.2);
      railPostGeos.push(threadPost);
      world._addTorch(s3X - 2.0, 22.8, sp.z + side * 3.4, false);
    }
    const cloudWisp = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: mats.mistMap, color: 0xf4f7ff, transparent: true, opacity: 0.45, depthWrite: false })
    );
    cloudWisp.position.set(s3X, 24.5, sp.z - 7.5);
    cloudWisp.scale.set(18, 7, 1);
    scene.add(cloudWisp);

    // FLIGHT 3: Mahagiridamba (මහගිරිදඹ — Final Steep Sacred Chain Steps seamlessly joining Summit Pad!)
    addPilgrimFlight(-143.0, 22.0, -156.8, 42.0, 22, true);

    // Merge all Sri Pada stairs, foundations & rail posts into 3 lean draw calls!
    const spStepsMesh = new THREE.Mesh(mergeGeometries(stepStoneGeos), templeFloor);
    spStepsMesh.receiveShadow = true;
    scene.add(spStepsMesh);
    const spBaseMesh = new THREE.Mesh(mergeGeometries(stepBrickGeos), sigiriyaRock);
    spBaseMesh.receiveShadow = true;
    scene.add(spBaseMesh);
    const spPostsMesh = new THREE.Mesh(mergeGeometries(railPostGeos), darkMetal);
    scene.add(spPostsMesh);
    [...stepStoneGeos, ...stepBrickGeos, ...railPostGeos].forEach((g0) => g0.dispose());

    // Register 4 Climbing Stages for live pilgrim progress whispers!
    world.sriPadaStages.push(
      {
        id: 1,
        si: 'පියවර 1/4 • මකර තොරණ',
        en: 'Stage 1/4: Makara Thorana Gate — Begin your sacred ascent up Sri Pada!',
        pos: new THREE.Vector3(gateX, -15.8, sp.z),
        radius: 6.5,
        reached: false
      },
      {
        id: 2,
        si: 'පියවර 2/4 • සීත ගඟුල',
        en: 'Stage 2/4: Seetha Gangula — Refresh by the cold mountain stream halfway up!',
        pos: new THREE.Vector3(s2X, 2.0, sp.z),
        radius: 6.5,
        reached: false
      },
      {
        id: 3,
        si: 'පියවර 3/4 • ඉඳිකටුපාන',
        en: 'Stage 3/4: Indikatupana — Above the clouds! Only the Mahagiridamba steps remain.',
        pos: new THREE.Vector3(s3X, 22.0, sp.z),
        radius: 6.5,
        reached: false
      },
      {
        id: 4,
        si: 'පියවර 4/4 • ශ්‍රී පාද මළුව',
        en: 'Stage 4/4: Sacred Summit Reached! Ring the golden temple bell above the clouds.',
        pos: new THREE.Vector3(sp.x + 5, sp.y, sp.z),
        radius: 9.0,
        reached: false
      }
    );

    world.landmarks.push({ si: 'ශ්‍රී පාදය', en: 'Sri Pada • 4-Stage Sacred Climb', pos: sp, discovered: false });
  }

  // ===========================================================================
  // 7. RAVANA FALLS (REALISTIC MULTI-STREAM) & ORGANIC RAVANA CAVE (රාවණ ඇල්ල සහ ගුහාව)
  // ===========================================================================
  {
    const rf = new THREE.Vector3(-112, -16, -42);

    // Helper: Smooth-shaded water-worn organic craggy gneiss boulder (indexed SphereGeometry -> silky wet rock highlights!)
    const makeCragRock = (rx, ry, rz, seed) => {
      const g = new THREE.SphereGeometry(1.0, 14, 10);
      const pos = g.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        let vx = pos.getX(i);
        let vy = pos.getY(i);
        let vz = pos.getZ(i);
        const n =
          1.0 +
          Math.sin(vx * 2.8 + seed) * 0.14 +
          Math.cos(vy * 3.2 - seed * 1.4) * 0.12 +
          Math.sin(vz * 3.8 + vy * 1.9 + seed) * 0.1;
        pos.setXYZ(i, vx * rx * n, vy * ry * n, vz * rz * n);
      }
      g.computeVertexNormals();
      return g;
    };

    // Helper: Parabolic curved waterfall ribbon following natural gravity arc!
    const makeCurvedFall = (width, dropH, forwardArc, widthSpread = 0.25) => {
      const g = new THREE.PlaneGeometry(width, dropH, 8, 18);
      const pos = g.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const lx = pos.getX(i);
        const ly = pos.getY(i); // +dropH/2 (top) .. -dropH/2 (bottom)
        const t = (dropH * 0.5 - ly) / dropH; // 0 top .. 1 bottom
        // Natural widening & parabolic gravity arc outward (+Z in local plane space)
        const spread = 1.0 + t * widthSpread;
        const arcZ = Math.pow(t, 1.55) * forwardArc + Math.sin(lx * 1.8 + t * 5.0) * 0.18;
        pos.setXYZ(i, lx * spread, ly, arcZ);
      }
      g.computeVertexNormals();
      return g;
    };

    // Sculpted Towering Wet-Granite Highland Cliff behind Ravana Falls!
    const wetRockMat = new THREE.MeshStandardMaterial({
      map: mats.rockMap,
      bumpMap: mats.rockBump,
      bumpScale: 0.16,
      color: 0x5c5750,
      roughness: 0.58, // Damp matte-satin highland waterfall gneiss (no plastic specular balls!)
      metalness: 0.04
    });
    const wfRockGeos = [];
    const mossCapGeos = [];

    // Main craggy cliff backdrop
    const backdrop = makeCragRock(15.5, 22.0, 17.0, 1.3);
    backdrop.translate(rf.x - 21.5, 3.5, rf.z - 15);
    wfRockGeos.push(backdrop);

    // 3 Natural Stepped Wet-Rock Outcrops + Flanking River Boulders (replaces boxy ledges!)
    const outcropSpecs = [
      // Upper cliff lip & flanking cheeks
      [rf.x - 11.8, 3.5, rf.z - 15.0, 4.4, 5.2, 7.6, 2.1],
      [rf.x - 10.6, 6.2, rf.z - 22.2, 4.2, 7.4, 4.5, 3.4],
      [rf.x - 10.4, 6.0, rf.z - 7.8, 4.0, 6.8, 4.2, 4.7],
      // Mid stepped gneiss terrace & boulder splitters
      [rf.x - 7.4, -4.8, rf.z - 15.0, 4.8, 4.4, 8.2, 5.2],
      [rf.x - 5.2, -3.5, rf.z - 21.8, 3.8, 5.6, 4.2, 6.1],
      [rf.x - 5.4, -3.8, rf.z - 8.2, 3.6, 5.2, 4.0, 7.3],
      // Lower wet plunge boulders framing the emerald lagoon
      [rf.x - 3.2, -12.4, rf.z - 15.0, 4.2, 3.8, 8.6, 8.5],
      [rf.x + 0.6, -14.6, rf.z - 22.4, 3.4, 2.5, 3.8, 9.2],
      [rf.x + 1.2, -14.8, rf.z - 7.6, 3.2, 2.2, 3.5, 10.4]
    ];
    outcropSpecs.forEach(([ox, oy, oz, rx, ry, rz, sd]) => {
      const rg = makeCragRock(rx, ry, rz, sd);
      rg.translate(ox, oy, oz);
      wfRockGeos.push(rg);
      if (oz < rf.z - 19 || oz > rf.z - 10) {
        const mg = new THREE.IcosahedronGeometry(rx * 0.58, 0);
        mg.scale(1.1, 0.45, 1.1);
        mg.translate(ox + 0.4, oy + ry * 0.72, oz);
        mossCapGeos.push(mg);
      }
    });
    const wfCliffMesh = new THREE.Mesh(mergeGeometries(wfRockGeos), wetRockMat);
    wfCliffMesh.castShadow = true;
    wfCliffMesh.receiveShadow = true;
    scene.add(wfCliffMesh);
    const wfMossMesh = new THREE.Mesh(mergeGeometries(mossCapGeos), foliageDeep);
    scene.add(wfMossMesh);
    [...wfRockGeos, ...mossCapGeos].forEach((g0) => g0.dispose());

    physics.addStaticCylinder(rf.x - 21.5, rf.z - 15, -16, 24, 16.5, 'ravana_wf_cliff');
    physics.addStaticBox(rf.x - 9.2, -7.5, rf.z - 15, 14.5, 18.0, 16.5, { isFloor: false, solidWall: true });

    // Multi-Stream Parabolic Cascading Waterfalls (Main Central Torrent + 2 Natural Side Spills + Soft Spray Veil!)
    const addFallStream = (x, y, z, w, h, arc, spread, isVeil = false) => {
      const m = new THREE.Mesh(makeCurvedFall(w, h, arc, spread), isVeil ? waterfallVeilMat : waterfallMat);
      m.position.set(x, y, z);
      m.rotation.y = Math.PI * 0.5;
      scene.add(m);
      return m;
    };
    // Tier 1 (Upper Crest -> Mid Basin)
    world.ravanaFallsMesh = addFallStream(rf.x - 8.6, 11.4, rf.z - 15.0, 6.2, 13.8, 3.2, 0.24);
    addFallStream(rf.x - 8.4, 11.0, rf.z - 18.8, 2.2, 13.2, 2.6, 0.18);
    addFallStream(rf.x - 8.4, 10.8, rf.z - 11.2, 2.1, 13.0, 2.5, 0.18);
    // Tier 2 (Mid Terrace -> Lower Ledge)
    addFallStream(rf.x - 4.2, 0.6, rf.z - 15.0, 7.6, 12.2, 3.4, 0.26);
    addFallStream(rf.x - 4.0, 0.2, rf.z - 19.6, 2.6, 11.6, 2.8, 0.22);
    addFallStream(rf.x - 4.0, 0.4, rf.z - 10.4, 2.5, 11.4, 2.8, 0.22);
    // Tier 3 (Lower Ledge -> Turquoise Plunge Lagoon) + Soft Luminous Spray Veil!
    addFallStream(rf.x + 0.0, -10.2, rf.z - 15.0, 8.8, 12.0, 3.5, 0.28);
    addFallStream(rf.x + 0.2, -10.4, rf.z - 20.0, 2.8, 11.2, 2.6, 0.2);
    addFallStream(rf.x + 0.6, -10.2, rf.z - 15.0, 9.8, 12.4, 3.9, 0.34, true);

    // Animated Expanding White Plunge Foam Rings + Layered Rising Spray Mist on Lagoon!
    for (let r = 0; r < 2; r++) {
      const plungeRing = new THREE.Mesh(
        new THREE.RingGeometry(1.6, 4.6, 24).rotateX(-Math.PI / 2),
        new THREE.MeshBasicMaterial({ color: 0xf4feff, transparent: true, opacity: 0.72, depthWrite: false })
      );
      plungeRing.position.set(rf.x + 4.0, -15.74 + r * 0.02, rf.z - 15);
      scene.add(plungeRing);
      animated.waterfallPlunge.push({ mesh: plungeRing, phase: r * 0.5 });
    }
    for (const [mx, my, mz, sx, sy] of [
      [rf.x + 4.2, -13.4, rf.z - 15.0, 18, 8.5],
      [rf.x - 0.5, -5.0, rf.z - 15.0, 14, 6.2],
      [rf.x + 5.2, -14.2, rf.z - 18.8, 11, 5.2]
    ]) {
      const wfMist = new THREE.Sprite(
        new THREE.SpriteMaterial({ map: mats.mistMap, color: 0xe8fcff, transparent: true, opacity: 0.64, depthWrite: false })
      );
      wfMist.position.set(mx, my, mz);
      wfMist.scale.set(sx, sy, 1);
      scene.add(wfMist);
    }

    const lagoon = new THREE.Mesh(new THREE.CircleGeometry(19, 28).rotateX(-Math.PI / 2), pondWater);
    lagoon.position.set(rf.x + 14, -15.85, rf.z - 11);
    scene.add(lagoon);

    // =========================================================================
    // NATURAL ORGANIC EXPLORABLE RAVANA CAVE (රාවණ ගුහාව — Zero Marquee Look!)
    // Sculpted uneven gneiss cavern with vertex AO, craggy cliff mouth & rugged mountain hood!
    // =========================================================================
    const caveZ = rf.z + 12.5; // -29.5
    const caveRockMat = new THREE.MeshStandardMaterial({
      map: mats.rockMap,
      bumpMap: mats.rockBump,
      bumpScale: 0.14,
      vertexColors: true,
      roughness: 0.94,
      metalness: 0.05,
      side: THREE.DoubleSide
    });
    const caveDarkSolidMat = new THREE.MeshStandardMaterial({
      map: mats.rockMap,
      bumpMap: mats.rockBump,
      bumpScale: 0.12,
      color: 0x3b342e,
      roughness: 0.94,
      metalness: 0.05
    });
    const crystalMat = new THREE.MeshStandardMaterial({
      color: 0x52d8e8,
      emissive: 0x229eb8,
      emissiveIntensity: 1.4,
      roughness: 0.18,
      metalness: 0.35
    });

    // 1. Vertex-Displaced Organic Gneiss Inner Cavern Tunnel (uneven rock strata + dark AO recesses!)
    const innerGeo = new THREE.CylinderGeometry(8.5, 9.2, 31.5, 24, 16, true, 0, Math.PI).rotateZ(Math.PI / 2);
    const iPos = innerGeo.attributes.position;
    const iCols = new Float32Array(iPos.count * 3);
    const cTmp = new THREE.Color();
    for (let i = 0; i < iPos.count; i++) {
      let lx = iPos.getX(i); // -15.75 (back) .. +15.75 (mouth)
      let ly = iPos.getY(i); // 0 floor .. ~8.8 ceiling
      let lz = iPos.getZ(i); // -8.8 .. +8.8
      const r = Math.hypot(ly, lz);
      const ang = Math.atan2(ly, lz);
      // Organic narrowing/widening + craggy horizontal rock strata folds!
      const pinch = 1.0 + Math.sin(lx * 0.24) * 0.09 + Math.cos(lx * 0.55 + ang * 3.0) * 0.06;
      const crag =
        Math.sin(lx * 0.72 + ang * 5.0) * 0.55 +
        Math.cos(lx * 1.35 - ang * 7.0) * 0.28 +
        Math.sin(ly * 1.4 + lx * 0.4) * 0.32;
      const newR = Math.max(5.8, r * pinch + crag);
      const scale = r > 0.1 ? newR / r : 1;
      ly = Math.max(-0.2, ly * scale * 0.88); // Slightly wider natural low-arch cavern roof!
      lz = lz * scale;
      iPos.setXYZ(i, lx, ly, lz);

      // Vertex Ambient Occlusion: darker in ceiling crevices & deep back, warmer ochre on lower torch-lit rock!
      const depthT = (lx + 15.75) / 31.5; // 0 deep back .. 1 mouth
      const ceilDark = Math.max(0, Math.min(1, ly / 8.5));
      const crevice = 0.5 + 0.5 * Math.sin(lx * 0.72 + ang * 5.0);
      const lum = THREE.MathUtils.lerp(0.24, 0.44, depthT) * (1.0 - ceilDark * 0.34) * (0.78 + crevice * 0.32);
      cTmp.setRGB(lum * 1.12, lum * 0.96, lum * 0.84);
      iCols[i * 3] = cTmp.r;
      iCols[i * 3 + 1] = cTmp.g;
      iCols[i * 3 + 2] = cTmp.b;
    }
    innerGeo.setAttribute('color', new THREE.BufferAttribute(iCols, 3));
    innerGeo.computeVertexNormals();
    const caveVault = new THREE.Mesh(innerGeo, caveRockMat);
    caveVault.position.set(rf.x - 13.5, -16.05, caveZ);
    scene.add(caveVault);

    // 2. Craggy Ella Mountain Cliff Mass ringing ONLY the EXTERIOR of the cave (zero bright boulders poking into inner walls!)
    const mtnWrapGeos = [];
    const wrapSpecs = [
      // Craggy mountain ridge cap safely ABOVE the cavern ceiling!
      [rf.x - 14.5, -1.6, caveZ, 18.5, 4.4, 12.6, 1.8],
      [rf.x - 22.5, -0.4, caveZ, 11.5, 5.2, 11.4, 2.7],
      // Solid rocky North & South mountain flanks cleanly OUTSIDE the inner cave walls!
      [rf.x - 13.5, -10.8, caveZ - 14.4, 17.5, 7.6, 4.4, 4.4],
      [rf.x - 13.5, -10.8, caveZ + 14.4, 17.5, 7.6, 4.4, 5.9],
      // Jagged natural overhanging rock brow & flanking cliff cheeks framing the wide-open east cave mouth!
      [rf.x + 2.2, -6.2, caveZ, 2.6, 1.8, 9.6, 6.5],
      [rf.x + 2.6, -12.6, caveZ - 9.8, 2.8, 4.6, 2.6, 7.2],
      [rf.x + 2.6, -12.6, caveZ + 9.8, 2.8, 4.6, 2.6, 8.1],
      [rf.x + 2.0, -8.6, caveZ - 8.2, 2.2, 2.4, 2.4, 9.0],
      [rf.x + 2.0, -8.6, caveZ + 8.2, 2.2, 2.4, 2.4, 9.8]
    ];
    wrapSpecs.forEach(([wx, wy, wz, rx, ry, rz, sd]) => {
      const wg = makeCragRock(rx, ry, rz, sd);
      wg.translate(wx, wy, wz);
      mtnWrapGeos.push(wg);
    });
    const caveMtnMesh = new THREE.Mesh(mergeGeometries(mtnWrapGeos), sigiriyaRock);
    caveMtnMesh.castShadow = true;
    caveMtnMesh.receiveShadow = true;
    scene.add(caveMtnMesh);
    mtnWrapGeos.forEach((g0) => g0.dispose());

    // Cohesive dark gneiss back cavern wall sealing the deep sanctum behind x = -29.2
    const backCrag = makeCragRock(3.2, 8.2, 10.6, 11.3);
    backCrag.translate(rf.x - 31.6, -11.5, caveZ);
    scene.add(new THREE.Mesh(backCrag, caveDarkSolidMat));

    // Mossy jungle bushes & hanging tropical vines draping naturally over the jagged cave mouth brow!
    const vineGeos = [];
    for (let v = -3; v <= 3; v++) {
      const vh = 1.4 + Math.abs(v % 2) * 0.9 + (3 - Math.abs(v)) * 0.2;
      const vg = new THREE.CylinderGeometry(0.06, 0.03, vh, 5).toNonIndexed();
      vg.translate(rf.x + 4.2, -8.0 - vh * 0.5 + Math.abs(v) * 0.2, caveZ + v * 1.65);
      vineGeos.push(vg);
    }
    const browBush = new THREE.IcosahedronGeometry(4.2, 0);
    browBush.scale(1.1, 0.55, 2.1);
    browBush.translate(rf.x + 0.5, -3.0, caveZ);
    vineGeos.push(browBush);
    scene.add(new THREE.Mesh(mergeGeometries(vineGeos), foliageDeep));
    vineGeos.forEach((g0) => g0.dispose());

    // 3. Dark Carved Cavern Stone Floor (natural weathered granite flagstones, zero zebra striping!)
    const caveFloorMat = templeFloor.clone();
    caveFloorMat.color.setHex(0x6e6256);
    caveFloorMat.roughness = 0.92;
    const caveFloor = new THREE.Mesh(new THREE.BoxGeometry(33, 0.4, 16.4), caveFloorMat);
    caveFloor.position.set(rf.x - 13.5, -16.05, caveZ);
    caveFloor.receiveShadow = true;
    scene.add(caveFloor);
    addWalkablePad(rf.x - 13.5, -15.85, caveZ, 33, 0.6, 16.4);

    // Solid Inner & Outer Cave Mountain Rock Colliders (zero clipping inside OR outside the cavern!)
    physics.addStaticBox(rf.x - 14.0, -11.5, caveZ - 7.3, 32, 10.5, 2.4, { isFloor: false, solidWall: true, tag: 'cave_n' });
    physics.addStaticBox(rf.x - 14.0, -11.5, caveZ + 7.3, 32, 10.5, 2.4, { isFloor: false, solidWall: true, tag: 'cave_s' });
    physics.addStaticBox(rf.x - 29.2, -11.5, caveZ, 3.2, 10.5, 17.5, { isFloor: false, solidWall: true, tag: 'cave_back' });
    // Outer mountainside skirts so players walking around the exterior cannot clip through the rocky hill!
    physics.addStaticBox(rf.x - 13.5, -12.0, caveZ - 11.4, 30, 9.0, 6.2, { isFloor: false, solidWall: true, tag: 'cave_ext_n' });
    physics.addStaticBox(rf.x - 13.5, -12.0, caveZ + 11.4, 30, 9.0, 6.2, { isFloor: false, solidWall: true, tag: 'cave_ext_s' });

    // 4. Merged Organic Stalactite Clusters, Floor Stalagmites, Sidewall Rock Boulders & Glowing Quartz Crystals!
    const stalGeos = [];
    const crysGeos = [];
    const pedGeos = [];
    for (let i = 0; i < 16; i++) {
      const sx = rf.x - 1.5 - i * 1.75;
      const side = i % 2 === 0 ? -1 : 1;
      // Clustered ceiling stalactites (varied heights & angles!)
      const sz = caveZ + side * (1.8 + (i % 3) * 1.35);
      const sh = 1.4 + (i % 4) * 0.65;
      const st = new THREE.ConeGeometry(0.28 + (i % 3) * 0.14, sh, 6);
      st.rotateX(Math.PI);
      st.translate(sx, -8.8 - sh * 0.3, sz);
      stalGeos.push(st);
      // Natural sidewall boulders & stalagmites hugging the outer edges (leaving wide center aisle open!)
      if (i % 2 === 0) {
        const smH = 1.1 + (i % 3) * 0.65;
        const sm = new THREE.ConeGeometry(0.42 + (i % 2) * 0.25, smH, 6);
        sm.translate(sx, -15.85 + smH * 0.5, caveZ + side * 5.8);
        stalGeos.push(sm);
      }
      if (i % 3 === 0) {
        const cr = new THREE.OctahedronGeometry(0.58, 0);
        cr.scale(0.55, 1.85, 0.55);
        cr.rotateZ(side * 0.18);
        cr.translate(sx, -14.8, caveZ + side * 6.0);
        crysGeos.push(cr);
      }
    }
    for (const tx of [rf.x + 1.5, rf.x - 7.5, rf.x - 16.5, rf.x - 24.5]) {
      for (const tz of [caveZ - 4.8, caveZ + 4.8]) {
        const pg = new THREE.CylinderGeometry(0.28, 0.38, 1.05, 7);
        pg.translate(tx, -15.36, tz);
        pedGeos.push(pg);
        world._addTorch(tx, -14.72, tz, false);
      }
    }
    scene.add(new THREE.Mesh(mergeGeometries(stalGeos), caveDarkSolidMat));
    scene.add(new THREE.Mesh(mergeGeometries(crysGeos), crystalMat));
    scene.add(new THREE.Mesh(mergeGeometries(pedGeos), caveDarkSolidMat));
    [...stalGeos, ...crysGeos, ...pedGeos].forEach((g0) => g0.dispose());

    // Inner Sanctum: Ancient Ravana Surya Yantra Pedestal + Warm Torchlight!
    const sanctumX = rf.x - 24.5; // -136.5
    const yantraDais = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.8, 0.7, 12), sigiriyaBrick);
    yantraDais.position.set(sanctumX, -15.5, caveZ);
    scene.add(yantraDais);
    physics.addStaticCylinder(sanctumX, caveZ, -16, -13, 2.5, 'cave_dais');

    const yantraGroup = new THREE.Group();
    yantraGroup.position.set(sanctumX, -13.6, caveZ);
    const yRing1 = new THREE.Mesh(new THREE.TorusGeometry(1.35, 0.08, 8, 24), goldArmor);
    const yRing2 = new THREE.Mesh(new THREE.TorusGeometry(0.92, 0.07, 8, 20), goldArmor);
    yRing2.rotation.x = Math.PI / 3;
    const yCore = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.48, 0),
      new THREE.MeshStandardMaterial({ color: 0xffe488, emissive: 0xffa828, emissiveIntensity: 2.2, metalness: 0.7, roughness: 0.2 })
    );
    yantraGroup.add(yRing1, yRing2, yCore);
    scene.add(yantraGroup);
    animated.caveYantra = yantraGroup;

    const caveGlow = new THREE.PointLight(0xffb85c, 5.2, 32, 1.35);
    caveGlow.position.set(sanctumX + 3, -12.0, caveZ);
    scene.add(caveGlow);

    for (let k = 0; k < 4; k++) {
      world._addLotusFlower(rf.x + 12 + Math.cos(k * 1.6) * 7, -15.75, rf.z - 6 + Math.sin(k * 1.6) * 7);
    }
    world._addCoconutPalm(rf.x + 26, -16, rf.z - 16, 1.25);
    world._addCoconutPalm(rf.x + 22, -16, rf.z + 18, 1.15);
    world.landmarks.push({ si: 'රාවණ ඇල්ල සහ ගුහාව', en: 'Ravana Falls & Natural Cavern', pos: new THREE.Vector3(rf.x + 6, -16, caveZ), discovered: false });
  }

  // ===========================================================================
  // 8. GALLE DUTCH FORT, LIGHTHOUSE & GOLDEN TROPICAL BEACH (ගාලු කොටුව සහ වෙරළ)
  // ===========================================================================
  {
    const g = new THREE.Vector3(0, -16, 152);

    // Sculpted Organic Curved Golden Beach Cove tapering naturally into the Turquoise Indian Ocean!
    const beachGeo = new THREE.PlaneGeometry(114, 46, 34, 14);
    beachGeo.rotateX(-Math.PI / 2);
    const bPos = beachGeo.attributes.position;
    const bCols = new Float32Array(bPos.count * 3);
    const cDry = new THREE.Color(0xf4dea8);
    const cWet = new THREE.Color(0xa87c42);
    const cTmp = new THREE.Color();
    for (let i = 0; i < bPos.count; i++) {
      const lx = bPos.getX(i);
      const lz = bPos.getZ(i);
      const xNorm = lx / 57; // -1..1
      // Graceful curved southern bay shoreline (sweeping slightly south at cove headlands!)
      const coveCurve = xNorm * xNorm * 6.5 + Math.sin(lx * 0.09) * 1.4;
      const shoreZ = 14.5 + coveCurve; // local Z where dry sand meets turquoise surf
      let y = 0.5;
      if (lz > shoreZ - 4.5) {
        const t = Math.max(0, Math.min(1, (lz - (shoreZ - 4.5)) / 10.5));
        y = 0.5 - t * 1.05; // slopes gently under shallow sea!
      } else {
        // Soft natural coastal dunes along the outer wings (flat around central fort/ramp)
        const dune = Math.max(0, Math.abs(xNorm) - 0.42) * Math.sin(lx * 0.14 + lz * 0.12) * 0.55;
        y = 0.5 + Math.max(0, dune);
      }
      bPos.setY(i, y);
      const wetT = Math.max(0, Math.min(1, (lz - (shoreZ - 5.5)) / 6.5));
      cTmp.copy(cDry).lerp(cWet, wetT);
      bCols[i * 3] = cTmp.r;
      bCols[i * 3 + 1] = cTmp.g;
      bCols[i * 3 + 2] = cTmp.b;
    }
    beachGeo.setAttribute('color', new THREE.BufferAttribute(bCols, 3));
    beachGeo.computeVertexNormals();
    const curvedBeachMat = sandMat.clone();
    curvedBeachMat.vertexColors = true;
    curvedBeachMat.color.setHex(0xffffff);
    const beachSand = new THREE.Mesh(beachGeo, curvedBeachMat);
    beachSand.position.set(g.x, -16.0, g.z + 14.5);
    beachSand.receiveShadow = true;
    scene.add(beachSand);
    addWalkablePad(g.x, -15.5, g.z + 17, 94, 1.0, 24);

    // Shallow Sparkling Turquoise Galle Bay (Walkable knee-deep seabed so Ravana can wade into the ocean freely!)
    const shallowBay = new THREE.Mesh(new THREE.PlaneGeometry(180, 92).rotateX(-Math.PI / 2), tropicalSeaMat);
    shallowBay.position.set(g.x, -15.72, g.z + 72);
    scene.add(shallowBay);
    addWalkablePad(g.x, -16.45, g.z + 55, 160, 1.0, 80);

    // 3 Animated Organic Curved White Ocean Surf / Foam Waves hugging the Galle cove arc!
    for (let w = 0; w < 3; w++) {
      const waveMat = surfFoamMat.clone();
      const waveGeo = new THREE.PlaneGeometry(92 - w * 6, 1.45, 28, 1);
      waveGeo.rotateX(-Math.PI / 2);
      const wp = waveGeo.attributes.position;
      for (let i = 0; i < wp.count; i++) {
        const wx = wp.getX(i);
        const xn = wx / 57;
        wp.setZ(i, wp.getZ(i) + xn * xn * 6.5 + Math.sin(wx * 0.09) * 1.3);
      }
      const wave = new THREE.Mesh(waveGeo, waveMat);
      const baseZ = g.z + 31.2 + w * 2.9;
      wave.position.set(g.x, -15.62, baseZ);
      scene.add(wave);
      animated.surfWaves.push({ mesh: wave, baseZ, phase: w * 0.33 });
    }

    // Helper: Traditional Sri Lankan Wooden Oruwa Outrigger Fishing Boat!
    const addOruwaBoat = (bx, by, bz, yaw, floating = false, withSail = false) => {
      const b = new THREE.Group();
      b.position.set(bx, by, bz);
      b.rotation.y = yaw;
      // Curved teak dugout hull
      const hull = new THREE.Mesh(new THREE.CapsuleGeometry(0.45, 3.8, 6, 10).rotateZ(Math.PI / 2), mats.teakWood);
      hull.scale.set(1.0, 0.72, 0.95);
      hull.position.y = 0.28;
      hull.castShadow = true;
      b.add(hull);
      // Twin arched bamboo outrigger booms (Kolla) + wooden float log!
      for (const ox of [-1.1, 1.1]) {
        const boom = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.3, 6).rotateX(Math.PI / 2), mats.palmBark);
        boom.position.set(ox, 0.48, 1.15);
        b.add(boom);
      }
      const outrigger = new THREE.Mesh(new THREE.CapsuleGeometry(0.14, 3.1, 5, 8).rotateZ(Math.PI / 2), mats.teakWood);
      outrigger.position.set(0, 0.2, 2.25);
      b.add(outrigger);
      if (withSail) {
        const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 3.8, 6), mats.palmBark);
        mast.position.set(0, 2.1, 0);
        b.add(mast);
        const sail = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 2.6), sailMat);
        sail.position.set(0.3, 2.2, -0.05);
        sail.rotation.y = 0.25;
        b.add(sail);
      }
      scene.add(b);
      if (floating) {
        animated.boats.push({ group: b, baseY: by, phase: bx * 0.3 });
      } else {
        physics.addStaticBox(bx, by + 0.6, bz, 4.4, 1.4, 2.2, { isFloor: false, solidWall: true, tag: 'oruwa' });
      }
    };
    addOruwaBoat(g.x - 16.5, -15.48, g.z + 23.5, 0.35, false, false); // Right beside the Coastal Boat Builder!
    addOruwaBoat(g.x + 15.5, -15.48, g.z + 24.0, -0.42, false, true); // Resting on east golden sand with sail!
    addOruwaBoat(g.x + 6.5, -15.72, g.z + 36.5, 0.22, true, true);    // Bobbing gently in turquoise Galle bay!

    // Coastal Woven Palm-Thatch Beach Cabana (Pol-Athu Maduwa) + Coastal Boulders
    const hutX = g.x + 24;
    const hutZ = g.z + 20;
    for (const [px, pz] of [[-1.6, -1.4], [1.6, -1.4], [-1.6, 1.4], [1.6, 1.4]]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 2.7, 6), mats.teakWood);
      post.position.set(hutX + px, -14.15, hutZ + pz);
      scene.add(post);
      physics.addStaticCylinder(hutX + px, hutZ + pz, -15.5, -12.6, 0.16, 'post');
    }
    const thatchRoof = new THREE.Mesh(new THREE.ConeGeometry(3.2, 1.4, 4), thatchMat);
    thatchRoof.position.set(hutX, -12.2, hutZ);
    thatchRoof.rotation.y = Math.PI / 4;
    scene.add(thatchRoof);

    // Clustered Angular Coastal Granite Boulders seated firmly in the golden sand (no round spheres!)
    for (const [rx, rz, rr] of [[-32, g.z + 25, 2.5], [35, g.z + 23, 2.8], [-25, g.z + 29, 1.8]]) {
      const cg = new THREE.Group();
      cg.position.set(rx, -15.65, rz);
      const rMain = new THREE.Mesh(new THREE.IcosahedronGeometry(rr, 0), sigiriyaRock);
      rMain.scale.set(1.3, 0.62, 1.05);
      rMain.position.y = rr * 0.28;
      rMain.rotation.set(0.18, rx * 0.4, 0.1);
      cg.add(rMain);
      const rSide = new THREE.Mesh(new THREE.IcosahedronGeometry(rr * 0.68, 0), sigiriyaRock);
      rSide.scale.set(1.15, 0.55, 1.0);
      rSide.position.set(rr * 0.65, rr * 0.16, rr * 0.3);
      rSide.rotation.set(-0.2, rz * 0.3, 0.15);
      cg.add(rSide);
      scene.add(cg);
      physics.addStaticCylinder(rx, rz, -16, -12, rr * 1.15, 'beach_rock');
    }

    // Sea Bastion Ramparts + Solid Wall Colliders (with open south stairway ramp down to the beach!)
    const bastion = new THREE.Mesh(new THREE.BoxGeometry(44, 4.6, 32), sigiriyaRock);
    bastion.position.set(g.x, -13.7, g.z);
    bastion.receiveShadow = true;
    bastion.castShadow = true;
    scene.add(bastion);
    addWalkablePad(g.x, -11.4, g.z, 44, 4.6, 32);
    physics.addStaticBox(g.x - 13, -13.7, g.z, 18, 4.3, 32, { isFloor: false, solidWall: true });
    physics.addStaticBox(g.x + 13, -13.7, g.z, 18, 4.3, 32, { isFloor: false, solidWall: true });
    physics.addStaticBox(g.x, -13.7, g.z - 2, 8, 4.3, 28, { isFloor: false, solidWall: true });

    // Grounded Architectural Stone Stair-Ramp MERGED into 1 draw call (saves 7 draw calls!)
    const gStepGeos = [];
    for (let s = 0; s < 8; s++) {
      const t = (s + 0.5) / 8;
      const topY = -11.4 - t * 4.1;
      const sz = g.z + 16.0 + t * 8.0;
      const h = Math.max(0.45, topY - -15.8);
      const sg = new THREE.BoxGeometry(7.2, h, 1.15);
      sg.translate(g.x, -15.8 + h * 0.5, sz);
      gStepGeos.push(sg);
    }
    const gStepsMesh = new THREE.Mesh(mergeGeometries(gStepGeos), templeFloor);
    gStepsMesh.receiveShadow = true;
    scene.add(gStepsMesh);
    gStepGeos.forEach((sg) => sg.dispose());
    const gSlope = Math.atan2(4.1, 8.0);
    for (const side of [-1, 1]) {
      const parapet = new THREE.Mesh(new THREE.BoxGeometry(0.62, 1.35, 9.2), sigiriyaRock);
      parapet.position.set(g.x + side * 3.85, -13.35, g.z + 20.0);
      parapet.rotation.x = gSlope;
      parapet.castShadow = true;
      scene.add(parapet);
      physics.addStaticBox(g.x + side * 3.9, -13.4, g.z + 20.0, 0.75, 4.5, 8.2, { isFloor: false, solidWall: true });
    }
    physics.addRamp(g.x - 3.55, g.x + 3.55, g.z + 15.9, -11.4, g.z + 24.0, -15.5);

    // Iconic Snow-White Galle Lighthouse on Stepped Plinth + Glowing Lantern Chamber & Rotating Golden Beacon!
    const lhPlinth = new THREE.Mesh(new THREE.CylinderGeometry(3.0, 3.4, 1.2, 8), templeFloor);
    lhPlinth.position.set(g.x + 12, -10.8, g.z + 6);
    scene.add(lhPlinth);
    const tower = new THREE.Mesh(new THREE.CylinderGeometry(1.65, 2.45, 21.2, 16), whiteLime);
    tower.position.set(g.x + 12, 0.0, g.z + 6);
    tower.castShadow = true;
    scene.add(tower);
    physics.addStaticCylinder(g.x + 12, g.z + 6, -11.4, 14, 2.95, 'lighthouse');

    const gallery = new THREE.Mesh(new THREE.CylinderGeometry(2.35, 2.0, 0.9, 14), darkMetal);
    gallery.position.set(g.x + 12, 10.6, g.z + 6);
    scene.add(gallery);

    const lanternGlass = new THREE.Mesh(
      new THREE.CylinderGeometry(1.45, 1.45, 1.7, 12),
      new THREE.MeshStandardMaterial({ color: 0xfff0b8, emissive: 0xffd268, emissiveIntensity: 1.6, roughness: 0.15 })
    );
    lanternGlass.position.set(g.x + 12, 11.75, g.z + 6);
    scene.add(lanternGlass);

    const cap = new THREE.Mesh(new THREE.ConeGeometry(2.05, 2.5, 12), roofClay);
    cap.position.set(g.x + 12, 13.75, g.z + 6);
    scene.add(cap);

    const beamGroup = new THREE.Group();
    beamGroup.position.set(g.x + 12, 11.75, g.z + 6);
    const beamCone = new THREE.Mesh(
      new THREE.ConeGeometry(4.2, 34, 12, 1, true).rotateX(Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: 0xffe694, transparent: true, opacity: 0.24, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    beamCone.position.z = 17;
    beamGroup.add(beamCone);
    scene.add(beamGroup);
    animated.lighthouseBeam = beamGroup;

    // Historic Galle Fort Clock Tower (with recessed clock face & crenellated cornice)
    const clockT = new THREE.Mesh(new THREE.BoxGeometry(3.4, 14, 3.4), templeFloor);
    clockT.position.set(g.x - 14, -4.4, g.z - 8);
    scene.add(clockT);
    const clockCornice = new THREE.Mesh(new THREE.BoxGeometry(3.9, 0.7, 3.9), sigiriyaRock);
    clockCornice.position.set(g.x - 14, 2.75, g.z - 8);
    scene.add(clockCornice);
    const clockFace = new THREE.Mesh(new THREE.CircleGeometry(0.95, 14), whiteLime);
    clockFace.position.set(g.x - 14, 0.5, g.z - 6.26);
    scene.add(clockFace);
    physics.addStaticBox(g.x - 14, -4.4, g.z - 8, 3.8, 14.4, 3.8, { isFloor: false, solidWall: true });

    // Polished Galle Dutch Heritage Houses MERGED by material (4 draw calls instead of 36!)
    const windowMat = new THREE.MeshStandardMaterial({ color: 0x3b2618, roughness: 0.7 });
    const hWhiteGeos = [];
    const hWinGeos = [];
    const hRoofGeos = [];
    const hPlinthGeos = [];
    for (let h = 0; h < 3; h++) {
      const hx = g.x - 5.2 + h * 7.8;
      const hz = g.z - 5.2;
      const pl = new THREE.BoxGeometry(7.2, 0.35, 6.4);
      pl.translate(hx, -11.22, hz + 0.3);
      hPlinthGeos.push(pl);

      const hs = new THREE.BoxGeometry(6.8, 3.5, 5.2);
      hs.translate(hx, -9.45, hz);
      hWhiteGeos.push(hs);

      const dr = new THREE.BoxGeometry(1.15, 2.25, 0.14);
      dr.translate(hx, -10.1, hz + 2.62);
      hWinGeos.push(dr);
      for (const wx of [-2.05, 2.05]) {
        const wn = new THREE.BoxGeometry(1.0, 1.25, 0.14);
        wn.translate(hx + wx, -9.4, hz + 2.62);
        hWinGeos.push(wn);
      }
      for (const cx of [-3.1, -1.05, 1.05, 3.1]) {
        const cl = new THREE.CylinderGeometry(0.11, 0.13, 3.2, 7);
        cl.translate(hx + cx, -9.55, hz + 3.25);
        hWhiteGeos.push(cl);
      }
      const rf = new THREE.ConeGeometry(5.55, 2.2, 4);
      rf.rotateY(Math.PI / 4);
      rf.scale(1.06, 1.0, 0.96);
      rf.translate(hx, -6.65, hz + 0.32);
      hRoofGeos.push(rf);
      physics.addStaticBox(hx, -9.5, hz + 0.3, 7.2, 3.8, 6.5, { isFloor: false, solidWall: true });
    }
    scene.add(new THREE.Mesh(mergeGeometries(hPlinthGeos), templeFloor));
    const hWhiteMesh = new THREE.Mesh(mergeGeometries(hWhiteGeos), whiteLime);
    hWhiteMesh.castShadow = true;
    scene.add(hWhiteMesh);
    scene.add(new THREE.Mesh(mergeGeometries(hWinGeos), windowMat));
    const hRoofMesh = new THREE.Mesh(mergeGeometries(hRoofGeos), roofClay);
    hRoofMesh.castShadow = true;
    scene.add(hRoofMesh);
    [...hPlinthGeos, ...hWhiteGeos, ...hWinGeos, ...hRoofGeos].forEach((g0) => g0.dispose());

    world._addCoconutPalm(g.x + 25, -15.5, g.z + 12, 1.2);
    world._addCoconutPalm(g.x - 24, -15.5, g.z + 14, 1.15);
    world._addCoconutPalm(g.x - 22, -15.5, g.z + 23, 1.1);
    world._addCoconutPalm(g.x + 29, -15.5, g.z + 22, 1.18);
    world.landmarks.push({ si: 'ගාලු කොටුව', en: 'Galle Fort & Golden Beach', pos: new THREE.Vector3(g.x, -11, g.z), discovered: false });
  }

  // ===========================================================================
  // 9. DAMBULLA GOLDEN ROCK TEMPLE (දඹුල්ල රන්ගිරි) — Far North (0, -16, -172)
  // ===========================================================================
  {
    const d = new THREE.Vector3(0, -16, -172);
    // Massive Sloped Granite Cave Ridge + Flared Side-Shoulder Rock Colliders!
    const domeRock = new THREE.Mesh(new THREE.SphereGeometry(32, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.5), sigiriyaRock);
    domeRock.position.set(d.x, -16, d.z - 18);
    domeRock.scale.set(1.4, 0.95, 0.85);
    scene.add(domeRock);
    physics.addStaticCylinder(d.x, d.z - 18, -16, 16, 26.8, 'dambulla_rock');
    physics.addStaticCylinder(d.x - 23, d.z - 18, -16, 8, 19.2, 'dambulla_rock_w');
    physics.addStaticCylinder(d.x + 23, d.z - 18, -16, 8, 19.2, 'dambulla_rock_e');

    // Iconic White Colonnaded Cave Temple Veranda carved along the cliff face!
    const veranda = new THREE.Mesh(new THREE.BoxGeometry(28, 5.2, 6.5), whiteLime);
    veranda.position.set(d.x, -6.0, d.z + 4);
    scene.add(veranda);
    const vRoof = new THREE.Mesh(new THREE.BoxGeometry(29.5, 1.2, 7.8), roofClay);
    vRoof.position.set(d.x, -3.0, d.z + 4);
    scene.add(vRoof);

    // Golden Rangiri Dambulla Pavilion + Walkable South Ramp & Solid Base Walls!
    const baseCourt = new THREE.Mesh(new THREE.BoxGeometry(30, 1.4, 22), templeFloor);
    baseCourt.position.set(d.x, -15.3, d.z + 18);
    scene.add(baseCourt);
    addWalkablePad(d.x, -14.6, d.z + 18, 30, 1.6, 22);
    physics.addStaticBox(d.x - 9.5, -15.4, d.z + 18, 11, 1.3, 21.8, { isFloor: false, solidWall: true });
    physics.addStaticBox(d.x + 9.5, -15.4, d.z + 18, 11, 1.3, 21.8, { isFloor: false, solidWall: true });
    const dStep = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.8, 3.6), templeFloor);
    dStep.position.set(d.x, -15.35, d.z + 30.6);
    dStep.rotation.x = Math.atan2(1.4, 3.6);
    scene.add(dStep);
    physics.addRamp(d.x - 3.6, d.x + 3.6, d.z + 28.8, -14.6, d.z + 32.4, -16.0);

    const goldHall = new THREE.Mesh(new THREE.BoxGeometry(12, 5.0, 9), goldArmor);
    goldHall.position.set(d.x, -12.1, d.z + 16);
    scene.add(goldHall);
    physics.addStaticBox(d.x, -12.1, d.z + 16, 12.2, 5.2, 9.2, { isFloor: false, solidWall: true });
    const goldMonument = new THREE.Mesh(new THREE.ConeGeometry(4.2, 10.5, 12), goldArmor);
    goldMonument.position.set(d.x, -4.4, d.z + 16);
    scene.add(goldMonument);

    world.landmarks.push({ si: 'රන්ගිරි දඹුල්ල', en: 'Dambulla Rock Temple', pos: new THREE.Vector3(d.x, -14, d.z + 16), discovered: false });
  }

  // ===========================================================================
  // 10. KONESWARAM TEMPLE & SWAMI ROCK (කෝණේශ්වරම්) — Far East Cliff (168, 10, -56)
  // ===========================================================================
  {
    const c = new THREE.Vector3(168, 10, -56);
    // Dramatic Sheer Swami Rock Headland Cliff jutting over the East Sea!
    const cliff = new THREE.Mesh(new THREE.CylinderGeometry(18.6, 26.5, 26, 16), sigiriyaRock);
    cliff.position.set(c.x, -3, c.z);
    cliff.castShadow = true;
    scene.add(cliff);
    physics.addStaticCylinder(c.x, c.z, -16, -3.0, 25.8, 'swami_rock_base');
    physics.addStaticCylinder(c.x, c.z, -3.0, 9.4, 21.0, 'swami_rock');

    // Flush-seated Temple Deck + Perimeter Parapet Ring cleanly aligned inside Swami Rock rim!
    const topDeck = new THREE.Mesh(new THREE.CylinderGeometry(17.2, 17.8, 1.2, 18), templeFloor);
    topDeck.position.set(c.x, 9.6, c.z);
    topDeck.receiveShadow = true;
    scene.add(topDeck);
    const kParapet = new THREE.Mesh(new THREE.TorusGeometry(16.8, 0.36, 6, 24).rotateX(Math.PI / 2), whiteLime);
    kParapet.position.set(c.x, 10.45, c.z);
    scene.add(kParapet);
    addWalkablePad(c.x, 10.2, c.z, 30, 2.4, 30);

    // Vivid Tiered Ornate Gopuram Tower (Crimson, Gold & Turquoise accents!)
    const gopColors = [0xd43d26, 0xe8a832, 0x1e8a7a, 0xe8a832, 0xd43d26];
    gopColors.forEach((hex, idx) => {
      const w = 9.0 - idx * 1.45;
      const tier = new THREE.Mesh(
        new THREE.BoxGeometry(w, 2.4, w * 0.72),
        new THREE.MeshStandardMaterial({ color: hex, roughness: 0.45, metalness: 0.25 })
      );
      tier.position.set(c.x, 11.4 + idx * 2.35, c.z);
      tier.castShadow = true;
      scene.add(tier);
    });
    physics.addStaticBox(c.x, 16.5, c.z, 9.2, 12.5, 6.8, { isFloor: false, solidWall: true });
    const kalasa = new THREE.Mesh(new THREE.ConeGeometry(1.1, 3.2, 8), goldArmor);
    kalasa.position.set(c.x, 24.4, c.z);
    scene.add(kalasa);

    // Tall Golden Temple Flagstaff (Kodi Gasa) overlooking the ocean
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.28, 11, 8), goldArmor);
    mast.position.set(c.x - 9, 15.6, c.z);
    scene.add(mast);
    physics.addStaticCylinder(c.x - 9, c.z, 10.2, 21.2, 0.35, 'flagstaff');

    world.landmarks.push({ si: 'කෝණේශ්වරම්', en: 'Koneswaram • Trincomalee', pos: c, discovered: false });
  }

  // Extra Trunked Giant Banyan / Rainforest Groves with Solid Colliders (no floating blobs!)
  const groves = [
    [-52, -16, -12], [54, -16, -18], [-48, -16, -98], [52, -16, -94],
    [18, -16, 62], [-22, -16, 66], [124, -16, -24], [-128, -16, 12],
    [45, -16, 112], [-56, -16, 108]
  ];
  groves.forEach(([gx, gy, gz], idx) => {
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 1.15, 5.2, 8), palmBark);
    trunk.position.set(gx, gy + 2.6, gz);
    scene.add(trunk);
    const canopy = new THREE.Mesh(
      new THREE.IcosahedronGeometry(4.2 + (idx % 3) * 0.9, 0),
      idx % 2 === 0 ? foliageBright : foliageDeep
    );
    canopy.position.set(gx, gy + 6.4, gz);
    canopy.scale.set(1.3, 0.72, 1.3);
    scene.add(canopy);
    physics.addStaticCylinder(gx, gz, gy - 0.5, gy + 6.5, 1.15, 'grove_trunk');
    world._addCoconutPalm(gx + 5.5, gy, gz + 4.5, 1.22);
  });

  return animated;
}
