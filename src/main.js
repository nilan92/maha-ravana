import * as THREE from 'three';
import './style.css';
import { bindPbr, createMaterialLibrary, createGoldenHourEnvironment, loadHeladivaSky } from './engine/textures.js';
import { MythicAudio } from './engine/audio.js';
import { HapticsEngine } from './engine/haptics.js';
import { PhysicsWorld } from './engine/physics.js';
import { RavanaCharacter } from './game/ravana.js';
import { DanduMonara } from './game/danduMonara.js';
import { SigiriyaWorld } from './game/world.js';
import { HeladivaWildlife } from './game/wildlife.js';
import { HeladivaVillagers } from './game/villagers.js';
import { HeladivaMiniMap } from './game/minimap.js';
import { ShadowSeal, ShadowWarden, SkyStormTempest } from './game/enemies.js';
import { INTRO_SCENES, STORY_ACTS } from './game/story.js';
import { InputController } from './game/controls.js';
import { createPresenter, setHdMode, setNodeMode } from './engine/realism.js';
import { applyVista, VISTAS } from './game/vistas.js';
import { moodForPlace } from './game/liveMood.js';
import { dressEnvatoWorld } from './engine/envatoDress.js';
import { bootRenderer } from './engine/gpu.js';

// ============================================================================
// RENDERER & SCENE (Crisp 60 FPS Mobile Golden-Hour Dramatic Rendering)
// ============================================================================
const coarse =
  /Mobi|Android|iPhone|iPad|iPod/i.test(navigator.userAgent) ||
  (navigator.maxTouchPoints > 1 && window.matchMedia('(pointer: coarse)').matches);
document.body.classList.toggle('is-coarse', coarse);

const canvas = document.getElementById('game-canvas');
const { renderer, backend } = await bootRenderer(canvas, { antialias: !coarse });
setNodeMode(backend === 'webgpu');
window.__gpuBackend = backend;
let highQuality = !coarse;
let qualityPinned = false;
let dprCap = highQuality ? 1.6 : coarse ? 1.1 : 1.25;
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, dprCap));
renderer.shadowMap.enabled = highQuality;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.18;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
scene.environment = createGoldenHourEnvironment(renderer);

function viewportSize() {
  const vv = window.visualViewport;
  const w = Math.max(1, Math.round(vv?.width || window.innerWidth));
  const h = Math.max(1, Math.round(vv?.height || window.innerHeight));
  return { w, h };
}

const camera = new THREE.PerspectiveCamera(56, 1, 0.25, 580);
let presenter = null;

function resizeRenderer() {
  const { w, h } = viewportSize();
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h, false);
  canvas.style.width = `${w}px`;
  canvas.style.height = `${h}px`;
  document.body.classList.toggle('is-portrait', h >= w);
  document.body.classList.toggle('is-landscape', w > h);
  presenter?.resize();
}
resizeRenderer();

presenter = createPresenter(renderer, scene, camera, viewportSize);
function present() {
  presenter.render();
}
presenter.setEnabled(highQuality);
document.body.classList.toggle('hd', highQuality);

// ============================================================================
// MYTHIC LOADING SCREEN CONTROLLER (Tracks Real PBR Textures + World Build)
// ============================================================================
const loadScreen = document.getElementById('loading-screen');
const loadFill = document.getElementById('load-bar-fill');
const loadPct = document.getElementById('load-pct');
const loadStatus = document.getElementById('load-status');
const loadStartTime = performance.now();
let loadDismissed = false;

function setLoadProgress(pct, label) {
  const clamped = Math.max(0, Math.min(100, Math.round(pct)));
  if (loadFill) loadFill.style.width = `${clamped}%`;
  if (loadPct) loadPct.textContent = `${clamped}%`;
  if (label && loadStatus) loadStatus.textContent = label;
}

function dismissLoadScreen() {
  if (loadDismissed) return;
  loadDismissed = true;
  setLoadProgress(100, 'ආයුබෝවන් • Heladiva Awaits');
  const elapsedMs = performance.now() - loadStartTime;
  const minShowMs = Math.max(0, 720 - elapsedMs);
  setTimeout(() => {
    if (loadScreen) loadScreen.classList.add('done');
  }, minShowMs);
}

setLoadProgress(18, 'සීගිරිය ගොඩනඟමින් • Sculpting Sigiriya...');

const mats = createMaterialLibrary((done, total) => {
  const pct = 52 + Math.round((done / total) * 44);
  const label =
    done < total
      ? `හෙළ කලා හා සොබාදහම • Awakening Heladiva (${done}/${total})`
      : 'දඬු මොනරය සූදානම් • Readying Dandu Monara...';
  setLoadProgress(pct, label);
  if (done >= total) {
    setTimeout(dismissLoadScreen, 140);
  }
});
// Safety reveal in case browser caches or blocks any image event
setTimeout(dismissLoadScreen, 1800);

const audio = new MythicAudio();
document.addEventListener(
  'pointerdown',
  (event) => {
    if (event.target.closest?.('button, a')) audio.playUiClick();
  },
  true
);
const haptics = new HapticsEngine();
const physics = new PhysicsWorld();
setHdMode(highQuality);
const world = new SigiriyaWorld(scene, physics, mats, { mobile: coarse, backend });
world.setFidelity(highQuality);
dressEnvatoWorld(world, scene);
loadHeladivaSky(renderer, scene, world);
if (world.beachMats) {
  const sand = {
    color: '/textures/pbr/sand_color.jpg',
    normal: '/textures/pbr/sand_normal.jpg',
    rough: '/textures/pbr/sand_rough.jpg'
  };
  bindPbr(world.beachMats[0], sand, 6, null, { normalScale: 0.4 });
  bindPbr(world.beachMats[1], sand, 6, null, { skipRoughness: true, roughness: 0.34, metalness: 0.12, normalScale: 0.25 });
}
let liveMood = 'golden';
applyVista(world, scene, renderer, 'golden');
setLoadProgress(38, 'හෙළදිව ජනතාව හා සතුන් • Awakening Villages & Wildlife...');
const wildlife = new HeladivaWildlife(scene, mats, (x, z) => world.getTerrainHeight(x, z));
const villagers = new HeladivaVillagers(scene, physics, mats);
const miniMap = new HeladivaMiniMap(
  document.getElementById('minimap-canvas'),
  document.getElementById('minimap-wrap')
);
// Make Sigiriya's peacocks interactive too!
world.peacocks.forEach((pc) => {
  wildlife.animals.push({
    type: 'peacock',
    si: 'හෙළ මොනරා',
    en: 'Sri Lankan Peacock',
    group: pc.group,
    pos: pc.group.position,
    radius: 1.8,
    reactTimer: 0,
    phase: pc.phase,
    update: (dt, t, a) => {
      const targetScale = a.reactTimer > 0 ? 1.48 : 0.96 + Math.sin(t * 1.8 + a.phase) * 0.08;
      pc.fan.scale.x += (targetScale - pc.fan.scale.x) * Math.min(1, dt * 6);
      pc.fan.scale.y += (targetScale - pc.fan.scale.y) * Math.min(1, dt * 6);
    }
  });
});
const ravana = new RavanaCharacter(scene, mats);

// Dandu Monara rests on the Sigiriya Summit Launch Pad (0, 13.6, -64)!
const danduMonara = new DanduMonara(scene, mats, new THREE.Vector3(0, 13.6, -64));

// Sky Storm Tempest hovering high above Sigiriya Summit for Act III Flight!
const skyTempest = new SkyStormTempest(scene, mats, new THREE.Vector3(0, 44, -56));

// ============================================================================
// GAME STATE & STORY PROGRESSION
// ============================================================================
let gameState = 'title'; // 'title' | 'intro' | 'playing' | 'flying' | 'freefly'
let currentAct = 'act1';
let monaraUnlocked = false;
let isPaused = false;
let introTime = 0;
let introSceneIdx = -1;
let checkpointPos = new THREE.Vector3(0, 0.2, 11);
let enemies = [];
let hitStopTimer = 0;
let shakeIntensity = 0;
let fovKick = 0;
let whisperTimer = 0;
let elapsed = 0;
let victoryShown = false;
let defeatOpen = false;
let coachTimer = 0;
let photoMode = false;
let photoId = 'moonlit';
let photoYaw = 0.4;
let photoPitch = 0.18;
let photoDist = 1;
let cineT = 0;
const cineLook = new THREE.Vector3();
const photoEye = new THREE.Vector3();
const photoLook = new THREE.Vector3();
const photoOffset = new THREE.Vector3();

// Camera Orbit & Smooth Majestic Landscape POV Zoom State
let camYaw = 0;
let camPitch = 0.16;
let targetZoom = 8.4;
let currentZoom = 8.4;
let targetFlyZoom = 12.2;
let currentFlyZoom = 12.2;
let smoothCamY = 0;
let motionBlurLevel = 0;
let isChillMode = false;
let tourActive = false;
let tourStopIdx = 0;
let tourStopTimer = 0;
let tourOrbitAngle = 0;
let activeChatNpc = null;
let activeChatIdx = 0;
let lastFlightImpactWhisper = -10;

const TOUR_STOPS = [
  {
    si: 'සීගිරිය',
    title: 'Sigiriya Lion Rock',
    fact: 'A 5th-century royal sky fortress atop a 200m gneiss mesa — famed for its Lion Paws gate, Mirror Wall, and hydraulic Water Gardens.',
    lookAt: new THREE.Vector3(0, 10, -54),
    orbitR: 34,
    orbitY: 28,
    landPos: new THREE.Vector3(0, 12.05, -49),
    parkPos: new THREE.Vector3(0, 12.6, -64),
    landYaw: Math.PI
  },
  {
    si: 'පිදුරංගල',
    title: 'Pidurangala Peak',
    fact: 'Ancient monastery cliff overlooking Sigiriya, home to a brick reclining sanctuary and sweeping sunrise views over Matale.',
    lookAt: new THREE.Vector3(96, 18, -126),
    orbitR: 28,
    orbitY: 32,
    landPos: new THREE.Vector3(96, 16.15, -118),
    parkPos: new THREE.Vector3(88, 16.15, -128),
    landYaw: Math.PI
  },
  {
    si: 'රන්ගිරි දඹුල්ල',
    title: 'Dambulla Rock Temple',
    fact: 'Sri Lanka’s largest cave temple complex, sheltering centuries of sacred murals beneath a colossal granite dome.',
    lookAt: new THREE.Vector3(0, -6, -166),
    orbitR: 32,
    orbitY: 12,
    landPos: new THREE.Vector3(0, -14.55, -147.5),
    parkPos: new THREE.Vector3(10, -14.55, -149),
    landYaw: Math.PI
  },
  {
    si: 'රුවන්වැලිසෑය',
    title: 'Ruwanwelisaya & Sri Maha Bodhi',
    fact: 'Anuradhapura’s snow-white bubble stupa (Bubbulakara) ringed by its Elephant Wall beside the sacred Jaya Sri Maha Bodhi tree.',
    lookAt: new THREE.Vector3(-96, -4, -138),
    orbitR: 36,
    orbitY: 14,
    landPos: new THREE.Vector3(-96, -14.15, -119.5),
    parkPos: new THREE.Vector3(-85, -14.15, -120),
    landYaw: Math.PI
  },
  {
    si: 'රාවණ ඇල්ල සහ ගුහාව',
    title: 'Ravana Falls & Explorable Cave',
    fact: 'Multi-tiered cascading highland waterfall beside the vaulted Ravana Cave — tap LAND HERE to walk straight inside the cavern!',
    lookAt: new THREE.Vector3(-112, -8, -42),
    orbitR: 28,
    orbitY: 6,
    landPos: new THREE.Vector3(-103.5, -15.8, -29.5),
    parkPos: new THREE.Vector3(-99, -15.8, -21),
    landYaw: -Math.PI * 0.5
  },
  {
    si: 'ආරුක්කු නවයේ පාලම',
    title: 'Nine Arch Bridge • Ella',
    fact: 'Built in 1921 from stone and brick with zero steel — watch the iconic blue hill-country train glide between misty tea hills!',
    lookAt: new THREE.Vector3(-118, -2, 48),
    orbitR: 34,
    orbitY: 14,
    landPos: new THREE.Vector3(-118, -2.25, 48.0),
    parkPos: new THREE.Vector3(-104, -2.25, 48.0),
    landYaw: Math.PI * 0.5
  },
  {
    si: 'ශ්‍රී පාදය',
    title: 'Sri Pada (Adam’s Peak)',
    fact: 'Sacred 2,243m peak with a real 4-stage walkable pilgrim climb — land at Makara Thorana Gate to hike all 4 stages, or fly straight to the summit bell!',
    lookAt: new THREE.Vector3(-168, 44, 128),
    orbitR: 34,
    orbitY: 54,
    landPos: new THREE.Vector3(-100.8, -15.8, 128.0),
    parkPos: new THREE.Vector3(-93.8, -15.8, 122.0),
    landYaw: -Math.PI * 0.5
  },
  {
    si: 'ගාලු කොටුව සහ වෙරළ',
    title: 'Galle Fort & Golden Beach',
    fact: 'Historic UNESCO sea bastion, white Lighthouse, Dutch verandas, Oruwa boats & stilt fishermen — wade straight into the turquoise bay!',
    lookAt: new THREE.Vector3(0, -10, 162),
    orbitR: 34,
    orbitY: 10,
    landPos: new THREE.Vector3(-2, -15.45, 176.5),
    parkPos: new THREE.Vector3(9, -15.45, 173),
    landYaw: Math.PI
  },
  {
    si: 'ශ්‍රී දළදා මාලිගාව',
    title: 'Temple of the Tooth • Kandy',
    fact: 'The royal golden-roofed palace and octagonal Patthirippuwa pavilion reflected in the tranquil waters of Kandy Lake.',
    lookAt: new THREE.Vector3(88, -8, 12),
    orbitR: 32,
    orbitY: 10,
    landPos: new THREE.Vector3(89, -14.55, 14.5),
    parkPos: new THREE.Vector3(99, -14.55, 13.5),
    landYaw: Math.PI
  },
  {
    si: 'කෝණේශ්වරම්',
    title: 'Koneswaram & Swami Rock',
    fact: 'Vivid tiered Gopuram temple perched dramatically atop sheer Trincomalee cliffs overlooking the turquoise eastern sea.',
    lookAt: new THREE.Vector3(168, 16, -56),
    orbitR: 28,
    orbitY: 28,
    landPos: new THREE.Vector3(168, 10.25, -47.5),
    parkPos: new THREE.Vector3(159, 10.25, -48.5),
    landYaw: Math.PI
  }
];
const camTarget = new THREE.Vector3();
const camDesiredPos = new THREE.Vector3();
const camAnchor = new THREE.Vector3();
const camResolvedPos = new THREE.Vector3();
const currentWaypoint = new THREE.Vector3(0, 0, -8.5);
const easeInOutCubic = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

