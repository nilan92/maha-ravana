import * as THREE from 'three';
import { MeshPhysicalNodeMaterial, MeshStandardNodeMaterial, PostProcessing } from 'three/webgpu';
import { float, length, mix, pass, positionLocal, sin, smoothstep, time, uv, vec3 } from 'three/tsl';
import { bloom } from 'three/addons/tsl/display/BloomNode.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { Pass, FullScreenQuad } from 'three/examples/jsm/postprocessing/Pass.js';

const timed = [];
let hdMode = true;
let nodeMode = false;

export function setNodeMode(on) {
  nodeMode = !!on;
}

export function makeStandard(params) {
  return nodeMode ? new MeshStandardNodeMaterial(params) : new THREE.MeshStandardMaterial(params);
}

export function makePhysical(params) {
  return nodeMode ? new MeshPhysicalNodeMaterial(params) : new THREE.MeshPhysicalMaterial(params);
}

function nodeWind(amount) {
  const amp = float(amount * (hdMode ? 1 : 0.62));
  const gust = sin(time.mul(1.45).add(positionLocal.x.mul(1.15)).add(positionLocal.z.mul(0.72)));
  const sway = gust.mul(positionLocal.y.max(0)).mul(amp);
  return positionLocal.add(vec3(sway, float(0), sway.mul(0.42)));
}

function nodeWaves(amp) {
  const height = float(amp * (hdMode ? 1 : 0.7));
  const wave = sin(positionLocal.x.mul(0.45).add(time.mul(1.2))).mul(
    sin(positionLocal.z.mul(0.33).add(time.mul(0.85)))
  );
  return positionLocal.add(vec3(float(0), wave.mul(height), float(0)));
}

function remember(shader) {
  timed.push(shader);
}

export function tickRealism(time) {
  for (const shader of timed) shader.uniforms.uTime.value = time;
}

export function setHdMode(on) {
  hdMode = !!on;
  setFidelityScale(hdMode);
}

export function setFidelityScale(hd) {
  const windScale = hd ? 1 : 0.62;
  const waveScale = hd ? 1 : 0.7;
  for (const shader of timed) {
    if (shader.uniforms.uWind && shader.userData.baseWind != null) {
      shader.uniforms.uWind.value = shader.userData.baseWind * windScale;
    }
    if (shader.uniforms.uAmp && shader.userData.baseAmp != null) {
      shader.uniforms.uAmp.value = shader.userData.baseAmp * waveScale;
    }
  }
}

export function attachWind(mat, amount = 0.08) {
  if (nodeMode && mat.isNodeMaterial) {
    mat.positionNode = nodeWind(amount);
    return;
  }
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = { value: 0 };
    shader.uniforms.uWind = { value: amount * (hdMode ? 1 : 0.62) };
    shader.userData = { baseWind: amount };
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uTime;\nuniform float uWind;')
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        float swayH = max(transformed.y, 0.0);
        float gust = sin(uTime * 1.45 + position.x * 1.15 + position.z * 0.72);
        transformed.x += gust * swayH * uWind;
        transformed.z += gust * swayH * uWind * 0.42;`
      );
    remember(shader);
  };
}

export function attachGroundVariation(mat) {
  if (nodeMode) return;
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = { value: 0 };
    shader.userData = {};
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vGroundWorld;\nuniform float uTime;')
      .replace(
        '#include <project_vertex>',
        `vGroundWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;
        #include <project_vertex>`
      );
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vGroundWorld;')
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        float macroBand = sin(vGroundWorld.x * 0.041) * cos(vGroundWorld.z * 0.036);
        float gritNoise = sin(vGroundWorld.x * 0.37 + vGroundWorld.z * 0.29);
        diffuseColor.rgb *= vec3(0.93 + macroBand * 0.09, 0.97 + macroBand * 0.04 + gritNoise * 0.035, 0.9 + gritNoise * 0.03);`
      );
    remember(shader);
  };
}

export function attachWaves(mat, amp = 0.05) {
  if (nodeMode && mat.isNodeMaterial) {
    mat.positionNode = nodeWaves(amp);
    return;
  }
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = { value: 0 };
    shader.uniforms.uAmp = { value: amp * (hdMode ? 1 : 0.7) };
    shader.userData = { baseAmp: amp };
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uTime;\nuniform float uAmp;')
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        float wave = sin(position.x * 0.45 + uTime * 1.2) * cos(position.z * 0.33 + uTime * 0.85);
        transformed.y += wave * uAmp;`
      );
    remember(shader);
  };
}

