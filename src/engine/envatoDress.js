import * as THREE from 'three';
import { loadGltf } from './modelLoader.js';

const PACK = '/assets/envato-web-pack/3d';
const J1 = `${PACK}/jungle-plant-set-1-cube-world/models/`;
const J2 = `${PACK}/jungle-plant-set-2-cube-world/models/`;

// Instanced jungle, huts, rocks, beach palms and a Borobudur shrine.
// The white Ruwanwelisaya dome stays: this stupa is a different building at Dambulla.
// The Viking mesh is unanimated and its UVs over-tile, so Ravana keeps his own rig.
export function dressEnvatoWorld(world, scene) {
  const start = () => {
    dress(world, scene)
      .then(() => {
        world.envatoReady = true;
      })
      .catch((error) => {
        window.__envatoState = String(error && error.message ? error.message : error);
        console.warn('Envato dressing skipped', error);
        world.envatoReady = true;
      });
  };
  setTimeout(start, 600);
}

function boxProjectUv(geo) {
  const pos = geo.attributes.position;
  const nrm = geo.attributes.normal;
  const uv = new Float32Array(pos.count * 2);
  geo.computeBoundingBox();
  const size = new THREE.Vector3();
  geo.boundingBox.getSize(size);
  size.max(new THREE.Vector3(0.001, 0.001, 0.001));
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const ax = Math.abs(nrm ? nrm.getX(i) : 0);
    const ay = Math.abs(nrm ? nrm.getY(i) : 1);
    const az = Math.abs(nrm ? nrm.getZ(i) : 0);
    let u;
    let v;
    if (ay >= ax && ay >= az) {
      u = x / size.x;
      v = z / size.z;
    } else if (ax >= az) {
      u = z / size.z;
      v = y / size.y;
    } else {
      u = x / size.x;
      v = y / size.y;
    }
    uv[i * 2] = u;
    uv[i * 2 + 1] = v;
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
}

function tunePlant(src) {
  const mat = src.clone();
  mat.metalness = 0.02;
  mat.roughness = 0.84;
  mat.color.set(0xffffff);
  mat.side = THREE.DoubleSide;
  mat.alphaTest = 0.32;
  mat.transparent = false;
  if (mat.map) {
    mat.map.colorSpace = THREE.SRGBColorSpace;
    mat.map.anisotropy = 4;
    mat.map.needsUpdate = true;
  }
  return mat;
}

function prepareGeometry(mesh) {
  const geo = mesh.geometry.clone();
  geo.applyMatrix4(mesh.matrixWorld);
  if (!geo.attributes.uv) boxProjectUv(geo);
  geo.computeBoundingBox();
  const box = geo.boundingBox;
  geo.translate(-(box.min.x + box.max.x) * 0.5, -box.min.y, -(box.min.z + box.max.z) * 0.5);
  geo.computeBoundingBox();
  return geo;
}

function instanceSpecies(root, spots, targetHeight) {
  root.updateMatrixWorld(true);
  const group = new THREE.Group();
  const meshes = [];
  root.traverse((obj) => {
    if (obj.isMesh) meshes.push(obj);
  });
  if (!meshes.length || !spots.length) return group;
  const parts = meshes.map((mesh) => ({
    geo: prepareGeometry(mesh),
    mat: tunePlant(mesh.material)
  }));
  const height = Math.max(...parts.map((part) => part.geo.boundingBox.max.y), 0.001);
  const dummy = new THREE.Object3D();
  for (const part of parts) {
    const inst = new THREE.InstancedMesh(part.geo, part.mat, spots.length);
    inst.castShadow = false;
    inst.receiveShadow = true;
    inst.frustumCulled = false;
    spots.forEach((spot, index) => {
      dummy.position.set(spot.x, spot.y, spot.z);
      dummy.rotation.set(0, spot.yaw || 0, 0);
      dummy.scale.setScalar((targetHeight / height) * (spot.scale || 1));
      dummy.updateMatrix();
      inst.setMatrixAt(index, dummy.matrix);
    });
    inst.instanceMatrix.needsUpdate = true;
    group.add(inst);
  }
  return group;
}

function take(list, count, offset, stride) {
  const out = [];
  for (let i = offset; i < list.length && out.length < count; i += stride) out.push(list[i]);
  return out;
}