// HUD DOM Refs
const ui = {
  titleScreen: document.getElementById('title-screen'),
  introOverlay: document.getElementById('intro-overlay'),
  introStep: document.getElementById('intro-step'),
  introSi: document.getElementById('intro-si'),
  introEn: document.getElementById('intro-en'),
  hud: document.getElementById('hud'),
  hpFill: document.getElementById('hp-fill'),
  shaktiFill: document.getElementById('shakti-fill'),
  compassArrow: document.getElementById('compass-arrow'),
  objSi: document.getElementById('obj-si'),
  objEn: document.getElementById('obj-en'),
  zoneNow: document.getElementById('zone-now'),
  bossBar: document.getElementById('boss-bar'),
  bossFill: document.getElementById('boss-fill'),
  whisperBox: document.getElementById('whisper-box'),
  whisperSi: document.getElementById('whisper-si'),
  whisperEn: document.getElementById('whisper-en'),
  vignette: document.getElementById('haptic-vignette'),
  motionBlur: document.getElementById('motion-blur-fx'),
  surgeBtn: document.getElementById('btn-surge'),
  surgeLabel: document.getElementById('surge-label'),
  dashLabel: document.getElementById('dash-label'),
  jumpLabel: document.getElementById('jump-label'),
  primaryLabel: document.getElementById('primary-label'),
  monaraBtn: document.getElementById('btn-monara'),
  monaraLabel: document.getElementById('monara-label'),
  greetBtn: document.getElementById('btn-greet'),
  greetLabel: document.getElementById('greet-label'),
  throttleSlider: document.getElementById('throttle-slider'),
  speedReadout: document.getElementById('speed-readout'),
  landmarkCount: document.getElementById('landmark-count'),
  pauseScreen: document.getElementById('pause-screen'),
  victoryScreen: document.getElementById('victory-screen'),
  npcChatCard: document.getElementById('npc-chat-card'),
  chatSi: document.getElementById('chat-si'),
  chatEn: document.getElementById('chat-en'),
  chatIdx: document.getElementById('chat-idx'),
  chatBody: document.getElementById('chat-body'),
  tourDock: document.getElementById('tour-dock'),
  tourStop: document.getElementById('tour-stop'),
  tourSi: document.getElementById('tour-si'),
  tourTitle: document.getElementById('tour-title'),
  tourFact: document.getElementById('tour-fact'),
  defeatScreen: document.getElementById('defeat-screen'),
  coachCard: document.getElementById('coach-card'),
  coachCopy: document.getElementById('coach-copy'),
  vitals: document.getElementById('vitals')
};

haptics.onVisualPulse = ({ shake = 0, hitStop = 0, color = null, intensity = 0, fovKick: fk = 0 }) => {
  shakeIntensity = Math.max(shakeIntensity, shake);
  hitStopTimer = Math.max(hitStopTimer, hitStop);
  fovKick += fk;
  if (color && intensity > 0 && ui.vignette) {
    ui.vignette.dataset.tone = color;
    ui.vignette.style.opacity = String(Math.min(1, intensity));
    clearTimeout(ui.vignette._t);
    ui.vignette._t = setTimeout(() => {
      ui.vignette.style.opacity = '0';
    }, 160);
  }
};

function updateLiveMood(pos, flying) {
  if (photoMode) return;
  const place = moodForPlace(pos, flying, liveMood);
  if (place.id !== liveMood) {
    liveMood = place.id;
    applyVista(world, scene, renderer, place.id);
    audio.setVista(place.id);
  }
  if (ui.zoneNow) ui.zoneNow.textContent = place.line;
}

function setActState(actKey) {
  currentAct = actKey;
  const act = STORY_ACTS[actKey];
  if (!act) return;
  if (actKey !== 'chill' && actKey !== 'board') audio.playLevelUp();
  ui.objSi.textContent = act.sinhalaTitle;
  ui.objEn.textContent = act.objective;
  showWhisper(act.whisperSi, act.whisperEn, 3.0);
  if (currentWaypoint) {
    cineLook.copy(currentWaypoint);
    cineT = 2.5;
    document.body.classList.add('cinematic');
  }
}

function showWhisper(si, en, duration = 3.0) {
  ui.whisperSi.textContent = si;
  ui.whisperEn.textContent = en;
  ui.whisperBox.classList.add('visible');
  whisperTimer = duration;
}

function frameVista(mood) {
  if (!mood?.camera) return;
  photoEye.set(mood.camera.pos[0], mood.camera.pos[1], mood.camera.pos[2]);
  photoLook.set(mood.camera.look[0], mood.camera.look[1], mood.camera.look[2]);
  photoYaw = 0;
  photoPitch = 0;
  photoDist = 1;
  camera.position.copy(photoEye);
  camera.lookAt(photoLook);
}

function selectVista(id) {
  photoId = id;
  const mood = applyVista(world, scene, renderer, id);
  const title = document.getElementById('photo-title');
  if (title) title.textContent = mood.label;
  frameVista(mood);
  document.querySelectorAll('#photo-scenes button').forEach((btn) => {
    btn.classList.toggle('on', btn.dataset.vista === id);
  });
}

function openPhoto(id = 'moonlit') {
  if (gameState === 'title' || gameState === 'intro' || defeatOpen) return;
  photoMode = true;
  isPaused = false;
  ui.pauseScreen.classList.remove('visible');
  ui.hud.classList.remove('visible');
  document.getElementById('photo-mode')?.classList.add('visible');
  selectVista(id);
}

function closePhoto() {
  photoMode = false;
  canvas.classList.remove('filter-warm', 'filter-moon', 'filter-ink');
  document.getElementById('photo-mode')?.classList.remove('visible');
  const place = moodForPlace(ravana.pos, gameState === 'flying' || gameState === 'freefly', null);
  liveMood = place.id;
  applyVista(world, scene, renderer, place.id);
  if (gameState !== 'title') ui.hud.classList.add('visible');
}

function savePhoto() {
  present();
  const name = `lankesh-${photoId}.png`;
  if (canvas.toBlob) {
    canvas.toBlob((blob) => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = name;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 5000);
    });
    return;
  }
  const link = document.createElement('a');
  link.href = canvas.toDataURL('image/png');
  link.download = name;
  link.click();
}

function setPhotoFilter(name) {
  canvas.classList.remove('filter-warm', 'filter-moon', 'filter-ink');
  if (name && name !== 'none') canvas.classList.add(`filter-${name}`);
  document.querySelectorAll('.photo-filters button').forEach((btn) => {
    btn.classList.toggle('on', btn.dataset.filter === name);
  });
}

function setPaused(paused) {
  if (photoMode) return;
  if (defeatOpen) return;
  if (gameState === 'title' || gameState === 'intro') return;
  isPaused = paused;
  if (paused) input.releaseHeldButtons();
  ui.pauseScreen.classList.toggle('visible', paused);
  audio.setPaused(paused);
}

function togglePause() {
  setPaused(!isPaused);
}

// Mount / Dismount / Summon Dandu Monara anywhere in the open world!
function toggleMonaraMount() {
  if (gameState === 'flying' || gameState === 'freefly') {
    // LAND & DISMOUNT onto ground/plateau right underneath the Dandu Monara!
    const groundY = physics.getGroundHeight(danduMonara.pos.x, danduMonara.pos.z, danduMonara.pos.y + 4, 120);
    const landY = groundY > -Infinity ? groundY : -16;
    danduMonara.landAt(landY, audio, haptics);

    // Step Ravana cleanly off to the side of the craft!
    const sideX = Math.cos(danduMonara.yaw);
    const sideZ = -Math.sin(danduMonara.yaw);
    ravana.mounted = false;
    ravana.pos.set(danduMonara.pos.x + sideX * 3.4, landY + 0.1, danduMonara.pos.z + sideZ * 3.4);
    ravana._visY = ravana.pos.y;
    smoothCamY = ravana.pos.y;
    ravana.vel.set(0, 0, 0);
    ravana.facingYaw = danduMonara.yaw;
    ravana.cape.reset(ravana.getShoulderAnchor(), ravana.getForwardVector());
    ravana.cape.update(0.016, ravana.getShoulderAnchor(), ravana.getForwardVector(), ravana.vel, false);

    camYaw = ravana.facingYaw + Math.PI;
    camPitch = 0.16;
    camera.position.set(
      ravana.pos.x + Math.sin(camYaw) * 8.4,
      ravana.pos.y + 3.2,
      ravana.pos.z + Math.cos(camYaw) * 8.4
    );
    camera.lookAt(ravana.pos.x, ravana.pos.y + 2.35, ravana.pos.z);
    gameState = 'playing';
    setFlightUI(false);
    showWhisper('බිමට බැස්සා', 'Dismounted — stroll freely.', 2.0);
    return;
  }

  if (gameState === 'playing' && (monaraUnlocked || ravana.pos.distanceTo(danduMonara.pos) < 6.5)) {
    const dist = ravana.pos.distanceTo(danduMonara.pos);
    if (dist > 7.0) {
      // Summon Dandu Monara right beside Ravana!
      const gy = physics.getGroundHeight(ravana.pos.x, ravana.pos.z, ravana.pos.y + 1, 2.5);
      danduMonara.summonNear(ravana.pos, ravana.facingYaw, gy > -Infinity ? gy : ravana.pos.y, audio, haptics);
      showWhisper('දඬු මොනරය පැමිණියා', 'Dandu Monara arrived — tap FLY to glide!', 2.4);
    } else {
      // Board and take off into the Heladiva sky!
      ravana.cancelSurge();
      input.releaseHeldButtons();
      monaraUnlocked = true;
      gameState = victoryShown ? 'freefly' : 'flying';
      danduMonara.takeOff(audio, haptics, isChillMode);
      world.setSkyRingsVisible(true);
      setFlightUI(true);
      if (!victoryShown && !skyTempest.active) {
        skyTempest.activate();
        ui.bossBar.classList.add('visible');
        setActState('act3');
      }
    }
  }
}

function setFlightUI(flying) {
  document.body.classList.toggle('flying', flying);
  if (flying) {
    ui.primaryLabel.textContent = 'FIRE';
    ui.dashLabel.textContent = 'BOOST';
    ui.jumpLabel.textContent = 'UP';
    ui.surgeLabel.textContent = 'DOWN';
    ui.surgeBtn.classList.add('ready');
    ui.surgeBtn.classList.remove('hurl');
  } else {
    ui.primaryLabel.textContent = 'STRIKE';
    ui.dashLabel.textContent = isChillMode ? 'RUN' : 'DASH';
    ui.jumpLabel.textContent = 'JUMP';
    ui.surgeLabel.textContent = 'SURGE';
  }
}

function spawnGroundEncounters() {
  enemies.forEach((e) => {
    if (e.group && e.group.parent) scene.remove(e.group);
  });
  enemies = [
    // Act I — Sigiriya Water Gardens Shadow Seal & Wardens
    new ShadowSeal(scene, mats, new THREE.Vector3(0, 0, -8.5), 'act1', 60),
    new ShadowWarden(scene, mats, new THREE.Vector3(-4.2, 0, -3.5), 'act1', 55),
    new ShadowWarden(scene, mats, new THREE.Vector3(4.2, 0, -3.5), 'act1', 55),

    // Act II — Sigiriya Summit Palace Guardians protecting the Dandu Monara!
    new ShadowWarden(scene, mats, new THREE.Vector3(-6.2, 12.0, -51.0), 'act2', 75),
    new ShadowWarden(scene, mats, new THREE.Vector3(6.2, 12.0, -51.0), 'act2', 75)
  ];
}