const creviceShader = {
  uniforms: {
    tDiffuse: { value: null },
    tDepth: { value: null },
    resolution: { value: new THREE.Vector2(1, 1) }
  },
  vertexShader: `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    uniform sampler2D tDiffuse;
    uniform sampler2D tDepth;
    uniform vec2 resolution;
    varying vec2 vUv;
    void main() {
      vec4 color = texture2D(tDiffuse, vUv);
      vec2 texel = 1.75 / resolution;
      float center = texture2D(tDepth, vUv).r;
      float ao = 0.0;
      ao += clamp((center - texture2D(tDepth, vUv + vec2(texel.x, 0.0)).r) * 22.0, 0.0, 1.0);
      ao += clamp((center - texture2D(tDepth, vUv - vec2(texel.x, 0.0)).r) * 22.0, 0.0, 1.0);
      ao += clamp((center - texture2D(tDepth, vUv + vec2(0.0, texel.y)).r) * 22.0, 0.0, 1.0);
      ao += clamp((center - texture2D(tDepth, vUv - vec2(0.0, texel.y)).r) * 22.0, 0.0, 1.0);
      ao *= 0.25;
      float vig = smoothstep(0.95, 0.42, length((vUv - 0.5) * vec2(1.15, 1.0)));
      color.rgb *= (1.0 - ao * 0.42) * mix(0.78, 1.0, vig);
      gl_FragColor = color;
    }
  `
};

class CrevicePass extends Pass {
  constructor() {
    super();
    this.uniforms = THREE.UniformsUtils.clone(creviceShader.uniforms);
    this.material = new THREE.ShaderMaterial({
      uniforms: this.uniforms,
      vertexShader: creviceShader.vertexShader,
      fragmentShader: creviceShader.fragmentShader,
      depthTest: false,
      depthWrite: false
    });
    this.fsQuad = new FullScreenQuad(this.material);
  }

  render(renderer, writeBuffer, readBuffer) {
    this.uniforms.tDiffuse.value = readBuffer.texture;
    this.uniforms.tDepth.value = readBuffer.depthTexture;
    this.uniforms.resolution.value.set(readBuffer.width, readBuffer.height);
    renderer.setRenderTarget(this.renderToScreen ? null : writeBuffer);
    if (this.clear) renderer.clear(renderer.autoClearColor, renderer.autoClearDepth, renderer.autoClearStencil);
    this.fsQuad.render(renderer);
  }

  setSize(width, height) {
    this.uniforms.resolution.value.set(width, height);
  }

  dispose() {
    this.material.dispose();
    this.fsQuad.dispose();
  }
}

function giveDepth(target) {
  if (!target.depthTexture) {
    target.depthTexture = new THREE.DepthTexture(target.width, target.height);
  }
}

function createNodePresenter(renderer, scene, camera) {
  let post = null;
  let enabled = false;

  function ensure() {
    if (post) return;
    post = new PostProcessing(renderer);
    const scenePass = pass(scene, camera);
    const color = scenePass.getTextureNode('output');
    const bloomPass = bloom(color, 0.22, 0.32, 0.86);
    const graded = color.add(bloomPass);
    const vig = smoothstep(0.45, 1.15, length(uv().sub(0.5)).mul(1.45));
    post.outputNode = mix(graded, graded.mul(0.62), vig);
  }

  return {
    setEnabled(on) {
      enabled = !!on;
      if (on) ensure();
    },
    resize() {},
    render() {
      if (enabled) {
        ensure();
        post.render();
      } else {
        renderer.render(scene, camera);
      }
    }
  };
}

export function createPresenter(renderer, scene, camera, viewportSize) {
  if (renderer.isWebGPURenderer) return createNodePresenter(renderer, scene, camera);
  let composer = null;
  let enabled = false;

  function ensure() {
    if (composer) return;
    composer = new EffectComposer(renderer);
    giveDepth(composer.renderTarget1);
    giveDepth(composer.renderTarget2);
    composer.addPass(new RenderPass(scene, camera));
    composer.addPass(new CrevicePass());
    const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.24, 0.36, 0.88);
    composer.addPass(bloom);
    composer.addPass(new OutputPass());
  }

  return {
    setEnabled(on) {
      enabled = on;
      if (on) {
        ensure();
        this.resize();
      }
    },
    resize() {
      if (!composer) return;
      const { w, h } = viewportSize();
      composer.setPixelRatio(renderer.getPixelRatio());
      composer.setSize(w, h);
      giveDepth(composer.renderTarget1);
      giveDepth(composer.renderTarget2);
    },
    render() {
      if (enabled) {
        ensure();
        composer.render();
      } else {
        renderer.render(scene, camera);
      }
    }
  };
}