function mapTex(url, color) {
  const tex = new THREE.TextureLoader().load(url);
  tex.flipY = false;
  tex.colorSpace = color ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function assignMaps(root, maps) {
  root.traverse((obj) => {
    if (!obj.isMesh) return;
    if (!obj.geometry.attributes.uv) boxProjectUv(obj.geometry);
    const mat = obj.material.clone();
    if (maps.map) mat.map = maps.map;
    if (maps.normalMap) {
      mat.normalMap = maps.normalMap;
      mat.normalScale = new THREE.Vector2(1, 1);
    }
    if (maps.roughnessMap) {
      mat.roughnessMap = maps.roughnessMap;
      mat.roughness = 1;
    }
    if (maps.aoMap) {
      mat.aoMap = maps.aoMap;
      if (!obj.geometry.attributes.uv2 && obj.geometry.attributes.uv) {
        obj.geometry.setAttribute('uv2', obj.geometry.attributes.uv);
      }
    }
    if (maps.metalnessMap) {
      mat.metalnessMap = maps.metalnessMap;
      mat.metalness = 1;
    } else {
      mat.metalness = 0.02;
    }
    if (maps.alphaMap) {
      mat.alphaMap = maps.alphaMap;
      mat.transparent = true;
      mat.alphaTest = 0.35;
    }
    if (maps.alphaTest) {
      mat.transparent = true;
      mat.alphaTest = maps.alphaTest;
    }
    if (maps.color != null) mat.color.set(maps.color);
    mat.side = THREE.DoubleSide;
    mat.needsUpdate = true;
    obj.material = mat;
    obj.castShadow = true;
    obj.receiveShadow = true;
  });
}

function seatOnGround(root, world, x, z, yaw, height) {
  root.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(root);
  const h = Math.max(0.2, box.max.y - box.min.y);
  const s = height / h;
  root.scale.setScalar(s);
  root.rotation.y = yaw;
  root.position.set(x, world.getTerrainHeight(x, z) - box.min.y * s, z);
}

async function dress(world, scene) {
  const mobile = !!world.mobile;
  const spots = world.treeSpots || [];
  const near = [];
  const far = [];
  for (const spot of spots) {
    const dist = Math.hypot(spot.x, spot.z + 22);
    if (dist < (mobile ? 74 : 108)) near.push(spot);
    else far.push(spot);
  }

  const species = [
    [`${J1}palm_tree_big_LOD_group.glb`, take(near, mobile ? 12 : 26, 0, 2), mobile ? 7.2 : 8.6],
    [`${J1}banana_tree_small_LOD_group.glb`, take(near, mobile ? 8 : 16, 1, 3), mobile ? 5.4 : 6.4],
    [`${J1}fern_tree_small_LOD_group.glb`, take(near, mobile ? 8 : 14, 0, 3), mobile ? 4.2 : 5.2],
    [`${J1}palm_tree_small_LOD_group.glb`, take(far, mobile ? 14 : 28, 0, 2), mobile ? 5.6 : 6.8],
    [`${J1}bush_square_big_plain_LOD_group.glb`, take(far, mobile ? 12 : 22, 1, 2), mobile ? 2.1 : 2.6],
    [`${J2}heliconia_small_LOD_group.glb`, scatter(world, mobile ? 16 : 36, 1), 1.5],
    [`${J2}tall_grass_green_LOD_group.glb`, scatter(world, mobile ? 22 : 48, 2), 1.15]
  ];

  const forest = new THREE.Group();
  forest.name = 'envato-forest';
  for (const [url, list, height] of species) {
    if (!list.length) continue;
    try {
      const name = url.split('/').pop();
      window.__envatoState = 'fetch ' + name;
      const gltf = await loadGltf(url);
      forest.add(instanceSpecies(gltf.scene, list, height));
      window.__envatoState = 'built ' + name;
    } catch (error) {
      window.__envatoState = 'skip ' + (error && error.message ? error.message : error);
      console.warn('plant skipped', url, error);
    }
  }
  scene.add(forest);
  if (forest.children.length && world.forestTrunk) {
    world.forestTrunk.visible = false;
    world.forestCanopy.visible = false;
    if (world.grass) world.grass.visible = false;
    if (world.ferns) world.ferns.visible = false;
  }

  await placeProps(world, scene, mobile);
}

function scatter(world, count, salt) {
  const out = [];
  for (let i = 0; i < count * 3 && out.length < count; i++) {
    const a = (i + salt * 17) * 2.399;
    const dist = 30 + ((i * 37) % 140);
    const x = Math.cos(a) * dist;
    const z = -16 + Math.sin(a) * dist;
    if (Math.hypot(x, z + 10) > 176) continue;
    if (z > 138 && Math.abs(x) < 70) continue;
    if (Math.hypot(x, z + 56) < 28) continue;
    out.push({ x, y: world.getTerrainHeight(x, z), z, yaw: a, scale: 0.85 + (i % 5) * 0.08 });
  }
  return out;
}

async function placeProps(world, scene, mobile) {
  const huts = [
    [62, 0, 0.8],
    [108, -6, -0.4],
    [-22, 136, 0.35],
    [28, 140, -0.7],
    [18, -146, 1.05],
    [-42, 22, 2.1]
  ].slice(0, mobile ? 4 : 6);
  try {
    const hut = await loadGltf(`${PACK}/ethnic-round-hut-with-thatched-roof/cottage.glb`);
    const maps = {
      map: mapTex(`${PACK}/ethnic-round-hut-with-thatched-roof/cottage_unwrap.jpg`, true),
      alphaMap: mapTex(`${PACK}/ethnic-round-hut-with-thatched-roof/cottage_opacity.jpg`, false),
      color: 0xd7c4a4
    };
    for (const [x, z, yaw] of huts) {
      const root = hut.scene.clone(true);
      assignMaps(root, maps);
      seatOnGround(root, world, x, z, yaw, 4.6);
      scene.add(root);
      world.physics.addStaticCylinder(x, z, world.getTerrainHeight(x, z), world.getTerrainHeight(x, z) + 3.2, 2.4, 'hut');
    }
  } catch (error) {
    console.warn('hut skipped', error);
  }

  const rocks = [
    [`${PACK}/layered-rock-formation/Rock_04.glb`, 'Rock_04', 36, -30, 0.4, mobile ? 8 : 11],
    [`${PACK}/layered-rock-formation-2/Rock_03.glb`, 'Rock_03', -34, -22, 1.2, mobile ? 7 : 10],
    [`${PACK}/layered-rock-formation/Rock_04.glb`, 'Rock_04', 28, 158, 0.6, 7],
    [`${PACK}/layered-rock-formation-2/Rock_03.glb`, 'Rock_03', 152, -50, 0.8, mobile ? 10 : 14],
    [`${PACK}/layered-rock-formation/Rock_04.glb`, 'Rock_04', 48, 34, 1.4, 6]
  ].slice(0, mobile ? 3 : 5);
  for (const [url, name, x, z, yaw, height] of rocks) {
    try {
      const gltf = await loadGltf(url);
      const folder = url.slice(0, url.lastIndexOf('/'));
      const maps = {
        map: mapTex(`${folder}/${name}_BaseColor.jpg`, true),
        roughnessMap: mapTex(`${folder}/${name}_Roughness.jpg`, false),
        aoMap: mapTex(`${folder}/${name}_AO.jpg`, false)
      };
      if (!mobile) maps.normalMap = mapTex(`${folder}/${name}_Normal.jpg`, false);
      const root = gltf.scene;
      assignMaps(root, maps);
      seatOnGround(root, world, x, z, yaw, height);
      scene.add(root);
      world.physics.addStaticCylinder(x, z, world.getTerrainHeight(x, z) - 1, world.getTerrainHeight(x, z) + height * 0.6, height * 0.42, 'rock');
    } catch (error) {
      console.warn('rock skipped', error);
    }
  }

  try {
    const stupa = await loadGltf(`${PACK}/3d-borobudur-stupa-model/15_a.glb`);
    const root = stupa.scene;
    assignMaps(root, {
      map: mapTex(`${PACK}/3d-borobudur-stupa-model/15_a.png`, true),
      alphaTest: 0.15
    });
    seatOnGround(root, world, 16, -164, 0.4, 9);
    scene.add(root);
  } catch (error) {
    console.warn('stupa skipped', error);
  }

  try {
    const palm = await loadGltf(`${PACK}/stylized-palm-tree-tropical-foliage/cartoon_palm_tree_v2.glb`);
    const leaf = mapTex(`${PACK}/stylized-palm-tree-tropical-foliage/cartoon_palm_tree_texture.png`, true);
    const spots = mobile
      ? [[-16, 174], [8, 176], [30, 172]]
      : [[-28, 176], [-10, 178], [8, 176], [26, 174], [44, 172]];
    for (const [x, z] of spots) {
      const root = palm.scene.clone(true);
      assignMaps(root, { map: leaf, alphaTest: 0.25 });
      seatOnGround(root, world, x, z, x * 0.05, 7.5);
      scene.add(root);
    }
  } catch (error) {
    console.warn('palm skipped', error);
  }
}
