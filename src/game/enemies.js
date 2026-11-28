import * as THREE from 'three';

const _v = new THREE.Vector3();

function createFloatingHpBar(yHeight = 3.2) {
  const bg = new THREE.Mesh(
    new THREE.PlaneGeometry(1.5, 0.16),
    new THREE.MeshBasicMaterial({ color: 0x100c18, transparent: true, opacity: 0.72, side: THREE.DoubleSide })
  );
  bg.position.y = yHeight;
  const fill = new THREE.Mesh(
    new THREE.PlaneGeometry(1.42, 0.1),
    new THREE.MeshBasicMaterial({ color: 0xffb848, side: THREE.DoubleSide })
  );
  fill.position.z = 0.01;
  bg.add(fill);
  bg.visible = false;
  return { bg, fill };
}

// Shadow Seal Obelisk blocking the Lion Gate
export class ShadowSeal {
  constructor(scene, mats, pos, actTag, maxHp = 60) {
    this.scene = scene;
    this.pos = pos.clone();
    this.actTag = actTag;
    this.maxHp = maxHp;
    this.hp = maxHp;
    this.radius = 1.25;
    this.alive = true;
    this.hitFlash = 0;
    this.isSeal = true;

    this.group = new THREE.Group();
    this.group.position.copy(pos);

    this.mat = new THREE.MeshStandardMaterial({
      color: 0x241d29,
      emissive: 0xc84b18,
      emissiveIntensity: 0.85,
      roughness: 0.42,
      metalness: 0.62
    });

    this.pillar = new THREE.Mesh(new THREE.OctahedronGeometry(1.15, 0), this.mat);
    this.pillar.scale.set(0.8, 2.25, 0.8);
    this.pillar.position.y = 2.1;
    this.pillar.castShadow = true;
    this.group.add(this.pillar);

    this.ring = new THREE.Mesh(new THREE.TorusGeometry(1.55, 0.08, 8, 24), mats.goldArmor);
    this.ring.position.y = 2.1;
    this.group.add(this.ring);

    this.hpBar = createFloatingHpBar(3.95);
    this.group.add(this.hpBar.bg);

    scene.add(this.group);
  }

  takeDamage(dmg, knockDir, world, audio, haptics) {
    if (!this.alive) return false;
    this.hp -= dmg;
    this.hitFlash = 0.16;
    if (this.hpBar) {
      this.hpBar.bg.visible = true;
      const r = Math.max(0.01, this.hp / this.maxHp);
      this.hpBar.fill.scale.x = r;
      this.hpBar.fill.position.x = -(1 - r) * 0.71;
    }
    if (this.hp <= 0) {
      this.alive = false;
      this.scene.remove(this.group);
      world.spawnShatterBurst(this.pos.clone().add(new THREE.Vector3(0, 1.8, 0)), 18, 0xffd258);
      audio.playShatter();
      haptics.shatter();
      return true;
    }
    world.spawnShatterBurst(this.pos.clone().add(new THREE.Vector3(0, 1.8, 0)), 4, 0xa864ff);
    audio.playImpact(false);
    haptics.hit(false);
    return false;
  }

  update(dt, time) {
    if (!this.alive) return;
    this.pillar.rotation.y += dt * 1.0;
    this.pillar.position.y = 2.1 + Math.sin(time * 2.6) * 0.16;
    this.ring.rotation.x = time * 1.4;
    this.ring.rotation.y = time * 0.9;
    if (this.hitFlash > 0) {
      this.hitFlash -= dt;
      this.mat.emissiveIntensity = 3.4;
      this.group.position.x = this.pos.x + (Math.random() - 0.5) * 0.22;
    } else {
      this.mat.emissiveIntensity = 1.0 + Math.sin(time * 4) * 0.25;
      this.group.position.x = this.pos.x;
    }
  }
}

