import * as THREE from 'three';

const _tmpV = new THREE.Vector3();
const _tmpV2 = new THREE.Vector3();
const _tmpQ = new THREE.Quaternion();
const _upAxis = new THREE.Vector3(0, 1, 0);

export class PhysicsWorld {
  constructor() {
    this.gravity = -28;
    // Static walkable platforms / colliders: { minX, maxX, minY, maxY, minZ, maxZ, isFloor, tag, active }
    this.staticBoxes = [];
    // Static cylindrical solid colliders (cliffs, lighthouse, stupas, palms, NPCs)
    this.staticCylinders = [];
    // Smooth inclined ramps (Z-axis and X-axis for silky stair climbing on Sigiriya, Galle & Sri Pada!)
    this.ramps = [];
    this.rampsX = [];
    // Continuous sculpted terrain heightfield sampler (x, z) => worldY
    this.terrainHeightFn = null;
    // Dynamic rigid bodies: boulders, shattered debris, hurled monoliths
    this.bodies = [];
    // Active shockwaves: { center, radius, maxRadius, speed, force, owner, mesh, hitSet, color }
    this.shockwaves = [];
  }

  setTerrainHeightFn(fn) {
    this.terrainHeightFn = fn;
  }

  addStaticCylinder(x, z, minY, maxY, radius, tag = 'cyl') {
    const cyl = { x, z, minY, maxY, radius, tag, active: true };
    this.staticCylinders.push(cyl);
    return cyl;
  }

  addRamp(minX, maxX, zStart, yStart, zEnd, yEnd) {
    const ramp = { minX, maxX, zStart, yStart, zEnd, yEnd };
    this.ramps.push(ramp);
    return ramp;
  }

  addRampX(minZ, maxZ, xStart, yStart, xEnd, yEnd) {
    const ramp = { minZ, maxZ, xStart, yStart, xEnd, yEnd };
    this.rampsX.push(ramp);
    return ramp;
  }

  addStaticBox(cx, cy, cz, sx, sy, sz, opts = {}) {
    const box = {
      minX: cx - sx * 0.5,
      maxX: cx + sx * 0.5,
      minY: cy - sy * 0.5,
      maxY: cy + sy * 0.5,
      minZ: cz - sz * 0.5,
      maxZ: cz + sz * 0.5,
      isFloor: opts.isFloor !== false,
      solidWall: opts.solidWall !== false,
      tag: opts.tag || 'stone',
      active: true
    };
    this.staticBoxes.push(box);
    return box;
  }

  addDynamicBody(mesh, {
    radius = 0.6,
    mass = 4,
    restitution = 0.35,
    friction = 0.88,
    isDebris = false,
    throwable = false,
    life = 0,
    velocity = null
  } = {}) {
    const body = {
      mesh,
      pos: mesh.position.clone(),
      vel: velocity ? velocity.clone() : new THREE.Vector3(),
      angVel: new THREE.Vector3(
        (Math.random() - 0.5) * 3,
        (Math.random() - 0.5) * 3,
        (Math.random() - 0.5) * 3
      ),
      radius,
      mass,
      restitution,
      friction,
      isDebris,
      throwable,
      levitated: false,
      hurled: false,
      hurledTimer: 0,
      life, // >0 means despawns after life seconds
      age: 0,
      grounded: false,
      alive: true,
      onHitTarget: null
    };
    this.bodies.push(body);
    return body;
  }

