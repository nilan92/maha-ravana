import * as THREE from 'three';
import { loadOptionalModel } from '../engine/modelLoader.js';

const _dmFwd = new THREE.Vector3();
const _dmRider = new THREE.Vector3();
const _dmEuler = new THREE.Euler(0, 0, 0, 'YXZ');
const _dmTmp = new THREE.Vector3();

// PLAYABLE DANDU MONARA (දඬු මොනරය — Maha Ravana's Ancient Sri Lankan Mechanical Peacock Flying Craft)
export class DanduMonara {
  constructor(scene, mats, dockPos) {
    this.scene = scene;
    this.mats = mats;
    this.dockPos = dockPos.clone();

    this.group = new THREE.Group();
    this.group.position.copy(dockPos);
    scene.add(this.group);

    this.pos = this.group.position;
    this.vel = new THREE.Vector3();
    this.yaw = Math.PI; // Facing -Z (looking out over Sigiriya & sky)
    this.pitch = 0.1;
    this.roll = 0;
    this.throttle = 0.1; // 0..1 (starts calm & dreamy for majestic sightseeing!)
    this.speed = 6.5;

    this.flying = false;
    this.boostHeld = false;
    this.boostTimer = 0;
    this.boostCooldown = 0;
    this.fireCooldown = 0;
    this.wingPhase = 0;
    this.lastWingBeatCycle = 0;

    // Non-lethal Hull Integrity & Impact Physics (takes visual/audio damage on bumps, NEVER breaks, auto-repairs!)
    this.maxHull = 100;
    this.hull = 100;
    this.minHullFloor = 15; // Ancient Ravana teak & Rasadiya craftsmanship endures — never shatters!
    this.hitCooldown = 0;
    this.hitFlashTimer = 0;
    this.regenDelay = 0;
    this.knockVel = new THREE.Vector3();
    this.wobbleTimer = 0;

    // Active Surya Energy Bolts fired from the Peacock Crest!
    this.bolts = [];

    this.customMixer = null;
    this._buildPeacockCraft();
    this._tryLoadCustomGLB();
  }

  _tryLoadCustomGLB() {
    loadOptionalModel('dandu_monara', { targetHeight: 2.8 }).then((loaded) => {
      if (!loaded) return;
      // Hide procedural hull/wings while keeping Rasadiya glow & dock ring!
      this.group.children.forEach((c) => {
        if (c !== this.engineCore && c !== this.engineGlow && c !== this.dockRing) c.visible = false;
      });
      loaded.group.position.y = -0.7;
      this.group.add(loaded.group);
      this.customMixer = loaded.mixer;
    });
  }

