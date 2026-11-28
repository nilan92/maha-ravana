import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { VerletCape } from '../engine/physics.js';

const _rUp = new THREE.Vector3(0, 1, 0);
const _rFwd = new THREE.Vector3();
const _rAnchor = new THREE.Vector3();
const _rVelTmp = new THREE.Vector3();
const _rBaseW = new THREE.Vector3();
const _rTipW = new THREE.Vector3();

// Disney-style animation easing curves (Anticipation, Snap, Elastic Follow-Through)
const easeInOutCubic = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const easeOutExpo = (t) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t));
const easeOutBack = (t) => {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
};

function makeLatheLimb(radiiPairs, segments = 16) {
  const pts = radiiPairs.map(([r, y]) => new THREE.Vector2(r, y));
  return new THREE.LatheGeometry(pts, segments);
}

// Vertex-sculpted high-craft organic human head geometry (proper eye sockets, cheekbones, brow, jawline, chin, nose)
function createSculptedHeadGeometry() {
  const geo = new THREE.SphereGeometry(0.155, 28, 24);
  // Rotate UV center (u=0.5) to face +Z BEFORE sculpting nose, eye sockets & brow on +Z!
  geo.rotateY(-Math.PI / 2);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);

    // Anatomical cranial proportions (slightly narrower temples, elongated face)
    x *= 0.88;
    y *= 1.18;
    z *= 0.98;

    // Taper lower jaw & sculpt masculine Sri Lankan chin
    if (y < -0.02) {
      const jt = Math.min(1, (-y - 0.02) / 0.16);
      x *= 1.0 - jt * 0.24;
      if (z > 0) z += jt * 0.018 * (1 - Math.abs(x) / 0.14);
    }

    // Cheekbone prominence (zygomatic arch)
    if (z > 0.04 && y > -0.045 && y < 0.025) {
      const cheek = Math.exp(-Math.pow((Math.abs(x) - 0.072) / 0.035, 2)) * Math.exp(-Math.pow((y + 0.01) / 0.032, 2));
      z += cheek * 0.018;
      x += Math.sign(x) * cheek * 0.008;
    }

    // Recessed eye sockets (crucial for realistic human face vs flat egg!)
    if (z > 0.06 && y > -0.005 && y < 0.055) {
      const eyeL = Math.exp(-(Math.pow((x + 0.046) / 0.024, 2) + Math.pow((y - 0.022) / 0.018, 2)));
      const eyeR = Math.exp(-(Math.pow((x - 0.046) / 0.024, 2) + Math.pow((y - 0.022) / 0.018, 2)));
      z -= (eyeL + eyeR) * 0.022;
    }

    // Strong masculine brow ridge
    if (z > 0.08 && y > 0.04 && y < 0.078) {
      const brow = Math.exp(-Math.pow((y - 0.056) / 0.016, 2)) * Math.exp(-Math.pow(x / 0.085, 2));
      z += brow * 0.016;
    }

    // Smooth sculpted nose bridge & tip
    if (z > 0.08 && y > -0.042 && y < 0.048 && Math.abs(x) < 0.034) {
      const noseH = Math.exp(-Math.pow(x / 0.016, 2));
      const noseV = Math.exp(-Math.pow((y + 0.008) / 0.032, 2));
      z += noseH * noseV * 0.032;
    }

    // Subtle sculpted upper & lower lips
    if (z > 0.08 && y > -0.095 && y < -0.05 && Math.abs(x) < 0.048) {
      const lipW = Math.exp(-Math.pow(x / 0.028, 2));
      const lipV = Math.exp(-Math.pow((y + 0.072) / 0.014, 2));
      z += lipW * lipV * 0.014;
    }

    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  return geo;
}

// Vertex-sculpted anatomical athletic torso (trapezius, pectorals, deltoid blend, abs, lats, back spine furrow)
function createSculptedTorsoGeometry() {
  const geo = makeLatheLimb([
    [0.23, 0.0],
    [0.25, 0.14],
    [0.30, 0.28],
    [0.37, 0.44],
    [0.41, 0.58],
    [0.33, 0.69],
    [0.135, 0.76]
  ], 28);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);

    x *= 1.14;
    z *= 0.74;

    // Pectoral relief on front chest
    if (z > 0.06 && y > 0.34 && y < 0.6) {
      const pecL = Math.exp(-(Math.pow((x + 0.15) / 0.11, 2) + Math.pow((y - 0.48) / 0.09, 2)));
      const pecR = Math.exp(-(Math.pow((x - 0.15) / 0.11, 2) + Math.pow((y - 0.48) / 0.09, 2)));
      z += (pecL + pecR) * 0.048;
      // Sternum dip
      const stern = Math.exp(-Math.pow(x / 0.032, 2));
      z -= stern * 0.014;
    }
    // Abdominal contour
    if (z > 0.08 && y > 0.08 && y < 0.34 && Math.abs(x) < 0.14) {
      const ab = Math.exp(-Math.pow(x / 0.095, 2)) * (0.5 + 0.5 * Math.sin(y * 36));
      z += ab * 0.014;
    }
    // Dorsal spine indentation & sculpted back muscles
    if (z < -0.06 && y > 0.12 && y < 0.64) {
      const spine = Math.exp(-Math.pow(x / 0.038, 2));
      z += spine * 0.022;
    }
    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  return geo;
}

export class RavanaCharacter {
  constructor(scene, mats) {
    this.scene = scene;
    this.mats = mats;

    this.root = new THREE.Group();
    this.root.position.set(0, 0, 0);
    scene.add(this.root);

    // Separate physics position from smoothed visual root.position so _visY smoothing NEVER drags physics Y down on steep stairs!
    this.pos = new THREE.Vector3(0, 0, 0);
    this.vel = new THREE.Vector3();
    this.facingYaw = Math.PI;
    this.radius = 0.54;
    this.height = 2.16;
    this.grounded = true;
    this.coyoteTimer = 0;
    this.jumpBuffer = 0;

    this.maxHp = 100;
    this.hp = 100;
    this.shakti = 100;
    this.invulnTimer = 0;
    this.staggerTimer = 0;

    this.attackTimer = 0;
    this.attackDuration = 0.36;
    this.comboStep = 0;
    this.comboWindow = 0;
    this.attackHasHit = false;

    this.dashTimer = 0;
    this.dashCooldown = 0;
    this.dashDir = new THREE.Vector3(0, 0, -1);

    this.surgeActive = false;
    this.surgeTimer = 0;
    this.surgeCooldown = 0;
    this.levitatedBodies = [];

    this.mounted = false;

    this.walkCycle = 0;
    this.breathClock = 0;
    this.stepSoundPhase = 0;
    this.landSquash = 0;
    // Elastic spring squash/stretch & jump anticipation bounce!
    this.bounceVal = 0; // <0 squash, >0 stretch
    this.bounceVel = 0;
    this.jumpAnticTimer = 0;
    this.emoteTimer = 0;
    this.victoryPose = false;

    // Optional external custom rigged GLB (drop public/models/ravana.glb to override seamlessly!)
    this.customModel = null;
    this.customMixer = null;
    this.customActions = {};

    this._buildAnatomicalRig();
    this._buildContactShadow();
    this._buildSwordTrail();
    this._buildDemiGodAura();

    this.cape = new VerletCape(mats.royalSilk, 6, 9, 0.96, 1.58);
    scene.add(this.cape.mesh);
    this.cape.reset(this.getShoulderAnchor(), this.getForwardVector());

    this._tryLoadCustomGLB();
  }