  // Returns highest walkable ground Y under (x, z) that is <= footY + stepHeight
  getGroundHeight(x, z, currentY, stepHeight = 1.15) {
    let bestY = -Infinity;
    for (let i = 0; i < this.staticBoxes.length; i++) {
      const b = this.staticBoxes[i];
      if (!b.active || !b.isFloor) continue;
      if (x >= b.minX && x <= b.maxX && z >= b.minZ && z <= b.maxZ) {
        if (b.maxY <= currentY + stepHeight && b.maxY > bestY) {
          bestY = b.maxY;
        }
      }
    }
    // Evaluate continuous inclined Z-axis ramps (Sigiriya, Galle, Ruwanwelisaya, Dambulla)
    for (let i = 0; i < this.ramps.length; i++) {
      const r = this.ramps[i];
      const zMin = Math.min(r.zStart, r.zEnd);
      const zMax = Math.max(r.zStart, r.zEnd);
      if (x >= r.minX && x <= r.maxX && z >= zMin && z <= zMax) {
        const t = (z - r.zStart) / (r.zEnd - r.zStart);
        const ry = r.yStart + THREE.MathUtils.clamp(t, 0, 1) * (r.yEnd - r.yStart);
        if (ry <= currentY + stepHeight + 0.65 && ry > bestY) {
          bestY = ry;
        }
      }
    }
    // Evaluate continuous inclined X-axis ramps (Sri Pada 4-stage pilgrim ascent & Kandy courtyard!)
    for (let i = 0; i < this.rampsX.length; i++) {
      const r = this.rampsX[i];
      const xMin = Math.min(r.xStart, r.xEnd);
      const xMax = Math.max(r.xStart, r.xEnd);
      if (z >= r.minZ && z <= r.maxZ && x >= xMin && x <= xMax) {
        const t = (x - r.xStart) / (r.xEnd - r.xStart);
        const ry = r.yStart + THREE.MathUtils.clamp(t, 0, 1) * (r.yEnd - r.yStart);
        if (ry <= currentY + stepHeight + 0.65 && ry > bestY) {
          bestY = ry;
        }
      }
    }
    // Evaluate continuous sculpted island terrain heightfield (prevents EVER sinking through rolling green hills!)
    if (this.terrainHeightFn) {
      const ty = this.terrainHeightFn(x, z);
      if (ty > bestY) {
        bestY = ty;
      }
    }
    return bestY;
  }

