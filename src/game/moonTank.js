import * as THREE from 'three';
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';

// A still tank in front of Ruwanwelisaya. HD mirrors the scene. ECO uses a
// flipped dome under a tinted plane so phones skip the extra render.
export function buildMoonlitTank(scene, physics, mats, world, origin) {
  const waterY = -15.72;
  const center = new THREE.Vector3(origin.x, waterY, origin.z + 34);
  const group = new THREE.Group();
  group.name = 'moonlit-tank';
  group.visible = false;
  scene.add(group);

  let reflector = null;
  if (world.backend !== 'webgpu') {
    reflector = new Reflector(new THREE.PlaneGeometry(70, 48), {
      color: 0x9eb4c8,
      textureWidth: world.mobile ? 512 : 1024,
      textureHeight: world.mobile ? 512 : 1024,
      clipBias: 0.004
    });
    reflector.position.copy(center);
    reflector.rotation.x = -Math.PI / 2;
    reflector.visible = false;
    group.add(reflector);
  }

  const ripple = new THREE.Mesh(
    new THREE.PlaneGeometry(70, 48),
    new THREE.MeshStandardMaterial({
      color: 0x16324a,
      normalMap: mats.waterNormal,
      normalScale: new THREE.Vector2(0.18, 0.18),
      transparent: true,
      opacity: 0.22,
      roughness: 0.08,
      metalness: 0.15,
      depthWrite: false
    })
  );
  ripple.rotation.x = -Math.PI / 2;
  ripple.position.set(center.x, waterY + 0.04, center.z);
  group.add(ripple);

  const fake = new THREE.Group();
  fake.position.set(center.x, waterY, center.z);
  fake.scale.y = -1;
  const ghostMat = new THREE.MeshBasicMaterial({
    color: 0xd5e4f4,
    transparent: true,
    opacity: 0.62,
    depthWrite: false
  });
  const ghostGold = new THREE.MeshBasicMaterial({
    color: 0xf0d7a4,
    transparent: true,
    opacity: 0.45,
    depthWrite: false
  });
  const local = (x, y, z) => new THREE.Vector3(x - center.x, y - waterY, z - center.z);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(14.2, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.52), ghostMat);
  dome.position.copy(local(origin.x, -11.4, origin.z));
  fake.add(dome);
  const spire = new THREE.Mesh(new THREE.ConeGeometry(2.1, 10.5, 12), ghostGold);
  spire.position.copy(local(origin.x, 11.4, origin.z));
  fake.add(spire);
  const square = new THREE.Mesh(new THREE.BoxGeometry(5.2, 2.5, 5.2), ghostGold);
  square.position.copy(local(origin.x, 3.0, origin.z));
  fake.add(square);
  group.add(fake);

  const shine = new THREE.Mesh(
    new THREE.CircleGeometry(9, 24),
    new THREE.MeshBasicMaterial({
      color: 0xf7fbff,
      transparent: true,
      opacity: 0.45,
      depthWrite: false
    })
  );
  shine.rotation.x = -Math.PI / 2;
  shine.position.set(origin.x, waterY + 0.1, origin.z + 20);
  group.add(shine);

  const bankMat = new THREE.MeshStandardMaterial({
    color: 0xcbb892,
    roughness: 0.92
  });
  const loader = new THREE.TextureLoader();
  loader.load('/textures/grass_ground.jpg', (tex) => {
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(4, 2);
    bankMat.map = tex;
    bankMat.needsUpdate = true;
  });
  const nearBank = new THREE.Mesh(new THREE.BoxGeometry(56, 0.35, 6), bankMat);
  nearBank.position.set(center.x, waterY - 0.05, center.z + 16);
  group.add(nearBank);

  const reedCount = world.mobile ? 28 : 56;
  const reedGeo = new THREE.ConeGeometry(0.08, 1.6, 4);
  reedGeo.translate(0, 0.8, 0);
  const reeds = new THREE.InstancedMesh(
    reedGeo,
    new THREE.MeshStandardMaterial({ color: 0x1c2a22, roughness: 0.8 }),
    reedCount
  );
  const dummy = new THREE.Object3D();
  for (let i = 0; i < reedCount; i++) {
    dummy.position.set(
      center.x - 24 + (i % 12) * 4.2 + Math.random(),
      waterY,
      center.z + 12 + Math.floor(i / 12) * 1.2
    );
    dummy.rotation.z = (Math.random() - 0.5) * 0.3;
    dummy.scale.setScalar(0.7 + Math.random() * 0.8);
    dummy.updateMatrix();
    reeds.setMatrixAt(i, dummy.matrix);
  }
  group.add(reeds);

  const wood = new THREE.MeshStandardMaterial({ color: 0x100d0b, roughness: 0.9 });
  const branches = new THREE.Group();
  const limb = (px, py, pz, len, rot) => {
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.28, len, 5), wood);
    mesh.position.set(px, py, pz);
    mesh.rotation.set(rot[0], rot[1], rot[2]);
    branches.add(mesh);
  };
  limb(origin.x + 18, 7.5, origin.z + 34, 16, [0.5, 0.2, 1.05]);
  limb(origin.x + 10, 10, origin.z + 36, 11, [0.9, -0.3, 0.5]);
  limb(origin.x - 18, 8, origin.z + 33, 15, [0.35, 0.4, -1.1]);
  limb(origin.x - 8, 11, origin.z + 36, 9, [1.0, 0.1, -0.45]);
  group.add(branches);

  physics.addStaticBox(center.x, waterY - 0.4, center.z, 50, 0.6, 28, {
    isFloor: true,
    solidWall: false,
    tag: 'moon-tank'
  });

  const uplight = new THREE.PointLight(0xffe6c2, 0, 46, 1.4);
  uplight.position.set(origin.x, -12.2, origin.z);
  scene.add(uplight);

  world.moonTank = { group, reflector, fake, ripple, shine };
  world.stupaUplight = uplight;
}
