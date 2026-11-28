import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { clone as cloneSkinned } from 'three/examples/jsm/utils/SkeletonUtils.js';

const loader = new GLTFLoader();
let manifestPromise = null;
const modelCache = new Map();

// Reads ./models/manifest.json once so missing optional .glb slots NEVER cause 404 console spam!
export function getModelManifest() {
  if (!manifestPromise) {
    manifestPromise = fetch('./models/manifest.json')
      .then((r) => (r.ok ? r.json() : {}))
      .catch(() => ({}));
  }
  return manifestPromise;
}

// Loads, normalizes (auto-scales to targetHeight & seats bottom flush at y=0), and caches an optional drop-in .glb asset.
export async function loadOptionalModel(slotKey, { targetHeight = 2.0, yawOffset = 0 } = {}) {
  const manifest = await getModelManifest();
  const entry = manifest?.[slotKey];
  if (!entry) return null;

  const file = typeof entry === 'string' ? entry : entry.file;
  const h = typeof entry === 'object' && entry.height ? entry.height : targetHeight;
  const yaw = typeof entry === 'object' && entry.yaw !== undefined ? entry.yaw : yawOffset;
  if (!file) return null;

  const url = file.startsWith('./') || file.startsWith('/') || file.startsWith('http') ? file : `./models/${file}`;
  if (!modelCache.has(url)) {
    modelCache.set(
      url,
      new Promise((resolve) => {
        loader.load(
          url,
          (gltf) => resolve(gltf),
          undefined,
          () => resolve(null)
        );
      })
    );
  }
  const gltf = await modelCache.get(url);
  if (!gltf) return null;

  const instance = cloneSkinned(gltf.scene);
  const box = new THREE.Box3().setFromObject(instance);
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);

  const scale = size.y > 0.001 ? h / size.y : 1;
  const wrapper = new THREE.Group();
  instance.scale.setScalar(scale);
  instance.position.set(-center.x * scale, -box.min.y * scale, -center.z * scale);
  instance.traverse((n) => {
    if (n.isMesh) {
      n.castShadow = true;
      n.receiveShadow = true;
    }
  });
  wrapper.add(instance);
  if (yaw) wrapper.rotation.y = yaw;

  let mixer = null;
  const actions = {};
  if (gltf.animations && gltf.animations.length > 0) {
    mixer = new THREE.AnimationMixer(instance);
    gltf.animations.forEach((clip) => {
      actions[clip.name.toLowerCase()] = mixer.clipAction(clip);
    });
    const first = Object.values(actions)[0];
    if (first) first.play();
  }

  return { group: wrapper, mixer, actions };
}