  // AAA Third-Person Camera Clearance & Collision Solver:
  // Prevents the camera from EVER sinking inside stairs when climbing down, clipping into cliffs/walls, or piercing cave ceilings!
  resolveCameraPosition(anchor, desired, out = new THREE.Vector3()) {
    out.copy(desired);

    // Helper: highest stair ramp, floor terrace, or terrain surface at (x, z) near/above anchor
    const sampleSurfaceY = (x, z, refY) => {
      let topY = -Infinity;
      for (let i = 0; i < this.ramps.length; i++) {
        const r = this.ramps[i];
        const zMin = Math.min(r.zStart, r.zEnd) - 0.6;
        const zMax = Math.max(r.zStart, r.zEnd) + 0.6;
        if (x >= r.minX - 0.9 && x <= r.maxX + 0.9 && z >= zMin && z <= zMax) {
          const t = (z - r.zStart) / (r.zEnd - r.zStart);
          const ry = r.yStart + THREE.MathUtils.clamp(t, 0, 1) * (r.yEnd - r.yStart);
          if (ry <= refY + 24 && ry > topY) topY = ry;
        }
      }
      for (let i = 0; i < this.rampsX.length; i++) {
        const r = this.rampsX[i];
        const xMin = Math.min(r.xStart, r.xEnd) - 0.6;
        const xMax = Math.max(r.xStart, r.xEnd) + 0.6;
        if (z >= r.minZ - 0.9 && z <= r.maxZ + 0.9 && x >= xMin && x <= xMax) {
          const t = (x - r.xStart) / (r.xEnd - r.xStart);
          const ry = r.yStart + THREE.MathUtils.clamp(t, 0, 1) * (r.yEnd - r.yStart);
          if (ry <= refY + 24 && ry > topY) topY = ry;
        }
      }
      for (let i = 0; i < this.staticBoxes.length; i++) {
        const b = this.staticBoxes[i];
        if (!b.active || !b.isFloor) continue;
        if (x >= b.minX - 0.4 && x <= b.maxX + 0.4 && z >= b.minZ - 0.4 && z <= b.maxZ + 0.4) {
          if (b.maxY <= refY + 14 && b.maxY > topY) topY = b.maxY;
        }
      }
      if (this.terrainHeightFn) {
        const ty = this.terrainHeightFn(x, z);
        if (ty <= refY + 18 && ty > topY) topY = ty;
      }
      return topY;
    };

    // 1. Check if the camera arm passes over rising stairs/terraces behind the player (descending stairs!)
    const inCave = anchor.x < -107 && anchor.x > -143 && anchor.z > -38 && anchor.z < -21 && anchor.y < -9;
    let maxSurfY = sampleSurfaceY(out.x, out.z, anchor.y);
    const midX = (anchor.x + out.x) * 0.5;
    const midZ = (anchor.z + out.z) * 0.5;
    const midSurfY = sampleSurfaceY(midX, midZ, anchor.y);
    if (midSurfY > maxSurfY) maxSurfY = midSurfY;

    // If stairs/slope rise steeply behind Ravana, pull the camera slightly closer AND lift cleanly above the steps!
    let lifted = 0;
    if (!inCave && maxSurfY > -Infinity) {
      const minClearY = maxSurfY + 1.65;
      if (out.y < minClearY) {
        const excess = minClearY - out.y;
        // On very steep descents (e.g. Sri Pada Mahagiridamba), gently tighten boom slightly so player stays framed!
        if (excess > 2.2) {
          const tighten = Math.max(0.62, 1.0 - (excess - 2.2) * 0.045);
          out.x = anchor.x + (out.x - anchor.x) * tighten;
          out.z = anchor.z + (out.z - anchor.z) * tighten;
          const reSurf = Math.max(sampleSurfaceY(out.x, out.z, anchor.y), sampleSurfaceY((anchor.x + out.x) * 0.5, (anchor.z + out.z) * 0.5, anchor.y));
          out.y = Math.max(out.y, reSurf + 1.65);
        } else {
          out.y = minClearY;
        }
        lifted = Math.max(0, out.y - desired.y);
      }
    }

    // 2. Ray-march along anchor -> camera against solid walls & large rock/cliff cylinders so cliffs NEVER cover the view!
    const steps = 10;
    const margin = 0.48;
    let bestT = 1.0;
    for (let s = 2; s <= steps; s++) {
      const t = s / steps;
      const px = anchor.x + (out.x - anchor.x) * t;
      const py = anchor.y + (out.y - anchor.y) * t;
      const pz = anchor.z + (out.z - anchor.z) * t;
      let hit = false;

      for (let i = 0; i < this.staticBoxes.length; i++) {
        const b = this.staticBoxes[i];
        if (!b.active || !b.solidWall) continue;
        // Skip thin low stair curbs/rails so they don't aggressively zoom the camera on stairs
        if (b.tag === 'sripada_rail' || b.tag === 'valley_stair_rail') continue;
        if (
          px >= b.minX - margin &&
          px <= b.maxX + margin &&
          pz >= b.minZ - margin &&
          pz <= b.maxZ + margin &&
          py >= b.minY - margin &&
          py <= b.maxY + margin
        ) {
          hit = true;
          break;
        }
      }

      if (!hit) {
        for (let i = 0; i < this.staticCylinders.length; i++) {
          const c = this.staticCylinders[i];
          if (!c.active || c.radius < 1.35) continue; // Ignore skinny trees/NPCs/torches
          if (py < c.minY - margin || py > c.maxY + margin) continue;
          const dx = px - c.x;
          const dz = pz - c.z;
          const rr = c.radius + margin;
          if (dx * dx + dz * dz < rr * rr) {
            hit = true;
            break;
          }
        }
      }

      if (hit) {
        bestT = Math.max(0.24, (s - 1) / steps);
        break;
      }
    }

    if (bestT < 1.0) {
      out.x = anchor.x + (out.x - anchor.x) * bestT;
      out.y = anchor.y + (out.y - anchor.y) * bestT;
      out.z = anchor.z + (out.z - anchor.z) * bestT;
      // Re-verify stair floor clearance after pull-in
      if (!inCave) {
        const pullSurf = sampleSurfaceY(out.x, out.z, anchor.y);
        if (pullSurf > -Infinity && out.y < pullSurf + 1.35) {
          out.y = pullSurf + 1.35;
        }
      }
    }

    // 3. Keep camera comfortably beneath Ravana Cave's sculpted ceiling when exploring indoors!
    if (inCave && out.y > -10.8) {
      out.y = -10.8;
    }

    return { pos: out, lifted };
  }