function resetWorldForNewRun() {
  ravana.mounted = false;
  ravana.pos.set(0, 0.05, 11.5);
  ravana.vel.set(0, 0, 0);
  ravana.facingYaw = Math.PI;
  ravana.hp = ravana.maxHp;
  ravana.shakti = 100;
  ravana.surgeActive = false;
  ravana.levitatedBodies = [];
  ravana.victoryPose = false;
  ravana.cape.reset(ravana.getShoulderAnchor(), ravana.getForwardVector());

  checkpointPos.set(0, 0.2, 11.5);
  camYaw = 0;
  camPitch = 0.16;
  smoothCamY = 0.05;
  victoryShown = false;
  monaraUnlocked = false;
  isChillMode = false;
  document.body.classList.remove('chill-mode');
  world.landmarks.forEach((l, idx) => (l.discovered = idx === 0));
  if (ui.landmarkCount) ui.landmarkCount.textContent = `1/${world.landmarks.length}`;

  danduMonara.resetToDock();
  skyTempest.reset();
  world.setSkyRingsVisible(false);
  setFlightUI(false);

  // Restore bright sunlit daylight sky
  world.keyLight.color.setHex(0xffe0b0);
  world.keyLight.intensity = 3.45;
  world.hemiLight.color.setHex(0xd4ebff);
  world.hemiLight.intensity = 1.62;
  world.scene.fog.color.setHex(0xb7c4c2);

  // Reset Lion Gate barrier
  world.gates.forEach((g) => {
    g.open = false;
    g.collider.active = true;
    if (!g.group.parent) scene.add(g.group);
  });

  // Reset boulders
  physics.bodies.forEach((b) => {
    if (b.throwable && b.spawnPos) {
      b.pos.copy(b.spawnPos);
      b.vel.set(0, 0, 0);
      b.levitated = false;
      b.hurled = false;
    }
  });

  ui.bossBar.classList.remove('visible');
  ui.victoryScreen.classList.remove('visible');
  defeatOpen = false;
  ui.defeatScreen?.classList.remove('visible');
  ui.coachCard?.classList.remove('visible');
  spawnGroundEncounters();
  world.setBeacon(new THREE.Vector3(0, 0, -8.5), true);
  liveMood = 'golden';
  applyVista(world, scene, renderer, 'golden');
}

function startIntroCutscene() {
  resetWorldForNewRun();
  gameState = 'intro';
  introTime = 0;
  introSceneIdx = -1;
  ui.titleScreen.classList.add('hidden');
  ui.hud.classList.remove('visible');
  ui.introOverlay.classList.add('visible');
  audio.playHakgediya(0.95);
}

function beginGameplayFromIntro() {
  ui.introOverlay.classList.remove('visible');
  ui.hud.classList.add('visible');
  gameState = 'playing';
  setActState('act1');
  audio.playHakgediya(1.02);
  maybeShowCoach();
}

function maybeShowCoach() {
  if (!ui.coachCard || defeatOpen) return;
  try {
    if (localStorage.getItem('lankesh-coach-v1') === '1') return;
  } catch {
    /* private mode */
  }
  if (ui.coachCopy) {
    ui.coachCopy.textContent = coarse
      ? 'Hold the left side and drag the lotus to walk. Drag the open sky on the right to look. The lotus strikes, the bo leaf jumps, and the plume dashes. Tap FLY when the Dandu Monara is beside you.'
      : 'WASD walks. Drag to look around. J strikes, Space jumps, Shift dashes, and F calls the Dandu Monara. Esc pauses.';
  }
  ui.coachCard.classList.add('visible');
  coachTimer = 9;
}

function dismissCoach(persist = true) {
  if (!ui.coachCard) return;
  ui.coachCard.classList.remove('visible');
  coachTimer = 0;
  if (!persist) return;
  try {
    localStorage.setItem('lankesh-coach-v1', '1');
  } catch {
    /* ignore */
  }
}

function openDefeat() {
  if (defeatOpen || isChillMode) return;
  if (gameState !== 'playing' && gameState !== 'flying' && gameState !== 'freefly') return;
  defeatOpen = true;
  dismissCoach(false);
  input.releaseHeldButtons();
  isPaused = true;
  ui.pauseScreen.classList.remove('visible');
  ui.defeatScreen?.classList.add('visible');
  audio.setPaused(true);
  haptics.damage();
}

function riseFromDefeat() {
  if (!defeatOpen) return;
  defeatOpen = false;
  ui.defeatScreen?.classList.remove('visible');
  isPaused = false;
  audio.setPaused(false);
  if (danduMonara.flying || ravana.mounted) {
    ravana.mounted = false;
    danduMonara.landAt(checkpointPos.y, audio, haptics);
    setFlightUI(false);
  }
  gameState = 'playing';
  ravana.pos.copy(checkpointPos);
  ravana.vel.set(0, 0, 0);
  ravana.hp = ravana.maxHp;
  ravana.shakti = Math.max(ravana.shakti, 46);
  ravana._visY = ravana.pos.y;
  smoothCamY = ravana.pos.y;
  ravana.invulnTimer = 1.2;
  ravana.cape.reset(ravana.getShoulderAnchor(), ravana.getForwardVector());
  camYaw = ravana.facingYaw + Math.PI;
  camPitch = 0.16;
  showWhisper('නැවත නැගිටිනවා', 'You rise again at the last seal.', 2.4);
}

function syncLifeBar(ratio) {
  if (!ui.hpFill) return;
  ui.hpFill.style.width = `${Math.max(0, Math.min(1, ratio)) * 100}%`;
  ui.vitals?.classList.toggle('hp-low', ratio < 0.32);
}

function openNpcChat(npc) {
  if (!npc) return;
  activeChatNpc = npc;
  activeChatIdx = 0;
  renderNpcChat();
  ui.npcChatCard.classList.add('visible');
  ui.whisperBox.classList.remove('visible');
}

function renderNpcChat() {
  if (!activeChatNpc) return;
  const chats = activeChatNpc.chats && activeChatNpc.chats.length ? activeChatNpc.chats : [activeChatNpc.greeting];
  ui.chatSi.textContent = activeChatNpc.si;
  ui.chatEn.textContent = activeChatNpc.en;
  ui.chatIdx.textContent = `${activeChatIdx + 1}/${chats.length}`;
  ui.chatBody.textContent = chats[activeChatIdx % chats.length];
}

function closeNpcChat() {
  activeChatNpc = null;
  if (ui.npcChatCard) ui.npcChatCard.classList.remove('visible');
}

function setTourStop(idx) {
  tourStopIdx = ((idx % TOUR_STOPS.length) + TOUR_STOPS.length) % TOUR_STOPS.length;
  tourStopTimer = 0;
  const st = TOUR_STOPS[tourStopIdx];
  ui.tourStop.textContent = `STOP ${tourStopIdx + 1}/${TOUR_STOPS.length}`;
  ui.tourSi.textContent = st.si;
  ui.tourTitle.textContent = st.title;
  ui.tourFact.textContent = st.fact;
  // Auto-discover landmark on tour arrival!
  const lm = world.landmarks[tourStopIdx];
  if (lm && !lm.discovered) {
    lm.discovered = true;
    const found = world.landmarks.filter((x) => x.discovered).length;
    if (ui.landmarkCount) ui.landmarkCount.textContent = `${found}/${world.landmarks.length}`;
  }
}

function stopGuidedTour() {
  tourActive = false;
  document.body.classList.remove('tour-mode');
  if (ui.tourDock) ui.tourDock.classList.remove('visible');
}

function startGuidedTour() {
  startChillRoam({ coach: false });
  closeNpcChat();
  tourActive = true;
  document.body.classList.add('tour-mode');
  ui.tourDock.classList.add('visible');
  ui.whisperBox.classList.remove('visible');
  danduMonara.takeOff(audio, haptics);
  danduMonara.pos.set(22, 30, -24);
  world.setSkyRingsVisible(true);
  gameState = 'freefly';
  setFlightUI(true);
  setTourStop(0);
}

// Instant Chill Free-Roam Mode: unlocks Lion Gate & Dandu Monara, clears combat pressure!
function startChillRoam(options = {}) {
  stopGuidedTour();
  closeNpcChat();
  resetWorldForNewRun();
  enemies.forEach((e) => {
    e.alive = false;
    if (e.group && e.group.parent) scene.remove(e.group);
  });
  world.unlockGate('act1', audio, haptics);
  skyTempest.reset();
  monaraUnlocked = true;
  victoryShown = true;
  ui.titleScreen.classList.add('hidden');
  ui.introOverlay.classList.remove('visible');
  ui.pauseScreen.classList.remove('visible');
  ui.bossBar.classList.remove('visible');
  ui.hud.classList.add('visible');
  isPaused = false;
  isChillMode = true;
  gameState = 'playing';
  document.body.classList.add('chill-mode');
  setFlightUI(false);
  setActState('chill');
  showWhisper(
    'ආයුබෝවන් • CHILL ROAM',
    'Stroll slowly, light brass lamps, ring temple bells, float lotuses, chat with villagers, or tap CALL MONARA to glide!',
    4.6
  );
  world.setBeacon(null, false);
  audio.playVictoryChime();
  if (options.coach !== false) maybeShowCoach();
}

resetWorldForNewRun();

// ============================================================================
// INPUT & BUTTON HOOKS
// ============================================================================
const input = new InputController(canvas, {
  onAnyInteract: () => audio.unlock(),
  onPrimary: () => {
    if (isPaused) return;
    if (gameState === 'playing') {
      ravana.triggerSlash(audio, haptics);
    } else if (gameState === 'flying' || gameState === 'freefly') {
      danduMonara.fireSuryaBolt(skyTempest.targets, audio, haptics);
    }
  },
  onJump: () => {
    if (isPaused) return;
    if (gameState === 'playing') {
      ravana.triggerJump(audio, haptics);
    }
  },
  onDash: () => {
    if (isPaused) return;
    if (gameState === 'playing') {
      ravana.triggerDash(getWorldMoveVector(), audio, haptics);
    } else if (gameState === 'flying' || gameState === 'freefly') {
      danduMonara.triggerBoost(audio, haptics);
    }
  },
  onSurge: () => {
    if (isPaused || gameState !== 'playing') return;
    const res = ravana.triggerRavanaSurge(physics, audio, haptics, mats.ringMap, enemies);
    if (res === 'activated') {
      enemies.forEach((e) => {
        if (!e.alive) return;
        if (e.pos.distanceTo(ravana.pos) < 10.0) {
          const kb = new THREE.Vector3().subVectors(e.pos, ravana.pos).setY(0).normalize();
          e.takeDamage(24, kb, world, audio, haptics);
        }
      });
    }
  },
  onToggleMonara: () => {
    if (!isPaused) toggleMonaraMount();
  },
  onTogglePause: () => togglePause()
});

ui.monaraBtn.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  e.stopPropagation();
  if (isPaused) return;
  audio.unlock();
  toggleMonaraMount();
});

let nearAnimal = null;
let nearNpc = null;
let nearCultural = null;
ui.greetBtn.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  e.stopPropagation();
  if (isPaused || (!nearAnimal && !nearNpc && !nearCultural)) return;
  audio.unlock();
  if (nearCultural) {
    ravana.triggerCharismaBow();
    const msg = world.triggerCulturalSpot(nearCultural, ravana, audio, haptics);
    if (msg) showWhisper(msg.si, msg.en, 3.0);
  } else if (nearNpc) {
    ravana.triggerCharismaBow();
    villagers.greetNpc(nearNpc, ravana, audio, haptics);
    openNpcChat(nearNpc);
  } else if (nearAnimal) {
    ravana.triggerCharismaBow();
    wildlife.greetAnimal(nearAnimal, ravana, audio, haptics);
    showWhisper(nearAnimal.si, `${nearAnimal.en} greets Maha Ravana!`, 2.4);
  }
});

document.getElementById('btn-chat-next').addEventListener('click', (e) => {
  e.stopPropagation();
  if (!activeChatNpc) return;
  const chats = activeChatNpc.chats || [activeChatNpc.greeting];
  activeChatIdx = (activeChatIdx + 1) % chats.length;
  renderNpcChat();
  audio.playVictoryChime();
});

document.getElementById('btn-chat-close').addEventListener('click', (e) => {
  e.stopPropagation();
  closeNpcChat();
});

document.getElementById('btn-tour').addEventListener('click', () => {
  audio.unlock();
  haptics.takeoff();
  startGuidedTour();
});

document.getElementById('btn-tour-pause').addEventListener('click', () => {
  setPaused(false);
  audio.unlock();
  startGuidedTour();
});

document.getElementById('btn-tour-next').addEventListener('click', (e) => {
  e.stopPropagation();
  audio.playSkyRing();
  setTourStop(tourStopIdx + 1);
});