  _buildPeacockCraft() {
    const { teakWood, goldArmor, peacockWing, glowMap } = this.mats;

    // 1. Sculpted Teak & Gold Boat-Hull Peacock Torso
    const hull = new THREE.Mesh(new THREE.CapsuleGeometry(0.95, 3.2, 8, 16), teakWood);
    hull.rotation.x = Math.PI / 2;
    hull.scale.set(1.18, 1.0, 0.68);
    hull.castShadow = true;
    this.group.add(hull);

    // Gilded deck railings & ornate Sri Lankan filigree trim around helm
    const deck = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.16, 2.7), goldArmor);
    deck.position.set(0, 0.45, -0.15);
    this.group.add(deck);

    for (const side of [-1, 1]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.35, 2.4), goldArmor);
      rail.position.set(side * 0.85, 0.68, -0.2);
      this.group.add(rail);
    }

    // 2. Arched Royal Peacock Neck, Sculpted Head, Crown Plume & Gilded Beak (+Z is forward local)
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.44, 1.8, 12), teakWood);
    neck.position.set(0, 1.15, 1.95);
    neck.rotation.x = 0.58;
    neck.castShadow = true;
    this.group.add(neck);

    const neckGold = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.06, 6, 14), goldArmor);
    neckGold.position.set(0, 1.28, 2.02);
    neckGold.rotation.x = Math.PI / 2 + 0.55;
    this.group.add(neckGold);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.34, 12, 12), goldArmor);
    head.position.set(0, 1.92, 2.52);
    head.scale.set(0.85, 0.9, 1.25);
    this.group.add(head);

    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.65, 6), goldArmor);
    beak.position.set(0, 1.84, 3.05);
    beak.rotation.x = Math.PI * 0.56;
    this.group.add(beak);

    // Iconic Peacock Crown Plumes (3 golden crest feathers)
    for (let i = -1; i <= 1; i++) {
      const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.025, 0.65, 5), goldArmor);
      stalk.position.set(i * 0.14, 2.38, 2.38);
      stalk.rotation.z = -i * 0.25;
      stalk.rotation.x = -0.35;
      this.group.add(stalk);

      const orb = new THREE.Mesh(
        new THREE.SphereGeometry(0.065, 8, 8),
        new THREE.MeshBasicMaterial({ color: 0x26e8c8 })
      );
      orb.position.set(i * 0.22, 2.68, 2.26);
      this.group.add(orb);
    }

    // 3. Articulated Sweeping Teak & Iridescent Peacock Wings (Left & Right)
    this.leftWing = this._createWing(-1, teakWood, goldArmor, peacockWing);
    this.rightWing = this._createWing(1, teakWood, goldArmor, peacockWing);
    this.group.add(this.leftWing);
    this.group.add(this.rightWing);

    // 4. Grand Fanned Iridescent Peacock Tail (Pil Kalamba)
    this.tailGroup = new THREE.Group();
    this.tailGroup.position.set(0, 0.35, -2.05);
    this.group.add(this.tailGroup);

    for (let i = -3; i <= 3; i++) {
      const feather = new THREE.Mesh(new THREE.PlaneGeometry(0.75, 2.9), peacockWing);
      feather.rotation.x = -Math.PI * 0.42;
      feather.rotation.z = i * 0.22;
      feather.position.set(Math.sin(i * 0.24) * 1.4, 0.25 + Math.cos(i * 0.24) * 0.2, -1.2);
      this.tailGroup.add(feather);
    }

    // 5. Glowing Rasadiya (Mercury-Vortex Engine Core) beneath the craft!
    const coreMat = new THREE.MeshBasicMaterial({ color: 0xffd56e });
    this.engineCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.45, 1), coreMat);
    this.engineCore.position.set(0, -0.45, -0.3);
    this.group.add(this.engineCore);

    this.engineGlow = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: glowMap,
        color: 0xffb838,
        transparent: true,
        opacity: 0.85,
        blending: THREE.AdditiveBlending
      })
    );
    this.engineGlow.position.set(0, -0.45, -0.5);
    this.engineGlow.scale.set(4.5, 4.5, 1);
    this.group.add(this.engineGlow);

    // Landing Dock Glow Ring (visible before boarding so it's 100% self-explanatory!)
    this.dockRing = new THREE.Mesh(
      new THREE.RingGeometry(3.2, 3.8, 36),
      new THREE.MeshBasicMaterial({
        color: 0xffd466,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.85,
        blending: THREE.AdditiveBlending
      })
    );
    this.dockRing.rotation.x = -Math.PI / 2;
    this.dockRing.position.set(0, -0.95, 0);
    this.group.add(this.dockRing);
  }

  _createWing(side, teakWood, goldArmor, peacockWing) {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.92, 0.35, 0.25);

    const spar = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.14, 4.6, 8), goldArmor);
    spar.rotation.z = side * -Math.PI * 0.5;
    spar.position.set(side * 2.25, 0, 0.25);
    pivot.add(spar);

    // Layered wing feather sails
    const wingShape = new THREE.Shape();
    wingShape.moveTo(0, 0.7);
    wingShape.quadraticCurveTo(2.4, 0.95, 4.7, 0.1);
    wingShape.quadraticCurveTo(3.5, -1.55, 1.8, -1.65);
    wingShape.quadraticCurveTo(0.8, -1.35, 0, -1.1);
    wingShape.closePath();

    const wingGeo = new THREE.ShapeGeometry(wingShape);
    wingGeo.rotateX(-Math.PI / 2);
    if (side === -1) wingGeo.scale(-1, 1, 1);

    const wingMesh = new THREE.Mesh(wingGeo, peacockWing);
    wingMesh.castShadow = true;
    pivot.add(wingMesh);

    // Subtle golden wingtip glow sprite
    const tipGlow = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: this.mats.glowMap,
        color: 0xffd268,
        transparent: true,
        opacity: 0.65,
        blending: THREE.AdditiveBlending
      })
    );
    tipGlow.position.set(side * 4.6, 0, 0.1);
    tipGlow.scale.set(1.8, 1.8, 1);
    pivot.add(tipGlow);

    return pivot;
  }

  getRiderWorldPos(out = _dmRider) {
    return out.set(0, 0.55, -0.15).applyQuaternion(this.group.quaternion).add(this.pos);
  }

  getForwardDir(out = _dmFwd) {
    return out.set(0, 0, 1).applyQuaternion(this.group.quaternion).normalize();
  }

  takeOff(audio, haptics, chillMode = false) {
    this.flying = true;
    this.dockRing.visible = false;
    this.pitch = 0.16;
    this.roll = 0;
    this.throttle = chillMode ? 0.08 : 0.16; // Ultra-calm dreamy glide in Chill Mode!
    this.speed = chillMode ? 6.2 : 8.2;
    this.boostTimer = 0;
    this.pos.y += 1.4;
    audio.playHakgediya(1.12);
    audio.playWingBeat();
    haptics.takeoff();
  }

  setThrottle(val) {
    this.throttle = THREE.MathUtils.clamp(val, 0, 1);
  }

  // Smoothly land & park the Dandu Monara wherever Ravana dismounts!
  landAt(groundY, audio, haptics) {
    this.flying = false;
    this.dockRing.visible = true;
    this.pos.y = groundY + 1.35;
    this.pitch = 0;
    this.roll = 0;
    this.vel.set(0, 0, 0);
    this.group.rotation.set(0, this.yaw, 0);
    audio.playWingBeat();
    audio.playLand(12);
    haptics.land(0.75);
  }

  // Summon the Dandu Monara right in front of Ravana so you can fly again from anywhere in the open world!
  summonNear(playerPos, facingYaw, groundY, audio, haptics) {
    const fwdX = Math.sin(facingYaw);
    const fwdZ = Math.cos(facingYaw);
    this.pos.set(playerPos.x + fwdX * 4.5, groundY + 1.35, playerPos.z + fwdZ * 4.5);
    this.yaw = facingYaw;
    this.pitch = 0;
    this.roll = 0;
    this.flying = false;
    this.dockRing.visible = true;
    this.group.rotation.set(0, this.yaw, 0);
    audio.playHakgediya(1.06);
    haptics.dash();
  }

  resetToDock() {
    this.flying = false;
    this.dockRing.visible = true;
    this.pos.copy(this.dockPos);
    this.yaw = Math.PI;
    this.pitch = 0;
    this.roll = 0;
    this.hull = this.maxHull;
    this.hitCooldown = 0;
    this.hitFlashTimer = 0;
    this.knockVel.set(0, 0, 0);
    this.group.rotation.set(0, this.yaw, 0);
    this.clearBolts();
  }

  clearBolts() {
    this.bolts.forEach((b) => this.scene.remove(b.mesh));
    this.bolts = [];
  }

  triggerBoost(audio, haptics) {
    if (!this.flying || this.boostCooldown > 0) return false;
    this.boostTimer = 1.45;
    this.boostCooldown = 2.2;
    audio.playWingBeat();
    audio.playDash();
    haptics.dash();
    return true;
  }

  fireSuryaBolt(skyTargets, audio, haptics) {
    if (!this.flying || this.fireCooldown > 0) return false;
    this.fireCooldown = 0.26;

    const fwd = this.getForwardDir();
    const origin = new THREE.Vector3(0, 1.9, 3.1).applyQuaternion(this.group.quaternion).add(this.pos);

    // Smart lock-on assist toward nearest alive Storm Crystal / Tempest Core in forward cone!
    let target = null;
    let bestScore = Infinity;
    for (const t of skyTargets) {
      if (!t.alive) continue;
      const toT = new THREE.Vector3().subVectors(t.pos, origin);
      const dist = toT.length();
      if (dist > 145) continue;
      const dot = toT.clone().normalize().dot(fwd);
      if (dot > 0.28) {
        const score = dist * (1.35 - dot);
        if (score < bestScore) {
          bestScore = score;
          target = t;
        }
      }
    }

    const boltGroup = new THREE.Group();
    boltGroup.position.copy(origin);
    const spear = new THREE.Mesh(
      new THREE.CylinderGeometry(0.12, 0.26, 2.8, 6).rotateX(Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: 0xffe488 })
    );
    boltGroup.add(spear);

    const glow = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: this.mats.glowMap,
        color: 0xffa832,
        transparent: true,
        opacity: 0.95,
        blending: THREE.AdditiveBlending
      })
    );
    glow.scale.set(3.2, 3.2, 1);
    boltGroup.add(glow);
    this.scene.add(boltGroup);

    const dir = target ? new THREE.Vector3().subVectors(target.pos, origin).normalize() : fwd.clone();
    boltGroup.lookAt(origin.clone().add(dir));

    this.bolts.push({
      mesh: boltGroup,
      pos: boltGroup.position,
      vel: dir.multiplyScalar(92),
      target,
      life: 2.4
    });

    audio.playSuryaBolt();
    haptics.suryaBolt();
    return true;
  }

  update(dt, time, steerInput, climbBias, skyTargets, world, audio, haptics, onHitTarget, onCrashImpact) {
    this.engineCore.rotation.y += dt * 4.5;
    this.engineCore.rotation.x += dt * 2.5;
    if (this.customMixer) this.customMixer.update(dt);

    if (!this.flying) {
      // Majestic idle hover wherever parked (Summit Pad, Valley, Pidurangala, Stupa, etc.)
      this.leftWing.rotation.z = Math.sin(time * 2.0) * 0.08 + 0.08;
      this.rightWing.rotation.z = -Math.sin(time * 2.0) * 0.08 - 0.08;
      this.dockRing.scale.setScalar(1 + Math.sin(time * 3.5) * 0.07);
      this.group.rotation.set(0, this.yaw, 0);
      if (this.hull < this.maxHull) this.hull = Math.min(this.maxHull, this.hull + dt * 14);
      return;
    }

    if (this.boostTimer > 0) this.boostTimer -= dt;
    if (this.boostCooldown > 0) this.boostCooldown -= dt;
    if (this.fireCooldown > 0) this.fireCooldown -= dt;
    if (this.hitCooldown > 0) this.hitCooldown -= dt;
    if (this.hitFlashTimer > 0) this.hitFlashTimer = Math.max(0, this.hitFlashTimer - dt);
    if (this.wobbleTimer > 0) this.wobbleTimer = Math.max(0, this.wobbleTimer - dt);
    if (this.regenDelay > 0) {
      this.regenDelay -= dt;
    } else if (this.hull < this.maxHull) {
      // Rasadiya mercury-vortex core slowly self-repairs hull wear when flying clear!
      this.hull = Math.min(this.maxHull, this.hull + dt * 6.5);
    }

    // Responsive, majestic flight steering (gentle when drifting slow, nimble when cruising fast!)
    const turnRate = 1.38 + this.throttle * 0.35;
    this.yaw -= steerInput.x * turnRate * dt;

    // Combine stick Y + dedicated climb/descend buttons
    const desiredPitch = THREE.MathUtils.clamp((steerInput.y * 0.5) + climbBias * 0.52, -0.48, 0.52);
    this.pitch += (desiredPitch - this.pitch) * Math.min(1, dt * 4.4);

    const wobbleRoll = this.wobbleTimer > 0 ? Math.sin(time * 28) * 0.28 * this.wobbleTimer : 0;
    const desiredRoll = steerInput.x * 0.54 + wobbleRoll;
    this.roll += (desiredRoll - this.roll) * Math.min(1, dt * 5.2);

    // Dreamy accelerator: 4.2 m/s (serene float) -> 28 m/s (swift cruise), or 36 m/s while boosting!
    const cruiseSpeed = 4.2 + this.throttle * 23.8;
    const isBoosting = this.boostHeld || this.boostTimer > 0;
    const targetSpeed = isBoosting ? Math.max(cruiseSpeed + 10, 34) : cruiseSpeed;
    this.speed += (targetSpeed - this.speed) * Math.min(1, dt * 3.4);

    // Apply orientation (YXZ Euler for clean airplane/peacock banking, zero allocations!)
    _dmEuler.set(-this.pitch, this.yaw, this.roll, 'YXZ');
    this.group.quaternion.setFromEuler(_dmEuler);

    const fwd = this.getForwardDir(_dmFwd);
    this.vel.copy(fwd).multiplyScalar(this.speed).add(this.knockVel);
    this.knockVel.multiplyScalar(Math.pow(0.03, dt));

    // Sub-step high-speed flight & resolve SOLID 3D collisions against cliffs, stupas, buildings, trees & mountains!
    const stepDist = this.vel.length() * dt;
    const subSteps = stepDist > 0.75 ? 3 : 1;
    const subDt = dt / subSteps;
    let colRes = null;
    for (let s = 0; s < subSteps; s++) {
      this.pos.addScaledVector(this.vel, subDt);
      if (world?.physics?.resolveFlightCollisions) {
        const res = world.physics.resolveFlightCollisions(this.pos, this.vel, 2.05);
        if (res.hit && (!colRes || res.impactSpeed > colRes.impactSpeed)) {
          colRes = res;
        }
      }
    }

    // Apply physical bounce, glancing deflection & non-lethal hull damage on solid impact (NEVER breaks!)
    if (colRes && colRes.hit) {
      const n = colRes.normal;
      // Gently steer craft nose away from cliff/wall along bounce normal so it never gets wedged!
      if (Math.hypot(n.x, n.z) > 0.25) {
        const deflectYaw = Math.atan2(n.x, n.z);
        let dYaw = deflectYaw - this.yaw;
        while (dYaw > Math.PI) dYaw -= Math.PI * 2;
        while (dYaw < -Math.PI) dYaw += Math.PI * 2;
        this.yaw += THREE.MathUtils.clamp(dYaw, -0.55, 0.55) * 0.45;
      }
      if (n.y > 0.55) {
        this.pitch = Math.max(this.pitch, 0.16);
      }

      const impact = Math.max(colRes.impactSpeed, this.speed * 0.35);
      if (this.hitCooldown <= 0 && impact > 2.2) {
        const dmg = THREE.MathUtils.clamp(Math.round(impact * 0.95), 6, 22);
        this.hull = Math.max(this.minHullFloor, this.hull - dmg);
        this.hitCooldown = 0.52;
        this.hitFlashTimer = 0.45;
        this.wobbleTimer = 0.65;
        this.regenDelay = 2.4;
        this.speed = Math.max(4.5, this.speed * 0.52);
        this.boostTimer = 0;
        // Elastic push-back away from obstacle!
        this.knockVel.copy(n).multiplyScalar(Math.min(14, 5.5 + impact * 0.45));
        this.knockVel.y = Math.max(this.knockVel.y, 2.4);

        audio.playImpact(impact > 10);
        haptics.damage();
        if (world?.spawnShatterBurst) {
          _dmTmp.copy(this.pos).addScaledVector(n, -1.6);
          world.spawnShatterBurst(_dmTmp, impact > 12 ? 7 : 4, 0xff9b38);
        }
        if (onCrashImpact) {
          onCrashImpact({ dmg, hull: this.hull, atFloor: this.hull <= this.minHullFloor, impact, tag: colRes.tag });
        }
      }
    }

    // Vast Open-World Heladiva Island flight boundaries (reach Galle Fort, Sri Pada, Trincomalee, Anuradhapura & Dambulla!)
    const cx = this.pos.x;
    const cz = this.pos.z + 10;
    const radialDist = Math.hypot(cx, cz);
    if (radialDist > 265) {
      const toCenterYaw = Math.atan2(-cx, -cz);
      let diff = toCenterYaw - this.yaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.yaw += diff * Math.min(1, dt * 2.2);
    }

    if (this.pos.y > 105) {
      this.pos.y = 105;
      this.pitch = Math.min(this.pitch, -0.05);
    }

    // Visual Rasadiya Core & Hull Wear Feedback (flashes hot ember on bump, returns to radiant gold as it self-repairs!)
    const damagedT = 1 - (this.hull - this.minHullFloor) / (this.maxHull - this.minHullFloor);
    if (this.hitFlashTimer > 0) {
      this.engineCore.material.color.setHex(0xff5228);
      this.engineGlow.material.color.setHex(0xff5828);
    } else if (damagedT > 0.45) {
      this.engineCore.material.color.setHex(Math.sin(time * 14) > 0 ? 0xff9238 : 0xffd56e);
      this.engineGlow.material.color.setHex(0xff9438);
    } else {
      this.engineCore.material.color.setHex(0xffd56e);
      this.engineGlow.material.color.setHex(0xffb838);
    }

    // Majestic Animated Peacock Wingbeats!
    const flapSpeed = this.boostTimer > 0 ? 11.5 : this.pitch > 0.15 ? 7.8 : 4.2;
    this.wingPhase += dt * flapSpeed;
    const flapAmp = this.boostTimer > 0 ? 0.44 : this.pitch > 0.15 ? 0.34 : 0.16;
    const flap = Math.sin(this.wingPhase) * flapAmp;
    this.leftWing.rotation.z = flap;
    this.rightWing.rotation.z = -flap;

    const beatCycle = Math.floor(this.wingPhase / (Math.PI * 2));
    if (beatCycle !== this.lastWingBeatCycle && (this.boostTimer > 0 || this.pitch > 0.18)) {
      this.lastWingBeatCycle = beatCycle;
      audio.playWingBeat();
    }

    // Tail fan opens wider on boost!
    const tailScale = this.boostTimer > 0 ? 1.28 : 1.0;
    this.tailGroup.scale.x += (tailScale - this.tailGroup.scale.x) * Math.min(1, dt * 6);
    this.engineGlow.scale.setScalar(this.boostTimer > 0 ? 7.2 : 4.4);

    // Update Surya Energy Bolts
    for (let i = this.bolts.length - 1; i >= 0; i--) {
      const b = this.bolts[i];
      b.life -= dt;
      if (b.target && b.target.alive) {
        const desired = new THREE.Vector3().subVectors(b.target.pos, b.pos).normalize().multiplyScalar(96);
        b.vel.lerp(desired, Math.min(1, dt * 7.5));
      }
      b.pos.addScaledVector(b.vel, dt);
      b.mesh.lookAt(b.pos.clone().add(b.vel));

      let hit = false;
      for (const t of skyTargets) {
        if (!t.alive) continue;
        if (b.pos.distanceTo(t.pos) < t.radius + 1.8) {
          onHitTarget?.(t, 36);
          world.spawnShatterBurst(b.pos, 10, 0xffd258);
          hit = true;
          break;
        }
      }

      if (hit || b.life <= 0) {
        this.scene.remove(b.mesh);
        this.bolts.splice(i, 1);
      }
    }
  }
}