  // Solid 3D Flight Collision Solver for Dandu Monara (cliffs, stupas, temples, mountains, trees, bridges & terrain!)
  resolveFlightCollisions(pos, vel, radius = 2.05) {
    let hit = false;
    let maxImpact = 0;
    let hitTag = '';
    const normal = new THREE.Vector3();
    const nAcc = new THREE.Vector3();

    for (let pass = 0; pass < 2; pass++) {
      // 1. Cylindrical landmarks, mountains, cliffs, lighthouse, stupas & rainforest trees
      for (let i = 0; i < this.staticCylinders.length; i++) {
        const c = this.staticCylinders[i];
        if (!c.active || c.tag === 'npc' || c.tag === 'pahana' || c.tag === 'bell') continue;
        if (pos.y + radius * 0.7 < c.minY || pos.y - radius * 0.75 > c.maxY) continue;
        const dx = pos.x - c.x;
        const dz = pos.z - c.z;
        const minDist = radius + c.radius;
        const dSq = dx * dx + dz * dz;
        if (dSq < minDist * minDist) {
          // If craft is near top of cylinder, gently lift over rim instead of harsh side slam
          if (pos.y > c.maxY - 1.1 && pos.y - radius * 0.75 <= c.maxY) {
            pos.y = c.maxY + radius * 0.85;
            nAcc.set(0, 1, 0);
          } else {
            const dist = dSq > 1e-5 ? Math.sqrt(dSq) : 0.01;
            const nx = dx / dist;
            const nz = dz / dist;
            pos.x = c.x + nx * minDist;
            pos.z = c.z + nz * minDist;
            nAcc.set(nx, 0.15, nz).normalize();
          }
          const into = -(vel.x * nAcc.x + vel.y * nAcc.y + vel.z * nAcc.z);
          if (into > maxImpact) {
            maxImpact = into;
            normal.copy(nAcc);
            hitTag = c.tag || 'rock';
          }
          hit = true;
        }
      }

      // 2. Solid building boxes, temple walls, fort bastions, bridge piers & roofs
      for (let i = 0; i < this.staticBoxes.length; i++) {
        const b = this.staticBoxes[i];
        if (!b.active) continue;
        // Skip valley floor box (handled smoothly by continuous terrain heightfield below)
        if (b.tag === 'valley') continue;
        // For walkable pads/floors, still prevent flying straight through solid elevated slabs!
        const cx = Math.max(b.minX, Math.min(pos.x, b.maxX));
        const cy = Math.max(b.minY, Math.min(pos.y, b.maxY));
        const cz = Math.max(b.minZ, Math.min(pos.z, b.maxZ));
        const dx = pos.x - cx;
        const dy = pos.y - cy;
        const dz = pos.z - cz;
        const dSq = dx * dx + dy * dy + dz * dz;
        if (dSq < radius * radius) {
          if (dSq > 1e-6) {
            const dist = Math.sqrt(dSq);
            const push = radius - dist;
            const nx = dx / dist;
            const ny = dy / dist;
            const nz = dz / dist;
            pos.x += nx * push;
            pos.y += ny * push;
            pos.z += nz * push;
            nAcc.set(nx, ny, nz);
          } else {
            // Inside box center — eject cleanly upward
            pos.y = b.maxY + radius;
            nAcc.set(0, 1, 0);
          }
          const into = -(vel.x * nAcc.x + vel.y * nAcc.y + vel.z * nAcc.z);
          if (into > maxImpact) {
            maxImpact = into;
            normal.copy(nAcc);
            hitTag = b.tag || 'structure';
          }
          hit = true;
        }
      }

      // 3. Sri Pada Sacred Peak Truncated Cone Slope (-168, -16..42, 128, base r=54 -> top r=11.6)
      if (pos.y > -16 && pos.y < 42.5) {
        const dx = pos.x - -168;
        const dz = pos.z - 128;
        const dist = Math.hypot(dx, dz);
        const hn = THREE.MathUtils.clamp((pos.y + 16) / 58, 0, 1);
        const coneR = THREE.MathUtils.lerp(54.0, 11.6, hn) + radius;
        if (dist < coneR && dist > 0.01) {
          const nx = dx / dist;
          const nz = dz / dist;
          pos.x = -168 + nx * coneR;
          pos.z = 128 + nz * coneR;
          pos.y += 0.35;
          nAcc.set(nx, 0.55, nz).normalize();
          const into = -(vel.x * nAcc.x + vel.y * nAcc.y + vel.z * nAcc.z);
          if (into > maxImpact) {
            maxImpact = into;
            normal.copy(nAcc);
            hitTag = 'sripada_peak';
          }
          hit = true;
        }
      }

      // 4. Sculpted Island Ground & Ocean Surface Clearance
      if (this.terrainHeightFn) {
        const ty = Math.max(-15.7, this.terrainHeightFn(pos.x, pos.z));
        if (pos.y < ty + 1.85) {
          pos.y = ty + 1.85;
          nAcc.set(0, 1, 0);
          const into = -vel.y;
          if (into > maxImpact) {
            maxImpact = into;
            normal.copy(nAcc);
            hitTag = 'ground';
          }
          hit = true;
        }
      }
    }

    return { hit, normal, impactSpeed: Math.max(0, maxImpact), tag: hitTag };
  }