document.getElementById('btn-tour-fly').addEventListener('click', (e) => {
  e.stopPropagation();
  stopGuidedTour();
  showWhisper('නිදහස් පියාසැරිය', 'You now hold the reins of the Dandu Monara!', 2.4);
});

document.getElementById('btn-tour-land').addEventListener('click', (e) => {
  e.stopPropagation();
  const st = TOUR_STOPS[tourStopIdx];
  stopGuidedTour();
  if (st && st.landPos) {
    const park = st.parkPos || st.landPos;
    danduMonara.pos.set(park.x, park.y + 1.35, park.z);
    danduMonara.landAt(park.y, audio, haptics);
    ravana.mounted = false;
    ravana.pos.copy(st.landPos);
    physics.resolveCharacterWalls(ravana.pos, ravana.radius, ravana.height);
    const gy = physics.getGroundHeight(ravana.pos.x, ravana.pos.z, ravana.pos.y + 1.5, 2.5);
    if (gy > -Infinity) ravana.pos.y = gy;
    ravana._visY = ravana.pos.y;
    smoothCamY = ravana.pos.y;
    ravana.vel.set(0, 0, 0);
    ravana.facingYaw = st.landYaw ?? Math.PI;
    camYaw = ravana.facingYaw + Math.PI;
    camPitch = 0.16;
    ravana.cape.reset(ravana.getShoulderAnchor(), ravana.getForwardVector());
    camera.position.set(
      ravana.pos.x + Math.sin(camYaw) * currentZoom,
      ravana.pos.y + 3.1,
      ravana.pos.z + Math.cos(camYaw) * currentZoom
    );
    camera.lookAt(ravana.pos.x, ravana.pos.y + 2.3, ravana.pos.z);
    gameState = 'playing';
    setFlightUI(false);
    showWhisper(st.si, `Landed at ${st.title} — explore freely!`, 2.8);
  }
});

if (ui.throttleSlider) {
  ui.throttleSlider.addEventListener('input', (e) => {
    danduMonara.setThrottle(Number(e.target.value) / 100);
  });
}

document.getElementById('btn-pause').addEventListener('click', (e) => {
  e.stopPropagation();
  togglePause();
});

document.getElementById('btn-photo')?.addEventListener('click', (e) => {
  e.stopPropagation();
  openPhoto('moonlit');
});
document.getElementById('btn-photo-pause')?.addEventListener('click', () => {
  openPhoto('moonlit');
});
document.getElementById('btn-photo-close')?.addEventListener('click', () => closePhoto());
document.getElementById('btn-photo-save')?.addEventListener('click', () => savePhoto());

const photoScenes = document.getElementById('photo-scenes');
if (photoScenes) {
  for (const vista of Object.values(VISTAS)) {
    if (vista.id === 'day') continue;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.dataset.vista = vista.id;
    btn.textContent = vista.label.toUpperCase();
    btn.addEventListener('click', () => selectVista(vista.id));
    photoScenes.appendChild(btn);
  }
}
document.querySelectorAll('.photo-filters button').forEach((btn) => {
  btn.addEventListener('click', () => setPhotoFilter(btn.dataset.filter));
});

document.getElementById('btn-resume').addEventListener('click', () => {
  audio.unlock();
  setPaused(false);
});

document.getElementById('btn-restart-pause').addEventListener('click', () => {
  setPaused(false);
  audio.unlock();
  startIntroCutscene();
});

document.getElementById('btn-chill-pause').addEventListener('click', () => {
  setPaused(false);
  audio.unlock();
  startChillRoam();
});

document.addEventListener('visibilitychange', () => {
  if (document.hidden && (gameState === 'playing' || gameState === 'flying' || gameState === 'freefly')) {
    setPaused(true);
  }
});

document.getElementById('btn-start').addEventListener('click', () => {
  audio.unlock();
  haptics.dashananSurge();
  startIntroCutscene();
});

document.getElementById('btn-chill').addEventListener('click', () => {
  audio.unlock();
  haptics.lore();
  startChillRoam();
});

document.getElementById('btn-skip-intro').addEventListener('click', () => {
  audio.unlock();
  beginGameplayFromIntro();
});

document.getElementById('btn-keep-flying').addEventListener('click', () => {
  ui.victoryScreen.classList.remove('visible');
  gameState = 'freefly';
});

document.getElementById('btn-replay').addEventListener('click', () => {
  audio.unlock();
  startIntroCutscene();
});

document.getElementById('btn-rise')?.addEventListener('click', () => {
  audio.unlock();
  riseFromDefeat();
});

document.getElementById('btn-defeat-restart')?.addEventListener('click', () => {
  defeatOpen = false;
  isPaused = false;
  audio.setPaused(false);
  ui.defeatScreen?.classList.remove('visible');
  audio.unlock();
  startIntroCutscene();
});

document.getElementById('btn-coach-ok')?.addEventListener('click', (e) => {
  e.stopPropagation();
  dismissCoach(true);
});

// One-tap Clean Scenic View toggle + gentle idle HUD auto-dim so the landscape shines unobstructed!
let hudIdleTimer = null;
function wakeHudOpacity() {
  document.body.classList.remove('hud-dim');
  clearTimeout(hudIdleTimer);
  hudIdleTimer = setTimeout(() => {
    if (gameState === 'playing' || gameState === 'flying' || gameState === 'freefly') {
      document.body.classList.add('hud-dim');
    }
  }, 3400);
}
window.addEventListener('pointerdown', wakeHudOpacity, { passive: true });
window.addEventListener('keydown', wakeHudOpacity, { passive: true });

document.getElementById('btn-clean-view').addEventListener('click', (e) => {
  e.stopPropagation();
  const active = document.body.classList.toggle('clean-view');
  e.currentTarget.classList.toggle('active', active);
});

document.getElementById('btn-mute').addEventListener('click', (e) => {
  audio.unlock();
  audio.setMuted(!audio.muted);
  e.currentTarget.classList.toggle('muted', audio.muted);
  e.currentTarget.textContent = audio.muted ? 'SOUND: OFF' : 'SOUND: ON';
});

document.getElementById('btn-haptic').addEventListener('click', (e) => {
  haptics.enabled = !haptics.enabled;
  e.currentTarget.classList.toggle('muted', !haptics.enabled);
  e.currentTarget.textContent = haptics.enabled ? 'HAPTICS: ON' : 'HAPTICS: OFF';
  if (haptics.enabled) haptics.dash();
});

const qualityBtn = document.getElementById('btn-quality');
if (qualityBtn) qualityBtn.textContent = highQuality ? 'HD' : 'ECO';
qualityBtn?.addEventListener('click', (e) => {
  qualityPinned = true;
  highQuality = !highQuality;
  dprCap = highQuality ? 1.6 : coarse ? 1.0 : 1.15;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, dprCap));
  renderer.shadowMap.enabled = highQuality;
  setHdMode(highQuality);
  world.setFidelity(highQuality);
  if (photoMode) selectVista(photoId);
  presenter.setEnabled(highQuality);
  presenter.resize();
  document.body.classList.toggle('hd', highQuality);
  e.currentTarget.textContent = highQuality ? 'HD' : 'ECO';
});

window.addEventListener('resize', resizeRenderer);
window.visualViewport?.addEventListener('resize', resizeRenderer);
window.addEventListener('orientationchange', () => setTimeout(resizeRenderer, 60));

document.addEventListener(
  'touchmove',
  (e) => {
    if (e.target.closest('input, textarea, .overlay-modal')) return;
    e.preventDefault();
  },
  { passive: false }
);
document.addEventListener('gesturestart', (e) => e.preventDefault());
document.addEventListener('pointerdown', () => audio.unlock(), { capture: true });

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  });
}

// ============================================================================
// COMBAT, PROGRESSION & COMPASS LOGIC
// ============================================================================
const _moveOut = new THREE.Vector3();
const _camBack = new THREE.Vector3();
const _camFwd = new THREE.Vector3();

function getWorldMoveVector() {
  const { x, y } = input.getMoveInput();
  if (Math.abs(x) < 0.02 && Math.abs(y) < 0.02) return _moveOut.set(0, 0, 0);
  const fwdX = -Math.sin(camYaw);
  const fwdZ = -Math.cos(camYaw);
  const rightX = Math.cos(camYaw);
  const rightZ = -Math.sin(camYaw);
  return _moveOut.set(fwdX * y + rightX * x, 0, fwdZ * y + rightZ * x);
}

function resolveOnFootCombat() {
  // Kastane Sword Melee Strike
  if (ravana.attackTimer > 0 && !ravana.attackHasHit) {
    const p = 1 - ravana.attackTimer / ravana.attackDuration;
    if (p >= 0.25 && p <= 0.72) {
      const fwd = ravana.getForwardVector();
      const strikeCenter = ravana.pos.clone().addScaledVector(fwd, 1.9);
      const strikeRadius = ravana.comboStep === 2 ? 3.35 : 2.65;
      const baseDmg = ravana.comboStep === 2 ? 38 : ravana.comboStep === 1 ? 26 : 22;
      const dmg = ravana.surgeActive ? Math.round(baseDmg * 1.35) : baseDmg;

      let landed = false;
      enemies.forEach((t) => {
        if (!t.alive) return;
        if (Math.hypot(t.pos.x - strikeCenter.x, t.pos.z - strikeCenter.z) < strikeRadius + t.radius) {
          const kb = new THREE.Vector3().subVectors(t.pos, ravana.pos).setY(0).normalize();
          t.takeDamage(dmg, kb, world, audio, haptics);
          ravana.shakti = Math.min(100, ravana.shakti + 10);
          landed = true;
        }
      });

      // Sword physically bats granite boulders!
      physics.bodies.forEach((b) => {
        if (!b.alive || !b.throwable || b.levitated) return;
        if (b.pos.distanceTo(strikeCenter) < strikeRadius + b.radius) {
          b.vel.copy(fwd).multiplyScalar(23);
          b.vel.y = 6.5;
          b.hurled = true;
          b.hurledTimer = 1.8;
          b.angVel.set(10, 12, 8);
          audio.playImpact(false);
          haptics.hit(false);
          landed = true;
        }
      });

      if (landed) {
        ravana.attackHasHit = true;
        if (ravana.comboStep === 2) {
          physics.spawnShockwave(scene, mats.ringMap, {
            center: strikeCenter,
            maxRadius: 5.8,
            speed: 19,
            force: 16,
            owner: 'player',
            color: 0xffc852
          });
        }
      }
    }
  }

  // Hurled Granite Boulders smashing Wardens & Seals!
  physics.bodies.forEach((b) => {
    if (!b.alive || !b.hurled || b.vel.lengthSq() < 36) return;
    for (const t of enemies) {
      if (!t.alive) continue;
      if (Math.hypot(b.pos.x - t.pos.x, b.pos.z - t.pos.z) < b.radius + t.radius + 0.6) {
        const kb = b.vel.clone().setY(0).normalize();
        t.takeDamage(55, kb, world, audio, haptics);
        b.hurled = false;
        b.vel.multiplyScalar(-0.25);
        b.vel.y = 5;
        world.spawnShatterBurst(b.pos, 8, 0xffc852);
        break;
      }
    }
  });
}

function updateStoryAndWaypoints() {
  if (currentAct === 'act1') {
    const act1Left = enemies.some((e) => e.alive && e.actTag === 'act1');
    if (!act1Left) {
      world.unlockGate('act1', audio, haptics);
      checkpointPos.set(0, 1.0, -14);
      ravana.hp = ravana.maxHp;
      setActState('act2');
      audio.playHakgediya(1.04);
    } else {
      const target = enemies.find((e) => e.alive && e.actTag === 'act1');
      if (target) currentWaypoint.copy(target.pos);
    }
  } else if (currentAct === 'act2') {
    const act2Left = enemies.some((e) => e.alive && e.actTag === 'act2');
    if (!act2Left) {
      checkpointPos.set(0, 12.2, -52);
      ravana.hp = ravana.maxHp;
      setActState('board');
      audio.playVictoryChime();
    } else {
      if (ravana.pos.y < 11.2) {
        currentWaypoint.set(0, 6.0, -26); // Guide straight through the Lion Paws!
      } else {
        const target = enemies.find((e) => e.alive && e.actTag === 'act2');
        if (target) currentWaypoint.copy(target.pos);
      }
    }
  } else if (currentAct === 'board') {
    currentWaypoint.copy(danduMonara.pos);
    // Step onto the glowing Dandu Monara launch pad -> TAKE FLIGHT ABOVE SIGIRIYA!
    if (ravana.pos.distanceTo(danduMonara.pos) < 4.5) {
      ravana.cancelSurge();
      input.releaseHeldButtons();
      monaraUnlocked = true;
      gameState = 'flying';
      danduMonara.takeOff(audio, haptics);
      skyTempest.activate();
      world.setSkyRingsVisible(true);
      setFlightUI(true);
      ui.bossBar.classList.add('visible');
      setActState('act3');
    }
  }

  // Casual Open-World Landmark Discovery Toast!
  const checkPos = danduMonara.flying ? danduMonara.pos : ravana.pos;
  for (const lm of world.landmarks) {
    if (!lm.discovered && checkPos.distanceTo(lm.pos) < 34) {
      lm.discovered = true;
      const found = world.landmarks.filter((x) => x.discovered).length;
      if (ui.landmarkCount) ui.landmarkCount.textContent = `${found}/${world.landmarks.length}`;
      showWhisper(lm.si, lm.en, 2.8);
      audio.playVictoryChime();
      haptics.lore();
    }
  }

  // Sri Pada Real 4-Stage Climbing Progress Milestones!
  if (gameState === 'playing' && world.sriPadaStages) {
    for (const st of world.sriPadaStages) {
      if (!st.reached && ravana.pos.distanceTo(st.pos) < st.radius) {
        st.reached = true;
        showWhisper(st.si, st.en, 4.0);
        if (st.id === 4) {
          audio.playTempleBell();
          audio.playVictoryChime();
          ravana.triggerCharismaBow();
        } else {
          audio.playVictoryChime();
        }
        haptics.lore();
      }
    }
  }

  world.setBeacon(currentWaypoint, gameState === 'playing' && !victoryShown);

  // The emerald valley floor sits near y=-16. Below -28 is the void, not a death.
  if (gameState === 'playing' && ravana.pos.y < -28) {
    ravana.pos.copy(checkpointPos);
    ravana.vel.set(0, 0, 0);
    ravana.hp = ravana.maxHp;
    ravana._visY = ravana.pos.y;
    smoothCamY = ravana.pos.y;
    ravana.cape.reset(ravana.getShoulderAnchor(), ravana.getForwardVector());
    showWhisper('නැවත මාවතට', 'The valley caught you. You are back at the last seal.', 2.2);
    audio.playHakgediya(0.92);
  }
  if (!isChillMode && ravana.hp <= 0 && (gameState === 'playing' || gameState === 'flying')) {
    openDefeat();
  }
}

