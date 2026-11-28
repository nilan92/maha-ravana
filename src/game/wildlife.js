import * as THREE from 'three';
import { loadOptionalModel } from '../engine/modelLoader.js';

// Friendly, Interactive Sri Lankan Wildlife across Heladiva (Elephants + Calves, Spotted Deer, Monkeys, Turtles, Herons & Samanala Butterflies!)
export class HeladivaWildlife {
  constructor(scene, mats, getTerrainHeight = null) {
    this.scene = scene;
    this.mats = mats;
    this.getTerrainHeight = getTerrainHeight || (() => -16);
    this.animals = []; // Interactive friendly creatures { type, si, en, group, pos, reactTimer, update }
    this.butterflies = [];
    this.sparkles = [];
    this.customMixers = [];
    this.time = 0;

    this._spawnElephants();
    this._spawnSpottedDeer();
    this._spawnMonkeys();
    this._spawnSeaTurtles();
    this._spawnHerons();
    this._spawnButterflies();
    this._tryLoadCustomWildlifeModels();
  }

  _tryLoadCustomWildlifeModels() {
    const swapSlot = (animalType, slotKey, targetHeight) => {
      const matching = this.animals.filter((animal) => animal.type === animalType);
      matching.forEach((animal) => {
        loadOptionalModel(slotKey, { targetHeight }).then((loaded) => {
          if (!loaded) return;
          animal.group.children.forEach((child) => {
            child.visible = false;
          });
          animal.group.add(loaded.group);
          if (loaded.mixer) this.customMixers.push(loaded.mixer);
        });
      });
    };
    swapSlot('elephant', 'elephant', 3.4);
    swapSlot('deer', 'deer', 1.45);
  }

  _spawnElephants() {
    const spots = [
      [-40, -16, 26, 0.7, 1.0],
      [-34, -16, 30, 1.1, 0.56], // Adorable baby calf walking near mother!
      [44, -16, 18, -0.8, 1.05],
      [-64, -16, -24, 0.4, 1.0],
      [36, -16, 86, -1.2, 0.95],
      [28, -16, 89, -0.9, 0.54], // Second baby calf!
      [-86, -16, -34, 0.8, 1.0] // Near Ravana Falls lagoon!
    ];
    const hideMat = new THREE.MeshStandardMaterial({
      map: this.mats.rockMap,
      color: 0x6b6662,
      roughness: 0.9,
      metalness: 0.03
    });
    const ivory = new THREE.MeshStandardMaterial({ color: 0xf7eed8, roughness: 0.35 });

    spots.forEach(([x, y, z, yaw, sc]) => {
      const groundY = this.getTerrainHeight(x, z);
      const g = new THREE.Group();
      g.position.set(x, groundY, z);
      g.rotation.y = yaw;
      g.scale.setScalar(sc);

      const body = new THREE.Mesh(new THREE.SphereGeometry(1.68, 14, 12), hideMat);
      body.scale.set(0.96, 1.02, 1.44);
      body.position.set(0, 2.35, 0);
      body.castShadow = true;
      g.add(body);

      const legs = [];
      for (const [lx, lz] of [[-0.85, 1.1], [0.85, 1.1], [-0.85, -1.1], [0.85, -1.1]]) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.37, 0.31, 2.05, 8), hideMat);
        leg.position.set(lx, 1.02, lz);
        leg.castShadow = true;
        g.add(leg);
        legs.push(leg);
      }

      const headGroup = new THREE.Group();
      headGroup.position.set(0, 2.75, 2.05);
      g.add(headGroup);

      const head = new THREE.Mesh(new THREE.SphereGeometry(1.02, 12, 10), hideMat);
      headGroup.add(head);