  // Resolve horizontal cylinder (pos, radius, height) against solid walls, cylinders & resting boulders (2 passes!)
  resolveCharacterWalls(pos, radius, height) {
    for (let pass = 0; pass < 2; pass++) {
      for (let i = 0; i < this.staticBoxes.length; i++) {
        const b = this.staticBoxes[i];
        if (!b.active || !b.solidWall) continue;
        // Only collide horizontally if box overlaps character vertical span (skip step-up floors)
        if (b.maxY <= pos.y + 0.52 || b.minY >= pos.y + height) continue;

        const closestX = Math.max(b.minX, Math.min(pos.x, b.maxX));
        const closestZ = Math.max(b.minZ, Math.min(pos.z, b.maxZ));
        const dx = pos.x - closestX;
        const dz = pos.z - closestZ;
        const distSq = dx * dx + dz * dz;

        if (distSq < radius * radius) {
          if (distSq > 1e-6) {
            const dist = Math.sqrt(distSq);
            const push = radius - dist;
            pos.x += (dx / dist) * push;
            pos.z += (dz / dist) * push;
          } else {
            const penLeft = Math.abs(pos.x - b.minX);
            const penRight = Math.abs(b.maxX - pos.x);
            const penBack = Math.abs(pos.z - b.minZ);
            const penFront = Math.abs(b.maxZ - pos.z);
            const minPen = Math.min(penLeft, penRight, penBack, penFront);
            if (minPen === penLeft) pos.x = b.minX - radius;
            else if (minPen === penRight) pos.x = b.maxX + radius;
            else if (minPen === penBack) pos.z = b.minZ - radius;
            else pos.z = b.maxZ + radius;
          }
        }
      }

      // Resolve smooth cylindrical colliders (rainforest trees, palms, cliffs, lighthouse, stupas, NPCs)
      for (let i = 0; i < this.staticCylinders.length; i++) {
        const c = this.staticCylinders[i];
        if (!c.active) continue;
        if (c.maxY <= pos.y + 0.42 || c.minY >= pos.y + height) continue;
        const dx = pos.x - c.x;
        const dz = pos.z - c.z;
        const minDist = radius + c.radius;
        const distSq = dx * dx + dz * dz;
        if (distSq < minDist * minDist) {
          if (distSq > 1e-6) {
            const dist = Math.sqrt(distSq);
            const push = minDist - dist;
            pos.x += (dx / dist) * push;
            pos.z += (dz / dist) * push;
          } else {
            pos.z += minDist;
          }
        }
      }

      // Solid physical collision against resting granite boulders (never walk through boulders!)
      for (let i = 0; i < this.bodies.length; i++) {
        const body = this.bodies[i];
        if (!body.alive || body.isDebris || body.levitated) continue;
        if (Math.abs(body.pos.y - (pos.y + 0.7)) > 1.35) continue;
        const dx = pos.x - body.pos.x;
        const dz = pos.z - body.pos.z;
        const minDist = radius + body.radius;
        const distSq = dx * dx + dz * dz;
        if (distSq < minDist * minDist && distSq > 1e-6) {
          const dist = Math.sqrt(distSq);
          const push = minDist - dist;
          pos.x += (dx / dist) * push * 0.78;
          pos.z += (dz / dist) * push * 0.78;
          // Gently roll the heavy boulder away when Ravana leans into it!
          body.vel.x -= (dx / dist) * push * 4.5;
          body.vel.z -= (dz / dist) * push * 4.5;
        }
      }
    }
  }