function updateCompassArrow(fromPos, forwardYaw) {
  const dx = currentWaypoint.x - fromPos.x;
  const dz = currentWaypoint.z - fromPos.z;
  const targetYaw = Math.atan2(dx, dz);
  // Relative angle so arrow points UP when player/camera faces objective!
  const rel = forwardYaw - targetYaw;
  ui.compassArrow.style.transform = `rotate(${(rel * 180) / Math.PI}deg)`;
}

// ============================================================================
// CINEMATIC 3-SHOT OPENING STORY SCENE (Sigiriya -> Maha Ravana -> Dandu Monara)
// ============================================================================
function updateIntroCutscene(dt) {
  introTime += dt;
  world.update(dt, ravana.pos);
  updateLiveMood(ravana.pos, false);
  villagers.update(dt, ravana.pos);
  ravana.breathClock += dt;
  ravana.update(dt, new THREE.Vector3(), physics, audio, haptics, enemies);
  danduMonara.update(dt, elapsed, { x: 0, y: 0 }, 0, [], world, audio, haptics);

  // Determine which beat (0, 1, 2) we're in
  let acc = 0;
  let activeIdx = -1;
  let localT = 0;
  for (let i = 0; i < INTRO_SCENES.length; i++) {
    if (introTime < acc + INTRO_SCENES[i].duration) {
      activeIdx = i;
      localT = (introTime - acc) / INTRO_SCENES[i].duration;
      break;
    }
    acc += INTRO_SCENES[i].duration;
  }

  if (activeIdx === -1) {
    beginGameplayFromIntro();
    return;
  }

  if (activeIdx !== introSceneIdx) {
    introSceneIdx = activeIdx;
    if (ui.introStep) ui.introStep.textContent = INTRO_SCENES[activeIdx].step || '';
    ui.introSi.textContent = INTRO_SCENES[activeIdx].sinhala;
    ui.introEn.textContent = INTRO_SCENES[activeIdx].english;
    if (activeIdx === 1) audio.playVictoryChime();
    if (activeIdx === 2) audio.playHakgediya(1.08);
  }

  const eT = easeInOutCubic(localT);
  if (activeIdx === 0) {
    // Shot 1: Eased majestic reveal of Sigiriya Lion Rock rising from emerald rainforest!
    const x = THREE.MathUtils.lerp(-42, 34, eT);
    const y = THREE.MathUtils.lerp(18, 30, eT);
    const z = THREE.MathUtils.lerp(18, -14, eT);
    camera.position.set(x, y, z);
    camera.lookAt(0, 12, -52);
  } else if (activeIdx === 1) {
    // Shot 2: Eased heroic push-in onto Maha Ravana in the sunlit Water Gardens!
    const ang = THREE.MathUtils.lerp(-0.55, 0.35, eT);
    const dist = THREE.MathUtils.lerp(6.2, 3.6, eT);
    camera.position.set(
      ravana.pos.x + Math.sin(ang) * dist,
      ravana.pos.y + THREE.MathUtils.lerp(1.4, 2.0, eT),
      ravana.pos.z + Math.cos(ang) * dist
    );
    camera.lookAt(ravana.pos.x, ravana.pos.y + 1.72, ravana.pos.z);
  } else {
    // Shot 3: Eased sweep up the Giant Lion Paws toward the gleaming Dandu Monara on the Summit!
    camera.position.set(
      THREE.MathUtils.lerp(-14, 10, eT),
      THREE.MathUtils.lerp(10, 21, eT),
      THREE.MathUtils.lerp(-22, -48, eT)
    );
    camera.lookAt(0, 14.2, -64);
  }
}

// ============================================================================
// MAIN LOOP
// ============================================================================
const clock = new THREE.Clock();

let adaptAccum = 0;
let adaptFrames = 0;
function noteFrame(dt) {
  if (qualityPinned || highQuality) return;
  adaptAccum += dt;
  adaptFrames += 1;
  if (adaptAccum < 1.5) return;
  const avg = adaptAccum / adaptFrames;
  adaptAccum = 0;
  adaptFrames = 0;
  if (avg > 0.018 && dprCap > 0.75) {
    dprCap = Math.max(0.75, Math.round((dprCap - 0.15) * 100) / 100);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, dprCap));
    if (avg > 0.022 && world.keyLight.castShadow) {
      world.keyLight.castShadow = false;
      renderer.shadowMap.enabled = false;
      const btn = document.getElementById('btn-quality');
      if (btn) btn.textContent = 'ECO';
    }
  }
}

