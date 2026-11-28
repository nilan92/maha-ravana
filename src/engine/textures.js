import * as THREE from 'three';
import { attachWaves } from './realism.js';

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function finalizeTexture(canvas, { repeatX = 1, repeatY = 1, srgb = true, clamp = false } = {}) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = clamp ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
  tex.wrapT = clamp ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Convert any grayscale height canvas into a true tangent-space RGB Normal Map (huge PBR realism boost!)
function heightToNormalCanvas(heightCanvas, strength = 2.4) {
  const w = heightCanvas.width;
  const h = heightCanvas.height;
  const src = heightCanvas.getContext('2d').getImageData(0, 0, w, h).data;
  const outC = makeCanvas(w, h);
  const outCtx = outC.getContext('2d');
  const dst = outCtx.createImageData(w, h);
  const d = dst.data;

  const sample = (x, y) => {
    const cx = ((x % w) + w) % w;
    const cy = ((y % h) + h) % h;
    return src[(cy * w + cx) * 4] / 255;
  };

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const dx = (sample(x + 1, y) - sample(x - 1, y)) * strength;
      const dy = (sample(x, y + 1) - sample(x, y - 1)) * strength;
      const nz = 1.0;
      const invLen = 1 / Math.sqrt(dx * dx + dy * dy + nz * nz);
      const idx = (y * w + x) * 4;
      d[idx] = Math.round((-dx * invLen * 0.5 + 0.5) * 255);
      d[idx + 1] = Math.round((-dy * invLen * 0.5 + 0.5) * 255);
      d[idx + 2] = Math.round((nz * invLen * 0.5 + 0.5) * 255);
      d[idx + 3] = 255;
    }
  }
  outCtx.putImageData(dst, 0, 0);
  return outC;
}

export function createGoldenHourEnvironment(renderer) {
  // Afternoon Heladiva IBL. The sun sits in the same quadrant as the key light
  // so gold, wet stone, and water pick up one consistent highlight.
  const envScene = new THREE.Scene();
  const skyGeo = new THREE.SphereGeometry(40, 32, 20);
  const c = makeCanvas(512, 256);
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0.0, '#1d4f92');
  g.addColorStop(0.28, '#6eabe0');
  g.addColorStop(0.48, '#f2d7a4');
  g.addColorStop(0.62, '#fff1cf');
  g.addColorStop(0.78, '#8aa56a');
  g.addColorStop(1.0, '#2d4630');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 256);

  const sunG = ctx.createRadialGradient(360, 92, 2, 360, 92, 78);
  sunG.addColorStop(0, 'rgba(255,255,246,1)');
  sunG.addColorStop(0.18, 'rgba(255,236,186,0.95)');
  sunG.addColorStop(0.55, 'rgba(255,196,120,0.35)');
  sunG.addColorStop(1, 'rgba(255,190,110,0)');
  ctx.fillStyle = sunG;
  ctx.fillRect(240, 10, 220, 180);

  const envTex = new THREE.CanvasTexture(c);
  envTex.colorSpace = THREE.SRGBColorSpace;
  envScene.add(new THREE.Mesh(skyGeo, new THREE.MeshBasicMaterial({ map: envTex, side: THREE.BackSide })));

  if (renderer.isWebGPURenderer) {
    envTex.mapping = THREE.EquirectangularReflectionMapping;
    skyGeo.dispose();
    return envTex;
  }
  const pmrem = new THREE.PMREMGenerator(renderer);
  const rt = pmrem.fromScene(envScene, 0.035);
  envTex.dispose();
  skyGeo.dispose();
  pmrem.dispose();
  return rt.texture;
}

export function bindPbr(mat, files, repeat, onDone = null, opts = {}) {
  let left = opts.skipRoughness ? 2 : 3;
  const done = () => {
    left -= 1;
    if (left <= 0 && onDone) onDone();
  };
  const loader = new THREE.TextureLoader();
  const finish = (tex, srgb) => {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeat, repeat);
    tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    tex.anisotropy = 4;
    return tex;
  };
  loader.load(files.color, (tex) => {
    mat.map = finish(tex, true);
    mat.needsUpdate = true;
    done();
  }, undefined, done);
  loader.load(files.normal, (tex) => {
    mat.normalMap = finish(tex, false);
    const nScale = opts.normalScale ?? 1;
    mat.normalScale.set(nScale, nScale);
    mat.needsUpdate = true;
    done();
  }, undefined, done);
  if (!opts.skipRoughness) {
    loader.load(files.rough, (tex) => {
      mat.roughnessMap = finish(tex, false);
      mat.roughness = 1;
      mat.needsUpdate = true;
      done();
    }, undefined, done);
  }
  if (opts.metalness != null) mat.metalness = opts.metalness;
  if (opts.roughness != null) mat.roughness = opts.roughness;
  if (opts.normalScale != null) mat.normalScale.set(opts.normalScale, opts.normalScale);
}