// Shadow Tempest Warden (Ground Enemy on Water Gardens & Sigiriya Summit)
export class ShadowWarden {
  constructor(scene, mats, pos, actTag, maxHp = 68) {
    this.scene = scene;
    this.pos = pos.clone();
    this.homePos = pos.clone();
    this.vel = new THREE.Vector3();
    this.actTag = actTag;
    this.maxHp = maxHp;
    this.hp = maxHp;
    this.radius = 0.98;
    this.alive = true;
    this.hitFlash = 0;
    this.staggerTimer = 0;

    this.state = 'idle';
    this.stateTimer = 0;
    this.lungeDir = new THREE.Vector3();

    this.group = new THREE.Group();
    this.group.position.copy(pos);

    this.coreMat = new THREE.MeshStandardMaterial({
      color: 0x382834,
      emissive: 0xd9481c,
      emissiveIntensity: 1.35,
      metalness: 0.72,
      roughness: 0.24
    });

    this.core = new THREE.Mesh(new THREE.OctahedronGeometry(0.62, 1), this.coreMat);
    this.core.position.y = 1.7;
    this.core.castShadow = true;
    this.group.add(this.core);

    this.outerRing = new THREE.Mesh(new THREE.TorusGeometry(1.06, 0.1, 8, 22), mats.darkArmor);
    this.outerRing.position.y = 1.7;
    this.outerRing.castShadow = true;
    this.group.add(this.outerRing);

    this.innerRing = new THREE.Mesh(new THREE.TorusGeometry(0.82, 0.06, 6, 18), mats.goldArmor);
    this.innerRing.position.y = 1.7;
    this.group.add(this.innerRing);

    this.hpBar = createFloatingHpBar(3.2);
    this.group.add(this.hpBar.bg);

    scene.add(this.group);
  }

  takeDamage(dmg, knockDir, world, audio, haptics) {
    if (!this.alive) return false;
    this.hp -= dmg;
    this.hitFlash = 0.18;
    this.staggerTimer = 0.28;
    if (this.hpBar) {
      this.hpBar.bg.visible = true;
      const r = Math.max(0.01, this.hp / this.maxHp);
      this.hpBar.fill.scale.x = r;
      this.hpBar.fill.position.x = -(1 - r) * 0.71;
    }
    if (knockDir) this.vel.addScaledVector(knockDir, 13.0);
    if (this.hp <= 0) {
      this.alive = false;
      this.scene.remove(this.group);
      world.spawnShatterBurst(this.pos.clone().add(new THREE.Vector3(0, 1.6, 0)), 14, 0xffc852);
      audio.playShatter();
      haptics.shatter();
      return true;
    }
    world.spawnShatterBurst(this.pos.clone().add(new THREE.Vector3(0, 1.6, 0)), 4, 0x9b55ff);
    audio.playImpact(dmg >= 35);
    haptics.hit(dmg >= 35);
    return false;
  }

  update(dt, time, ravana, physics, audio, haptics) {
    if (!this.alive) return;
    if (this.hitFlash > 0) this.hitFlash -= dt;
    if (this.staggerTimer > 0) this.staggerTimer -= dt;

    const spin = this.state === 'windup' ? 5.5 : this.state === 'lunge' ? 8.0 : 1.5;
    this.outerRing.rotation.x += dt * 1.2 * spin;
    this.outerRing.rotation.y += dt * 1.6 * spin;
    this.innerRing.rotation.z -= dt * 1.8 * spin;
    this.core.position.y = 1.7 + Math.sin(time * 3.5 + this.homePos.x) * 0.18;

    this.coreMat.emissive.setHex(this.hitFlash > 0 ? 0xffffff : this.state === 'windup' ? 0xff2218 : 0xd9481c);
    this.coreMat.emissiveIntensity = this.hitFlash > 0 ? 3.8 : this.state === 'windup' ? 3.2 : 1.6;

    const dist = this.pos.distanceTo(ravana.pos);
    if (this.staggerTimer <= 0) {
      if (this.state === 'idle') {
        // Chill aggro radius: Wardens stay calm near the Lion Gate so you can greet villagers & stroll freely!
        if (dist < 10.5) this.state = 'chase';
      } else if (this.state === 'chase') {
        if (dist > 16.5) this.state = 'idle';
        else if (dist < 4.5) {
          this.state = 'windup';
          this.stateTimer = 0.78;
          this.lungeDir.subVectors(ravana.pos, this.pos).setY(0).normalize();
          audio.playRoar();
        } else {
          _v.subVectors(ravana.pos, this.pos).setY(0).normalize();
          this.vel.x += (_v.x * 3.2 - this.vel.x) * Math.min(1, dt * 3.5);
          this.vel.z += (_v.z * 3.2 - this.vel.z) * Math.min(1, dt * 3.5);
        }
      } else if (this.state === 'windup') {
        this.vel.multiplyScalar(0.85);
        this.stateTimer -= dt;
        if (this.stateTimer <= 0) {
          this.state = 'lunge';
          this.stateTimer = 0.34;
          this.vel.copy(this.lungeDir).multiplyScalar(13.5);
          audio.playDash();
        }
      } else if (this.state === 'lunge') {
        this.stateTimer -= dt;
        if (dist < 1.68) {
          ravana.takeDamage(9, this.lungeDir, audio, haptics);
          this.state = 'recover';
          this.stateTimer = 1.25;
          this.vel.multiplyScalar(-0.3);
        } else if (this.stateTimer <= 0) {
          this.state = 'recover';
          this.stateTimer = 1.15;
        }
      } else if (this.state === 'recover') {
        this.vel.multiplyScalar(Math.pow(0.08, dt));
        this.stateTimer -= dt;
        if (this.stateTimer <= 0) this.state = 'chase';
      }
    }

    this.pos.x += this.vel.x * dt;
    this.pos.z += this.vel.z * dt;
    this.vel.multiplyScalar(Math.pow(0.18, dt));

    const gy = physics.getGroundHeight(this.pos.x, this.pos.z, this.pos.y + 1.5, 2.0);
    if (gy > -Infinity) this.pos.y += (gy - this.pos.y) * Math.min(1, dt * 8);
    else this.pos.lerp(this.homePos, dt * 2.5);

    this.group.position.copy(this.pos);
  }
}