  // Automatically loads public/models/ravana.glb if the user drops in a realistic Envato / AI-generated GLB!
  _tryLoadCustomGLB() {
    const loader = new GLTFLoader();
    loader.load(
      '/models/ravana.glb',
      (gltf) => {
        const model = gltf.scene;
        const box = new THREE.Box3().setFromObject(model);
        const size = new THREE.Vector3();
        box.getSize(size);
        const scale = size.y > 0.01 ? 2.15 / size.y : 1;
        model.scale.setScalar(scale);
        model.position.y = -box.min.y * scale;
        model.traverse((n) => {
          if (n.isMesh) {
            n.castShadow = true;
            n.receiveShadow = true;
          }
        });
        this.hips.visible = false;
        this.root.add(model);
        this.customModel = model;
        if (gltf.animations && gltf.animations.length > 0) {
          this.customMixer = new THREE.AnimationMixer(model);
          gltf.animations.forEach((clip) => {
            this.customActions[clip.name.toLowerCase()] = this.customMixer.clipAction(clip);
          });
          const first = Object.values(this.customActions)[0];
          if (first) first.play();
        }
      },
      undefined,
      () => {
        // No custom GLB present — use our high-craft sculpted procedural Ravana seamlessly!
      }
    );
  }

  _buildAnatomicalRig() {
    const { goldArmor, darkArmor, skin, royalSilk } = this.mats;

    const hairMat = new THREE.MeshStandardMaterial({
      color: 0x171110,
      roughness: 0.62,
      metalness: 0.14
    });
    const scleraMat = new THREE.MeshPhysicalMaterial({
      color: 0xf4eee8,
      roughness: 0.14,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06
    });
    const irisMat = new THREE.MeshPhysicalMaterial({
      color: 0x3b2210,
      emissive: 0xc87414,
      emissiveIntensity: 0.18, // Realistic human eye at rest; glows gold during Demi-God Surge!
      roughness: 0.1,
      clearcoat: 1.0
    });
    this.irisMat = irisMat;

    const rubyMat = new THREE.MeshPhysicalMaterial({
      color: 0x8c0c1a,
      emissive: 0x520610,
      emissiveIntensity: 0.42,
      metalness: 0.22,
      roughness: 0.14,
      clearcoat: 1.0
    });
    const bladeMat = new THREE.MeshStandardMaterial({
      color: 0xf0f4f8,
      emissive: 0xffa838,
      emissiveIntensity: 0.42,
      metalness: 0.96,
      roughness: 0.12,
      envMapIntensity: 1.5
    });

    this.hips = new THREE.Group();
    this.hips.position.y = 1.08;
    this.root.add(this.hips);

    // Royal Sri Lankan Handloom Kashta / Saluwa Waist Drape
    const waistWrap = new THREE.Mesh(
      makeLatheLimb([[0.24, 0.14], [0.27, 0.04], [0.32, -0.09], [0.35, -0.27], [0.31, -0.35]], 20),
      royalSilk
    );
    waistWrap.castShadow = true;
    this.hips.add(waistWrap);

    // Ornate Sri Lankan Golden Havadiya Belt + Ruby Clasp
    const belt = new THREE.Mesh(new THREE.TorusGeometry(0.285, 0.05, 10, 26), goldArmor);
    belt.rotation.x = Math.PI / 2;
    belt.position.y = 0.06;
    belt.scale.set(1.06, 0.85, 1);
    this.hips.add(belt);

    const clasp = new THREE.Mesh(new THREE.OctahedronGeometry(0.075, 0), rubyMat);
    clasp.position.set(0, 0.06, 0.28);
    this.hips.add(clasp);

    // Layered pleated front & back royal Kashta drapes + hammered gold hem border for regal charisma!
    const frontPleat = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.68, 0.055), royalSilk);
    frontPleat.position.set(0, -0.34, 0.235);
    frontPleat.rotation.x = -0.05;
    frontPleat.castShadow = true;
    this.hips.add(frontPleat);

    const pleatTrim = new THREE.Mesh(new THREE.BoxGeometry(0.295, 0.055, 0.062), goldArmor);
    pleatTrim.position.set(0, -0.66, 0.252);
    this.hips.add(pleatTrim);

    for (const side of [-1, 1]) {
      const tasset = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.19, 0.44, 10, 1, false, -0.6, 1.2), goldArmor);
      tasset.position.set(side * 0.28, -0.24, 0.02);
      tasset.rotation.z = side * -0.18;
      tasset.rotation.y = side * Math.PI * 0.5;
      tasset.castShadow = true;
      this.hips.add(tasset);
    }

    // VERTEX-SCULPTED ATHLETIC TORSO + FULL ORNATE SRI LANKAN ROYAL CUIRASS (KAVACHAYA)
    this.torso = new THREE.Group();
    this.torso.position.y = 0.14;
    this.hips.add(this.torso);

    const torsoGeo = createSculptedTorsoGeometry();
    const torsoMesh = new THREE.Mesh(torsoGeo, darkArmor);
    torsoMesh.castShadow = true;
    torsoMesh.receiveShadow = true;
    this.torso.add(torsoMesh);

    // Ornate Hammered Gold Chest Breastplate Relief & Royal Collar (flush with armor — zero clipping!)
    const chestPlate = new THREE.Mesh(torsoGeo, goldArmor);
    chestPlate.scale.set(1.03, 0.58, 1.05);
    chestPlate.position.y = 0.28;
    chestPlate.castShadow = true;
    this.torso.add(chestPlate);

    const neckGorgets = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.25, 0.11, 20), goldArmor);
    neckGorgets.position.set(0, 0.69, 0.01);
    this.torso.add(neckGorgets);

    const goldCapeClasp = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.12, 0.1), goldArmor);
    goldCapeClasp.position.set(0, 0.62, -0.26);
    goldCapeClasp.castShadow = true;
    this.torso.add(goldCapeClasp);

    // Royal Ruby Sun-Crest set in a Golden Bezel + Kandyan Golden Royal Collar Chain (Mala)
    const chestBezel = new THREE.Mesh(new THREE.TorusGeometry(0.056, 0.013, 8, 18), goldArmor);
    chestBezel.position.set(0, 0.50, 0.318);
    this.torso.add(chestBezel);
    const chestMedallion = new THREE.Mesh(new THREE.SphereGeometry(0.048, 12, 10), rubyMat);
    chestMedallion.scale.set(1.0, 1.15, 0.55);
    chestMedallion.position.set(0, 0.50, 0.326);
    this.torso.add(chestMedallion);

    const mala = new THREE.Mesh(new THREE.TorusGeometry(0.205, 0.016, 8, 22, Math.PI * 0.95), goldArmor);
    mala.position.set(0, 0.635, 0.14);
    mala.rotation.set(0.62, 0, Math.PI * 1.02);
    this.torso.add(mala);

    // Royal Diagonal Handloom Uturu Saluwa Sash (seated flush across the royal cuirass)
    const sash = new THREE.Mesh(new THREE.TorusGeometry(0.355, 0.032, 8, 26), royalSilk);
    sash.position.set(0, 0.34, 0.01);
    sash.rotation.set(0.22, 0.14, 0.72);
    sash.scale.set(1.06, 1.05, 0.84);
    this.torso.add(sash);

    // Seamless Deltoids & Hammered Gold Shoulder Pauldrons
    for (const side of [-1, 1]) {
      const deltoid = new THREE.Mesh(new THREE.SphereGeometry(0.145, 14, 12), darkArmor);
      deltoid.position.set(side * 0.44, 0.58, 0);
      deltoid.scale.set(1.05, 0.96, 0.92);
      deltoid.castShadow = true;
      this.torso.add(deltoid);

      const pauldron = new THREE.Mesh(
        new THREE.SphereGeometry(0.185, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55),
        goldArmor
      );
      pauldron.position.set(side * 0.46, 0.635, 0);
      pauldron.rotation.z = side * -0.44;
      pauldron.scale.set(1.18, 0.85, 1.02);
      pauldron.castShadow = true;
      this.torso.add(pauldron);
    }

    // NECK & SCULPTED REALISTIC HEAD (UV-Mapped PBR Face Texture!)
    this.headGroup = new THREE.Group();
    this.headGroup.position.set(0, 0.73, 0.015);
    this.torso.add(this.headGroup);

    const neck = new THREE.Mesh(makeLatheLimb([[0.125, 0], [0.102, 0.075], [0.106, 0.15]], 16), skin);
    neck.castShadow = true;
    this.headGroup.add(neck);

    this.sculptedHeadGeo = createSculptedHeadGeometry();
    const mainHead = this._buildRoyalHead(this.mats.faceSkin, goldArmor, hairMat, scleraMat, irisMat, rubyMat, false);
    mainHead.position.y = 0.245;
    this.headGroup.add(mainHead);

    // CONTOURED ANATOMICAL ARMS (Seamless Armored Sleeves + Gold Vambraces — no round elbow balls!)
    const upperArmGeo = makeLatheLimb([[0.105, 0.0], [0.114, -0.11], [0.104, -0.23], [0.088, -0.34]], 14);
    const foreArmGeo = makeLatheLimb([[0.09, 0.0], [0.092, -0.09], [0.076, -0.22], [0.06, -0.32]], 14);

    // Left Arm
    this.leftArm = new THREE.Group();
    this.leftArm.position.set(-0.46, 0.56, 0);
    this.torso.add(this.leftArm);

    const lUpper = new THREE.Mesh(upperArmGeo, darkArmor);
    lUpper.castShadow = true;
    this.leftArm.add(lUpper);

    const lBand = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.022, 8, 16), goldArmor);
    lBand.rotation.x = Math.PI / 2;
    lBand.position.y = -0.14;
    this.leftArm.add(lBand);
    const lKeyura = new THREE.Mesh(new THREE.SphereGeometry(0.026, 8, 8), rubyMat);
    lKeyura.position.set(-0.112, -0.135, 0.01);
    this.leftArm.add(lKeyura);

    this.leftForearm = new THREE.Group();
    this.leftForearm.position.y = -0.34;
    this.leftArm.add(this.leftForearm);

    const lLower = new THREE.Mesh(foreArmGeo, skin);
    lLower.castShadow = true;
    this.leftForearm.add(lLower);

    const lBracer = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.068, 0.22, 14), goldArmor);
    lBracer.position.y = -0.2;
    this.leftForearm.add(lBracer);

    const lHand = new THREE.Mesh(new THREE.SphereGeometry(0.066, 10, 10), skin);
    lHand.scale.set(0.82, 1.15, 0.68);
    lHand.position.y = -0.345;
    this.leftForearm.add(lHand);

    // Right Arm + Royal Kastane Sword
    this.rightArm = new THREE.Group();
    this.rightArm.position.set(0.46, 0.56, 0);
    this.torso.add(this.rightArm);

    const rUpper = new THREE.Mesh(upperArmGeo, darkArmor);
    rUpper.castShadow = true;
    this.rightArm.add(rUpper);

    const rBand = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.022, 8, 16), goldArmor);
    rBand.rotation.x = Math.PI / 2;
    rBand.position.y = -0.14;
    this.rightArm.add(rBand);
    const rKeyura = new THREE.Mesh(new THREE.SphereGeometry(0.026, 8, 8), rubyMat);
    rKeyura.position.set(0.112, -0.135, 0.01);
    this.rightArm.add(rKeyura);

    this.rightForearm = new THREE.Group();
    this.rightForearm.position.y = -0.34;
    this.rightArm.add(this.rightForearm);

    const rLower = new THREE.Mesh(foreArmGeo, skin);
    rLower.castShadow = true;
    this.rightForearm.add(rLower);

    const rBracer = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.068, 0.22, 14), goldArmor);
    rBracer.position.y = -0.2;
    this.rightForearm.add(rBracer);

    const rHand = new THREE.Mesh(new THREE.SphereGeometry(0.066, 10, 10), skin);
    rHand.scale.set(0.82, 1.15, 0.68);
    rHand.position.y = -0.345;
    this.rightForearm.add(rHand);

    // ROYAL SRI LANKAN KASTANE SWORD
    this.swordGroup = new THREE.Group();
    this.swordGroup.position.set(0, -0.345, 0.05);
    this.swordGroup.rotation.x = Math.PI * 0.42;
    this.rightForearm.add(this.swordGroup);

    const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.028, 0.34, 10), darkArmor);
    this.swordGroup.add(hilt);

    const lionPommel = new THREE.Mesh(new THREE.DodecahedronGeometry(0.062, 0), goldArmor);
    lionPommel.position.set(0, -0.18, 0.02);
    lionPommel.scale.set(0.9, 1.0, 1.25);
    this.swordGroup.add(lionPommel);

    const guard = new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.025, 8, 20, Math.PI * 1.25), goldArmor);
    guard.position.y = 0.18;
    guard.rotation.z = -Math.PI * 0.12;
    this.swordGroup.add(guard);

    const bladeShape = new THREE.Shape();
    bladeShape.moveTo(-0.032, 0);
    bladeShape.lineTo(0.038, 0);
    bladeShape.quadraticCurveTo(0.082, 0.56, 0.145, 1.08);
    bladeShape.quadraticCurveTo(0.16, 1.28, 0.015, 1.5);
    bladeShape.quadraticCurveTo(0.015, 1.05, -0.026, 0.5);
    bladeShape.closePath();

    const bladeGeo = new THREE.ExtrudeGeometry(bladeShape, {
      depth: 0.018,
      bevelEnabled: true,
      bevelThickness: 0.008,
      bevelSize: 0.008,
      bevelSegments: 2
    });
    bladeGeo.translate(0, 0.18, -0.009);
    const bladeMesh = new THREE.Mesh(bladeGeo, bladeMat);
    bladeMesh.castShadow = true;
    this.swordGroup.add(bladeMesh);

    this.bladeBaseMarker = new THREE.Object3D();
    this.bladeBaseMarker.position.set(0.02, 0.4, 0);
    this.swordGroup.add(this.bladeBaseMarker);

    this.bladeTipMarker = new THREE.Object3D();
    this.bladeTipMarker.position.set(0.05, 1.68, 0);
    this.swordGroup.add(this.bladeTipMarker);

    // CONTOURED ANATOMICAL LEGS
    this.leftLeg = this._buildLeg(-0.175, skin, goldArmor, darkArmor);
    this.rightLeg = this._buildLeg(0.175, skin, goldArmor, darkArmor);
    this.hips.add(this.leftLeg.hip);
    this.hips.add(this.rightLeg.hip);
  }

  _buildLeg(xOffset, skin, goldArmor, darkArmor) {
    const hip = new THREE.Group();
    hip.position.set(xOffset, -0.08, 0);

    const thigh = new THREE.Mesh(
      makeLatheLimb([[0.135, 0.0], [0.14, -0.14], [0.118, -0.32], [0.094, -0.46]], 14),
      darkArmor
    );
    thigh.castShadow = true;
    hip.add(thigh);

    const knee = new THREE.Group();
    knee.position.y = -0.46;
    hip.add(knee);

    const kneeCap = new THREE.Mesh(new THREE.SphereGeometry(0.098, 12, 10), goldArmor);
    kneeCap.position.z = 0.025;
    knee.add(kneeCap);

    const shin = new THREE.Mesh(
      makeLatheLimb([[0.096, 0.0], [0.106, -0.14], [0.082, -0.32], [0.066, -0.44]], 14),
      goldArmor
    );
    shin.castShadow = true;
    knee.add(shin);

    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.12, 0.28), darkArmor);
    boot.position.set(0, -0.46, 0.06);
    boot.castShadow = true;
    knee.add(boot);

    return { hip, knee };
  }

  _buildRoyalHead(skinMat, goldMat, hairMat, scleraMat, irisMat, rubyMat, isAstral) {
    const g = new THREE.Group();

    const headMesh = new THREE.Mesh(this.sculptedHeadGeo, skinMat);
    if (!isAstral) {
      headMesh.castShadow = true;
      headMesh.receiveShadow = true;
    }
    g.add(headMesh);

    if (!isAstral) {
      // Sleek Sculpted Flowing Dark Royal Hair Mane (tapered naturally to collar!)
      const hairManeGeo = makeLatheLimb([
        [0.142, 0.02],
        [0.148, -0.06],
        [0.125, -0.15],
        [0.092, -0.23],
        [0.045, -0.27]
      ], 16);
      const hairMane = new THREE.Mesh(hairManeGeo, hairMat);
      hairMane.position.set(0, -0.01, -0.085);
      hairMane.scale.set(1.05, 1.0, 0.58);
      hairMane.rotation.x = 0.16;
      g.add(hairMane);
    }

    // Golden Sri Lankan Kundala Ear Ornaments
    for (const side of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.TorusGeometry(0.035, 0.01, 8, 14), goldMat);
      ear.position.set(side * 0.14, -0.022, 0.01);
      ear.rotation.y = Math.PI / 2;
      g.add(ear);
    }

    // AUTHENTIC HELA ROYAL CROWN (Stepped Lotus Diadem & Pinnacle)
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.152, 0.162, 0.085, 20), goldMat);
    band.position.y = 0.132;
    g.add(band);

    const crest = new THREE.Mesh(new THREE.ConeGeometry(0.072, 0.14, 6), goldMat);
    crest.position.set(0, 0.195, 0.128);
    crest.rotation.x = 0.22;
    g.add(crest);

    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.035, 0), rubyMat);
    gem.position.set(0, 0.162, 0.166);
    g.add(gem);

    const tier2 = new THREE.Mesh(new THREE.CylinderGeometry(0.102, 0.146, 0.12, 16), goldMat);
    tier2.position.y = 0.232;
    g.add(tier2);

    const spire = new THREE.Mesh(new THREE.ConeGeometry(0.088, 0.25, 16), goldMat);
    spire.position.y = 0.41;
    g.add(spire);

    return g;
  }

  _buildDemiGodAura() {
    this.astralGroup = new THREE.Group();
    this.astralGroup.position.set(0, 0.92, -0.08);
    this.torso.add(this.astralGroup);

    this.astralMat = new THREE.MeshStandardMaterial({
      color: 0xffd778,
      emissive: 0xff9224,
      emissiveIntensity: 2.2,
      transparent: true,
      opacity: 0,
      roughness: 0.2,
      metalness: 0.65,
      depthWrite: false
    });
    const astralEyeMat = new THREE.MeshBasicMaterial({
      color: 0xfff8d6,
      transparent: true,
      opacity: 0
    });
    this.astralEyeMat = astralEyeMat;

    this.astralHeads = [];
    const offsets = [-4, -3, -2, -1, 1, 2, 3, 4, 5];
    offsets.forEach((slot) => {
      const h = this._buildRoyalHead(this.astralMat, this.astralMat, this.astralMat, astralEyeMat, astralEyeMat, astralEyeMat, true);
      const side = Math.sign(slot);
      const dist = Math.abs(slot);
      h.scale.setScalar(0.76 - dist * 0.04);
      h.userData = {
        targetX: slot * 0.34,
        targetY: 0.05 + Math.sin(dist * 0.45) * 0.15 - dist * 0.03,
        targetZ: -0.1 - dist * 0.075,
        rotY: side * dist * 0.12
      };
      this.astralGroup.add(h);
      this.astralHeads.push(h);
    });

    this.haloMat = new THREE.MeshBasicMaterial({
      color: 0xffcb5c,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    this.haloMesh = new THREE.Mesh(new THREE.TorusGeometry(1.22, 0.038, 8, 44), this.haloMat);
    this.haloMesh.position.set(0, 0.1, -0.26);
    this.astralGroup.add(this.haloMesh);

    this.heroLight = new THREE.PointLight(0xffcc72, 1.5, 9.0, 1.6);
    this.heroLight.position.set(0, 0.7, 0.6);
    this.astralGroup.add(this.heroLight);

    this.astralAlpha = 0;
  }

  _buildContactShadow() {
    // Soft grounded ambient-occlusion contact shadow directly under Ravana's boots!
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 64;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(32, 32, 4, 32, 32, 30);
    g.addColorStop(0, 'rgba(10, 8, 12, 0.56)');
    g.addColorStop(0.55, 'rgba(10, 8, 12, 0.24)');
    g.addColorStop(1, 'rgba(10, 8, 12, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
    const tex = new THREE.CanvasTexture(c);
    this.contactShadow = new THREE.Mesh(
      new THREE.PlaneGeometry(1.55, 1.55).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false })
    );
    this.contactShadow.position.y = 0.04;
    this.root.add(this.contactShadow);
  }

  _buildSwordTrail() {
    this.trailSegments = 14;
    this.trailHistory = [];
    const positions = new Float32Array(this.trailSegments * 2 * 3);
    const indices = [];
    for (let i = 0; i < this.trailSegments - 1; i++) {
      const a = i * 2;
      indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
    this.trailGeo = new THREE.BufferGeometry();
    this.trailGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    this.trailGeo.setIndex(indices);
    this.trailMat = new THREE.MeshBasicMaterial({
      color: 0xffb848,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    this.trailMesh = new THREE.Mesh(this.trailGeo, this.trailMat);
    this.trailMesh.frustumCulled = false;
    this.scene.add(this.trailMesh);
  }

  getForwardVector(out = _rFwd) {
    return out.set(Math.sin(this.facingYaw), 0, Math.cos(this.facingYaw)).normalize();
  }

  getShoulderAnchor(out = _rAnchor) {
    const fwd = this.getForwardVector(_rFwd);
    return out.set(this.pos.x - fwd.x * 0.12, this.pos.y + 1.82, this.pos.z - fwd.z * 0.12);
  }

  triggerCharismaBow() {
    if (this.mounted || this.attackTimer > 0) return;
    this.emoteTimer = 1.45;
  }

  triggerSlash(audio, haptics) {
    if (this.mounted || this.staggerTimer > 0 || this.attackTimer > 0.14) return false;
    this.comboStep = this.comboWindow > 0 ? (this.comboStep + 1) % 3 : 0;
    this.attackDuration = this.comboStep === 2 ? 0.44 : 0.32;
    this.attackTimer = this.attackDuration;
    this.comboWindow = 0.88;
    this.attackHasHit = false;

    const fwd = this.getForwardVector();
    this.vel.x += fwd.x * (this.comboStep === 2 ? 10.0 : 5.8);
    this.vel.z += fwd.z * (this.comboStep === 2 ? 10.0 : 5.8);

    audio.playSlash(this.comboStep);
    haptics.slash(this.comboStep);
    return true;
  }

  triggerJump(audio, haptics) {
    if (this.mounted) return false;
    this.jumpBuffer = 0.16;
    if ((this.grounded || this.coyoteTimer > 0) && this.jumpAnticTimer <= 0) {
      // Crisp 55ms crouch anticipation before explosive liftoff!
      this.jumpAnticTimer = 0.055;
      this.bounceVel = -6.5;
      return true;
    }
    return false;
  }

  _doJump(audio, haptics) {
    this.vel.y = 13.0;
    this.grounded = false;
    this.coyoteTimer = 0;
    this.jumpBuffer = 0;
    this.jumpAnticTimer = 0;
    this.bounceVel = 9.5; // Upward stretch impulse on liftoff!
    audio.playJump();
    haptics.jump();
  }

  triggerDash(moveWorldDir, audio, haptics) {
    if (this.mounted || this.dashCooldown > 0 || this.staggerTimer > 0) return false;
    if (moveWorldDir && moveWorldDir.lengthSq() > 0.05) {
      this.dashDir.copy(moveWorldDir).normalize();
      this.facingYaw = Math.atan2(this.dashDir.x, this.dashDir.z);
    } else {
      this.getForwardVector(this.dashDir);
    }
    this.dashTimer = 0.22;
    this.dashCooldown = 0.68;
    this.invulnTimer = Math.max(this.invulnTimer, 0.32);
    audio.playDash();
    haptics.dash();
    return true;
  }

  cancelSurge() {
    this.levitatedBodies.forEach((b) => {
      if (b) {
        b.levitated = false;
        b.hurled = false;
      }
    });
    this.levitatedBodies = [];
    this.surgeActive = false;
    this.surgeTimer = 0;
  }

  triggerRavanaSurge(physics, audio, haptics, ringMap, enemies) {
    if (this.mounted) return false;

    // Clean stale bodies before checking
    this.levitatedBodies = this.levitatedBodies.filter((b) => b && b.alive && b.levitated);

    if (this.surgeActive && this.levitatedBodies.length > 0) {
      this._hurlLevitatedBodies(audio, haptics, enemies);
      return 'hurled';
    }
    if (this.surgeCooldown > 0 || this.shakti < 28) return false;

    this.shakti = Math.max(0, this.shakti - 28);
    this.surgeActive = true;
    this.surgeCooldown = 0.85;

    this.levitatedBodies = [];
    for (const b of physics.bodies) {
      if (!b.alive || !b.throwable) continue;
      if (b.pos.distanceTo(this.pos) < 17.5 && this.levitatedBodies.length < 4) {
        b.levitated = true;
        b.hurled = false;
        this.levitatedBodies.push(b);
      }
    }

    // Crisp duration: 4.0s when orbiting boulders to hurl, 2.0s golden shockwave aura when solo!
    this.surgeTimer = this.levitatedBodies.length > 0 ? 4.0 : 2.0;

    physics.spawnShockwave(this.scene, ringMap, {
      center: this.pos.clone(),
      maxRadius: 12.5,
      speed: 23,
      force: 28,
      owner: 'player',
      color: 0xffc852
    });

    audio.playHakgediya(1.05);
    haptics.dashananSurge();
    return 'activated';
  }

  _hurlLevitatedBodies(audio, haptics, enemies) {
    const fwd = this.getForwardVector();
    let bestTarget = null;
    let bestScore = Infinity;

    for (const c of enemies) {
      if (!c.alive) continue;
      const toC = new THREE.Vector3().subVectors(c.pos, this.pos);
      const dist = toC.length();
      if (dist > 36) continue;
      const dot = toC.clone().normalize().dot(fwd);
      if (dot > 0.1) {
        const score = dist * (1.4 - dot);
        if (score < bestScore) {
          bestScore = score;
          bestTarget = c;
        }
      }
    }

    this.levitatedBodies.forEach((b, idx) => {
      b.levitated = false;
      b.hurled = true;
      b.hurledTimer = 2.6;
      const dir = fwd.clone();
      if (bestTarget) {
        const aimPos = bestTarget.pos.clone();
        aimPos.y += 1.4;
        dir.subVectors(aimPos, b.pos).normalize();
      } else {
        dir.y += 0.14;
        dir.normalize();
      }
      b.vel.copy(dir).multiplyScalar(36 + idx * 2.5);
      b.angVel.set(14, 18, 9);
    });

    this.levitatedBodies = [];
    this.surgeTimer = 0.65;
    this.surgeCooldown = 0.65;
    audio.playTelekinesisLaunch();
    haptics.hit(true);
  }

  takeDamage(amount, knockbackDir, audio, haptics) {
    if (this.invulnTimer > 0 || this.victoryPose) return false;
    this.hp = Math.max(0, this.hp - amount);
    this.invulnTimer = 0.85;
    this.staggerTimer = 0.24;
    if (knockbackDir && !this.mounted) {
      this.vel.x += knockbackDir.x * 9.5;
      this.vel.z += knockbackDir.z * 9.5;
      this.vel.y = Math.max(this.vel.y, 4.2);
    }
    audio.playImpact(true);
    haptics.damage();
    return true;
  }

  syncMountedOnCraft(dt, craft) {
    this.mounted = true;
    if (this.contactShadow) this.contactShadow.visible = false;
    this.breathClock += dt;
    if (this.customMixer) this.customMixer.update(dt);
    this.root.position.copy(craft.getRiderWorldPos());
    this.pos.copy(this.root.position);
    this._visY = this.pos.y;
    this.root.quaternion.copy(craft.group.quaternion);
    this.facingYaw = craft.yaw;

    this.hips.position.y = 1.06;
    this.torso.rotation.set(0.14, 0, -craft.roll * 0.35);
    this.leftArm.rotation.set(-0.55, 0.2, 0.38);
    this.leftForearm.rotation.set(-0.65, 0, 0);
    this.rightArm.rotation.set(-0.65, -0.1, -0.35);
    this.rightForearm.rotation.set(-0.4, 0, 0);
    this.leftLeg.hip.rotation.set(-0.18, 0, 0.14);
    this.leftLeg.knee.rotation.set(0.28, 0, 0);
    this.rightLeg.hip.rotation.set(0.18, 0, -0.14);
    this.rightLeg.knee.rotation.set(0.22, 0, 0);

    this._updateAstralVisuals(dt, true);
    this.trailMat.opacity = 0;

    _rAnchor.set(0, 1.78, -0.34).applyQuaternion(this.root.quaternion).add(this.root.position);
    _rFwd.set(0, 0, 1).applyQuaternion(this.root.quaternion);
    _rVelTmp.copy(_rFwd).multiplyScalar(14);
    this.cape.update(dt, _rAnchor, _rFwd, _rVelTmp, false);
  }

  update(dt, moveWorldDir, physics, audio, haptics, enemies, sprintHeld = false, chillMode = false) {
    this.mounted = false;
    this.breathClock += dt;
    if (this.customMixer) this.customMixer.update(dt);
    if (this.invulnTimer > 0) this.invulnTimer -= dt;
    if (this.staggerTimer > 0) this.staggerTimer -= dt;
    if (this.comboWindow > 0) this.comboWindow -= dt;
    if (this.dashCooldown > 0) this.dashCooldown -= dt;
    if (this.surgeCooldown > 0) this.surgeCooldown -= dt;
    if (this.jumpBuffer > 0) this.jumpBuffer -= dt;
    if (this.emoteTimer > 0) this.emoteTimer = Math.max(0, this.emoteTimer - dt);
    if (this.landSquash > 0) this.landSquash = Math.max(0, this.landSquash - dt * 5);

    // Fire liftoff right after brief crouch anticipation
    if (this.jumpAnticTimer > 0) {
      this.jumpAnticTimer -= dt;
      if (this.jumpAnticTimer <= 0 && (this.grounded || this.coyoteTimer > 0)) {
        this._doJump(audio, haptics);
      }
    }

    // Damped elastic spring oscillator for juicy squash & stretch bounces!
    const springK = 190;
    const damp = 14;
    this.bounceVel += (-springK * this.bounceVal - damp * this.bounceVel) * dt;
    this.bounceVal = THREE.MathUtils.clamp(this.bounceVal + this.bounceVel * dt, -0.22, 0.22);
    const sy = 1 + this.bounceVal;
    const sxz = 1 / Math.sqrt(Math.max(0.75, sy)); // Volume-preserving!
    this.hips.scale.set(sxz, sy, sxz);

    // Smooth continuous Shakti regen (slower while Surge active, fast when idle — never stalls!)
    this.shakti = Math.min(100, this.shakti + dt * (this.surgeActive ? 4.5 : 14.0));

    if (this.surgeActive) {
      this.surgeTimer -= dt;
      this.levitatedBodies = this.levitatedBodies.filter((b) => b && b.alive && b.levitated);
      const t = this.breathClock * 3.1;
      this.levitatedBodies.forEach((b, i) => {
        const angle = t + (i * Math.PI * 2) / Math.max(1, this.levitatedBodies.length);
        const orbitR = 2.65;
        b.pos.x += (this.pos.x + Math.cos(angle) * orbitR - b.pos.x) * Math.min(1, dt * 8);
        b.pos.y += (this.pos.y + 2.4 + Math.sin(t * 1.8 + i) * 0.35 - b.pos.y) * Math.min(1, dt * 8);
        b.pos.z += (this.pos.z + Math.sin(angle) * orbitR - b.pos.z) * Math.min(1, dt * 8);
        b.vel.set(0, 0, 0);
        b.angVel.set(2.5, 4.0, 1.8);
      });
      if (this.surgeTimer <= 0) {
        if (this.levitatedBodies.length > 0) this._hurlLevitatedBodies(audio, haptics, enemies);
        this.surgeActive = false;
      }
    }

    const isAttacking = this.attackTimer > 0;
    if (this.attackTimer > 0) this.attackTimer -= dt;

    if (this.dashTimer > 0) {
      this.dashTimer -= dt;
      this.vel.x = this.dashDir.x * 23;
      this.vel.z = this.dashDir.z * 23;
      this.vel.y = Math.max(this.vel.y, 0);
    } else if (!this.victoryPose && this.staggerTimer <= 0) {
      const moveLen = moveWorldDir.length();
      if (moveLen > 0.04) {
        // Chill Mode: serene royal stroll (1.8..3.4 m/s) -> relaxed jog (5.8 m/s) -> optional sprint (10.6 m/s)!
        // Story Mode: regal walk (2.2..4.2 m/s) -> heroic run (9.2 m/s) -> sprint (12.6 m/s)
        let targetSpeed;
        if (chillMode) {
          if (sprintHeld) {
            targetSpeed = 10.6;
          } else if (moveLen <= 0.65) {
            targetSpeed = 1.7 + (moveLen / 0.65) * 1.7;
          } else {
            const t = (moveLen - 0.65) / 0.35;
            targetSpeed = 3.6 + t * 2.2;
          }
        } else if (sprintHeld) {
          targetSpeed = this.surgeActive ? 13.8 : 12.6;
        } else if (moveLen <= 0.58) {
          targetSpeed = 2.2 + (moveLen / 0.58) * 2.0; // 2.2..4.2 m/s regal walk
        } else {
          const runT = (moveLen - 0.58) / 0.42;
          const runMax = this.surgeActive ? 11.0 : 9.2;
          targetSpeed = 5.2 + runT * (runMax - 5.2);
        }
        const speedMult = isAttacking ? 0.38 : 1.0;
        const nx = moveWorldDir.x / moveLen;
        const nz = moveWorldDir.z / moveLen;
        const accel = this.grounded ? 14 : 6.8;
        this.vel.x += (nx * targetSpeed * speedMult - this.vel.x) * Math.min(1, dt * accel);
        this.vel.z += (nz * targetSpeed * speedMult - this.vel.z) * Math.min(1, dt * accel);

        const desiredYaw = Math.atan2(nx, nz);
        let diff = desiredYaw - this.facingYaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        this.facingYaw += diff * Math.min(1, dt * (isAttacking ? 6 : 13));
      } else {
        const drag = this.grounded ? 12 : 2.5;
        this.vel.x -= this.vel.x * Math.min(1, dt * drag);
        this.vel.z -= this.vel.z * Math.min(1, dt * drag);
      }
    } else {
      this.vel.x *= Math.pow(0.08, dt);
      this.vel.z *= Math.pow(0.08, dt);
    }

    const prevVelY = this.vel.y;
    const wasGrounded = this.grounded;
    this.vel.y += physics.gravity * dt;

    // Sub-step horizontal movement during fast sprint/dash so Ravana NEVER tunnels through thin walls or pillars!
    const horizStep = Math.hypot(this.vel.x * dt, this.vel.z * dt);
    const subSteps = horizStep > 0.35 ? 3 : 1;
    const subDt = dt / subSteps;
    for (let s = 0; s < subSteps; s++) {
      this.pos.x += this.vel.x * subDt;
      this.pos.z += this.vel.z * subDt;
      physics.resolveCharacterWalls(this.pos, this.radius, this.height);
    }
    this.pos.y += this.vel.y * dt;

    // Prevent walking straight through alive enemies / Shadow Seal obelisks
    if (enemies) {
      for (let i = 0; i < enemies.length; i++) {
        const e = enemies[i];
        if (!e.alive || Math.abs(e.pos.y - this.pos.y) > 2.2) continue;
        const dx = this.pos.x - e.pos.x;
        const dz = this.pos.z - e.pos.z;
        const minDist = this.radius + (e.radius || 0.9) * 0.85;
        const dSq = dx * dx + dz * dz;
        if (dSq < minDist * minDist && dSq > 1e-5) {
          const d = Math.sqrt(dSq);
          this.pos.x += (dx / d) * (minDist - d);
          this.pos.z += (dz / d) * (minDist - d);
        }
      }
    }

    // Gentle tropical ocean wading feel (walking into turquoise shallow sea water is allowed & smooth!)
    const inOcean = this.pos.y < -15.72 && (this.pos.z > 179 || Math.hypot(this.pos.x, this.pos.z + 10) > 192);
    if (inOcean && this.grounded) {
      this.vel.x *= Math.pow(0.55, dt);
      this.vel.z *= Math.pow(0.55, dt);
    }

    // Smooth slope-sticking ground resolution (ZERO jitter & ZERO lag on steep Sri Pada / Sigiriya stairs!)
    const groundY = physics.getGroundHeight(this.pos.x, this.pos.z, this.pos.y, 1.35);
    const snapDownTolerance = wasGrounded && this.vel.y <= 0.5 ? 0.85 : 0.16;

    if (groundY > -Infinity && this.pos.y <= groundY + snapDownTolerance && this.vel.y <= 0.6) {
      // Exact physics ground tracking (never lags behind steep steps!); visual _visY smooths independently below!
      this.pos.y = groundY;
      this.vel.y = 0;
      this.grounded = true;
      this.coyoteTimer = 0.15;
      if (!wasGrounded && prevVelY < -6.8) {
        this.landSquash = Math.min(1, Math.abs(prevVelY) / 18);
        this.bounceVel = -8.5 * this.landSquash; // Elastic landing squash & rebound!
        audio.playLand(Math.abs(prevVelY));
        haptics.land(this.landSquash);
      }
      if (this.jumpBuffer > 0) this._doJump(audio, haptics);
    } else {
      this.grounded = false;
      if (this.coyoteTimer > 0) this.coyoteTimer -= dt;
    }

    // Smooth visual vertical position independently from physics this.pos.y (snap immediately on teleports > 2.5m)!
    if (this._visY === undefined || Math.abs(this.pos.y - this._visY) > 2.5) this._visY = this.pos.y;
    const yBlend = this.grounded ? Math.min(1, dt * 26) : 1.0;
    this._visY += (this.pos.y - this._visY) * yBlend;
    this.root.position.set(this.pos.x, this._visY, this.pos.z);

    this.root.quaternion.setFromAxisAngle(_rUp, this.facingYaw);

    // Eyes subtly ignite with demi-god gold during Surge or warm charismatic glint during Ayubowan bow!
    this.irisMat.emissiveIntensity = this.surgeActive ? 2.4 : this.emoteTimer > 0 ? 0.62 : 0.22;

    // Hide contact shadow while airborne/mounted, softly fade with height
    if (this.contactShadow) {
      this.contactShadow.visible = !this.mounted && this.grounded;
    }

    this._animateRig(dt, audio, haptics);
    this._updateAstralVisuals(dt, false);
    this._updateSwordTrail(isAttacking || this.surgeActive);

    this.cape.update(dt, this.getShoulderAnchor(_rAnchor), this.getForwardVector(_rFwd), this.vel, this.surgeActive);
  }

  _animateRig(dt, audio, haptics) {
    const horizSpeed = Math.hypot(this.vel.x, this.vel.z);
    const isWalking = horizSpeed > 0.4 && horizSpeed < 5.0;
    const speedRatio = Math.min(1.25, horizSpeed / 9.2);
    const t = this.breathClock;

    this.hips.position.y = 1.08 - this.landSquash * 0.16 + Math.sin(t * 2.4) * 0.02;
    this.torso.rotation.set(0, 0, 0);
    this.headGroup.rotation.set(0, 0, 0);

    if (!this.grounded) {
      this.leftLeg.hip.rotation.set(-0.52, 0, 0.06);
      this.leftLeg.knee.rotation.set(0.88, 0, 0);
      this.rightLeg.hip.rotation.set(0.32, 0, -0.06);
      this.rightLeg.knee.rotation.set(0.35, 0, 0);
      this.torso.rotation.x = 0.15;
    } else if (horizSpeed > 0.4) {
      // Distinct Regal Walk gait vs Athletic Run/Sprint gait!
      this.walkCycle += dt * (isWalking ? 5.4 + horizSpeed * 0.65 : 7.6 + speedRatio * 5.4);
      const s = Math.sin(this.walkCycle);
      const c = Math.cos(this.walkCycle);
      const phase = Math.floor((this.walkCycle + Math.PI * 0.5) / Math.PI);
      if (phase !== this.stepSoundPhase) {
        this.stepSoundPhase = phase;
        const surf =
          this.pos.z > 162 && this.pos.y < -14
            ? 'sand'
            : this.pos.y < -14.8 && !(this.pos.x < -108 && this.pos.z > -38 && this.pos.z < -21)
              ? 'grass'
              : 'stone';
        audio.playFootstep(surf);
        if (!isWalking) haptics.step();
      }
      const stride = isWalking ? 0.38 : Math.min(0.88, 0.68 * speedRatio);
      const bounce = isWalking ? 0.028 : 0.068 * Math.min(1.15, speedRatio);
      this.hips.position.y += Math.abs(c) * bounce;
      this.torso.rotation.x = isWalking ? 0.035 : Math.min(0.24, 0.15 * speedRatio);
      this.torso.rotation.y = s * (isWalking ? 0.06 : 0.15 * Math.min(1.1, speedRatio));
      this.leftLeg.hip.rotation.set(s * stride, 0, 0.03);
      this.leftLeg.knee.rotation.set(Math.max(0, -c * stride * 1.25), 0, 0);
      this.rightLeg.hip.rotation.set(-s * stride, 0, -0.03);
      this.rightLeg.knee.rotation.set(Math.max(0, c * stride * 1.25), 0, 0);
    } else {
      // Confident charismatic royal stance: subtle weight shift, proud chest & attentive horizon scan!
      const sway = Math.sin(t * 1.15);
      this.torso.rotation.x = -0.025 + Math.sin(t * 2.1) * 0.018;
      this.torso.rotation.y = sway * 0.065;
      this.torso.rotation.z = sway * 0.022;
      this.headGroup.rotation.y = Math.sin(t * 0.62) * 0.22;
      this.headGroup.rotation.x = -0.03 + Math.sin(t * 1.1) * 0.035;
      this.leftLeg.hip.rotation.set(-0.08, 0, 0.09);
      this.leftLeg.knee.rotation.set(0.11, 0, 0);
      this.rightLeg.hip.rotation.set(0.12, 0, -0.08);
      this.rightLeg.knee.rotation.set(0.1, 0, 0);
    }

    if (this.emoteTimer > 0 && this.attackTimer <= 0 && this.dashTimer <= 0) {
      // Regal Sinhala Ayubowan greeting bow with folded palms & warm royal poise!
      const bp = Math.sin(Math.min(1, this.emoteTimer / 1.45) * Math.PI);
      this.torso.rotation.x = 0.22 * bp;
      this.headGroup.rotation.set(0.18 * bp, 0, 0);
      this.leftArm.rotation.set(-0.88 * bp, 0.32 * bp, 0.26 * bp);
      this.leftForearm.rotation.set(-1.05 * bp, 0, -0.35 * bp);
      this.rightArm.rotation.set(-0.88 * bp, -0.32 * bp, -0.26 * bp);
      this.rightForearm.rotation.set(-1.05 * bp, 0, 0.35 * bp);
    } else if (this.attackTimer > 0) {
      const rawP = 1 - this.attackTimer / this.attackDuration;
      // 22% Wind-Up Anticipation -> Explosive Snap Cleave -> Elastic Follow-Through Bounce!
      const antic = rawP < 0.22 ? -easeInOutCubic(rawP / 0.22) * 0.35 : 0;
      const swingP = rawP < 0.22 ? 0 : easeOutBack(Math.min(1, (rawP - 0.22) / 0.78));
      const snap = rawP < 0.22 ? 0 : easeOutExpo(Math.min(1, (rawP - 0.22) / 0.55));

      if (this.comboStep === 0) {
        this.torso.rotation.y = -0.8 + antic * 0.9 + swingP * 1.72;
        this.torso.rotation.x = 0.2 + snap * 0.1;
        this.rightArm.rotation.set(-1.35 + snap * 0.55, -0.9 + antic + swingP * 2.0, -0.65 + swingP * 1.15);
        this.rightForearm.rotation.set(-0.35, 0, 0);
        this.leftArm.rotation.set(0.35, 0, 0.55);
        this.leftForearm.rotation.set(-0.7, 0, 0);
      } else if (this.comboStep === 1) {
        this.torso.rotation.y = 0.85 - antic * 0.9 - swingP * 1.8;
        this.torso.rotation.x = 0.18 + snap * 0.08;
        this.rightArm.rotation.set(-0.65 - swingP * 1.15, 1.1 - swingP * 2.15, 0.5 - swingP * 1.25);
        this.rightForearm.rotation.set(-0.25, 0, 0);
        this.leftArm.rotation.set(-0.4, 0, 0.45);
        this.leftForearm.rotation.set(-0.5, 0, 0);
      } else {
        this.torso.rotation.y = antic * 1.1 + easeInOutCubic(rawP) * Math.PI * 2;
        this.torso.rotation.x = 0.28;
        this.rightArm.rotation.set(-1.55, 0.3, -1.2);
        this.rightForearm.rotation.set(-0.1, 0, 0);
        this.leftArm.rotation.set(-0.9, 0, 1.1);
        this.leftForearm.rotation.set(-0.3, 0, 0);
      }
    } else if (this.dashTimer > 0) {
      this.torso.rotation.x = 0.46;
      this.rightArm.rotation.set(0.85, 0, -0.38);
      this.rightForearm.rotation.set(-0.25, 0, 0);
      this.leftArm.rotation.set(-0.55, 0, 0.35);
      this.leftForearm.rotation.set(-0.6, 0, 0);
    } else if (this.surgeActive && this.levitatedBodies.length > 0) {
      this.leftArm.rotation.set(-1.35 + Math.sin(t * 6) * 0.1, 0.25, 0.45);
      this.leftForearm.rotation.set(-0.35, 0, 0);
      this.rightArm.rotation.set(0.25 + Math.sin(t * 3) * 0.08, 0, -0.22);
      this.rightForearm.rotation.set(-0.45, 0, 0);
    } else {
      const s = Math.sin(this.walkCycle) * speedRatio;
      this.leftArm.rotation.set(-s * 0.65 - 0.12, 0, 0.18 + Math.sin(t * 2.4) * 0.03);
      this.leftForearm.rotation.set(-0.45 - Math.max(0, s) * 0.35, 0, 0);
      this.rightArm.rotation.set(s * 0.45 + 0.18, -0.15, -0.22);
      this.rightForearm.rotation.set(-0.52, 0, 0);
    }
  }

  _updateAstralVisuals(dt, haloOnly = false) {
    const targetAlpha = this.surgeActive || this.victoryPose ? 0.9 : haloOnly ? 0.28 : this.emoteTimer > 0 ? 0.22 : 0;
    this.astralAlpha += (targetAlpha - this.astralAlpha) * Math.min(1, dt * 6.5);

    const visible = this.astralAlpha > 0.02;
    this.astralGroup.visible = visible;
    this.heroLight.intensity = 1.4 + this.astralAlpha * 3.8;
    if (!visible) return;

    const headAlpha = haloOnly || (!this.surgeActive && !this.victoryPose) ? 0 : this.astralAlpha;
    this.astralMat.opacity = headAlpha * 0.85;
    this.astralEyeMat.opacity = headAlpha;
    this.haloMat.opacity = this.astralAlpha * 0.78;
    this.haloMesh.rotation.z += dt * 1.4;

    const t = this.breathClock;
    this.astralHeads.forEach((h, i) => {
      h.visible = headAlpha > 0.02;
      if (!h.visible) return;
      const d = h.userData;
      h.position.set(
        d.targetX * headAlpha,
        d.targetY * headAlpha + Math.sin(t * 3.8 + i * 0.7) * 0.035,
        d.targetZ * headAlpha
      );
      h.rotation.y = d.rotY * headAlpha;
    });
  }

  _updateSwordTrail(active) {
    // Fast-path skip when idle (avoids expensive updateMatrixWorld traversal every frame!)
    if (!active && this.trailMat.opacity <= 0.01) {
      if (this.trailHistory.length) this.trailHistory.length = 0;
      return;
    }
    this.root.updateMatrixWorld(true);
    this.bladeBaseMarker.getWorldPosition(_rBaseW);
    this.bladeTipMarker.getWorldPosition(_rTipW);

    if (active) {
      this.trailHistory.unshift({ base: _rBaseW.clone(), tip: _rTipW.clone() });
      if (this.trailHistory.length > this.trailSegments) this.trailHistory.pop();
      this.trailMat.opacity = Math.min(0.86, this.trailMat.opacity + 0.18);
      this.trailMat.color.setHex(this.comboStep === 2 || this.surgeActive ? 0xff7020 : 0xffcb52);
    } else {
      this.trailMat.opacity = Math.max(0, this.trailMat.opacity - 0.12);
      if (this.trailMat.opacity <= 0.01) this.trailHistory.length = 0;
    }

    if (this.trailHistory.length < 2) return;
    const attr = this.trailGeo.attributes.position;
    for (let i = 0; i < this.trailSegments; i++) {
      const sample = this.trailHistory[Math.min(i, this.trailHistory.length - 1)];
      attr.setXYZ(i * 2, sample.base.x, sample.base.y, sample.base.z);
      attr.setXYZ(i * 2 + 1, sample.tip.x, sample.tip.y, sample.tip.z);
    }
    attr.needsUpdate = true;
  }
}
