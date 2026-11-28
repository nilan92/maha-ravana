import * as THREE from 'three';
import { WebGPURenderer } from 'three/webgpu';

export let rendererBackend = 'webgl';

function classicRenderer(canvas, antialias) {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias,
    alpha: false,
    stencil: false,
    powerPreference: 'high-performance'
  });
  rendererBackend = 'webgl';
  return { renderer, backend: 'webgl' };
}

// Real WebGPU when the browser can create that backend.
// Otherwise the classic WebGLRenderer (a WebGL2 context). WebGPURenderer's own
// WebGL2 fallback cannot run the planar tank mirror or the WebGL post stack,
// so those stay on this classic renderer. The WebGPU path uses a TSL bloom
// and the cheaper tank reflection instead.
export async function bootRenderer(canvas, { antialias }) {
  if (typeof navigator === 'undefined' || !navigator.gpu?.requestAdapter) {
    return classicRenderer(canvas, antialias);
  }
  let adapter = null;
  try {
    adapter = await navigator.gpu.requestAdapter();
  } catch {
    adapter = null;
  }
  if (!adapter) return classicRenderer(canvas, antialias);
  let renderer = null;
  try {
    renderer = new WebGPURenderer({
      canvas,
      antialias,
      alpha: false,
      forceWebGL: false
    });
    const init = renderer.init();
    const status = await Promise.race([
      init.then(() => 'ok'),
      new Promise((resolve) => setTimeout(() => resolve('timeout'), 2500))
    ]);
    if (status === 'ok' && renderer.backend?.isWebGPUBackend) {
      rendererBackend = 'webgpu';
      return { renderer, backend: 'webgpu' };
    }
  } catch (error) {
    console.warn('WebGPURenderer unavailable, using WebGLRenderer.', error);
  }
  try {
    renderer?.dispose?.();
  } catch {
    /* a half-initialised backend can throw on dispose */
  }
  return classicRenderer(canvas, antialias);
}