// ACT III AERIAL BOSS: THE SHADOW TEMPEST ABOVE SIGIRIYA (Destroyed from the Dandu Monara!)
export class SkyStormTempest {
  constructor(scene, mats, centerPos) {
    this.scene = scene;
    this.mats = mats;
    this.centerPos = centerPos.clone();
    this.active = false;
    this.targets = []; // 3 Orbiting Storm Crystals + 1 Central Tempest Core!

    this._buildSkyBoss();
  }

  _buildSkyBoss() {
    this.root = new THREE.Group();
    this.root.position.copy(this.centerPos);
    this.root.visible = false;
    this.scene.add(this.root);

    // 3 Orbiting Storm Anchor Crystals high around Sigiriya
    for (let i = 0; i < 3; i++) {
      const ang = (i / 3) * Math.PI * 2;
      const g = new THREE.Group();
      const mat = new THREE.MeshStandardMaterial({
        color: 0x3b205c,
        emissive: 0x9b48ff,
        emissiveIntensity: 2.0,
        roughness: 0.25,
        metalness: 0.6
      });
      const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(3.2, 0), mat);
      crystal.scale.set(0.85, 1.5, 0.85);
      g.add(crystal);

      const halo = new THREE.Mesh(new THREE.TorusGeometry(4.4, 0.25, 8, 28), this.mats.goldArmor);
      g.add(halo);

      const glow = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: this.mats.glowMap,
          color: 0xb068ff,
          transparent: true,
          opacity: 0.85,
          blending: THREE.AdditiveBlending
        })
      );
      glow.scale.set(14, 14, 1);
      g.add(glow);

      this.scene.add(g);
      g.visible = false;

      this.targets.push({
        id: `crystal_${i}`,
        isCore: false,
        group: g,
        mesh: crystal,
        halo,
        mat,
        pos: g.position,
        orbitAngle: ang,
        orbitRadius: 34,
        orbitHeight: 38 + i * 4,
        radius: 4.5,
        hp: 70,
        maxHp: 70,
        alive: true,
        hitFlash: 0
      });
    }

    // Colossal Central Shadow Tempest Core hovering directly above Sigiriya Summit!
    const coreGroup = new THREE.Group();
    coreGroup.position.copy(this.centerPos);
    const coreMat = new THREE.MeshStandardMaterial({
      color: 0x261440,
      emissive: 0x52c4ff,
      emissiveIntensity: 2.4,
      roughness: 0.2,
      metalness: 0.7
    });
    const coreSphere = new THREE.Mesh(new THREE.OctahedronGeometry(5.5, 1), coreMat);
    coreGroup.add(coreSphere);

    const ring1 = new THREE.Mesh(new THREE.TorusGeometry(8.2, 0.42, 10, 36), this.mats.goldArmor);
    coreGroup.add(ring1);
    const ring2 = new THREE.Mesh(new THREE.TorusGeometry(10.5, 0.3, 8, 40), coreMat);
    coreGroup.add(ring2);

    const coreGlow = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: this.mats.glowMap,
        color: 0x5ac8ff,
        transparent: true,
        opacity: 0.9,
        blending: THREE.AdditiveBlending
      })
    );
    coreGlow.scale.set(24, 24, 1);
    coreGroup.add(coreGlow);

    this.scene.add(coreGroup);
    coreGroup.visible = false;

    this.coreTarget = {
      id: 'tempest_core',
      isCore: true,
      group: coreGroup,
      mesh: coreSphere,
      ring1,
      ring2,
      mat: coreMat,
      pos: coreGroup.position,
      radius: 7.2,
      hp: 180,
      maxHp: 180,
      alive: true,
      hitFlash: 0
    };
    this.targets.push(this.coreTarget);
  }

  activate() {
    this.active = true;
    this.root.visible = true;
    this.targets.forEach((t) => {
      t.alive = true;
      t.hp = t.maxHp;
      t.group.visible = true;
    });
  }

  reset() {
    this.active = false;
    this.root.visible = false;
    this.targets.forEach((t) => {
      t.alive = true;
      t.hp = t.maxHp;
      t.group.visible = false;
    });
  }

  getTotalHpRatio() {
    let cur = 0;
    let max = 0;
    for (const t of this.targets) {
      cur += Math.max(0, t.hp);
      max += t.maxHp;
    }
    return max > 0 ? cur / max : 0;
  }

  getNearestAliveTarget(fromPos) {
    let best = null;
    let bestD = Infinity;
    for (const t of this.targets) {
      if (!t.alive) continue;
      const d = t.pos.distanceTo(fromPos);
      if (d < bestD) {
        bestD = d;
        best = t;
      }
    }
    return best;
  }

  damageTarget(target, dmg, world, audio, haptics) {
    if (!target || !target.alive) return false;
    target.hp -= dmg;
    target.hitFlash = 0.18;
    if (target.hp <= 0) {
      target.alive = false;
      target.group.visible = false;
      world.spawnShatterBurst(target.pos.clone(), target.isCore ? 26 : 16, 0xffd562);
      audio.playLightning();
      haptics.shatter();
      return true;
    }
    audio.playImpact(true);
    haptics.hit(false);
    return false;
  }

  isDefeated() {
    return this.active && this.targets.every((t) => !t.alive);
  }

  update(dt, time) {
    if (!this.active) return;

    this.targets.forEach((t) => {
      if (!t.alive) return;
      if (t.hitFlash > 0) {
        t.hitFlash -= dt;
        t.mat.emissive.setHex(0xffffff);
        t.mat.emissiveIntensity = 4.2;
      } else {
        t.mat.emissive.setHex(t.isCore ? 0x52c4ff : 0x9b48ff);
        t.mat.emissiveIntensity = t.isCore ? 2.4 : 1.9;
      }

      if (t.isCore) {
        t.mesh.rotation.y += dt * 0.9;
        t.ring1.rotation.x += dt * 1.1;
        t.ring1.rotation.y += dt * 0.7;
        t.ring2.rotation.z -= dt * 1.4;
        t.ring2.rotation.x = Math.PI * 0.35 + Math.sin(time) * 0.25;
        t.pos.y = this.centerPos.y + Math.sin(time * 1.8) * 1.8;
      } else {
        t.orbitAngle += dt * 0.28;
        t.pos.set(
          this.centerPos.x + Math.cos(t.orbitAngle) * t.orbitRadius,
          t.orbitHeight + Math.sin(time * 2.2 + t.orbitAngle) * 2.5,
          this.centerPos.z + Math.sin(t.orbitAngle) * t.orbitRadius
        );
        t.mesh.rotation.y += dt * 1.6;
        t.halo.rotation.x += dt * 1.8;
      }
    });
  }
}