  applyRadialImpulse(center, radius, strength, upwardBoost = 7.5) {
    for (let i = 0; i < this.bodies.length; i++) {
      const b = this.bodies[i];
      if (!b.alive) continue;
      _tmpV.subVectors(b.pos, center);
      const dist = _tmpV.length();
      if (dist < radius && dist > 0.001) {
        const falloff = 1 - dist / radius;
        _tmpV.normalize().multiplyScalar((strength * falloff) / Math.max(0.8, b.mass * 0.25));
        _tmpV.y += upwardBoost * falloff;
        b.vel.add(_tmpV);
        b.angVel.set(
          (Math.random() - 0.5) * 14 * falloff,
          (Math.random() - 0.5) * 14 * falloff,
          (Math.random() - 0.5) * 14 * falloff
        );
        b.grounded = false;
      }
    }
  }

  spawnShockwave(scene, ringMap, {
    center,
    maxRadius = 11,
    speed = 18,
    force = 22,
    owner = 'player',
    color = 0xffb347,
    yOffset = 0.16
  }) {
    const geo = new THREE.PlaneGeometry(2, 2);
    geo.rotateX(-Math.PI / 2);
    const mat = new THREE.MeshBasicMaterial({
      map: ringMap,
      color,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(center.x, center.y + yOffset, center.z);
    scene.add(mesh);

    const sw = {
      center: center.clone(),
      radius: 0.6,
      maxRadius,
      speed,
      force,
      owner,
      mesh,
      hitSet: new Set()
    };
    this.shockwaves.push(sw);
    if (owner === 'player') {
      this.applyRadialImpulse(center, maxRadius, force, 8.5);
    }
    return sw;
  }

  update(dt, scene) {
    // 1. Dynamic rigid bodies
    for (let i = this.bodies.length - 1; i >= 0; i--) {
      const b = this.bodies[i];
      if (!b.alive) {
        if (b.mesh && b.mesh.parent) b.mesh.parent.remove(b.mesh);
        this.bodies.splice(i, 1);
        continue;
      }

      if (b.life > 0) {
        b.age += dt;
        if (b.age > b.life - 0.8 && b.mesh) {
          const s = Math.max(0.01, (b.life - b.age) / 0.8);
          b.mesh.scale.setScalar(s);
        }
        if (b.age >= b.life) {
          b.alive = false;
          continue;
        }
      }

      if (b.hurled) {
        b.hurledTimer -= dt;
        if (b.hurledTimer <= 0) b.hurled = false;
      }

      if (!b.levitated) {
        b.vel.y += this.gravity * (b.hurled ? 0.38 : 1.0) * dt;
      }

      b.pos.addScaledVector(b.vel, dt);

      // Floor collision
      const groundY = this.getGroundHeight(b.pos.x, b.pos.z, b.pos.y - b.radius + 0.5, 1.4);
      if (groundY > -Infinity && b.pos.y - b.radius <= groundY) {
        b.pos.y = groundY + b.radius;
        if (b.vel.y < -1.8) {
          b.vel.y = -b.vel.y * b.restitution;
          b.vel.x *= b.friction;
          b.vel.z *= b.friction;
          b.angVel.multiplyScalar(0.76);
        } else {
          b.vel.y = 0;
          b.vel.x *= Math.pow(b.friction, dt * 16);
          b.vel.z *= Math.pow(b.friction, dt * 16);
          b.angVel.multiplyScalar(Math.pow(0.2, dt));
          b.grounded = true;
        }
      } else {
        b.grounded = false;
      }

      // Wall bounce
      for (let j = 0; j < this.staticBoxes.length; j++) {
        const box = this.staticBoxes[j];
        if (!box.active || !box.solidWall) continue;
        if (box.maxY <= b.pos.y - b.radius + 0.35 || box.minY >= b.pos.y + b.radius) continue;
        const cx = Math.max(box.minX, Math.min(b.pos.x, box.maxX));
        const cz = Math.max(box.minZ, Math.min(b.pos.z, box.maxZ));
        const dx = b.pos.x - cx;
        const dz = b.pos.z - cz;
        const dSq = dx * dx + dz * dz;
        if (dSq < b.radius * b.radius && dSq > 1e-6) {
          const d = Math.sqrt(dSq);
          const nx = dx / d;
          const nz = dz / d;
          b.pos.x += nx * (b.radius - d);
          b.pos.z += nz * (b.radius - d);
          const vn = b.vel.x * nx + b.vel.z * nz;
          if (vn < 0) {
            b.vel.x -= (1 + b.restitution) * vn * nx;
            b.vel.z -= (1 + b.restitution) * vn * nz;
          }
        }
      }

      // Despawn if fallen into lava chasm
      if (b.pos.y < -18) {
        if (b.isDebris) {
          b.alive = false;
          continue;
        } else if (b.throwable && b.spawnPos) {
          b.pos.copy(b.spawnPos);
          b.vel.set(0, 0, 0);
          b.hurled = false;
        }
      }

      // Sync visual transform
      if (b.mesh) {
        b.mesh.position.copy(b.pos);
        const speedAng = b.angVel.length();
        if (speedAng > 0.01) {
          _tmpV2.copy(b.angVel).divideScalar(speedAng);
          _tmpQ.setFromAxisAngle(_tmpV2, speedAng * dt);
          b.mesh.quaternion.premultiply(_tmpQ);
        }
      }
    }

    // 2. Body-vs-Body sphere collisions (for throwable boulders knocking each other!)
    for (let i = 0; i < this.bodies.length; i++) {
      const a = this.bodies[i];
      if (!a.alive || a.isDebris || a.levitated) continue;
      for (let j = i + 1; j < this.bodies.length; j++) {
        const b = this.bodies[j];
        if (!b.alive || b.isDebris || b.levitated) continue;
        _tmpV.subVectors(b.pos, a.pos);
        const dist = _tmpV.length();
        const minDist = a.radius + b.radius;
        if (dist < minDist && dist > 1e-4) {
          _tmpV.divideScalar(dist);
          const overlap = (minDist - dist) * 0.5;
          a.pos.addScaledVector(_tmpV, -overlap);
          b.pos.addScaledVector(_tmpV, overlap);
          const relVel = _tmpV2.subVectors(b.vel, a.vel).dot(_tmpV);
          if (relVel < 0) {
            const jImp = -(1 + 0.4) * relVel / (1 / a.mass + 1 / b.mass);
            a.vel.addScaledVector(_tmpV, -jImp / a.mass);
            b.vel.addScaledVector(_tmpV, jImp / b.mass);
          }
        }
      }
    }

    // 3. Shockwaves update
    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const sw = this.shockwaves[i];
      sw.radius += sw.speed * dt;
      const t = sw.radius / sw.maxRadius;
      sw.mesh.scale.setScalar(sw.radius);
      sw.mesh.material.opacity = Math.max(0, (1 - t) * 0.95);
      if (sw.radius >= sw.maxRadius) {
        scene.remove(sw.mesh);
        sw.mesh.geometry.dispose();
        sw.mesh.material.dispose();
        this.shockwaves.splice(i, 1);
      }
    }
  }
}

// Real-time Verlet Cloth Cape Mesh Simulator
export class VerletCape {
  constructor(material, cols = 6, rows = 8, width = 0.88, length = 1.48) {
    this.cols = cols;
    this.rows = rows;
    this.width = width;
    this.length = length;
    this.segX = width / (cols - 1);
    this.segY = length / (rows - 1);

    this.points = [];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const u = c / (cols - 1) - 0.5;
        const flare = 1 + (r / (rows - 1)) * 0.35; // royal flared hem
        const p = new THREE.Vector3(u * width * flare, -r * this.segY, 0);
        this.points.push({
          pos: p.clone(),
          prev: p.clone(),
          pinned: r === 0,
          localX: u * width * 0.82
        });
      }
    }