function animate() {
  requestAnimationFrame(animate);
  const rawDt = Math.min(clock.getDelta(), 0.05);
  if (!isPaused) noteFrame(rawDt);
  if (coachTimer > 0 && !isPaused) {
    coachTimer -= rawDt;
    if (coachTimer <= 0) dismissCoach(true);
  }
  if (isPaused) {
    present();
    return;
  }
  if (photoMode) {
    const dt = rawDt;
    elapsed += dt;
    const camDelta = input.consumeCameraDelta();
    photoYaw -= camDelta.yaw;
    photoPitch = THREE.MathUtils.clamp(photoPitch + camDelta.pitch, -0.45, 0.65);
    photoDist = THREE.MathUtils.clamp(photoDist + camDelta.zoom * 0.08, 0.75, 1.8);
    photoOffset.set(Math.sin(photoYaw) * 3.2, photoPitch * 2.2, (Math.cos(photoYaw) - 1) * 3.2);
    camera.position.copy(photoEye).add(photoOffset);
    camera.lookAt(photoLook);
    world.update(dt, photoLook);
    present();
    return;
  }
  elapsed += rawDt;

  if (hitStopTimer > 0) {
    hitStopTimer -= rawDt;
    present();
    return;
  }

  const dt = rawDt;

  // 1. LIVE TITLE SCREEN (Awe-inspiring hero frame of Maha Ravana + Sigiriya Rock behind him)
  if (gameState === 'title') {
    ravana.update(dt, new THREE.Vector3(), physics, audio, haptics, enemies);
    world.update(dt, ravana.pos);
    updateLiveMood(ravana.pos, false);
    villagers.update(dt, ravana.pos);
    danduMonara.update(dt, elapsed, { x: 0, y: 0 }, 0, [], world, audio, haptics);
    const orbit = Math.sin(elapsed * 0.24) * 0.45;
    camera.position.set(
      ravana.pos.x + Math.sin(orbit) * 4.4,
      ravana.pos.y + 2.05,
      ravana.pos.z + Math.cos(orbit) * 4.4
    );
    camera.lookAt(ravana.pos.x, ravana.pos.y + 1.85, ravana.pos.z - 12);
    present();
    return;
  }

  // 2. OPENING STORY CUTSCENE
  if (gameState === 'intro') {
    updateIntroCutscene(dt);
    present();
    return;
  }

  // Subtitle fade timer
  if (whisperTimer > 0) {
    whisperTimer -= dt;
    if (whisperTimer <= 0) ui.whisperBox.classList.remove('visible');
  }

  // 3. PLAYABLE DANDU MONARA FLIGHT ABOVE SIGIRIYA! (Act III, Free-Fly & Guided Interactive Fun Tour!)
  if (gameState === 'flying' || gameState === 'freefly') {
    if (tourActive) {
      // Smooth Interactive Autopilot Tour gliding serenely between all 10 Sri Lankan Landmarks!
      const st = TOUR_STOPS[tourStopIdx];
      tourOrbitAngle += dt * 0.22;
      const desiredX = st.lookAt.x + Math.cos(tourOrbitAngle) * st.orbitR;
      const desiredZ = st.lookAt.z + Math.sin(tourOrbitAngle) * st.orbitR;
      const desiredY = st.orbitY + Math.sin(elapsed * 0.9) * 1.6;
      const prevX = danduMonara.pos.x;
      const prevZ = danduMonara.pos.z;
      const toDist = Math.hypot(desiredX - prevX, desiredZ - prevZ);
      const followRate = toDist > 38 ? Math.min(1, dt * 1.15) : Math.min(1, dt * 1.85);
      danduMonara.pos.x += (desiredX - danduMonara.pos.x) * followRate;
      danduMonara.pos.y += (desiredY - danduMonara.pos.y) * Math.min(1, dt * 1.8);
      danduMonara.pos.z += (desiredZ - danduMonara.pos.z) * followRate;
      const mvX = danduMonara.pos.x - prevX;
      const mvZ = danduMonara.pos.z - prevZ;
      if (mvX * mvX + mvZ * mvZ > 1e-5) {
        const targetYaw = Math.atan2(mvX, mvZ);
        let dYaw = targetYaw - danduMonara.yaw;
        while (dYaw > Math.PI) dYaw -= Math.PI * 2;
        while (dYaw < -Math.PI) dYaw += Math.PI * 2;
        danduMonara.yaw += dYaw * Math.min(1, dt * 4.5);
        danduMonara.roll = THREE.MathUtils.clamp(-dYaw * 0.45, -0.35, 0.35);
      }
      danduMonara.pitch = 0.05;
      danduMonara.group.rotation.set(danduMonara.pitch, danduMonara.yaw, danduMonara.roll, 'YXZ');
      // Wing flap animation during scenic autopilot glide
      danduMonara.wingPhase += dt * 2.4;
      const flap = Math.sin(danduMonara.wingPhase) * 0.24;
      danduMonara.leftWing.rotation.z = flap;
      danduMonara.rightWing.rotation.z = -flap;

      if (toDist < 16) {
        tourStopTimer += dt;
        if (tourStopTimer > 9.0) {
          audio.playSkyRing();
          setTourStop(tourStopIdx + 1);
        }
      }

      ravana.syncMountedOnCraft(dt, danduMonara);
      world.update(dt, danduMonara.pos);
      wildlife.update(dt, danduMonara.pos);
      villagers.update(dt, danduMonara.pos);
      audio.update(dt, 0.15, true, 14, danduMonara.pos);
      updateLiveMood(danduMonara.pos, true);

      // Interactive camera: player can freely orbit & zoom around the Dandu Monara during the Tour!
      const tourCamDelta = input.consumeCameraDelta();
      camYaw += tourCamDelta.yaw;
      if (Math.abs(tourCamDelta.zoom) > 0.001) {
        targetFlyZoom = THREE.MathUtils.clamp(targetFlyZoom + tourCamDelta.zoom, 7.5, 24.0);
      }
      currentFlyZoom += (targetFlyZoom - currentFlyZoom) * Math.min(1, dt * 8);

      const camAng = tourOrbitAngle + 0.52 + camYaw;
      camDesiredPos.set(
        danduMonara.pos.x + Math.cos(camAng) * currentFlyZoom,
        danduMonara.pos.y + 4.8,
        danduMonara.pos.z + Math.sin(camAng) * currentFlyZoom
      );
      camera.position.lerp(camDesiredPos, Math.min(1, dt * 4.2));
      camTarget.copy(st.lookAt).lerp(danduMonara.pos, 0.42);
      camera.lookAt(camTarget);
      miniMap.update({
        playerPos: danduMonara.pos,
        headingYaw: danduMonara.yaw,
        camYaw: Math.atan2(camera.position.x - danduMonara.pos.x, camera.position.z - danduMonara.pos.z),
        flying: true,
        danduPos: danduMonara.pos,
        landmarks: world.landmarks,
        waypoint: st.lookAt,
        showWaypoint: true,
        time: elapsed
      });
      if (ui.motionBlur) ui.motionBlur.style.opacity = '0';
      present();
      return;
    }

    const steer = input.getMoveInput();
    const climbBias = input.getClimbBias();
    danduMonara.boostHeld = input.boostHeld;
    if (ui.throttleSlider && Math.abs(Number(ui.throttleSlider.value) - Math.round(danduMonara.throttle * 100)) > 1) {
      ui.throttleSlider.value = String(Math.round(danduMonara.throttle * 100));
    }
    if (ui.speedReadout) {
      ui.speedReadout.textContent = `${Math.round(danduMonara.speed)} m/s`;
    }

    // Continuous fire if holding FIRE button on phone/desktop
    if (input.fireHeld) {
      danduMonara.fireSuryaBolt(skyTempest.targets, audio, haptics);
    }

    danduMonara.update(
      dt,
      elapsed,
      steer,
      climbBias,
      skyTempest.targets,
      world,
      audio,
      haptics,
      (target, dmg) => {
        skyTempest.damageTarget(target, dmg, world, audio, haptics);
      },
      (crash) => {
        shakeIntensity = Math.max(shakeIntensity, 0.28 + Math.min(0.45, crash.dmg * 0.02));
        fovKick = Math.max(fovKick, 3.2);
        if (crash.atFloor && elapsed - lastFlightImpactWhisper > 7.5) {
          lastFlightImpactWhisper = elapsed;
          showWhisper('දඬු මොනරය ශක්තිමත්!', 'Hull grazed! Ravana’s Rasadiya core holds strong — self-repairing.', 2.6);
        }
      }
    );

    ravana.syncMountedOnCraft(dt, danduMonara);
    physics.update(dt, scene);
    world.update(dt, danduMonara.pos);
    wildlife.update(dt, danduMonara.pos);
    villagers.update(dt, danduMonara.pos);
    ui.greetBtn.classList.remove('visible');
    skyTempest.update(dt, elapsed);

    // Check Golden Sky Wind Rings (Tour Guide past ALL 10 Sri Lankan Landmarks + Boost + Chime!)
    for (const r of world.skyRings) {
      if (r.cooldown <= 0 && danduMonara.pos.distanceTo(r.pos) < 6.4) {
        r.cooldown = 4.5;
        danduMonara.boostTimer = Math.max(danduMonara.boostTimer, 1.35);
        audio.playSkyRing();
        haptics.skyRing();
        if (r.label) {
          const [si, en] = r.label.split(' • ');
          showWhisper(si, en || 'Follow the golden rings across Heladiva', 2.4);
        }
      }
    }

    // Track nearest Storm Crystal / Core for compass & boss bar
    const nextSkyTarget = skyTempest.getNearestAliveTarget(danduMonara.pos);
    if (nextSkyTarget) {
      currentWaypoint.copy(nextSkyTarget.pos);
      ui.bossFill.style.width = `${skyTempest.getTotalHpRatio() * 100}%`;
    } else if (gameState === 'flying' && !victoryShown && skyTempest.isDefeated()) {
      victoryShown = true;
      ui.bossBar.classList.remove('visible');
      world.triggerRadiantSunrise();
      setActState('victory');
      audio.playVictoryChime();
      setTimeout(() => audio.playHakgediya(1.12), 450);
      setTimeout(() => ui.victoryScreen.classList.add('visible'), 1800);
    }

    // Check open-world landmark discoveries while soaring!
    for (const lm of world.landmarks) {
      if (!lm.discovered && danduMonara.pos.distanceTo(lm.pos) < 42) {
        lm.discovered = true;
        const found = world.landmarks.filter((x) => x.discovered).length;
        if (ui.landmarkCount) ui.landmarkCount.textContent = `${found}/${world.landmarks.length}`;
        showWhisper(lm.si, lm.en, 2.8);
        audio.playVictoryChime();
        haptics.lore();
      }
    }

    // Show LAND button cleanly during flight!
    ui.monaraBtn.classList.add('visible');
    ui.monaraLabel.textContent = 'LAND';

    updateCompassArrow(danduMonara.pos, danduMonara.yaw);
    audio.update(dt, gameState === 'flying' ? 0.85 : 0.25, true, danduMonara.speed, danduMonara.pos);
    updateLiveMood(danduMonara.pos, true);

    const flyDelta = input.consumeCameraDelta();
    if (Math.abs(flyDelta.zoom) > 0.001) {
      targetFlyZoom = THREE.MathUtils.clamp(targetFlyZoom + flyDelta.zoom, 6.8, 22.0);
    }
    currentFlyZoom += (targetFlyZoom - currentFlyZoom) * Math.min(1, dt * 8);

    const isFast = danduMonara.boostHeld || danduMonara.boostTimer > 0 || danduMonara.speed > 26;
    danduMonara.getForwardDir(_camFwd);
    _camBack.copy(_camFwd).negate();
    camDesiredPos
      .copy(danduMonara.pos)
      .addScaledVector(_camBack, currentFlyZoom + (isFast ? 2.0 : 0));
    camDesiredPos.y += 3.8 + currentFlyZoom * 0.14;
    camera.position.lerp(camDesiredPos, Math.min(1, dt * 6.5));

    // Dynamic Velocity Motion Blur during high-speed Dandu Monara flight!
    const targetBlur = THREE.MathUtils.clamp((danduMonara.speed - 20) / 22, 0, 0.92);
    motionBlurLevel += (targetBlur - motionBlurLevel) * Math.min(1, dt * 8);
    if (ui.motionBlur) ui.motionBlur.style.opacity = motionBlurLevel.toFixed(2);

    if (shakeIntensity > 0.005) {
      camera.position.x += (Math.random() - 0.5) * shakeIntensity;
      camera.position.y += (Math.random() - 0.5) * shakeIntensity;
      shakeIntensity *= Math.pow(0.015, dt);
    }

    fovKick *= Math.pow(0.04, dt);
    const targetFov = (isFast ? 66 : 58) + fovKick;
    camera.fov += (targetFov - camera.fov) * Math.min(1, dt * 7);
    camera.updateProjectionMatrix();

    camTarget.copy(danduMonara.pos).addScaledVector(_camFwd, 16);
    camTarget.y += 1.4;
    camera.lookAt(camTarget);

    syncLifeBar(danduMonara.hull / danduMonara.maxHull);
    ui.shaktiFill.style.width = '100%';
    miniMap.update({
      playerPos: danduMonara.pos,
      headingYaw: danduMonara.yaw,
      camYaw: danduMonara.yaw + Math.PI,
      flying: true,
      danduPos: danduMonara.pos,
      landmarks: world.landmarks,
      waypoint: currentWaypoint,
      showWaypoint: gameState === 'flying' && !victoryShown,
      time: elapsed
    });
    present();
    return;
  }

  // 4. ON-FOOT SIGIRIYA GAMEPLAY (Act I Water Gardens -> Act II Lion Paws & Summit)
  const camDelta = input.consumeCameraDelta();
  camYaw += camDelta.yaw;
  camPitch = Math.max(0.08, Math.min(0.84, camPitch + camDelta.pitch));
  if (Math.abs(camDelta.zoom) > 0.001) {
    targetZoom = THREE.MathUtils.clamp(targetZoom + camDelta.zoom, 3.6, 14.5);
  }
  currentZoom += (targetZoom - currentZoom) * Math.min(1, dt * 9);

  const moveDir = getWorldMoveVector();
  if (Math.abs(camDelta.yaw) < 0.0001 && moveDir.lengthSq() > 0.25 && !input.camPointerId) {
    const desiredCamYaw = ravana.facingYaw + Math.PI;
    let diff = desiredCamYaw - camYaw;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    camYaw += diff * Math.min(1, dt * 0.72);
  }

  ravana.update(dt, moveDir, physics, audio, haptics, enemies, input.boostHeld, isChillMode);
  wildlife.resolveCharacterCollisions(ravana.pos, ravana.radius);
  ravana.root.position.x = ravana.pos.x;
  ravana.root.position.z = ravana.pos.z;
  physics.update(dt, scene);
  world.update(dt, ravana.pos);
  wildlife.update(dt, ravana.pos);
  villagers.update(dt, ravana.pos);
  danduMonara.update(dt, elapsed, { x: 0, y: 0 }, 0, [], world, audio, haptics);

  // Auto-close NPC educational chat smoothly if Ravana walks away
  if (activeChatNpc && activeChatNpc.pos.distanceTo(ravana.pos) > 6.5) {
    closeNpcChat();
  }

  // Check proximity to Sri Lankan Cultural Interactions (Lamps, Bells, Lotuses), Villagers & Wildlife!
  const candSpot = world.findNearestCulturalSpot(ravana.pos, 4.2);
  const candNpc = villagers.findNearestNpc(ravana.pos, 4.8);
  const candAnimal = wildlife.findNearestFriendly(ravana.pos, 5.2);
  if (activeChatNpc) {
    ui.greetBtn.classList.remove('visible');
  } else if (candSpot) {
    nearCultural = candSpot;
    nearNpc = null;
    nearAnimal = null;
    ui.greetBtn.classList.add('visible');
    ui.greetLabel.textContent = candSpot.actionLabel;
  } else if (candNpc && (!candAnimal || candNpc.pos.distanceTo(ravana.pos) <= candAnimal.pos.distanceTo(ravana.pos))) {
    nearCultural = null;
    nearNpc = candNpc;
    nearAnimal = null;
    ui.greetBtn.classList.add('visible');
    ui.greetLabel.textContent = `CHAT • ${nearNpc.si}`;
  } else if (candAnimal) {
    nearCultural = null;
    nearAnimal = candAnimal;
    nearNpc = null;
    ui.greetBtn.classList.add('visible');
    ui.greetLabel.textContent = `GREET • ${nearAnimal.si}`;
  } else {
    nearCultural = null;
    nearNpc = null;
    nearAnimal = null;
    ui.greetBtn.classList.remove('visible');
  }

  let nearCombat = 0;
  enemies.forEach((e) => {
    if (!e.alive) return;
    if (e.hpBar && e.hpBar.bg.visible) e.hpBar.bg.lookAt(camera.position);
    if (e.isSeal) {
      e.update(dt, elapsed);
    } else {
      e.update(dt, elapsed, ravana, physics, audio, haptics);
      if (e.pos.distanceTo(ravana.pos) < 17) nearCombat = 0.78;
    }
  });

  // Gentle chill HP recovery whenever you're strolling peacefully out of combat
  if (nearCombat === 0 && ravana.hp < ravana.maxHp) {
    ravana.hp = Math.min(ravana.maxHp, ravana.hp + dt * 4.5);
  }

  // Gentle expanding water ripples whenever Ravana wades through shallow Galle ocean or Ravana Lagoon!
  const wadingSpeed = Math.hypot(ravana.vel.x, ravana.vel.z);
  if (ravana.grounded && wadingSpeed > 0.6 && ravana.pos.y < -15.72 && (ravana.pos.z > 179 || Math.hypot(ravana.pos.x, ravana.pos.z + 10) > 192)) {
    world.spawnWaterRipple(ravana.pos.x, -15.69, ravana.pos.z);
  }

  resolveOnFootCombat();
  updateStoryAndWaypoints();
  audio.update(dt, nearCombat, false, 0, ravana.pos);
  updateLiveMood(ravana.pos, false);

  // Update LAND / FLY / CALL MONARA button state on foot!
  const distToMonara = ravana.pos.distanceTo(danduMonara.pos);
  if (monaraUnlocked || distToMonara < 6.5) {
    ui.monaraBtn.classList.add('visible');
    ui.monaraLabel.textContent = distToMonara < 7.0 ? 'FLY' : 'CALL MONARA';
  } else {
    ui.monaraBtn.classList.remove('visible');
  }

  // Camera forward yaw is (camYaw + PI)
  updateCompassArrow(ravana.pos, camYaw + Math.PI);

  syncLifeBar(ravana.hp / ravana.maxHp);
  ui.shaktiFill.style.width = `${ravana.shakti}%`;

  if (ravana.surgeActive && ravana.levitatedBodies.length > 0) {
    ui.surgeBtn.classList.add('ready', 'hurl');
    ui.surgeLabel.textContent = 'HURL';
  } else if (ravana.shakti >= 28 && ravana.surgeCooldown <= 0) {
    ui.surgeBtn.classList.add('ready');
    ui.surgeBtn.classList.remove('hurl');
    ui.surgeLabel.textContent = 'SURGE';
  } else {
    ui.surgeBtn.classList.remove('ready', 'hurl');
    ui.surgeLabel.textContent = 'SURGE';
  }

  // Sweeping Majestic Landscape POV Camera + AAA Stair/Cliff Clearance Solver (NEVER gets covered climbing down stairs!)
  const onSigiriyaStairs = ravana.pos.z < -11 && ravana.pos.z > -39;
  const onValleyStairs = ravana.pos.z > 17 && ravana.pos.z < 43 && Math.abs(ravana.pos.x) < 6;
  const onSriPadaStairs = ravana.pos.x < -102 && ravana.pos.x > -160 && Math.abs(ravana.pos.z - 128) < 6;
  const onStairs = onSigiriyaStairs || onValleyStairs || onSriPadaStairs;
  const effectivePitch = onStairs ? Math.max(camPitch, 0.28) : camPitch;
  const camDist = currentZoom;
  const horizDist = Math.cos(effectivePitch) * camDist;
  const refY = ravana._visY !== undefined ? ravana._visY : ravana.pos.y;
  smoothCamY += (refY - smoothCamY) * Math.min(1, dt * 14);
  camDesiredPos.set(
    ravana.pos.x + Math.sin(camYaw) * horizDist,
    smoothCamY + (onStairs ? 2.25 : 1.75) + Math.sin(effectivePitch) * camDist,
    ravana.pos.z + Math.cos(camYaw) * horizDist
  );
  camAnchor.set(ravana.pos.x, smoothCamY + 1.85, ravana.pos.z);
  const camSolve = physics.resolveCameraPosition(camAnchor, camDesiredPos, camResolvedPos);

  camera.position.lerp(camSolve.pos, Math.min(1, dt * 12));
  // Hard floor-clearance clamp AFTER lerp so fast turns or steep descents NEVER dip inside stairs for even 1 frame!
  if (camera.position.y < camSolve.pos.y - 0.12 && camSolve.lifted > 0.15) {
    camera.position.y = camSolve.pos.y;
  }

  // Lightweight Radial Velocity Motion Blur on Dash, Sprint & Fast Camera Swings!
  const footSpeed = Math.hypot(ravana.vel.x, ravana.vel.z);
  const footBlur =
    ravana.dashTimer > 0
      ? 0.95
      : THREE.MathUtils.clamp((footSpeed - 10.2) / 6.0 + Math.abs(camDelta.yaw) * 3.5, 0, 0.72);
  motionBlurLevel += (footBlur - motionBlurLevel) * Math.min(1, dt * 10);
  if (ui.motionBlur) ui.motionBlur.style.opacity = motionBlurLevel.toFixed(2);

  if (shakeIntensity > 0.005) {
    camera.position.x += (Math.random() - 0.5) * shakeIntensity;
    camera.position.y += (Math.random() - 0.5) * shakeIntensity;
    shakeIntensity *= Math.pow(0.015, dt);
  } else {
    shakeIntensity = 0;
  }

  if (ravana.grounded && footSpeed > 0.8 && !onStairs) {
    const step = Math.sin(elapsed * (footSpeed > 7 ? 11.2 : 7.4));
    camera.position.y += step * Math.min(0.05, footSpeed * 0.0042);
  }

  fovKick *= Math.pow(0.03, dt);
  const dashFov = ravana.dashTimer > 0 ? 6.5 : 0;
  const runFov = footSpeed > 10.5 ? 3.2 : 0;
  camera.fov += (56 + dashFov + (ravana.surgeActive ? 3.5 : 0) + runFov + fovKick - camera.fov) * Math.min(1, dt * 8);
  camera.updateProjectionMatrix();

  // Look slightly ahead & naturally tilt down the staircase when descending steep steps!
  const lookLift = camSolve.lifted > 0.6 ? Math.max(1.35, 2.38 - camSolve.lifted * 0.22) : 2.38;
  camTarget.set(
    ravana.pos.x - Math.sin(camYaw) * 2.2,
    smoothCamY + lookLift,
    ravana.pos.z - Math.cos(camYaw) * 2.2
  );
  if (cineT > 0) {
    cineT -= dt;
    camTarget.lerp(cineLook, 0.45);
    if (cineT <= 0) document.body.classList.remove('cinematic');
  }
  camera.lookAt(camTarget);
  miniMap.update({
    playerPos: ravana.pos,
    headingYaw: ravana.facingYaw,
    camYaw,
    flying: false,
    danduPos: danduMonara.pos,
    landmarks: world.landmarks,
    waypoint: currentWaypoint,
    showWaypoint: !victoryShown,
    time: elapsed
  });

  present();
}

