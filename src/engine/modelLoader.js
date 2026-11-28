import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { clone as cloneSkinned } from 'three/examples/jsm/utils/SkeletonUtils.js';

// One GLB loader for the whole game.
// public/models/manifest.json is the drop-in slot list (Ravana, Dandu Monara,
// elephants, deer). The Envato world pack uses the same loadGltf() path, so
// meshopt compression, external textures, and the ImageBitmap workaround live
// in one place.

const loader = new GLTFLoader();
let manifestPromise = null;
const modelCache = new Map();
const blobUrls = new Map();
let decoderReady = null;

function ensureDecoder() {
  if (!decoderReady) {
    decoderReady = MeshoptDecoder.ready.then(() => {
      loader.setMeshoptDecoder(MeshoptDecoder);
    });
  }
  return decoderReady;
}

export function getModelManifest() {
  if (!manifestPromise) {
    manifestPromise = fetch('./models/manifest.json')
      .then((r) => (r.ok ? r.json() : {}))
      .catch(() => ({}));
  }
  return manifestPromise;
}

async function blobUrl(absPath) {
  if (!blobUrls.has(absPath)) {
    const res = await fetch(absPath);
    if (!res.ok) throw new Error(`${res.status} ${absPath}`);
    blobUrls.set(absPath, URL.createObjectURL(await res.blob()));
  }
  return blobUrls.get(absPath);
}

async function retargetImages(buffer, base) {
  const view = new DataView(buffer);
  if (view.byteLength < 20) return buffer;
  const jsonLen = view.getUint32(12, true);
  if (jsonLen <= 0 || 20 + jsonLen > buffer.byteLength) return buffer;
  const jsonBytes = new Uint8Array(buffer, 20, jsonLen);
  let json;
  try {
    json = JSON.parse(new TextDecoder().decode(jsonBytes));
  } catch {
    return buffer;
  }
  if (!json.images?.some((image) => image.uri && !image.uri.startsWith('data:'))) return buffer;
  for (const image of json.images) {
    if (!image.uri || image.uri.startsWith('blob:') || image.uri.startsWith('data:')) continue;
    const abs = new URL(image.uri, `${window.location.origin}${base}`).pathname;
    image.uri = await blobUrl(abs);
  }
  let text = JSON.stringify(json);
  const pad = (4 - (text.length % 4)) % 4;
  text += ' '.repeat(pad);
  const jsonChunk = new TextEncoder().encode(text);
  const bin = new Uint8Array(buffer, 20 + jsonLen);
  const out = new ArrayBuffer(20 + jsonChunk.length + bin.byteLength);
  const outBytes = new Uint8Array(out);
  outBytes.set(new Uint8Array(buffer, 0, 12), 0);
  const outView = new DataView(out);
  outView.setUint32(8, out.byteLength, true);
  outView.setUint32(12, jsonChunk.length, true);
  outView.setUint32(16, view.getUint32(16, true), true);
  outBytes.set(jsonChunk, 20);
  outBytes.set(bin, 20 + jsonChunk.length);
  return out;
}

// Shared meshopt-aware GLB load. External textures are rewritten to blob URLs
// so a relative `../textures/` path still resolves, and ImageBitmap is bypassed
// because that loader never finishes in some browsers.
export async function loadGltf(url) {
  await ensureDecoder();
  const base = url.slice(0, url.lastIndexOf('/') + 1);
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${res.status} ${url}`);
  const data = await retargetImages(await res.arrayBuffer(), base);
  const previousBitmap = globalThis.createImageBitmap;
  globalThis.createImageBitmap = undefined;
  try {
    return await new Promise((resolve, reject) => {
      loader.parse(data, base, resolve, reject);
    });
  } finally {
    globalThis.createImageBitmap = previousBitmap;
  }
}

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
      loadGltf(url).catch(() => null)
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
  instance.traverse((node) => {
    if (node.isMesh) {
      node.castShadow = true;
      node.receiveShadow = true;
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