    this.geometry = new THREE.PlaneGeometry(width, length, cols - 1, rows - 1);
    this.mesh = new THREE.Mesh(this.geometry, material);
    this.mesh.castShadow = false; // Saves shadow pass skinning/vertex upload cost on mobile!
    this.mesh.frustumCulled = false;
    this.time = 0;
    this._frameTick = 0;
  }

  reset(anchorPos, forwardDir) {
    const right = _tmpV.crossVectors(_upAxis, forwardDir).normalize();
    for (let r = 0; r < this.rows; r++) {
      for (let c = 0; c < this.cols; c++) {
        const pt = this.points[r * this.cols + c];
        pt.pos.copy(anchorPos)
          .addScaledVector(right, pt.localX)
          .addScaledVector(forwardDir, -0.18 - r * 0.08);
        pt.pos.y -= r * this.segY;
        pt.prev.copy(pt.pos);
      }
    }
  }

  update(dt, anchorPos, forwardDir, playerVel, surgeActive = false) {
    this.time += dt;
    this._frameTick++;
    const clampedDt = Math.min(dt, 0.033);
    const right = _tmpV.crossVectors(_upAxis, forwardDir).normalize();

    // Update top pinned row attached to Ravana's shoulders
    for (let c = 0; c < this.cols; c++) {
      const pt = this.points[c];
      pt.pos.copy(anchorPos)
        .addScaledVector(right, pt.localX)
        .addScaledVector(forwardDir, -0.22);
      pt.prev.copy(pt.pos);
    }

    // Verlet integration with volcanic mountain wind + Dashanan upward energy draft
    const windStrength = surgeActive ? 7.5 : 3.2;
    for (let i = this.cols; i < this.points.length; i++) {
      const pt = this.points[i];
      const vx = (pt.pos.x - pt.prev.x) * 0.93;
      const vy = (pt.pos.y - pt.prev.y) * 0.93;
      const vz = (pt.pos.z - pt.prev.z) * 0.93;

      pt.prev.copy(pt.pos);

      const wave = Math.sin(this.time * 5.2 + i * 0.55) * windStrength;
      const ax = -forwardDir.x * (windStrength + Math.abs(wave) * 0.45) - playerVel.x * 0.35 + right.x * wave * 0.4;
      const ay = surgeActive ? -4.5 + Math.sin(this.time * 9 + i) * 3.5 : -17.5;
      const az = -forwardDir.z * (windStrength + Math.abs(wave) * 0.45) - playerVel.z * 0.35 + right.z * wave * 0.4;

      pt.pos.x += vx + ax * clampedDt * clampedDt;
      pt.pos.y += vy + ay * clampedDt * clampedDt;
      pt.pos.z += vz + az * clampedDt * clampedDt;
    }

    // Distance constraints (2 iterations — silky smooth & 33% faster on mobile!)
    for (let iter = 0; iter < 2; iter++) {
      for (let r = 0; r < this.rows; r++) {
        for (let c = 0; c < this.cols; c++) {
          const idx = r * this.cols + c;
          const p1 = this.points[idx];
          // Vertical
          if (r < this.rows - 1) {
            this._satisfy(p1, this.points[idx + this.cols], this.segY);
          }
          // Horizontal
          if (c < this.cols - 1) {
            const flare = 1 + (r / (this.rows - 1)) * 0.35;
            this._satisfy(p1, this.points[idx + 1], this.segX * flare);
          }
        }
      }
      // Keep cape behind torso cylinder
      for (let i = this.cols; i < this.points.length; i++) {
        const pt = this.points[i];
        const dx = pt.pos.x - anchorPos.x;
        const dz = pt.pos.z - anchorPos.z;
        const forwardDot = dx * forwardDir.x + dz * forwardDir.z;
        if (forwardDot > -0.18) {
          const push = forwardDot + 0.18;
          pt.pos.x -= forwardDir.x * push;
          pt.pos.z -= forwardDir.z * push;
        }
        // Floor clamp
        if (pt.pos.y < anchorPos.y - 1.52) {
          pt.pos.y = anchorPos.y - 1.52;
        }
      }
    }

    // Push positions to Three.js geometry
    const posAttr = this.geometry.attributes.position;
    for (let i = 0; i < this.points.length; i++) {
      const p = this.points[i].pos;
      posAttr.setXYZ(i, p.x, p.y, p.z);
    }
    posAttr.needsUpdate = true;
    if ((this._frameTick & 1) === 0) {
      this.geometry.computeVertexNormals();
    }
  }

  _satisfy(p1, p2, targetDist) {
    const dx = p2.pos.x - p1.pos.x;
    const dy = p2.pos.y - p1.pos.y;
    const dz = p2.pos.z - p1.pos.z;
    const d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-5;
    const diff = (d - targetDist) / d;
    if (p1.pinned) {
      p2.pos.x -= dx * diff;
      p2.pos.y -= dy * diff;
      p2.pos.z -= dz * diff;
    } else {
      const h = diff * 0.5;
      p1.pos.x += dx * h;
      p1.pos.y += dy * h;
      p1.pos.z += dz * h;
      p2.pos.x -= dx * h;
      p2.pos.y -= dy * h;
      p2.pos.z -= dz * h;
    }
  }
}