// Live Safari Playtest & Visual Inspection Hook
window.__game = {
  captureMiniMap: (expanded = true) => {
    miniMap.toggleExpanded(expanded);
    miniMap.update({
      playerPos: ravana.pos,
      headingYaw: ravana.facingYaw,
      camYaw,
      flying: danduMonara.flying,
      danduPos: danduMonara.pos,
      landmarks: world.landmarks,
      waypoint: currentWaypoint,
      showWaypoint: true,
      time: elapsed
    });
    return document.getElementById('minimap-canvas').toDataURL('image/png');
  },
  getPerf: () => ({
    calls: renderer.info.render.calls,
    triangles: renderer.info.render.triangles,
    geometries: renderer.info.memory.geometries,
    textures: renderer.info.memory.textures,
    programs: renderer.info.programs ? renderer.info.programs.length : 0,
    pixelRatio: renderer.getPixelRatio()
  }),
  getState: () => ({
    gameState,
    currentAct,
    ravanaPos: ravana.pos.toArray().map((n) => Number(n.toFixed(2))),
    ravanaGrounded: ravana.grounded,
    ravanaHp: ravana.hp,
    danduPos: danduMonara.pos.toArray().map((n) => Number(n.toFixed(2))),
    flying: danduMonara.flying,
    loadedSfx: Object.keys(audio.sfxBuffers),
    loadedMusic: Object.keys(audio.musicTracks)
  }),
  captureFrame: () => {
    present();
    return canvas.toDataURL('image/png');
  },
  openPhoto: (id) => openPhoto(id || 'moonlit'),
  vista: (id) => selectVista(id),
  setCameraCloseup: () => {
    // Front 3/4 portrait of Maha Ravana's face, crown, eyes, chest armor & Kastane!
    camera.position.set(ravana.pos.x + 0.65, ravana.pos.y + 1.85, ravana.pos.z - 1.55);
    camera.lookAt(ravana.pos.x, ravana.pos.y + 1.72, ravana.pos.z);
    present();
    return canvas.toDataURL('image/png');
  },
  testClimbStairs: () => {
    // Walk Ravana from bottom of Lion Paws stairs to top using real physics steps!
    world.unlockGate('act1', audio, haptics);
    ravana.pos.set(0, 0.05, -11.5);
    ravana.vel.set(0, 0, 0);
    ravana.facingYaw = Math.PI;
    const samples = [];
    const moveFwd = new THREE.Vector3(0, 0, -1);
    let airborneFrames = 0;
    for (let f = 0; f < 220; f++) {
      ravana.update(1 / 60, moveFwd, physics, audio, haptics, enemies);
      if (!ravana.grounded) airborneFrames++;
      if (f % 35 === 0) samples.push({ z: Number(ravana.pos.z.toFixed(2)), y: Number(ravana.pos.y.toFixed(2)), g: ravana.grounded });
    }
    return { airborneFrames, endPos: ravana.pos.toArray().map((n) => Number(n.toFixed(2))), samples };
  },
  captureLandmark: (idx) => {
    const lm = world.landmarks[idx];
    if (!lm) return '';
    camera.position.set(lm.pos.x + 32, lm.pos.y + 22, lm.pos.z + 36);
    camera.lookAt(lm.pos.x, lm.pos.y + 4, lm.pos.z);
    present();
    return canvas.toDataURL('image/png');
  },
  captureBeach: () => {
    villagers.update(0.016, new THREE.Vector3(0, -15.5, 178));
    camera.position.set(-24, -5.5, 202);
    camera.lookAt(2, -14.2, 172);
    present();
    return canvas.toDataURL('image/png');
  },
  captureLandscape: () => {
    camera.position.set(-68, 36, 98);
    camera.lookAt(8, -6, -34);
    present();
    return canvas.toDataURL('image/png');
  },
  assetsReady: () => !!world.envatoReady,
  playAt: (x, z, yaw = 0) => {
    startChillRoam({ coach: false });
    const hit = physics.getGroundHeight(x, z, 48, 12);
    const y = (hit > -80 ? hit : world.getTerrainHeight(x, z)) + 0.16;
    ravana.pos.set(x, y, z);
    ravana._visY = y;
    ravana.vel.set(0, 0, 0);
    ravana.facingYaw = yaw;
    camYaw = yaw + Math.PI;
    smoothCamY = y;
    updateLiveMood(ravana.pos, false);
    const back = 7.2;
    camera.position.set(x + Math.sin(camYaw) * back, y + 3.3, z + Math.cos(camYaw) * back);
    camera.lookAt(x - Math.sin(camYaw) * 5, y + 1.7, z - Math.cos(camYaw) * 5);
    world.update(0.016, ravana.pos);
    villagers.update(0.016, ravana.pos);
    wildlife.update(0.016, ravana.pos);
    ui.hud.classList.add('visible');
    ui.whisperBox.classList.remove('visible');
    whisperTimer = 0;
    present();
    isPaused = true;
    return { mood: liveMood, y: Number(y.toFixed(2)), ready: !!world.envatoReady, backend: window.__gpuBackend };
  },
  flyAt: (x, y, z) => {
    startChillRoam({ coach: false });
    gameState = 'freefly';
    danduMonara.flying = true;
    danduMonara.pos.set(x, y, z);
    ravana.mounted = true;
    setFlightUI(true);
    updateLiveMood(danduMonara.pos, true);
    camera.position.set(x + 18, y + 8, z + 16);
    camera.lookAt(x - 4, y + 1, z - 10);
    world.update(0.016, danduMonara.pos);
    ui.hud.classList.add('visible');
    ui.whisperBox.classList.remove('visible');
    whisperTimer = 0;
    present();
    isPaused = true;
    return { mood: liveMood, ready: !!world.envatoReady, backend: window.__gpuBackend };
  },
  holdShot: (kind) => {
    isPaused = true;
    photoMode = false;
    ui.hud.classList.remove('visible');
    document.getElementById('photo-mode')?.classList.remove('visible');
    document.getElementById('whisper-box')?.classList.remove('visible');
    if (kind === 'village') {
      camera.position.set(68, -4.5, 36);
      camera.lookAt(90, -13.5, 6);
    } else if (kind === 'galle') {
      camera.position.set(-22, -7, 186);
      camera.lookAt(8, -14.2, 164);
    } else {
      camera.position.set(58, -6, 42);
      camera.lookAt(18, -12, 4);
    }
    present();
    return kind || 'jungle';
  },
  captureCave: () => {
    villagers.update(0.016, new THREE.Vector3(-124, -15.8, -29.5));
    world.update(0.016, new THREE.Vector3(-124, -15.8, -29.5));
    camera.position.set(-108.5, -13.2, -29.5);
    camera.lookAt(-135, -14.0, -29.5);
    present();
    return canvas.toDataURL('image/png');
  },
  captureStairsDown: (place = 'sigiriya') => {
    // Simulate walking DOWN stairs with real third-person camera solver!
    startChillRoam();
    if (place === 'sripada') {
      ravana.pos.set(-149.5, 31.4, 128.0);
      ravana._visY = 31.4;
      ravana.facingYaw = Math.PI * 0.5; // Facing East (downhill!)
      camYaw = -Math.PI * 0.5;          // Camera directly behind Ravana uphill (West)!
    } else if (place === 'valley') {
      ravana.pos.set(0, -6.5, 27.8);
      ravana._visY = -6.5;
      ravana.facingYaw = 0;             // Facing South (downhill!)
      camYaw = Math.PI;                 // Camera directly behind Ravana uphill (North)!
    } else {
      ravana.pos.set(0, 6.2, -25.4);
      ravana._visY = 6.2;
      ravana.facingYaw = 0;             // Facing South (down Sigiriya Lion Paws!)
      camYaw = Math.PI;                 // Camera directly behind Ravana uphill (North)!
    }
    smoothCamY = ravana.pos.y;
    const pitch = 0.28;
    const hDist = Math.cos(pitch) * currentZoom;
    camDesiredPos.set(
      ravana.pos.x + Math.sin(camYaw) * hDist,
      smoothCamY + 2.25 + Math.sin(pitch) * currentZoom,
      ravana.pos.z + Math.cos(camYaw) * hDist
    );
    camAnchor.set(ravana.pos.x, smoothCamY + 1.85, ravana.pos.z);
    const solve = physics.resolveCameraPosition(camAnchor, camDesiredPos, camResolvedPos);
    camera.position.copy(solve.pos);
    const lookLift = solve.lifted > 0.6 ? Math.max(1.35, 2.38 - solve.lifted * 0.22) : 2.38;
    camTarget.set(ravana.pos.x - Math.sin(camYaw) * 2.2, smoothCamY + lookLift, ravana.pos.z - Math.cos(camYaw) * 2.2);
    camera.lookAt(camTarget);
    ravana.update(1 / 60, new THREE.Vector3(), physics, audio, haptics, enemies, false, true);
    world.update(0.016, ravana.pos);
    present();
    return {
      img: canvas.toDataURL('image/png'),
      ravanaPos: ravana.pos.toArray().map((n) => Number(n.toFixed(2))),
      rawCamY: Number(camDesiredPos.y.toFixed(2)),
      solvedCam: solve.pos.toArray().map((n) => Number(n.toFixed(2))),
      lifted: Number(solve.lifted.toFixed(2))
    };
  },
  captureStairTop: () => {
    camera.position.set(0, 14.8, -32.5);
    camera.lookAt(0, 12.2, -46);
    present();
    return canvas.toDataURL('image/png');
  },
  captureRavanaFalls: () => {
    world.update(0.016, new THREE.Vector3(-108, -10, -56));
    camera.position.set(-84, -6.5, -45);
    camera.lookAt(-114, -6.5, -56);
    present();
    return canvas.toDataURL('image/png');
  },
  captureSriPada: () => {
    villagers.update(0.016, new THREE.Vector3(-126, 2, 128));
    camera.position.set(-88, 12, 162);
    camera.lookAt(-144, 14, 128);
    present();
    return canvas.toDataURL('image/png');
  },
  captureRavanaCharisma: () => {
    ravana.pos.set(0, 0.05, 11.5);
    ravana._visY = 0.05;
    ravana.facingYaw = Math.PI;
    ravana.triggerCharismaBow();
    for (let f = 0; f < 36; f++) {
      ravana.update(1 / 60, new THREE.Vector3(), physics, audio, haptics, enemies, false, true);
    }
    camera.position.set(1.15, 1.95, 8.35);
    camera.lookAt(0, 1.52, 11.5);
    present();
    return canvas.toDataURL('image/png');
  },
  testSriPadaClimb: () => {
    // Walk Ravana ALL THE WAY from Stage 1 Makara Thorana (-104, -15.8, 128) up all 4 stages to Sri Pada Summit (y=42)!
    startChillRoam();
    world.sriPadaStages.forEach((s) => (s.reached = false));
    ravana.pos.set(-101.5, -15.8, 128.0);
    ravana._visY = -15.8;
    ravana.vel.set(0, 0, 0);
    ravana.facingYaw = -Math.PI * 0.5;
    const moveWest = new THREE.Vector3(-1, 0, 0);
    let airborne = 0;
    const stagesHit = [];
    for (let f = 0; f < 620; f++) {
      ravana.update(1 / 60, moveWest, physics, audio, haptics, enemies, true, false);
      if (!ravana.grounded) airborne++;
      for (const st of world.sriPadaStages) {
        if (!st.reached && ravana.pos.distanceTo(st.pos) < st.radius) {
          st.reached = true;
          stagesHit.push({ id: st.id, y: Number(ravana.pos.y.toFixed(2)), x: Number(ravana.pos.x.toFixed(2)) });
        }
      }
      if (ravana.pos.x < -163) break;
    }
    return {
      airborneFrames: airborne,
      endPos: ravana.pos.toArray().map((n) => Number(n.toFixed(2))),
      grounded: ravana.grounded,
      stagesHit
    };
  },
  captureCourtyardNpcs: () => {
    villagers.update(0.016, new THREE.Vector3(0, 0, 12));
    camera.position.set(0.5, 3.8, 19.5);
    camera.lookAt(0.5, 1.2, 11.5);
    present();
    return canvas.toDataURL('image/png');
  },
  testFlightCollision: () => {
    // Fly Dandu Monara directly into Sigiriya Lion Rock & verify solid bounce + non-lethal hull damage (min 15%) + self-repair!
    startChillRoam();
    danduMonara.takeOff(audio, haptics, false);
    danduMonara.pos.set(0, 2.0, -34.0);
    danduMonara.yaw = Math.PI; // Facing straight North (-Z) into Sigiriya Rock (z = -61.5, r = 22.2 -> face at z = -39.3)!
    danduMonara.pitch = 0;
    danduMonara.throttle = 0.7;
    danduMonara.speed = 22.0;
    danduMonara.hull = 100;
    const impacts = [];
    for (let f = 0; f < 160; f++) {
      danduMonara.update(1 / 60, f / 60, { x: 0, y: 0 }, 0, [], world, audio, haptics, null, (c) => impacts.push(c));
    }
    const afterCrashPos = danduMonara.pos.toArray().map((n) => Number(n.toFixed(2)));
    const hullAfterCrash = Number(danduMonara.hull.toFixed(1));
    // Now fly in open sky for 5 seconds and verify Rasadiya self-repair!
    danduMonara.pos.set(0, 38, 40);
    danduMonara.yaw = 0;
    for (let f = 0; f < 300; f++) {
      danduMonara.update(1 / 60, 3 + f / 60, { x: 0, y: 0 }, 0, [], world, audio, haptics);
    }
    return {
      impactCount: impacts.length,
      firstImpact: impacts[0] || null,
      afterCrashPos,
      blockedByRock: afterCrashPos[2] > -42.5,
      hullAfterCrash,
      neverBroke: hullAfterCrash >= danduMonara.minHullFloor && danduMonara.flying,
      hullAfterRepair: Number(danduMonara.hull.toFixed(1))
    };
  },
  testCollisions: () => {
    // Test cylinder collision against Sigiriya rock, Lighthouse, and an NPC!
    const testHit = (startPos, dir, steps = 35) => {
      const p = startPos.clone();
      for (let i = 0; i < steps; i++) {
        p.addScaledVector(dir, 0.25);
        physics.resolveCharacterWalls(p, 0.55, 1.9);
      }
      return p.toArray().map((n) => Number(n.toFixed(2)));
    };
    return {
      cylinderCount: physics.staticCylinders.length,
      boxCount: physics.staticBoxes.length,
      lighthousePush: testHit(new THREE.Vector3(12, -11.4, 163), new THREE.Vector3(0, 0, -1)),
      npcPush: testHit(new THREE.Vector3(4.2, 0, 15.8), new THREE.Vector3(0, 0, -1)),
      rockPush: testHit(new THREE.Vector3(0, -16, -24), new THREE.Vector3(0, 0, -1))
    };
  },
  auditUiOverlaps: (mode = 'foot') => {
    // Activate HUD + stress-test all simultaneous UI widgets to mathematically detect any pixel overlap!
    ui.titleScreen.classList.add('hidden');
    ui.hud.classList.add('visible');
    if (mode === 'fly') {
      document.body.classList.add('flying');
      ui.bossBar.classList.add('visible');
      ui.monaraBtn.classList.add('visible');
      ui.monaraLabel.textContent = 'LAND';
      ui.greetBtn.classList.remove('visible');
      showWhisper('හෙළ අහස', 'Drifting calmly above Heladiva.', 5);
    } else {
      document.body.classList.remove('flying');
      ui.bossBar.classList.remove('visible');
      ui.greetBtn.classList.add('visible');
      ui.greetLabel.textContent = 'GREET • හෙළ කලාකරුවා';
      ui.monaraBtn.classList.add('visible');
      ui.monaraLabel.textContent = 'CALL MONARA';
      showWhisper('සීගිරිය', 'Explore Heladiva peacefully.', 5);
    }
    const selectors = [
      '.vitals-compact',
      '.objective-chip',
      '.quick-tools',
      '#minimap-wrap',
      '#boss-bar',
      '#whisper-box',
      '#joy-base',
      '#flight-throttle',
      '#btn-greet',
      '#btn-monara',
      '#btn-primary',
      '#btn-jump',
      '#btn-dash',
      '#btn-surge'
    ];
    const rects = [];
    for (const sel of selectors) {
      const el = document.querySelector(sel);
      if (!el) continue;
      const st = getComputedStyle(el);
      if (st.display === 'none' || st.visibility === 'hidden') continue;
      const r = el.getBoundingClientRect();
      if (r.width < 2 || r.height < 2) continue;
      rects.push({ sel, l: r.left, r: r.right, t: r.top, b: r.bottom, w: Math.round(r.width), h: Math.round(r.height) });
    }
    const overlaps = [];
    for (let i = 0; i < rects.length; i++) {
      for (let j = i + 1; j < rects.length; j++) {
        const a = rects[i];
        const b = rects[j];
        const ox = Math.min(a.r, b.r) - Math.max(a.l, b.l);
        const oy = Math.min(a.b, b.b) - Math.max(a.t, b.t);
        if (ox > 1 && oy > 1) {
          overlaps.push({ a: a.sel, b: b.sel, ox: Math.round(ox), oy: Math.round(oy) });
        }
      }
    }
    const offscreen = rects
      .filter((r) => r.l < -2 || r.t < -2 || r.r > window.innerWidth + 2 || r.b > window.innerHeight + 2)
      .map((r) => r.sel);
    return { viewport: `${window.innerWidth}x${window.innerHeight}`, mode, count: rects.length, overlaps, offscreen };
  },
  verifyExperience: () => {
    const res = { tourLandStable: [], caveWalk: null, oceanWade: null, galleStairs: null, cultural: {} };

    // 1. Verify ALL 10 Tour LAND HERE stops stay 100% grounded after 40 real physics frames!
    for (let i = 0; i < TOUR_STOPS.length; i++) {
      startGuidedTour();
      setTourStop(i);
      document.getElementById('btn-tour-land').click();
      const y0 = ravana.pos.y;
      for (let f = 0; f < 40; f++) {
        ravana.update(1 / 60, new THREE.Vector3(), physics, audio, haptics, enemies, false, true);
      }
      res.tourLandStable.push({
        stop: i + 1,
        title: TOUR_STOPS[i].title,
        y0: Number(y0.toFixed(2)),
        yAfter: Number(ravana.pos.y.toFixed(2)),
        grounded: ravana.grounded,
        fell: Math.abs(ravana.pos.y - y0) > 1.2
      });
    }

    // 2. Walk deep INSIDE Ravana Cave from the entrance!
    startChillRoam();
    ravana.pos.set(-103.5, -15.8, -29.5);
    ravana._visY = -15.8;
    ravana.vel.set(0, 0, 0);
    for (let f = 0; f < 220; f++) {
      ravana.update(1 / 60, new THREE.Vector3(-1, 0, 0), physics, audio, haptics, enemies, true, false);
    }
    res.caveWalk = { endPos: ravana.pos.toArray().map((n) => Number(n.toFixed(2))), reachedSanctum: ravana.pos.x < -128 };

    // 3. Wade straight into Galle turquoise ocean water!
    ravana.pos.set(0, -15.45, 175);
    ravana._visY = -15.45;
    ravana.vel.set(0, 0, 0);
    for (let f = 0; f < 180; f++) {
      ravana.update(1 / 60, new THREE.Vector3(0, 0, 1), physics, audio, haptics, enemies, true, false);
    }
    res.oceanWade = { endPos: ravana.pos.toArray().map((n) => Number(n.toFixed(2))), grounded: ravana.grounded, safe: ravana.pos.y > -17 };

    // 4. Walk UP Galle Beach 8-step stairs onto Galle Fort Bastion!
    ravana.pos.set(0, -15.45, 177.5);
    ravana._visY = -15.45;
    ravana.vel.set(0, 0, 0);
    for (let f = 0; f < 160; f++) {
      ravana.update(1 / 60, new THREE.Vector3(0, 0, -1), physics, audio, haptics, enemies, true, false);
    }
    res.galleStairs = { endPos: ravana.pos.toArray().map((n) => Number(n.toFixed(2))), reachedFort: ravana.pos.y > -12.0 };

    // 5. Cultural Interactions (Light Lamp + Ring Bell + Offer Lotus + NPC Chat)
    const lamp = world.culturalSpots.find((s) => s.type === 'lamp' && !s.lit);
    const bell = world.culturalSpots.find((s) => s.type === 'bell');
    const lotus = world.culturalSpots.find((s) => s.type === 'lotus');
    res.cultural.lampLit = !!world.triggerCulturalSpot(lamp, ravana, audio, haptics);
    res.cultural.bellRang = !!world.triggerCulturalSpot(bell, ravana, audio, haptics);
    res.cultural.lotusOffered = !!world.triggerCulturalSpot(lotus, ravana, audio, haptics);
    const potter = villagers.npcs.find((n) => n.role === 'crafter');
    openNpcChat(potter);
    const chat1 = ui.chatIdx.textContent;
    document.getElementById('btn-chat-next').click();
    const chat2 = ui.chatIdx.textContent;
    closeNpcChat();
    res.cultural.npcChat = `${chat1} -> ${chat2}`;

    return res;
  },
  jumpToFlight: () => {
    gameState = 'flying';
    danduMonara.takeOff(audio, haptics);
    skyTempest.activate();
    world.setSkyRingsVisible(true);
    setFlightUI(true);
    ui.bossBar.classList.add('visible');
    setActState('act3');
    for (let f = 0; f < 45; f++) {
      danduMonara.update(1 / 60, elapsed + f / 60, { x: 0.25, y: 0.2 }, 0.3, skyTempest.targets, world, audio, haptics);
      ravana.syncMountedOnCraft(1 / 60, danduMonara);
    }
    const backDir = danduMonara.getForwardDir().negate();
    camera.position.copy(danduMonara.pos).addScaledVector(backDir, 11.2).add(new THREE.Vector3(0, 5.2, 0));
    camera.lookAt(danduMonara.pos.clone().addScaledVector(danduMonara.getForwardDir(), 12));
    present();
    return canvas.toDataURL('image/png');
  }
};

animate();