export function loadHeladivaSky(renderer, scene, world) {
  world.flatEnv = scene.environment;
  const loader = new THREE.TextureLoader();
  const adopt = (url, slot) => {
    loader.load(url, (tex) => {
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.mapping = THREE.EquirectangularReflectionMapping;
      let env = tex;
      if (!renderer.isWebGPURenderer) {
        const pmrem = new THREE.PMREMGenerator(renderer);
        env = pmrem.fromEquirectangular(tex).texture;
        tex.dispose();
        pmrem.dispose();
      }
      world[slot] = env;
      if (world.currentVista && !['moonlit', 'temple'].includes(world.currentVista)) {
        scene.environment = slot === 'duskEnv' && ['golden', 'sunset', 'village'].includes(world.currentVista)
          ? env
          : world.dayEnv || env;
      } else if (!world.currentVista) {
        scene.environment = world.dayEnv || env;
      }
    });
  };
  adopt('/textures/hdri/kiara_1_dawn.jpg', 'dayEnv');
  adopt('/textures/hdri/spruit_sunrise.jpg', 'duskEnv');
}

// Loads a lightweight AI-generated photorealistic texture AND computes its tangent-space Normal Map on the fly!
function applyAITexture(url, matsList, { repeatX = 1, repeatY = 1, normalStrength = 2.4, onDone = null } = {}) {
  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.onload = () => {
    const tex = new THREE.Texture(img);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    tex.needsUpdate = true;

    // Derive crisp 256x256 tangent-space normal map from AI luminance!
    let normTex = null;
    if (normalStrength > 0) {
      const hc = makeCanvas(256, 256);
      const hctx = hc.getContext('2d');
      hctx.drawImage(img, 0, 0, 256, 256);
      normTex = finalizeTexture(heightToNormalCanvas(hc, normalStrength), { repeatX, repeatY, srgb: false });
    }

    matsList.forEach((m) => {
      const oldMap = m.map;
      const oldNorm = m.normalMap;
      m.map = tex;
      if (normTex && 'normalMap' in m) {
        m.normalMap = normTex;
      }
      m.needsUpdate = true;
      // Free replaced procedural canvas textures from mobile VRAM immediately!
      if (oldMap && oldMap !== tex && oldMap.image instanceof HTMLCanvasElement) oldMap.dispose();
      if (oldNorm && oldNorm !== normTex && oldNorm.image instanceof HTMLCanvasElement) oldNorm.dispose();
    });
    if (onDone) onDone();
  };
  img.onerror = () => {
    if (onDone) onDone();
  };
  img.src = url;
}