      const earL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.38, 1.18), hideMat);
      earL.position.set(-1.02, 0.02, -0.15);
      headGroup.add(earL);
      const earR = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.38, 1.18), hideMat);
      earR.position.set(1.02, 0.02, -0.15);
      headGroup.add(earR);

      const trunkPivot = new THREE.Group();
      trunkPivot.position.set(0, -0.15, 0.88);
      headGroup.add(trunkPivot);

      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.13, 2.15, 8), hideMat);
      trunk.position.set(0, -0.95, 0.25);
      trunk.rotation.x = 0.22;
      trunkPivot.add(trunk);

      if (sc > 0.7) {
        for (const s of [-0.42, 0.42]) {
          const tusk = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.98, 6), ivory);
          tusk.position.set(s, -0.58, 0.92);
          tusk.rotation.x = Math.PI * 0.36;
          headGroup.add(tusk);
        }
      }

      this.scene.add(g);
      this.animals.push({
        type: 'elephant',
        si: sc < 0.7 ? 'අලි පැටවා' : 'හෙළ ඇතා',
        en: sc < 0.7 ? 'Baby Elephant' : 'Sri Lankan Elephant',
        group: g,
        pos: g.position,
        homePos: new THREE.Vector3(x, y, z),
        radius: 3.4 * sc,
        reactTimer: 0,
        phase: Math.random() * 6,
        update: (dt, t, a) => {
          const f = Math.sin(t * 2.0 + a.phase);
          earL.rotation.y = 0.25 + f * 0.24;
          earR.rotation.y = -0.25 - f * 0.24;
          if (a.reactTimer > 0) {
            // Royal Trunk-Up Salute!
            const lift = Math.sin(Math.min(1, a.reactTimer / 2.2) * Math.PI);
            trunkPivot.rotation.x = -lift * 1.65;
            headGroup.rotation.x = -lift * 0.22;
          } else {
            trunkPivot.rotation.x = Math.sin(t * 1.2 + a.phase) * 0.16;
            headGroup.rotation.x = 0;
            // Gentle slow wandering stroll near home, tracking sculpted terrain height cleanly!
            const walkAng = t * 0.16 + a.phase;
            const nx = a.homePos.x + Math.cos(walkAng) * 4.5;
            const nz = a.homePos.z + Math.sin(walkAng) * 4.5;
            const dx = nx - a.pos.x;
            const dz = nz - a.pos.z;
            a.pos.x += dx * dt * 0.4;
            a.pos.z += dz * dt * 0.4;
            a.pos.y = this.getTerrainHeight(a.pos.x, a.pos.z);
            g.rotation.y = Math.atan2(dx, dz);
            legs.forEach((lg, idx) => {
              lg.rotation.x = Math.sin(t * 2.6 + idx * Math.PI) * 0.14;
            });
          }
        }
      });
    });
  }

  _spawnSpottedDeer() {
    // Graceful Sri Lankan Spotted Axis Deer (Thith Muwa) near Water Gardens, Valley & Anuradhapura!
    const deerMat = new THREE.MeshStandardMaterial({ color: 0xb6723e, roughness: 0.78 });
    const bellyMat = new THREE.MeshStandardMaterial({ color: 0xf0e4d2, roughness: 0.8 });
    const antlerMat = new THREE.MeshStandardMaterial({ color: 0x4e3928, roughness: 0.85 });

    const coords = [
      [-3.9, 0, 15.6, 0.7, true], // Friendly deer cleanly on dry Sigiriya Water Gardens stones (zero pond overlap!)
      [-24, -16, 46, -0.5, false],
      [-20, -16, 50, 0.4, true],
      [-76, -16, -118, 1.2, true],
      [-72, -16, -114, 0.2, false],
      [62, -16, 32, -0.8, true]
    ];

    coords.forEach(([x, y, z, yaw, hasAntlers]) => {
      const groundY = y < -10 ? this.getTerrainHeight(x, z) : y;
      const g = new THREE.Group();
      g.position.set(x, groundY, z);
      g.rotation.y = yaw;

      const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 0.78, 6, 10).rotateX(Math.PI / 2), deerMat);
      body.position.y = 0.92;
      body.castShadow = true;
      g.add(body);

      // White spots on back
      for (let s = 0; s < 6; s++) {
        const spot = new THREE.Mesh(new THREE.SphereGeometry(0.045, 5, 5), bellyMat);
        spot.position.set((s % 2 === 0 ? 1 : -1) * 0.28, 1.02 + (s % 3) * 0.04, -0.25 + s * 0.1);
        g.add(spot);
      }

      for (const [lx, lz] of [[-0.18, 0.34], [0.18, 0.34], [-0.18, -0.34], [0.18, -0.34]]) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.04, 0.88, 6), deerMat);
        leg.position.set(lx, 0.44, lz);
        g.add(leg);
      }

      const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.16, 0.56, 7), deerMat);
      neck.position.set(0, 1.25, 0.46);
      neck.rotation.x = 0.28;
      g.add(neck);

      const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), deerMat);
      head.scale.set(0.85, 0.85, 1.35);
      head.position.set(0, 1.54, 0.62);
      g.add(head);

      if (hasAntlers) {
        for (const s of [-1, 1]) {
          const ant = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.45, 5), antlerMat);
          ant.position.set(s * 0.12, 1.84, 0.56);
          ant.rotation.z = s * -0.35;
          g.add(ant);
        }
      }

      this.scene.add(g);
      this.animals.push({
        type: 'deer',
        si: 'තිත් මුවා',
        en: 'Spotted Deer',
        group: g,
        pos: g.position,
        homePos: new THREE.Vector3(x, groundY, z),
        radius: 1.8,
        reactTimer: 0,
        phase: Math.random() * 6,
        update: (dt, t, a) => {
          if (a.reactTimer > 0) {
            // Joyful playful deer hops!
            g.position.y = a.homePos.y + Math.abs(Math.sin(t * 9)) * 0.65;
          } else {
            g.position.y = a.homePos.y;
            neck.rotation.x = 0.28 + Math.sin(t * 1.4 + a.phase) * 0.25;
          }
        }
      });
    });
  }

  _spawnMonkeys() {
    // Playful Sri Lankan Toque Macaques (Rilawa) at Sigiriya, Pidurangala & Dambulla!
    const furMat = new THREE.MeshStandardMaterial({ color: 0x9c6e44, roughness: 0.85 });
    const faceMat = new THREE.MeshStandardMaterial({ color: 0xd9a888, roughness: 0.7 });

    const spots = [
      [5.5, 0.28, 10.2], // Perched cleanly on top of the Lotus Pond brick curb!
      [-5.6, 12.0, -45.0], // Sigiriya Summit Palace!
      [90, 16.0, -120], // Pidurangala!
      [6, -14.6, -155] // Dambulla!
    ];

    spots.forEach(([x, y, z]) => {
      const g = new THREE.Group();
      g.position.set(x, y, z);

      const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.18, 0.34, 6, 8), furMat);
      torso.position.y = 0.45;
      torso.castShadow = true;
      g.add(torso);

      const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), furMat);
      head.position.set(0, 0.82, 0.04);
      g.add(head);

      const muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8), faceMat);
      muzzle.position.set(0, 0.78, 0.16);
      g.add(muzzle);

      // Iconic curved monkey tail!
      const tail = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.035, 5, 12, Math.PI * 1.3), furMat);
      tail.position.set(0, 0.42, -0.26);
      tail.rotation.y = Math.PI / 2;
      g.add(tail);

      this.scene.add(g);
      this.animals.push({
        type: 'monkey',
        si: 'හෙළ රිළවා',
        en: 'Toque Macaque',
        group: g,
        pos: g.position,
        homePos: new THREE.Vector3(x, y, z),
        radius: 1.5,
        reactTimer: 0,
        phase: Math.random() * 6,
        update: (dt, t, a) => {
          if (a.reactTimer > 0) {
            // Joyful spinning flip!
            const jump = Math.abs(Math.sin(t * 10));
            g.position.y = a.homePos.y + jump * 0.95;
            g.rotation.y += dt * 9;
          } else {
            g.position.y = a.homePos.y + Math.abs(Math.sin(t * 3 + a.phase)) * 0.14;
            tail.rotation.z = Math.sin(t * 4 + a.phase) * 0.25;
          }
        }
      });
    });
  }

  _spawnSeaTurtles() {
    // Friendly Green Sea Turtles (Kasbawa) basking at Galle Fort Beach & Ravana Lagoon!
    const shellMat = new THREE.MeshStandardMaterial({ color: 0x3b633c, roughness: 0.55, metalness: 0.15 });
    const flipperMat = new THREE.MeshStandardMaterial({ color: 0x628252, roughness: 0.72 });

    // Clean sunlit beach & lagoon spots with zero Oruwa boat or cabana overlap!
    const spots = [
      [8.5, -15.5, 177.8, -0.35],
      [-6.5, -15.5, 178.0, 0.55],
      [-98, -15.75, -46, 0.2]
    ];

    spots.forEach(([x, y, z, yaw]) => {
      const g = new THREE.Group();
      g.position.set(x, y, z);
      g.rotation.y = yaw;

      const shell = new THREE.Mesh(new THREE.SphereGeometry(0.62, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), shellMat);
      shell.scale.set(0.88, 0.62, 1.18);
      shell.position.y = 0.08;
      g.add(shell);

      const head = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 8), flipperMat);
      head.position.set(0, 0.22, 0.78);
      g.add(head);

      const flippers = [];
      for (const s of [-1, 1]) {
        const fl = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.08, 0.24), flipperMat);
        fl.position.set(s * 0.62, 0.16, 0.25);
        g.add(fl);
        flippers.push(fl);
      }

      this.scene.add(g);
      this.animals.push({
        type: 'turtle',
        si: 'කැස්බෑවා',
        en: 'Sri Lankan Sea Turtle',
        group: g,
        pos: g.position,
        homePos: new THREE.Vector3(x, y, z),
        radius: 1.8,
        reactTimer: 0,
        phase: Math.random() * 6,
        update: (dt, t, a) => {
          const sp = a.reactTimer > 0 ? 9 : 2.5;
          flippers[0].rotation.z = Math.sin(t * sp + a.phase) * 0.35;
          flippers[1].rotation.z = -Math.sin(t * sp + a.phase) * 0.35;
        }
      });
    });
  }

  _spawnHerons() {
    // Graceful White Water Egrets (Koka) wading beside Kandy Lake & Sigiriya Lotus Ponds!
    const white = new THREE.MeshStandardMaterial({ color: 0xfaf7f0, roughness: 0.65 });
    const beakMat = new THREE.MeshStandardMaterial({ color: 0xe6a228, roughness: 0.4 });
    const spots = [
      [-11.4, 0.16, 1.5, 1.2],
      [11.4, 0.16, 7.8, -1.0],
      [78, -15.8, 30, 0.5],
      [96, -15.8, 36, -0.7]
    ];
    spots.forEach(([x, y, z, yaw]) => {
      const g = new THREE.Group();
      g.position.set(x, y, z);
      g.rotation.y = yaw;
      for (const s of [-0.06, 0.06]) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.58, 5), beakMat);
        leg.position.set(s, 0.29, 0);
        g.add(leg);
      }
      const body = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), white);
      body.scale.set(0.8, 0.9, 1.45);
      body.position.y = 0.66;
      g.add(body);
      const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.055, 0.48, 6), white);
      neck.position.set(0, 0.96, 0.18);
      neck.rotation.x = 0.2;
      g.add(neck);
      const beak = new THREE.Mesh(new THREE.ConeGeometry(0.025, 0.22, 5).rotateX(Math.PI / 2), beakMat);
      beak.position.set(0, 1.18, 0.35);
      g.add(beak);
      this.scene.add(g);
    });
  }

  _spawnButterflies() {
    // Swirling Golden & Sapphire Samanala Butterflies near Water Gardens & Sri Pada Peak!
    const colors = [0xffd84d, 0x45d6ff, 0xff92c2, 0xffe885];
    const centers = [
      new THREE.Vector3(-6, 1.8, 9),
      new THREE.Vector3(6, 1.8, 7),
      new THREE.Vector3(0, 13.8, -44),
      new THREE.Vector3(-168, 44.5, 128) // Sri Pada (Samanala Kanda — Butterfly Mountain!)
    ];

    centers.forEach((center, ci) => {
      for (let i = 0; i < 6; i++) {
        const g = new THREE.Group();
        const mat = new THREE.MeshBasicMaterial({
          color: colors[(ci + i) % colors.length],
          side: THREE.DoubleSide
        });
        const lW = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.18), mat);
        lW.position.x = -0.12;
        const rW = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.18), mat);
        rW.position.x = 0.12;
        g.add(lW, rW);
        g.position.copy(center);
        this.scene.add(g);
        this.butterflies.push({
          group: g,
          lW,
          rW,
          center,
          angle: Math.random() * Math.PI * 2,
          radius: 1.5 + Math.random() * 4.5,
          speed: 0.7 + Math.random() * 0.8,
          phase: Math.random() * 6
        });
      }
    });
  }

  findNearestFriendly(playerPos, maxDist = 5.6) {
    let best = null;
    let bestD = maxDist;
    for (const a of this.animals) {
      const d = a.pos.distanceTo(playerPos);
      if (d < bestD + a.radius * 0.5) {
        bestD = d;
        best = a;
      }
    }
    return best;
  }

  greetAnimal(animal, ravana, audio, haptics) {
    if (!animal) return;
    animal.reactTimer = 2.4;
    // Turn animal warmly to face Maha Ravana
    const dx = ravana.pos.x - animal.pos.x;
    const dz = ravana.pos.z - animal.pos.z;
    animal.group.rotation.y = Math.atan2(dx, dz);

    // Friendly blessing heals Ravana & refills Shakti!
    ravana.hp = Math.min(ravana.maxHp, ravana.hp + 25);
    ravana.shakti = Math.min(100, ravana.shakti + 35);

    // Rising golden blessing sparkles
    for (let i = 0; i < 8; i++) {
      const sp = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: this.mats.glowMap,
          color: 0xffe488,
          transparent: true,
          opacity: 0.95,
          blending: THREE.AdditiveBlending
        })
      );
      sp.position.set(
        animal.pos.x + (Math.random() - 0.5) * 2.2,
        animal.pos.y + 1.0 + Math.random() * 1.4,
        animal.pos.z + (Math.random() - 0.5) * 2.2
      );
      sp.scale.setScalar(0.85);
      this.scene.add(sp);
      this.sparkles.push({ sp, life: 1.2 });
    }

    audio.playAnimalCall(animal.type);
    haptics.lore();
  }

  resolveCharacterCollisions(pos, playerRadius = 0.55) {
    for (let i = 0; i < this.animals.length; i++) {
      const a = this.animals[i];
      if (a.type !== 'elephant' && a.type !== 'deer') continue;
      if (Math.abs(a.pos.y - pos.y) > 2.6) continue;
      const bodyR = a.type === 'elephant' ? (a.radius || 2.5) * 0.52 : 0.65;
      const minDist = playerRadius + bodyR;
      const dx = pos.x - a.pos.x;
      const dz = pos.z - a.pos.z;
      const dSq = dx * dx + dz * dz;
      if (dSq < minDist * minDist && dSq > 1e-5) {
        const d = Math.sqrt(dSq);
        pos.x += (dx / d) * (minDist - d);
        pos.z += (dz / d) * (minDist - d);
      }
    }
  }

  update(dt, playerPos) {
    this.time += dt;
    for (let i = 0; i < this.customMixers.length; i++) this.customMixers[i].update(dt);

    for (let i = 0; i < this.animals.length; i++) {
      const a = this.animals[i];
      if (a.reactTimer > 0) a.reactTimer -= dt;
      // Distance-cull animal animation math beyond 95m so distant wildlife costs 0 CPU!
      const dx = a.pos.x - playerPos.x;
      const dz = a.pos.z - playerPos.z;
      if (dx * dx + dz * dz < 9025 || a.reactTimer > 0) {
        a.update(dt, this.time, a);
      }
    }

    // Butterflies flutter organically — distance-culled beyond 65m!
    for (let i = 0; i < this.butterflies.length; i++) {
      const b = this.butterflies[i];
      const distSq = b.center.distanceToSquared(playerPos);
      if (distSq > 4225) continue;
      b.angle += b.speed * dt;
      const nearHero = distSq < 81;
      const anchor = nearHero ? playerPos : b.center;
      const r = nearHero ? 1.4 + (b.phase % 1.4) : b.radius;
      const ty = (nearHero ? playerPos.y + 1.8 : b.center.y) + Math.sin(this.time * 2.6 + b.phase) * 0.7;
      b.group.position.x += (anchor.x + Math.cos(b.angle) * r - b.group.position.x) * Math.min(1, dt * 3);
      b.group.position.y += (ty - b.group.position.y) * Math.min(1, dt * 3);
      b.group.position.z += (anchor.z + Math.sin(b.angle) * r - b.group.position.z) * Math.min(1, dt * 3);
      b.group.rotation.y = -b.angle;
      const flap = Math.sin(this.time * 22 + b.phase) * 0.85;
      b.lW.rotation.y = flap;
      b.rW.rotation.y = -flap;
    }

    for (let i = this.sparkles.length - 1; i >= 0; i--) {
      const s = this.sparkles[i];
      s.life -= dt;
      s.sp.position.y += dt * 1.6;
      s.sp.material.opacity = Math.max(0, s.life);
      if (s.life <= 0) {
        this.scene.remove(s.sp);
        this.sparkles.splice(i, 1);
      }
    }
  }
}