export function createMaterialLibrary(onTextureProgress = null) {
  const rand = mulberry32(250088);

  // 1. Realistic Warm Sri Lankan Bronze Skin (Color + Subtle Pore Bump + Roughness Variation)
  const skinC = makeCanvas(256, 256);
  const skinB = makeCanvas(256, 256);
  const skCtx = skinC.getContext('2d');
  const skbCtx = skinB.getContext('2d');

  const skinGrad = skCtx.createLinearGradient(0, 0, 0, 256);
  skinGrad.addColorStop(0, '#96603e');
  skinGrad.addColorStop(0.5, '#875133');
  skinGrad.addColorStop(1, '#6f3f26');
  skCtx.fillStyle = skinGrad;
  skCtx.fillRect(0, 0, 256, 256);

  skbCtx.fillStyle = '#808080';
  skbCtx.fillRect(0, 0, 256, 256);

  // Micro skin tone variation & warm blood-flow warmth
  for (let i = 0; i < 1800; i++) {
    const x = rand() * 256;
    const y = rand() * 256;
    const r = 1 + rand() * 3.2;
    skCtx.fillStyle = rand() > 0.5 ? 'rgba(195,125,85,0.06)' : 'rgba(65,30,15,0.07)';
    skCtx.beginPath();
    skCtx.arc(x, y, r, 0, Math.PI * 2);
    skCtx.fill();

    const bv = Math.floor(115 + rand() * 28);
    skbCtx.fillStyle = `rgba(${bv},${bv},${bv},0.3)`;
    skbCtx.fillRect(x, y, 1.5, 1.5);
  }
  const skinMap = finalizeTexture(skinC, { srgb: true });
  const skinBump = finalizeTexture(skinB, { srgb: false });

  // 1b. Detailed 512x512 Realistic Sri Lankan Royal Face Texture (for SphereGeometry UV: u=0.25 is +Z front!)
  const faceC = makeCanvas(512, 512);
  const fc = faceC.getContext('2d');
  // Base warm Sri Lankan bronze skin tone
  const fGrad = fc.createLinearGradient(0, 0, 0, 512);
  fGrad.addColorStop(0.0, '#181210'); // hair crown top
  fGrad.addColorStop(0.24, '#1b1411');
  fGrad.addColorStop(0.28, '#935c3b'); // forehead
  fGrad.addColorStop(0.55, '#8a5233'); // mid-face
  fGrad.addColorStop(0.76, '#6e3d24'); // lower jaw
  fGrad.addColorStop(1.0, '#5a301c');
  fc.fillStyle = fGrad;
  fc.fillRect(0, 0, 512, 512);

  // Subtle natural skin shading & warmth across face
  for (let i = 0; i < 1600; i++) {
    const x = rand() * 512;
    const y = 130 + rand() * 320;
    fc.fillStyle = rand() > 0.5 ? 'rgba(210,140,95,0.05)' : 'rgba(55,25,12,0.06)';
    fc.beginPath();
    fc.arc(x, y, 2 + rand() * 5, 0, Math.PI * 2);
    fc.fill();
  }

  // Note: Three.js SphereGeometry UV has +Z centered at u = 0.25 (x = 128) or u = 0.75; we rotate head -PI/2 Y so u = 0.5 (x = 256) is dead-center front!
  const fcx = 256;

  // Soft dark hair framing sides & back of head (leaving face oval open around x=256)
  fc.fillStyle = '#17110f';
  fc.fillRect(0, 0, 152, 420);
  fc.fillRect(360, 0, 152, 420);
  // Natural hairline curve on forehead
  fc.beginPath();
  fc.ellipse(fcx, 128, 118, 42, 0, Math.PI, Math.PI * 2);
  fc.fill();

  // Warm cheek & nose highlight + orbital eye-socket ambient occlusion
  for (const s of [-1, 1]) {
    const sockG = fc.createRadialGradient(fcx + s * 36, 232, 3, fcx + s * 36, 232, 30);
    sockG.addColorStop(0, 'rgba(38, 18, 10, 0.58)');
    sockG.addColorStop(1, 'rgba(38, 18, 10, 0)');
    fc.fillStyle = sockG;
    fc.beginPath();
    fc.arc(fcx + s * 36, 232, 30, 0, Math.PI * 2);
    fc.fill();

    // Cheekbone warm sunlit glow
    const chG = fc.createRadialGradient(fcx + s * 52, 272, 2, fcx + s * 52, 272, 28);
    chG.addColorStop(0, 'rgba(215, 148, 100, 0.25)');
    chG.addColorStop(1, 'rgba(215, 148, 100, 0)');
    fc.fillStyle = chG;
    fc.beginPath();
    fc.arc(fcx + s * 52, 272, 28, 0, Math.PI * 2);
    fc.fill();
  }

  // Subtle Sri Lankan royal golden forehead tilak/emblem
  fc.fillStyle = '#e8b64a';
  fc.beginPath();
  fc.moveTo(fcx, 174);
  fc.lineTo(fcx + 7, 192);
  fc.lineTo(fcx, 206);
  fc.lineTo(fcx - 7, 192);
  fc.closePath();
  fc.fill();

  // Fierce sculpted arched eyebrows
  fc.strokeStyle = '#150f0d';
  fc.lineCap = 'round';
  fc.lineWidth = 7;
  for (const s of [-1, 1]) {
    fc.beginPath();
    fc.moveTo(fcx + s * 14, 217);
    fc.quadraticCurveTo(fcx + s * 38, 206, fcx + s * 62, 216);
    fc.stroke();
  }

  // Expressive Realistic Eyes (almond eyelids, warm sclera, rich dark-amber iris, crisp white specular catchlight!)
  for (const s of [-1, 1]) {
    const ex = fcx + s * 37;
    const ey = 235;
    // Upper lash shadow
    fc.fillStyle = '#160d0a';
    fc.beginPath();
    fc.ellipse(ex, ey - 2, 19, 10, s * -0.08, 0, Math.PI * 2);
    fc.fill();
    // Sclera
    fc.fillStyle = '#efe7dc';
    fc.beginPath();
    fc.ellipse(ex, ey, 16, 7.2, s * -0.06, 0, Math.PI * 2);
    fc.fill();
    // Deep warm amber-brown iris
    fc.fillStyle = '#47250e';
    fc.beginPath();
    fc.arc(ex, ey, 7.2, 0, Math.PI * 2);
    fc.fill();
    // Golden inner iris ring
    fc.strokeStyle = '#b56e22';
    fc.lineWidth = 1.6;
    fc.beginPath();
    fc.arc(ex, ey, 4.8, 0, Math.PI * 2);
    fc.stroke();
    // Pupil
    fc.fillStyle = '#090605';
    fc.beginPath();
    fc.arc(ex, ey, 3.4, 0, Math.PI * 2);
    fc.fill();
    // Crisp glossy eye catchlight!
    fc.fillStyle = '#ffffff';
    fc.beginPath();
    fc.arc(ex + 2.4, ey - 2.2, 1.8, 0, Math.PI * 2);
    fc.fill();
  }

  // Sculpted Nose Bridge Highlight & Nostril Shadow
  const noseG = fc.createLinearGradient(fcx, 224, fcx, 286);
  noseG.addColorStop(0, 'rgba(220,160,115,0.22)');
  noseG.addColorStop(1, 'rgba(235,175,125,0.34)');
  fc.fillStyle = noseG;
  fc.beginPath();
  fc.moveTo(fcx - 5, 226);
  fc.lineTo(fcx + 5, 226);
  fc.lineTo(fcx + 9, 282);
  fc.lineTo(fcx - 9, 282);
  fc.closePath();
  fc.fill();
  fc.fillStyle = 'rgba(40,18,10,0.45)';
  fc.beginPath();
  fc.ellipse(fcx - 10, 286, 5, 3, 0, 0, Math.PI * 2);
  fc.ellipse(fcx + 10, 286, 5, 3, 0, 0, Math.PI * 2);
  fc.fill();

  // Groomed Royal Sri Lankan Beard (soft blended hairline along jaw & chin — no harsh blob!)
  const beardG = fc.createRadialGradient(fcx, 368, 28, fcx, 358, 108);
  beardG.addColorStop(0, 'rgba(20, 14, 12, 0.96)');
  beardG.addColorStop(0.68, 'rgba(24, 16, 13, 0.88)');
  beardG.addColorStop(1, 'rgba(24, 16, 13, 0)');
  fc.fillStyle = beardG;
  fc.beginPath();
  fc.ellipse(fcx, 362, 102, 74, 0, 0, Math.PI * 2);
  fc.fill();

  // Regal Curved Mustache
  fc.strokeStyle = '#140e0c';
  fc.lineWidth = 10;
  fc.lineCap = 'round';
  for (const s of [-1, 1]) {
    fc.beginPath();
    fc.moveTo(fcx, 303);
    fc.quadraticCurveTo(fcx + s * 28, 297, fcx + s * 52, 314);
    fc.stroke();
  }

  // Defined Noble Lips
  fc.fillStyle = '#6c3428';
  fc.beginPath();
  fc.ellipse(fcx, 322, 22, 6.5, 0, 0, Math.PI * 2);
  fc.fill();
  fc.strokeStyle = 'rgba(25, 10, 8, 0.65)';
  fc.lineWidth = 2;
  fc.beginPath();
  fc.moveTo(fcx - 21, 322);
  fc.lineTo(fcx + 21, 322);
  fc.stroke();

  const faceMap = finalizeTexture(faceC, { srgb: true, clamp: true });

  // 2. Hammered Hela Royal Gold (Filigree + Lotus Motifs)
  const goldC = makeCanvas(256, 256);
  const goldB = makeCanvas(256, 256);
  const gCtx = goldC.getContext('2d');
  const gbCtx = goldB.getContext('2d');

  const gGrad = gCtx.createLinearGradient(0, 0, 256, 256);
  gGrad.addColorStop(0, '#d6a03d');
  gGrad.addColorStop(0.45, '#f7d577');
  gGrad.addColorStop(1, '#9e6b1e');
  gCtx.fillStyle = gGrad;
  gCtx.fillRect(0, 0, 256, 256);
  gbCtx.fillStyle = '#808080';
  gbCtx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 550; i++) {
    const x = rand() * 256;
    const y = rand() * 256;
    const r = 2 + rand() * 6;
    gbCtx.fillStyle = `rgba(${115 + Math.floor(rand() * 50)},${115 + Math.floor(rand() * 50)},${115 + Math.floor(rand() * 50)},0.35)`;
    gbCtx.beginPath();
    gbCtx.arc(x, y, r, 0, Math.PI * 2);
    gbCtx.fill();
  }
  // Traditional Sri Lankan Liyavela / Lotus filigree bands
  gCtx.strokeStyle = 'rgba(85,48,10,0.48)';
  gbCtx.strokeStyle = '#e6e6e6';
  gCtx.lineWidth = 2.5;
  gbCtx.lineWidth = 2.5;
  for (const y of [22, 128, 234]) {
    gCtx.beginPath();
    gCtx.moveTo(0, y);
    gCtx.lineTo(256, y);
    gCtx.stroke();
    gbCtx.beginPath();
    gbCtx.moveTo(0, y);
    gbCtx.lineTo(256, y);
    gbCtx.stroke();
  }
  for (let x = 8; x < 256; x += 24) {
    gbCtx.beginPath();
    gbCtx.arc(x, 38, 7, 0, Math.PI * 2);
    gbCtx.stroke();
    gbCtx.beginPath();
    gbCtx.arc(x, 218, 7, 0, Math.PI * 2);
    gbCtx.stroke();
  }
  const goldMap = finalizeTexture(goldC, { srgb: true });
  const goldBump = finalizeTexture(goldB, { srgb: false });

  // 3. Sigiriya Terracotta Brick & Weathered Granite (Warm Sri Lankan Rock Fortress!)
  const brickC = makeCanvas(512, 512);
  const brickB = makeCanvas(512, 512);
  const bCtx = brickC.getContext('2d');
  const bbCtx = brickB.getContext('2d');

  bCtx.fillStyle = '#4c382c';
  bCtx.fillRect(0, 0, 512, 512);
  bbCtx.fillStyle = '#606060';
  bbCtx.fillRect(0, 0, 512, 512);

  const bRows = 12;
  const bRowH = 512 / bRows;
  for (let r = 0; r < bRows; r++) {
    const off = (r % 2) * 48;
    for (let x = -48; x < 512; x += 96) {
      const warm = Math.floor(rand() * 34);
      // Sunlit Sigiriya ochre/terracotta/granite masonry
      bCtx.fillStyle = `rgb(${128 + warm}, ${86 + Math.floor(warm * 0.72)}, ${62 + Math.floor(warm * 0.5)})`;
      bCtx.fillRect(x + off + 3, r * bRowH + 3, 90, bRowH - 6);
      const bv = 130 + Math.floor(rand() * 45);
      bbCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
      bbCtx.fillRect(x + off + 3, r * bRowH + 3, 90, bRowH - 6);
    }
  }
  // Tropical moss streaks & weathered rain lines
  for (let i = 0; i < 420; i++) {
    const x = rand() * 512;
    const y = rand() * 512;
    bCtx.fillStyle = rand() > 0.72 ? 'rgba(54, 88, 45, 0.24)' : 'rgba(32, 22, 16, 0.22)';
    bCtx.fillRect(x, y, 2 + rand() * 8, 4 + rand() * 18);
  }
  const sigiriyaBrickMap = finalizeTexture(brickC, { repeatX: 2, repeatY: 2, srgb: true });
  const sigiriyaBrickBump = finalizeTexture(brickB, { repeatX: 2, repeatY: 2, srgb: false });

  // 4. Sigiriya Massive Granite Rock Cliff Texture (Warm Golden-Grey Gneiss Rock)
  const rockC = makeCanvas(512, 512);
  const rockB = makeCanvas(512, 512);
  const rCtx = rockC.getContext('2d');
  const rbCtx = rockB.getContext('2d');
  rCtx.fillStyle = '#5a4d42';
  rCtx.fillRect(0, 0, 512, 512);
  rbCtx.fillStyle = '#808080';
  rbCtx.fillRect(0, 0, 512, 512);

  // Characteristic vertical water-stain bands of Sigiriya Rock!
  for (let x = 0; x < 512; x += 6) {
    const v = rand();
    rCtx.fillStyle = v > 0.5 ? `rgba(42,36,34,${0.12 + rand() * 0.22})` : `rgba(176,142,102,${0.12 + rand() * 0.2})`;
    rCtx.fillRect(x, 0, 4 + rand() * 12, 512);
    const bv = Math.floor(95 + rand() * 75);
    rbCtx.fillStyle = `rgba(${bv},${bv},${bv},0.35)`;
    rbCtx.fillRect(x, 0, 5, 512);
  }
  for (let i = 0; i < 1600; i++) {
    const x = rand() * 512;
    const y = rand() * 512;
    rCtx.fillStyle = rand() > 0.85 ? 'rgba(65,102,48,0.22)' : 'rgba(28,22,18,0.18)';
    rCtx.fillRect(x, y, 2 + rand() * 5, 2 + rand() * 5);
  }
  const rockMap = finalizeTexture(rockC, { repeatX: 3, repeatY: 2, srgb: true });
  const rockBump = finalizeTexture(rockB, { repeatX: 3, repeatY: 2, srgb: false });

  // 5. Sunlit Limestone Courtyard Flagstone Floor (Clear, bright readability on phones!)
  const floorC = makeCanvas(512, 512);
  const floorB = makeCanvas(512, 512);
  const fCtx = floorC.getContext('2d');
  const fbCtx = floorB.getContext('2d');
  fCtx.fillStyle = '#5e4f3e';
  fCtx.fillRect(0, 0, 512, 512);
  fbCtx.fillStyle = '#606060';
  fbCtx.fillRect(0, 0, 512, 512);

  for (let gx = 0; gx < 4; gx++) {
    for (let gy = 0; gy < 4; gy++) {
      const sh = Math.floor(rand() * 24);
      fCtx.fillStyle = `rgb(${122 + sh}, ${106 + sh}, ${84 + Math.floor(sh * 0.8)})`;
      fCtx.fillRect(gx * 128 + 4, gy * 128 + 4, 120, 120);
      fbCtx.fillStyle = '#bababa';
      fbCtx.fillRect(gx * 128 + 4, gy * 128 + 4, 120, 120);
    }
  }
  // Subtle golden lotus stone border inlay
  fCtx.strokeStyle = 'rgba(218, 174, 82, 0.34)';
  fCtx.lineWidth = 3;
  fCtx.strokeRect(10, 10, 492, 492);
  for (let i = 0; i < 1400; i++) {
    const x = rand() * 512;
    const y = rand() * 512;
    fCtx.fillStyle = rand() > 0.5 ? 'rgba(30,24,18,0.12)' : 'rgba(255,236,195,0.1)';
    fCtx.fillRect(x, y, 2.5, 2.5);
  }
  const floorMap = finalizeTexture(floorC, { repeatX: 3, repeatY: 3, srgb: true });
  const floorBump = finalizeTexture(floorB, { repeatX: 3, repeatY: 3, srgb: false });

  // 6. Authentic Sri Lankan Sandakada Pahana (Carved Moonstone Slab!)
  const moonC = makeCanvas(512, 256);
  const mCtx = moonC.getContext('2d');
  mCtx.clearRect(0, 0, 512, 256);
  const cx = 256;
  const cy = 256;
  const bands = [
    { r: 248, col: '#9e8c72' },
    { r: 222, col: '#c7a45a' },
    { r: 186, col: '#7d6e5a' },
    { r: 152, col: '#d4b36a' },
    { r: 112, col: '#9b8970' },
    { r: 74, col: '#e5bf62' }
  ];
  bands.forEach((b) => {
    mCtx.fillStyle = b.col;
    mCtx.beginPath();
    mCtx.arc(cx, cy, b.r, Math.PI, 0);
    mCtx.closePath();
    mCtx.fill();
    mCtx.strokeStyle = '#473928';
    mCtx.lineWidth = 3;
    mCtx.stroke();
  });
  // Lotus petals radiating from center
  mCtx.strokeStyle = '#5c4318';
  mCtx.lineWidth = 2.5;
  for (let a = 0; a <= 12; a++) {
    const ang = Math.PI + (a / 12) * Math.PI;
    mCtx.beginPath();
    mCtx.moveTo(cx, cy);
    mCtx.lineTo(cx + Math.cos(ang) * 246, cy + Math.sin(ang) * 246);
    mCtx.stroke();
  }
  const moonstoneMap = finalizeTexture(moonC, { srgb: true, clamp: true });

  // 7. Royal Sri Lankan Maroon & Gold Handloom Silk (Kashta / Saluwa / Cape)
  const silkC = makeCanvas(256, 256);
  const sCtx = silkC.getContext('2d');
  const sGrad = sCtx.createLinearGradient(0, 0, 0, 256);
  sGrad.addColorStop(0, '#6e101c');
  sGrad.addColorStop(0.55, '#8f1826');
  sGrad.addColorStop(1, '#520b14');
  sCtx.fillStyle = sGrad;
  sCtx.fillRect(0, 0, 256, 256);
  // Handloom woven gold stripes
  sCtx.fillStyle = 'rgba(240, 192, 88, 0.14)';
  for (let y = 0; y < 215; y += 12) {
    sCtx.fillRect(0, y, 256, 2);
  }
  // Ornate Kandyan gold Kashta border
  sCtx.fillStyle = '#dfa83f';
  sCtx.fillRect(0, 218, 256, 32);
  sCtx.fillStyle = '#5c0d16';
  for (let x = 0; x < 256; x += 16) {
    sCtx.beginPath();
    sCtx.moveTo(x + 8, 222);
    sCtx.lineTo(x + 14, 234);
    sCtx.lineTo(x + 8, 246);
    sCtx.lineTo(x + 2, 234);
    sCtx.closePath();
    sCtx.fill();
  }
  const silkMap = finalizeTexture(silkC, { srgb: true });

  // 8. Dandu Monara Carved Teak & Iridescent Peacock Feather Wing Texture
  const wingC = makeCanvas(256, 256);
  const wCtx = wingC.getContext('2d');
  const wGrad = wCtx.createLinearGradient(0, 0, 256, 256);
  wGrad.addColorStop(0, '#7a451c');
  wGrad.addColorStop(0.45, '#c98e32');
  wGrad.addColorStop(0.8, '#17756b');
  wGrad.addColorStop(1, '#10496e');
  wCtx.fillStyle = wGrad;
  wCtx.fillRect(0, 0, 256, 256);
  // Carved wooden feather ribs + peacock eye ocelli
  wCtx.strokeStyle = 'rgba(255, 222, 130, 0.55)';
  wCtx.lineWidth = 3;
  for (let y = 16; y < 256; y += 22) {
    wCtx.beginPath();
    wCtx.moveTo(0, y);
    wCtx.quadraticCurveTo(128, y - 10, 256, y + 6);
    wCtx.stroke();
  }
  for (let i = 0; i < 6; i++) {
    const ex = 195 + (i % 2) * 18;
    const ey = 28 + i * 38;
    wCtx.fillStyle = '#e8b648';
    wCtx.beginPath();
    wCtx.ellipse(ex, ey, 16, 10, 0, 0, Math.PI * 2);
    wCtx.fill();
    wCtx.fillStyle = '#0f947c';
    wCtx.beginPath();
    wCtx.ellipse(ex + 2, ey, 10, 6, 0, 0, Math.PI * 2);
    wCtx.fill();
    wCtx.fillStyle = '#122266';
    wCtx.beginPath();
    wCtx.arc(ex + 4, ey, 4, 0, Math.PI * 2);
    wCtx.fill();
  }
  const wingMap = finalizeTexture(wingC, { srgb: true, clamp: true });

  // 9. Soft Glow Sprite & Shockwave Ring
  const glowC = makeCanvas(128, 128);
  const glCtx = glowC.getContext('2d');
  const glGrad = glCtx.createRadialGradient(64, 64, 2, 64, 64, 62);
  glGrad.addColorStop(0, 'rgba(255,255,245,1)');
  glGrad.addColorStop(0.28, 'rgba(255,212,115,0.86)');
  glGrad.addColorStop(0.65, 'rgba(245,125,38,0.28)');
  glGrad.addColorStop(1, 'rgba(0,0,0,0)');
  glCtx.fillStyle = glGrad;
  glCtx.fillRect(0, 0, 128, 128);
  const glowMap = finalizeTexture(glowC, { srgb: true, clamp: true });

  const ringC = makeCanvas(256, 256);
  const rgCtx = ringC.getContext('2d');
  const rGrad = rgCtx.createRadialGradient(128, 128, 72, 128, 128, 126);
  rGrad.addColorStop(0, 'rgba(255,255,255,0)');
  rGrad.addColorStop(0.6, 'rgba(255,210,105,0.22)');
  rGrad.addColorStop(0.84, 'rgba(255,235,165,0.96)');
  rGrad.addColorStop(0.94, 'rgba(255,140,42,0.72)');
  rGrad.addColorStop(1, 'rgba(255,100,20,0)');
  rgCtx.fillStyle = rGrad;
  rgCtx.fillRect(0, 0, 256, 256);
  const ringMap = finalizeTexture(ringC, { srgb: true, clamp: true });

  // 10. Real Tangent-Space Normal Maps (crisp sunset specular relief on armor, brick, cliff & floor!)
  const goldNormal = finalizeTexture(heightToNormalCanvas(goldB, 2.8), { srgb: false });
  const brickNormal = finalizeTexture(heightToNormalCanvas(brickB, 3.2), { repeatX: 2, repeatY: 2, srgb: false });
  const rockNormal = finalizeTexture(heightToNormalCanvas(rockB, 3.4), { repeatX: 3, repeatY: 2, srgb: false });
  const floorNormal = finalizeTexture(heightToNormalCanvas(floorB, 2.6), { repeatX: 3, repeatY: 3, srgb: false });

  // 11. Animated Rippling Water Normal Map (makes Sigiriya Lotus Ponds & Ravana Lagoon glisten!)
  const waterH = makeCanvas(256, 256);
  const whCtx = waterH.getContext('2d');
  whCtx.fillStyle = '#808080';
  whCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 180; i++) {
    const x = rand() * 256;
    const y = rand() * 256;
    const rx = 10 + rand() * 28;
    const ry = 3 + rand() * 8;
    const gr = whCtx.createRadialGradient(x, y, 1, x, y, rx);
    gr.addColorStop(0, 'rgba(220,220,220,0.28)');
    gr.addColorStop(1, 'rgba(128,128,128,0)');
    whCtx.fillStyle = gr;
    whCtx.beginPath();
    whCtx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    whCtx.fill();
  }
  const waterNormal = finalizeTexture(heightToNormalCanvas(waterH, 2.2), { repeatX: 4, repeatY: 6, srgb: false });

  // 12. Dappled Tropical Sri Lankan Jungle & Highland Terrain Texture (no flat green plane!)
  const jungleC = makeCanvas(512, 512);
  const jCtx = jungleC.getContext('2d');
  jCtx.fillStyle = '#1f4924';
  jCtx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 1800; i++) {
    const x = rand() * 512;
    const y = rand() * 512;
    const r = 4 + rand() * 18;
    const pick = rand();
    jCtx.fillStyle =
      pick < 0.35
        ? 'rgba(22, 56, 26, 0.45)'
        : pick < 0.72
          ? 'rgba(54, 102, 42, 0.35)'
          : 'rgba(92, 118, 48, 0.22)';
    jCtx.beginPath();
    jCtx.arc(x, y, r, 0, Math.PI * 2);
    jCtx.fill();
  }
  const jungleMap = finalizeTexture(jungleC, { repeatX: 16, repeatY: 16, srgb: true });

  // 13. Ringed Coconut Palm Bark Texture
  const barkC = makeCanvas(128, 256);
  const bkCtx = barkC.getContext('2d');
  bkCtx.fillStyle = '#5c4330';
  bkCtx.fillRect(0, 0, 128, 256);
  for (let y = 0; y < 256; y += 14) {
    bkCtx.fillStyle = 'rgba(34, 22, 14, 0.55)';
    bkCtx.fillRect(0, y, 128, 4);
    bkCtx.fillStyle = 'rgba(130, 102, 74, 0.25)';
    bkCtx.fillRect(0, y + 4, 128, 3);
  }
  const barkMap = finalizeTexture(barkC, { repeatX: 1, repeatY: 3, srgb: true });

  // 14. Soft Cloud / Valley Mist Puff Texture
  const mistC = makeCanvas(256, 256);
  const msCtx = mistC.getContext('2d');
  const msG = msCtx.createRadialGradient(128, 128, 10, 128, 128, 122);
  msG.addColorStop(0, 'rgba(255, 240, 222, 0.55)');
  msG.addColorStop(0.45, 'rgba(245, 218, 196, 0.25)');
  msG.addColorStop(1, 'rgba(245, 218, 196, 0)');
  msCtx.fillStyle = msG;
  msCtx.fillRect(0, 0, 256, 256);
  const mistMap = finalizeTexture(mistC, { srgb: true, clamp: true });

  const lib = {
    skinMap,
    skinBump,
    goldMap,
    goldBump,
    sigiriyaBrickMap,
    sigiriyaBrickBump,
    rockMap,
    rockBump,
    floorMap,
    floorBump,
    moonstoneMap,
    silkMap,
    wingMap,
    glowMap,
    ringMap,
    waterNormal,
    jungleMap,
    barkMap,
    mistMap,

    // Shared PBR Materials (Physical Skin + True Normal-Mapped Gold, Stone, Rippling Water & Jungle!)
    skin: new THREE.MeshPhysicalMaterial({
      map: skinMap,
      bumpMap: skinBump,
      bumpScale: 0.018,
      roughness: 0.46,
      metalness: 0.0,
      sheen: 0.65,
      sheenRoughness: 0.58,
      sheenColor: new THREE.Color(0xffd2b5),
      clearcoat: 0.14,
      clearcoatRoughness: 0.32
    }),
    faceSkin: new THREE.MeshPhysicalMaterial({
      map: faceMap,
      bumpMap: skinBump,
      bumpScale: 0.012,
      roughness: 0.44,
      metalness: 0.0,
      sheen: 0.6,
      sheenRoughness: 0.55,
      sheenColor: new THREE.Color(0xffd6ba),
      clearcoat: 0.14,
      clearcoatRoughness: 0.3
    }),
    goldArmor: new THREE.MeshStandardMaterial({
      map: goldMap,
      normalMap: goldNormal,
      normalScale: new THREE.Vector2(0.85, 0.85),
      metalness: 0.9,
      roughness: 0.2,
      color: 0xffdf8e,
      envMapIntensity: 1.45
    }),
    darkArmor: new THREE.MeshStandardMaterial({
      map: goldMap,
      normalMap: goldNormal,
      normalScale: new THREE.Vector2(0.7, 0.7),
      metalness: 0.74,
      roughness: 0.32,
      color: 0x382822,
      envMapIntensity: 1.15
    }),
    royalSilk: new THREE.MeshPhysicalMaterial({
      map: silkMap,
      roughness: 0.52,
      metalness: 0.02,
      sheen: 0.42,
      sheenRoughness: 0.46,
      sheenColor: new THREE.Color(0x7a1838),
      side: THREE.DoubleSide
    }),
    sigiriyaBrick: new THREE.MeshStandardMaterial({
      map: sigiriyaBrickMap,
      normalMap: brickNormal,
      normalScale: new THREE.Vector2(1.1, 1.1),
      roughness: 0.82,
      metalness: 0.06
    }),
    sigiriyaRock: new THREE.MeshStandardMaterial({
      map: rockMap,
      normalMap: rockNormal,
      normalScale: new THREE.Vector2(1.85, 1.85),
      roughness: 0.84,
      metalness: 0.08
    }),
    templeFloor: new THREE.MeshStandardMaterial({
      map: floorMap,
      normalMap: floorNormal,
      normalScale: new THREE.Vector2(1.15, 1.15),
      roughness: 0.54,
      metalness: 0.18
    }),
    pondWater: new THREE.MeshPhysicalMaterial({
      color: 0x165f62,
      emissive: 0x082a30,
      emissiveIntensity: 0.35,
      normalMap: waterNormal,
      normalScale: new THREE.Vector2(0.55, 0.55),
      roughness: 0.08,
      metalness: 0.25,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
      envMapIntensity: 1.6,
      transparent: true,
      opacity: 0.9
    }),
    jungleFloor: new THREE.MeshStandardMaterial({
      map: jungleMap,
      roughness: 0.9,
      metalness: 0.02
    }),
    palmBark: new THREE.MeshStandardMaterial({
      map: barkMap,
      roughness: 0.88,
      metalness: 0.02
    }),
    teakWood: new THREE.MeshStandardMaterial({
      color: 0x6e3d1e,
      normalMap: goldNormal,
      normalScale: new THREE.Vector2(0.4, 0.4),
      roughness: 0.48,
      metalness: 0.2
    }),
    peacockWing: new THREE.MeshStandardMaterial({
      map: wingMap,
      roughness: 0.34,
      metalness: 0.52,
      envMapIntensity: 1.3,
      side: THREE.DoubleSide
    }),
    whiteStucco: new THREE.MeshStandardMaterial({
      color: 0xf7f2e6,
      normalMap: floorNormal,
      normalScale: new THREE.Vector2(0.45, 0.45),
      roughness: 0.68,
      metalness: 0.04
    }),
    foliageDeep: new THREE.MeshStandardMaterial({
      map: jungleMap,
      color: 0x2c682e,
      roughness: 0.78,
      metalness: 0.03
    }),
    foliageBright: new THREE.MeshStandardMaterial({
      map: jungleMap,
      color: 0x4b8f38,
      roughness: 0.72,
      metalness: 0.04
    })
  };

  attachWaves(lib.pondWater, 0.045);

  // Automatically upgrade materials with photorealistic AI textures + generated normal maps from /textures/!
  const aiSpecs = [
    ['/textures/sigiriya_brick.jpg', [lib.sigiriyaBrick], { repeatX: 2, repeatY: 2, normalStrength: 3.0 }],
    ['/textures/temple_floor.jpg', [lib.templeFloor], { repeatX: 3, repeatY: 3, normalStrength: 2.2 }],
    ['/textures/royal_gold_armor.jpg', [lib.goldArmor, lib.darkArmor], { repeatX: 1, repeatY: 1, normalStrength: 2.6 }],
    ['/textures/royal_silk.jpg', [lib.royalSilk], { repeatX: 1, repeatY: 1, normalStrength: 0 }],
    ['/textures/peacock_feather.jpg', [lib.peacockWing], { repeatX: 1, repeatY: 1, normalStrength: 1.8 }],
    ['/textures/white_stucco.jpg', [lib.whiteStucco], { repeatX: 2, repeatY: 2, normalStrength: 1.6 }]
  ];
  const pbrSpecs = [
    [lib.jungleFloor, {
      color: '/textures/pbr/jungle_soil_color.jpg',
      normal: '/textures/pbr/jungle_soil_normal.jpg',
      rough: '/textures/pbr/jungle_soil_rough.jpg'
    }, 14, { normalScale: 0.65 }],
    [lib.sigiriyaRock, {
      color: '/textures/pbr/stone_color.jpg',
      normal: '/textures/pbr/stone_normal.jpg',
      rough: '/textures/pbr/stone_rough.jpg'
    }, 3]
  ];
  let loadedCount = 0;
  const totalCount = aiSpecs.length + pbrSpecs.length;
  const markDone = () => {
    loadedCount++;
    if (onTextureProgress) onTextureProgress(loadedCount, totalCount);
  };
  aiSpecs.forEach(([url, matsList, opts]) => applyAITexture(url, matsList, { ...opts, onDone: markDone }));
  pbrSpecs.forEach(([mat, files, repeat, opts]) => bindPbr(mat, files, repeat, markDone, opts));

  return lib;
}
