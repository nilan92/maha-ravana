import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { buildSriLankanLandmarks } from './landmarks.js';
import { attachGroundVariation, attachWind, setFidelityScale, tickRealism } from '../engine/realism.js';

export class SigiriyaWorld {
  constructor(scene, physics, mats, options = {}) {
    this.scene = scene;
    this.physics = physics;
    this.mats = mats;
    this.mobile = !!options.mobile;
    this.backend = options.backend || 'webgl';

    this.torches = [];
    this.peacocks = [];
    this.eagles = [];
    this.elephants = [];
    this.palmFronds = [];
    this.skyRings = [];
    this.landmarks = [];
    this.sriPadaStages = [];
    this.gates = [];
    this.waterfallMesh = null;
    this.ravanaFallsMesh = null;
    this.clouds = [];
    this.mistLayers = [];
    this.culturalSpots = [];
    this.floatingLotuses = [];
    this.waterRipples = [];
    this._lastRippleTime = 0;
    this.fireflies = null;
    this.beaconGroup = null;
    this.time = 0;

    this._buildGoldenHourSkyAndLighting();
    this._buildEmeraldValleyAndMountains();
    this._buildSigiriyaFortress();
    this._buildOpenWorldLandmarks();
    this._buildCulturalInteractions();
    this._buildFloraAndFauna();
    this._buildInstancedGrass();
    this._buildAtmosphereCloudsAndMist();
    this._buildSkyRings();
    this._buildWaypointBeacon();
    this._buildFireflies();
    this._buildMotes();
  }

  setFidelity(hd) {
    this.hd = hd;
    setFidelityScale(hd);
    this.keyLight.castShadow = hd;
    const size = hd ? (this.mobile ? 1024 : 2048) : 512;
    this.keyLight.shadow.mapSize.set(size, size);
    this.keyLight.shadow.radius = hd ? (this.mobile ? 2.2 : 3.5) : 1;
    if (this.keyLight.shadow.map) {
      this.keyLight.shadow.map.dispose();
      this.keyLight.shadow.map = null;
    }
    if (this.motes) this.motes.geometry.setDrawRange(0, hd ? 72 : 16);
    if (this.moonTank && this.currentVista === 'moonlit') {
      const mirror = hd && !!this.moonTank.reflector && this.backend !== 'webgpu';
      if (this.moonTank.reflector) this.moonTank.reflector.visible = mirror;
      this.moonTank.fake.visible = !mirror;
      if (this.moonTank.shine) this.moonTank.shine.visible = !mirror;
    }
  }

  _buildMotes() {
    const count = 72;
    const positions = new Float32Array(count * 3);
    this._moteSeed = [];
    for (let i = 0; i < count; i++) {
      const seed = {
        x: (Math.random() - 0.5) * 22,
        y: 0.35 + Math.random() * 5.5,
        z: (Math.random() - 0.5) * 22,
        speed: 0.15 + Math.random() * 0.45,
        phase: Math.random() * Math.PI * 2
      };
      this._moteSeed.push(seed);
      positions[i * 3] = seed.x;
      positions[i * 3 + 1] = seed.y;
      positions[i * 3 + 2] = seed.z;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setDrawRange(0, this.mobile ? 16 : 72);
    const mat = new THREE.PointsMaterial({
      color: 0xe6d2a6,
      size: 0.16,
      map: this.mats.glowMap,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      sizeAttenuation: true
    });
    this.motes = new THREE.Points(geo, mat);
    this.motes.frustumCulled = false;
    this.scene.add(this.motes);
    this._buildNightSky();
    this._buildRain();
  }

  _buildNightSky() {
    const night = new THREE.Group();
    night.visible = false;
    const moonMat = new THREE.SpriteMaterial({
      map: this.mats.glowMap,
      color: 0xfffdf8,
      transparent: true,
      opacity: 1,
      fog: false,
      depthWrite: false
    });
    const moon = new THREE.Sprite(moonMat);
    moon.position.set(-52, 22, -96);
    moon.scale.set(16, 16, 1);
    night.add(moon);
    const halo = new THREE.Sprite(moonMat.clone());
    halo.material.blending = THREE.AdditiveBlending;
    halo.material.opacity = 0.45;
    halo.material.color.set(0xc9d6ff);
    halo.position.copy(moon.position);
    halo.scale.set(52, 52, 1);
    night.add(halo);
    const count = this.mobile ? 180 : 420;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.random() * Math.PI * 0.45;
      const radius = 300;
      positions[i * 3] = Math.cos(theta) * Math.sin(phi) * radius;
      positions[i * 3 + 1] = 40 + Math.cos(phi) * 160;
      positions[i * 3 + 2] = Math.sin(theta) * Math.sin(phi) * radius - 40;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const stars = new THREE.Points(
      geo,
      new THREE.PointsMaterial({
        color: 0xf7fbff,
        size: 0.55,
        transparent: true,
        opacity: 0.85,
        depthWrite: false,
        fog: false,
        sizeAttenuation: true
      })
    );
    night.add(stars);
    this.scene.add(night);
    this.nightSky = night;
  }

  _buildRain() {
    const count = this.mobile ? 80 : 200;
    const positions = new Float32Array(count * 3);
    this._rainSeed = [];
    for (let i = 0; i < count; i++) {
      const seed = {
        x: (Math.random() - 0.5) * 36,
        y: Math.random() * 18,
        z: (Math.random() - 0.5) * 36,
        speed: 12 + Math.random() * 10
      };
      this._rainSeed.push(seed);
      positions.set([seed.x, seed.y, seed.z], i * 3);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    this.rain = new THREE.Points(
      geo,
      new THREE.PointsMaterial({
        color: 0xd5dee8,
        size: 0.08,
        transparent: true,
        opacity: 0.45,
        depthWrite: false
      })
    );
    this.rain.visible = false;
    this.rain.frustumCulled = false;
    this.scene.add(this.rain);
  }

  _buildGoldenHourSkyAndLighting() {
    // Dreamy, Majestic Sri Lankan Golden-Afternoon Tropical Sky & Painterly Horizon Haze!
    this.scene.background = new THREE.Color(0x5288ce);
    this.scene.fog = new THREE.FogExp2(0xb7c4c2, 0.00225);

    const skyC = document.createElement('canvas');
    skyC.width = 512;
    skyC.height = 256;
    const ctx = skyC.getContext('2d');
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0.0, '#1e4f9e');
    grad.addColorStop(0.32, '#4c88d4');
    grad.addColorStop(0.56, '#9fc4ec');
    grad.addColorStop(0.74, '#f6cda8');
    grad.addColorStop(0.88, '#ffe2aa');
    grad.addColorStop(0.96, '#ffeec4');
    grad.addColorStop(1.0, '#7c9a72');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 256);

    // Soft dreamy golden-rose & ivory cumulus wisps painted across the tropical sky
    for (let i = 0; i < 64; i++) {
      const cx = (i * 89) % 512;
      const cy = 62 + ((i * 37) % 120);
      const rx = 26 + ((i * 19) % 68);
      const ry = 6 + ((i * 11) % 14);
      ctx.fillStyle =
        i % 3 === 0
          ? 'rgba(255, 250, 238, 0.28)'
          : i % 3 === 1
            ? 'rgba(255, 224, 184, 0.24)'
            : 'rgba(255, 206, 178, 0.16)';
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    const skyTex = new THREE.CanvasTexture(skyC);
    skyTex.colorSpace = THREE.SRGBColorSpace;
    this.skyDome = new THREE.Mesh(
      new THREE.SphereGeometry(380, this.mobile ? 20 : 28, this.mobile ? 12 : 18),
      new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false })
    );
    this.scene.add(this.skyDome);

    // Radiant Dreamy Sun & Soft Volumetric Golden God-Rays slanting across Sigiriya!
    this.sunSprite = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: this.mats.glowMap,
        color: 0xffe8a8,
        transparent: true,
        opacity: 0.96,
        blending: THREE.AdditiveBlending,
        fog: false
      })
    );
    this.sunOffset = new THREE.Vector3(34, 52, -34);
    this.sunSprite.position.copy(this.sunOffset).normalize().multiplyScalar(300);
    this.sunSprite.scale.set(78, 78, 1);
    this.scene.add(this.sunSprite);

    const rayMat = new THREE.MeshBasicMaterial({
      map: this.mats.mistMap,
      color: 0xffe2a4,
      transparent: true,
      opacity: 0.14,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    this.godRays = [];
    const rayGeo = new THREE.ConeGeometry(9.5, 52, 12, 1, true);
    for (const [rx, ry, rz] of [[-12, 18, 4], [14, 22, -24], [-96, 6, -46]]) {
      const ray = new THREE.Mesh(rayGeo, rayMat);
      ray.position.set(rx, ry, rz);
      ray.rotation.set(0.24, 0, -0.32);
      this.scene.add(ray);
      this.godRays.push(ray);
    }

    // God-of-War Inspired Dramatic Golden-Afternoon Sunlight + Cool Highland Sky Rim Rig (Optimized!)
    this.hemiLight = new THREE.HemisphereLight(0xd4ebff, 0x3c5234, 1.62);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight(0xffe0b0, 3.45);
    this.keyLight.position.set(44, 54, -38);
    this.keyLight.castShadow = !this.mobile;
    const shadowSize = this.mobile ? 512 : 2048;
    this.keyLight.shadow.mapSize.set(shadowSize, shadowSize);
    this.keyLight.shadow.radius = this.mobile ? 1 : 3.5;
    this.keyLight.shadow.camera.near = 6;
    this.keyLight.shadow.camera.far = 195;
    const d = 44;
    this.keyLight.shadow.camera.left = -d;
    this.keyLight.shadow.camera.right = d;
    this.keyLight.shadow.camera.top = d;
    this.keyLight.shadow.camera.bottom = -d;
    this.keyLight.shadow.bias = -0.0006;
    this.keyLight.shadow.normalBias = 0.025;
    this.scene.add(this.keyLight);
    this.scene.add(this.keyLight.target);

    // Cool cinematic sky rim light sculpting silhouettes, cliff edges & Ravana's armor!
    this.rimLight = new THREE.DirectionalLight(0x8ec4ff, 1.15);
    this.rimLight.position.set(-40, 26, 46);
    this.scene.add(this.rimLight);
    this.scene.add(this.rimLight.target);

    const haze = new THREE.Mesh(
      new THREE.CylinderGeometry(210, 280, 90, this.mobile ? 16 : 28, 1, true),
      new THREE.MeshBasicMaterial({
        color: 0xc5d4dc,
        transparent: true,
        opacity: 0.16,
        side: THREE.BackSide,
        depthWrite: false,
        fog: false
      })
    );
    haze.position.set(0, 18, -40);
    this.scene.add(haze);
    this.horizonHaze = haze;
  }

  _buildEmeraldValleyAndMountains() {
    // 1. SCULPTED VERTEX-COLORED HELADIVA ISLAND TERRAIN (1 draw call — rolling hills, ochre trails, paddy clearings & golden sandy coast!)
    const clearZones = [
      [0, -24, 62],      // Sigiriya Water Gardens, Lion Rock & Valley Staircase
      [96, -126, 36],    // Pidurangala
      [88, 18, 46],      // Dalada Maligawa & Kandy Lake
      [-118, 48, 46],    // Nine Arch Bridge & Ella
      [-96, -138, 72],   // Ruwanwelisaya, the bodhi tree, and the moonlit tank
      [-168, 128, 66],   // Sri Pada Peak
      [-104, 128, 22],   // Sri Pada Stage 1 Makara Thorana Trailhead Clearing!
      [-112, -42, 40],   // Ravana Falls & Cave
      [0, 162, 62],      // Galle Fort & Golden Beach
      [0, -172, 42],     // Dambulla Rock Temple
      [168, -56, 36]     // Koneswaram & Swami Rock
    ];
    const smoothstep = (e0, e1, x) => {
      const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0)));
      return t * t * (3 - 2 * t);
    };
    const fbm = (x, z) =>
      Math.sin(x * 0.022 + 0.4) * Math.cos(z * 0.021 - 0.3) * 0.55 +
      Math.sin(x * 0.053 - z * 0.041) * 0.28 +
      Math.cos(x * 0.11 + z * 0.095) * 0.14;

    // Shared exact height sampler for BOTH the 3D sculpted terrain mesh AND the physics ground solver!
    this.getTerrainHeight = (wx, wz) => {
      let wild = 1.0;
      for (let c = 0; c < clearZones.length; c++) {
        const [cx, cz, cr] = clearZones[c];
        const d = Math.hypot(wx - cx, wz - cz);
        wild = Math.min(wild, smoothstep(cr * 0.72, cr * 1.18, d));
      }
      const n = fbm(wx, wz);
      const distCenter = Math.hypot(wx, wz + 10);
      const coastMask = smoothstep(178, 212, distCenter);
      let h = Math.max(0, (n + 0.35) * 4.8) * wild * (1 - coastMask);
      h -= coastMask * 1.1;
      return -16 + h;
    };
    this.physics.setTerrainHeightFn((x, z) => this.getTerrainHeight(x, z));

    const valleyGeo = new THREE.PlaneGeometry(580, 580, 96, 96);
    valleyGeo.rotateX(-Math.PI / 2);
    const vPos = valleyGeo.attributes.position;
    const vColors = new Float32Array(vPos.count * 3);
    const col = new THREE.Color();

    for (let i = 0; i < vPos.count; i++) {
      const lx = vPos.getX(i);
      const lz = vPos.getZ(i);
      const wx = lx;
      const wz = lz - 40;

      const worldY = this.getTerrainHeight(wx, wz);
      const n = fbm(wx, wz);
      const distCenter = Math.hypot(wx, wz + 10);
      const coastMask = smoothstep(178, 212, distCenter);

      vPos.setY(i, worldY + 16);

      // Natural Sri Lankan Biome Vertex Tinting (Lush Jungle -> Sunlit Paddy Greens -> Ochre Trails -> Golden Coastal Sand!)
      const trailMask =
        1 - smoothstep(4, 14, Math.abs(wx - Math.sin(wz * 0.025) * 14)) * (wz > 18 && wz < 132 ? 1 : 0);
      if (coastMask > 0.32) {
        col.setRGB(
          THREE.MathUtils.lerp(0.66, 0.96, coastMask),
          THREE.MathUtils.lerp(0.76, 0.84, coastMask),
          THREE.MathUtils.lerp(0.46, 0.58, coastMask)
        );
      } else if (trailMask > 0.35) {
        // Warm terracotta Sri Lankan laterite footpath leading south from Sigiriya!
        col.setRGB(0.86, 0.66, 0.46).lerp(new THREE.Color(0.58, 0.78, 0.44), 1 - trailMask);
      } else {
        // Rich sun-dappled rainforest greens & sunlit highland moss
        const lush = 0.5 + 0.5 * n;
        col.setRGB(
          0.46 + lush * 0.24,
          0.66 + lush * 0.26,
          0.34 + lush * 0.14
        );
      }
      vColors[i * 3] = col.r;
      vColors[i * 3 + 1] = col.g;
      vColors[i * 3 + 2] = col.b;
    }
    const stride = 97;
    for (let iz = 1; iz < 96; iz++) {
      for (let ix = 1; ix < 96; ix++) {
        const i = iz * stride + ix;
        const y = vPos.getY(i);
        const avg =
          (vPos.getY(i - 1) + vPos.getY(i + 1) + vPos.getY(i - stride) + vPos.getY(i + stride)) * 0.25;
        const crease = Math.max(0, avg - y);
        const shade = Math.max(0.68, 1 - crease * 0.42);
        vColors[i * 3] *= shade;
        vColors[i * 3 + 1] *= shade;
        vColors[i * 3 + 2] *= shade;
      }
    }
    valleyGeo.setAttribute('color', new THREE.BufferAttribute(vColors, 3));
    valleyGeo.computeVertexNormals();
    attachGroundVariation(this.mats.jungleFloor);

    this.mats.jungleFloor.vertexColors = true;
    this.mats.jungleFloor.color.setHex(0xffffff);
    this.mats.jungleFloor.needsUpdate = true;
    const valley = new THREE.Mesh(valleyGeo, this.mats.jungleFloor);
    valley.position.set(0, -16, -40);
    valley.receiveShadow = true;
    this.scene.add(valley);
    // Solid physics collider for the entire open-world emerald valley floor!
    this.physics.addStaticBox(0, -18, -40, 560, 4, 560, { isFloor: true, solidWall: false, tag: 'valley' });

    // 2. SCULPTED SERRATED SRI LANKAN KNUCKLES & CENTRAL HIGHLAND MOUNTAINS (Merged into 1 vertex-colored draw call!)
    const mtnGeos = [];
    const mountains = [
      [-185, -16, -195, 92, 74],
      [185, -16, -188, 96, 78],
      [-220, -16, -48, 86, 62],
      [218, -16, -38, 88, 66],
      [0, -16, -248, 122, 88],
      [-232, -16, 192, 82, 54], // Cleanly behind Sri Pada (-168, 42, 128) so its summit is 100% open & landable!
      [164, -16, 132, 86, 58]
    ];
    mountains.forEach(([mx, my, mz, r, h], mIdx) => {
      const mGeo = new THREE.ConeGeometry(r, h, 36, 14, true);
      mGeo.translate(0, h * 0.5, 0);
      const pos = mGeo.attributes.position;
      const mCols = new Float32Array(pos.count * 3);
      for (let i = 0; i < pos.count; i++) {
        let vx = pos.getX(i);
        let vy = pos.getY(i);
        let vz = pos.getZ(i);
        const hn = Math.max(0, Math.min(1, vy / h));
        const ang = Math.atan2(vz, vx);
        // Multi-peak serrated Knuckles-style mountain range silhouette with carved river gullies!
        const spur1 = Math.sin(ang * 3.0 + mIdx * 1.4) * 0.34;
        const spur2 = Math.cos(ang * 5.0 - hn * 3.2 + mIdx) * 0.18;
        const crag = Math.sin((vx + mx) * 0.055) * Math.cos((vz + mz) * 0.055) * 9.5;
        const radialScale = 0.8 + spur1 + spur2;
        vx *= radialScale;
        vz *= radialScale;
        // Double-ridge highland profile (asymmetric natural peaks, never a simple pyramid!)
        const subPeak = Math.max(0, Math.sin(ang * 2.0 + mIdx) * 14 * (1 - hn) * hn * 4);
        vy = Math.max(0, vy * (1 - 0.22 * hn * hn) + crag * hn + subPeak);
        pos.setXYZ(i, vx + mx, vy + my, vz + mz);

        // Altitude & Slope Vertex Coloring: Deep Jungle Base -> Cloud Forest -> Exposed Gneiss Rock -> Sunlit Highland Crest!
        const rockBand = smoothstep(0.42, 0.76, hn) * (0.45 + 0.55 * Math.abs(Math.sin(ang * 6 + mIdx)));
        const baseCol = new THREE.Color(0x285230);
        const midCol = new THREE.Color(0x3a6a4c);
        const rockCol = new THREE.Color(0x887d6d);
        const crestCol = new THREE.Color(0x769054);
        col.copy(baseCol).lerp(midCol, smoothstep(0.08, 0.52, hn));
        col.lerp(rockCol, rockBand * 0.72);
        col.lerp(crestCol, smoothstep(0.7, 1.0, hn) * 0.58);
        mCols[i * 3] = col.r;
        mCols[i * 3 + 1] = col.g;
        mCols[i * 3 + 2] = col.b;
      }
      mGeo.setAttribute('color', new THREE.BufferAttribute(mCols, 3));
      mGeo.computeVertexNormals();
      mtnGeos.push(mGeo);
    });
    const mergedMtns = mergeGeometries(mtnGeos);
    mtnGeos.forEach((g) => g.dispose());
    const mtnMat = new THREE.MeshStandardMaterial({
      map: this.mats.jungleMap,
      vertexColors: true,
      roughness: 0.9,
      metalness: 0.03
    });
    const mtnMesh = new THREE.Mesh(mergedMtns, mtnMat);
    mtnMesh.receiveShadow = true;
    this.scene.add(mtnMesh);
    // Solid mountain-base boundary colliders so Ravana can never walk inside the surrounding Knuckles ranges!
    mountains.forEach(([mx, , mz, r]) => {
      this.physics.addStaticCylinder(mx, mz, -18, 52, r * 0.64, 'mountain');
    });

    // 3. WINDING MAHAWELI-INSPIRED TROPICAL RIVER (with Natural Sandy Riverbanks!) & TERRACED PADDY FIELDS
    const riverPts = [
      new THREE.Vector3(-96, -15.82, -44),
      new THREE.Vector3(-68, -15.82, -12),
      new THREE.Vector3(-56, -15.82, 36),
      new THREE.Vector3(-28, -15.82, 74),
      new THREE.Vector3(24, -15.82, 78),
      new THREE.Vector3(64, -15.82, 48),
      new THREE.Vector3(112, -15.82, 62),
      new THREE.Vector3(168, -15.82, 84)
    ];
    const riverCurve = new THREE.CatmullRomCurve3(riverPts);
    const buildRibbon = (halfW, yOff) => {
      const rSegs = 60;
      const rPos = [];
      const rUvs = [];
      const rIdx = [];
      for (let i = 0; i <= rSegs; i++) {
        const t = i / rSegs;
        const pt = riverCurve.getPoint(t);
        const tan = riverCurve.getTangent(t);
        const nx = -tan.z;
        const nz = tan.x;
        const w = halfW * (0.85 + Math.sin(t * Math.PI * 3) * 0.22);
        const gy = Math.max(-15.9, this.getTerrainHeight(pt.x, pt.z));
        rPos.push(pt.x - nx * w, gy + yOff, pt.z - nz * w);
        rPos.push(pt.x + nx * w, gy + yOff, pt.z + nz * w);
        rUvs.push(0, t * 14, 1, t * 14);
        if (i < rSegs) {
          const b = i * 2;
          rIdx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
        }
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(rPos, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(rUvs, 2));
      geo.setIndex(rIdx);
      geo.computeVertexNormals();
      return geo;
    };
    const riverBankMat = new THREE.MeshStandardMaterial({ color: 0xc29c64, roughness: 0.92 });
    const riverBankMesh = new THREE.Mesh(buildRibbon(7.6, 0.08), riverBankMat);
    riverBankMesh.receiveShadow = true;
    this.scene.add(riverBankMesh);
    const riverMesh = new THREE.Mesh(buildRibbon(5.4, 0.16), this.mats.pondWater);
    this.scene.add(riverMesh);

    // Sunlit Terraced Sri Lankan Rice Paddy Fields (Kumburu) nestled east & west of the valley!
    const paddyZones = [
      { x: 46, z: 32, rot: 0.25 },
      { x: -64, z: -78, rot: -0.35 }
    ];
    const paddyColors = [0x6ea634, 0x82b83a, 0x9bc240, 0x5c9630];
    paddyZones.forEach((pz) => {
      const pg = new THREE.Group();
      pg.position.set(pz.x, -15.9, pz.z);
      pg.rotation.y = pz.rot;
      for (let tier = 0; tier < 4; tier++) {
        const terrace = new THREE.Mesh(
          new THREE.BoxGeometry(26 - tier * 3.5, 0.34, 6.2),
          new THREE.MeshStandardMaterial({ color: paddyColors[tier], roughness: 0.62, metalness: 0.08 })
        );
        terrace.position.set(0, tier * 0.32 + 0.12, tier * 5.6 - 8);
        terrace.receiveShadow = true;
        pg.add(terrace);
      }
      this.scene.add(pg);
    });

    // 4. 260 LUSH MULTI-LAYERED TROPICAL RAINFOREST TREES (2 InstancedMeshes with rich per-tree color tinting!)
    const treeTrunkGeo = new THREE.CylinderGeometry(0.32, 0.56, 5.4, 6);
    treeTrunkGeo.translate(0, 2.7, 0);

    // Multi-tiered organic rainforest umbrella canopy (3 crisp low-poly leafy clusters -> blazing 60 FPS on mobile!)
    const canopyLobes = [
      [0, 6.2, 0, 2.9, 1.45, 2.9],
      [-1.7, 5.2, 1.1, 2.1, 1.2, 2.1],
      [1.8, 5.4, -0.9, 2.2, 1.25, 2.2]
    ];
    const lobeGeos = canopyLobes.map(([lx, ly, lz, sx, sy, sz]) => {
      const g = new THREE.IcosahedronGeometry(1.0, 0);
      g.scale(sx, sy, sz);
      g.translate(lx, ly, lz);
      return g;
    });
    const treeCanopyGeo = mergeGeometries(lobeGeos);
    lobeGeos.forEach((g) => g.dispose());

    const treeTransforms = [];
    const treeTints = [];
    const dummy = new THREE.Object3D();
    const palette = [0x2d6b2e, 0x3b7c32, 0x4b8f38, 0x265e32, 0x5c9436, 0x36723a];

    for (let i = 0; i < 520; i++) {
      const goldenA = i * 2.39996;
      const dist = 38 + Math.sqrt(i / 520) * 150;
      const tx = Math.cos(goldenA) * dist;
      const tz = -22 + Math.sin(goldenA) * dist;
      // Keep landmark clearings, river channel & coastal beach completely clean!
      if (clearZones.some(([cx, cz, cr]) => Math.hypot(tx - cx, tz - cz) < cr * 0.78)) continue;
      if (Math.hypot(tx, tz + 10) > 184) continue;
      if (Math.abs(tx) < 12 && tz > 16 && tz < 130) continue; // keep southern footpath clear
      if (treeTransforms.length >= (this.mobile ? 150 : 340)) break;

      const sc = 0.85 + ((i * 19) % 10) * 0.11;
      const gy = this.getTerrainHeight(tx, tz);
      dummy.position.set(tx, gy - 0.25, tz);
      dummy.rotation.set(0, goldenA, (Math.sin(i) * 0.04));
      dummy.scale.set(sc, sc * (0.9 + (i % 3) * 0.14), sc);
      dummy.updateMatrix();
      treeTransforms.push(dummy.matrix.clone());
      treeTints.push(new THREE.Color(palette[i % palette.length]));
      // Solid trunk collider so Ravana never walks through any rainforest tree!
      this.physics.addStaticCylinder(tx, tz, gy - 1.5, gy + 6.5 * sc, 0.52 * sc, 'tree');
    }

    this.treeSpots = treeTransforms.map((m) => {
      const p = new THREE.Vector3();
      const q = new THREE.Quaternion();
      const s = new THREE.Vector3();
      m.decompose(p, q, s);
      return {
        x: p.x,
        y: p.y,
        z: p.z,
        yaw: Math.atan2(2 * (q.w * q.y + q.x * q.z), 1 - 2 * (q.y * q.y + q.z * q.z)),
        scale: s.y
      };
    });

    const trunkInst = new THREE.InstancedMesh(treeTrunkGeo, this.mats.palmBark, treeTransforms.length);
    const canopyMat = new THREE.MeshStandardMaterial({
      map: this.mats.jungleMap,
      roughness: 0.78,
      metalness: 0.02
    });
    attachWind(canopyMat, 0.035);
    const canopyInst = new THREE.InstancedMesh(treeCanopyGeo, canopyMat, treeTransforms.length);
    treeTransforms.forEach((m, idx) => {
      trunkInst.setMatrixAt(idx, m);
      canopyInst.setMatrixAt(idx, m);
      canopyInst.setColorAt(idx, treeTints[idx]);
    });
    trunkInst.instanceMatrix.needsUpdate = true;
    canopyInst.instanceMatrix.needsUpdate = true;
    canopyInst.instanceColor.needsUpdate = true;
    this.scene.add(trunkInst);
    this.scene.add(canopyInst);
    this.forestTrunk = trunkInst;
    this.forestCanopy = canopyInst;

    // 5. ICONIC SIGIRIYA LION ROCK MESA (Accurate Towering Concave-Overhang Gneiss Monolith + Mirror Wall Gallery!)
    // Positioned cleanly at z=-59.5 (top radius 21.2 -> front rim at z=-38.3, ZERO rock ever protruding at top of stairs!)
    const rockGeo = new THREE.CylinderGeometry(21.2, 29.2, 29.0, 32, 12);
    const rVerts = rockGeo.attributes.position;
    for (let i = 0; i < rVerts.count; i++) {
      const vx = rVerts.getX(i);
      const vy = rVerts.getY(i);
      const vz = rVerts.getZ(i);
      const hn = (vy + 14.5) / 29.0; // 0 bottom .. 1 summit
      // Keep top rim flat and south stairway corridor (|vx| < 9 && vz > 10) 100% flush with zero protruding rock!
      if (vy < 13.9 && vy > -14.2) {
        const ang = Math.atan2(vz, vx);
        const isStairFront = Math.abs(vx) < 9.5 && vz > 10;
        const rib = isStairFront ? 0 : Math.sin(ang * 10) * 1.1 + Math.cos(ang * 17 + vy * 0.22) * 0.65;
        // Iconic Sigiriya steep vertical mid-waist & subtle crowning gneiss brow on East/West/North faces
        const brow = isStairFront ? 1.0 : 1.0 - Math.sin(hn * Math.PI) * 0.08 + (hn > 0.72 ? (hn - 0.72) * 0.22 : 0);
        const rad = Math.hypot(vx, vz);
        if (rad > 1) {
          const s = ((rad + rib) / rad) * brow;
          rVerts.setX(i, vx * s);
          rVerts.setZ(i, vz * s);
        }
      }
    }
    rockGeo.computeVertexNormals();
    const rockMass = new THREE.Mesh(rockGeo, this.mats.sigiriyaRock);
    rockMass.position.set(0, -2.6, -59.5);
    rockMass.receiveShadow = true;
    rockMass.castShadow = true;
    this.scene.add(rockMass);

    // Authentic Terracotta-Plastered Sigiriya Mirror Wall (කැටපත් පවුර) curving along the Western Cliff Gallery!
    const mirrorWall = new THREE.Mesh(
      new THREE.CylinderGeometry(22.4, 22.8, 3.6, 16, 1, true, Math.PI * 0.58, Math.PI * 0.36),
      new THREE.MeshStandardMaterial({ color: 0xb85838, roughness: 0.32, metalness: 0.14, side: THREE.DoubleSide })
    );
    mirrorWall.position.set(0, 6.2, -59.5);
    this.scene.add(mirrorWall);

    // Solid stacked cliff colliders below the y=12 Summit plateau (flared lower skirt + upper shaft; Lion Paws stairs z=-12..-38.0 100% clear!)
    this.physics.addStaticCylinder(0, -64.5, -17, -1.5, 26.2, 'sigiriya_rock_base');
    this.physics.addStaticCylinder(0, -61.5, -1.5, 11.2, 22.2, 'sigiriya_rock');
    this.physics.addStaticCylinder(-19.5, -48, -17, -1.5, 13.8, 'sigiriya_rock_l_base');
    this.physics.addStaticCylinder(19.5, -48, -17, -1.5, 13.8, 'sigiriya_rock_r_base');
    this.physics.addStaticCylinder(-19.0, -47, -1.5, 11.2, 10.8, 'sigiriya_rock_l');
    this.physics.addStaticCylinder(19.0, -47, -1.5, 11.2, 10.8, 'sigiriya_rock_r');

    // Craggy Sculpted Granite Cliff Buttresses flanking Sigiriya (tapered organic rock crags + stacked flared colliders!)
    for (const side of [-1, 1]) {
      const bGeo = new THREE.CylinderGeometry(8.5, 16.5, 22.0, 14, 6);
      const bp = bGeo.attributes.position;
      for (let i = 0; i < bp.count; i++) {
        const vx = bp.getX(i);
        const vy = bp.getY(i);
        const vz = bp.getZ(i);
        const a = Math.atan2(vz, vx);
        const crag = 1.0 + Math.sin(a * 5 + side) * 0.18 + Math.cos(a * 9 + vy * 0.22) * 0.1;
        bp.setX(i, vx * crag);
        bp.setZ(i, vz * crag);
      }
      bGeo.computeVertexNormals();
      const shoulder = new THREE.Mesh(bGeo, this.mats.sigiriyaRock);
      shoulder.position.set(side * 25.5, -5.8, -32);
      shoulder.receiveShadow = true;
      this.scene.add(shoulder);
      this.physics.addStaticCylinder(side * 25.5, -32, -17, -6.5, 15.4, 'sigiriya_shoulder_base');
      this.physics.addStaticCylinder(side * 25.5, -32, -6.5, 6.0, 11.6, 'sigiriya_shoulder');
    }

    // Ancient Terraced Granite & Brick Retaining Foundation grounding the Sigiriya Water Gardens into the valley!
    const wgFoundUpper = new THREE.Mesh(new THREE.BoxGeometry(30.5, 8.2, 32.5), this.mats.sigiriyaBrick);
    wgFoundUpper.position.set(0, -7.2, 3);
    wgFoundUpper.receiveShadow = true;
    this.scene.add(wgFoundUpper);
    const wgFoundLower = new THREE.Mesh(new THREE.BoxGeometry(34.5, 8.4, 36.5), this.mats.sigiriyaRock);
    wgFoundLower.position.set(0, -12.2, 3);
    wgFoundLower.receiveShadow = true;
    this.scene.add(wgFoundLower);
    // Solid retaining-wall colliders beneath Water Gardens (keeps valley staircase x=-4.6..4.6, z>18 open!)
    this.physics.addStaticBox(-10.8, -8.4, 3, 12.8, 15.2, 36.4, { isFloor: false, solidWall: true, tag: 'wg_base_l' });
    this.physics.addStaticBox(10.8, -8.4, 3, 12.8, 15.2, 36.4, { isFloor: false, solidWall: true, tag: 'wg_base_r' });
    this.physics.addStaticBox(0, -8.4, 1.0, 9.2, 15.2, 32.0, { isFloor: false, solidWall: true, tag: 'wg_base_c' });

    // Parabolic Shimmering Sigiriya East Monsoon Waterfall + Base Mist Spray!
    const sigWfGeo = new THREE.PlaneGeometry(5.0, 30, 6, 16);
    const swp = sigWfGeo.attributes.position;
    for (let i = 0; i < swp.count; i++) {
      const lx = swp.getX(i);
      const ly = swp.getY(i);
      const t = (15 - ly) / 30;
      swp.setXYZ(i, lx * (1 + t * 0.3), ly, Math.pow(t, 1.5) * 3.4);
    }
    sigWfGeo.computeVertexNormals();
    const wfMat = new THREE.MeshBasicMaterial({
      color: 0xdaf8ff,
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
      side: THREE.DoubleSide
    });
    this.waterfallMesh = new THREE.Mesh(sigWfGeo, wfMat);
    this.waterfallMesh.position.set(22.2, -2.0, -48);
    this.waterfallMesh.rotation.y = Math.PI * 0.38;
    this.scene.add(this.waterfallMesh);

    const sigMist = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: this.mats.mistMap, color: 0xe6fbff, transparent: true, opacity: 0.72, depthWrite: false })
    );
    sigMist.position.set(24.5, -14.2, -46.8);
    sigMist.scale.set(14, 7, 1);
    this.scene.add(sigMist);
  }

  _buildSigiriyaFortress() {
    const { templeFloor, sigiriyaBrick, goldArmor, pondWater, moonstoneMap } = this.mats;

    const addPlatform = (cx, topY, cz, sx, sy, sz, mat = templeFloor, brickTrim = true) => {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), mat);
      mesh.position.set(cx, topY - sy * 0.5, cz);
      mesh.receiveShadow = true;
      mesh.castShadow = true;
      this.scene.add(mesh);

      if (brickTrim) {
        const trim = new THREE.Mesh(new THREE.BoxGeometry(sx + 0.35, 0.35, sz + 0.35), sigiriyaBrick);
        trim.position.set(cx, topY - 0.18, cz);
        trim.receiveShadow = true;
        this.scene.add(trim);
      }

      this.physics.addStaticBox(cx, topY - sy * 0.5, cz, sx, sy, sz, { isFloor: true, solidWall: false });
      return mesh;
    };

    const addHelaPillar = (x, baseY, z, height = 7.2, radius = 0.62, withTorch = false, addLight = false) => {
      const g = new THREE.Group();
      g.position.set(x, baseY, z);

      const base = new THREE.Mesh(new THREE.BoxGeometry(radius * 2.5, 0.65, radius * 2.5), sigiriyaBrick);
      base.position.y = 0.32;
      base.castShadow = true;
      base.receiveShadow = true;
      g.add(base);

      // Octagonal Sri Lankan granite temple pillar
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.84, radius * 0.94, height, 8), templeFloor);
      shaft.position.y = height * 0.5 + 0.5;
      shaft.castShadow = true;
      shaft.receiveShadow = true;
      g.add(shaft);

      // Stepped Sri Lankan Lotus Pekada Capital
      const cap1 = new THREE.Mesh(new THREE.CylinderGeometry(radius * 1.35, radius * 0.9, 0.45, 8), goldArmor);
      cap1.position.y = height + 0.55;
      g.add(cap1);

      const cap2 = new THREE.Mesh(new THREE.BoxGeometry(radius * 2.5, 0.42, radius * 2.5), sigiriyaBrick);
      cap2.position.y = height + 0.9;
      g.add(cap2);

      this.scene.add(g);
      this.physics.addStaticBox(x, baseY + height * 0.5, z, radius * 1.9, height + 0.5, radius * 1.9, {
        isFloor: false,
        solidWall: true
      });

      if (withTorch) this._addTorch(x, baseY + height + 1.35, z, addLight);
    };

    // Helper: Carved Sri Lankan Sandakada Pahana (Moonstone) + Guardstones (Muragala)
    const addSandakadaEntrance = (x, y, z) => {
      const moon = new THREE.Mesh(
        new THREE.PlaneGeometry(4.6, 2.3).rotateX(-Math.PI / 2),
        new THREE.MeshStandardMaterial({
          map: moonstoneMap,
          transparent: true,
          roughness: 0.65
        })
      );
      moon.position.set(x, y + 0.04, z);
      moon.receiveShadow = true;
      this.scene.add(moon);

      // Flanking Guardstones (Muragala) planted solidly on carved stone plinths!
      for (const side of [-1, 1]) {
        const plinth = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.24, 0.9), sigiriyaBrick);
        plinth.position.set(x + side * 2.8, y + 0.12, z - 0.8);
        plinth.receiveShadow = true;
        this.scene.add(plinth);

        const stone = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 1.05, 12), sigiriyaBrick);
        stone.position.set(x + side * 2.8, y + 0.72, z - 0.8);
        stone.castShadow = true;
        this.scene.add(stone);

        const cap = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), goldArmor);
        cap.position.set(x + side * 2.8, y + 1.24, z - 0.8);
        this.scene.add(cap);

        // Solid collider so Ravana never clips through Muragala guardstones!
        this.physics.addStaticBox(x + side * 2.8, y + 0.8, z - 0.8, 0.9, 1.6, 0.9, {
          isFloor: false,
          solidWall: true
        });
      }
    };

    // =========================================================================
    // ZONE 1: SIGIRIYA WATER GARDENS (ජල උද්‍යාන) — z: +18 to -12, y = 0
    // =========================================================================
    // Central Royal Promenade
    addPlatform(0, 0, 3, 28, 3.2, 30, templeFloor, true);

    // Twin Symmetric Reflective Sigiriya Lotus Ponds + Merged Brick Curbs (1 draw call instead of 8!)
    const curbGeos = [];
    for (const side of [-1, 1]) {
      const px = side * 9.2;
      const pz = 4.5;
      const pond = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 16.5).rotateX(-Math.PI / 2), pondWater);
      pond.position.set(px, 0.16, pz);
      pond.receiveShadow = true;
      this.scene.add(pond);

      const addCurb = (cx, cz, w, d) => {
        const cg = new THREE.BoxGeometry(w, 0.28, d);
        cg.translate(cx, 0.14, cz);
        curbGeos.push(cg);
      };
      addCurb(px - 3.7, pz, 0.45, 17.3);
      addCurb(px + 3.7, pz, 0.45, 17.3);
      addCurb(px, pz - 8.45, 7.8, 0.45);
      addCurb(px, pz + 8.45, 7.8, 0.45);

      // Blooming Pink & White Lotus Flowers (Nelum) floating on the shimmering water!
      for (let k = 0; k < 7; k++) {
        const lx = side * (7.0 + (k % 2) * 3.8 + Math.sin(k) * 0.4);
        const lz = -2.2 + k * 2.25;
        this._addLotusFlower(lx, 0.19, lz);
      }
    }
    sceneCurb: {
      const mergedCurbs = new THREE.Mesh(mergeGeometries(curbGeos), sigiriyaBrick);
      mergedCurbs.receiveShadow = true;
      this.scene.add(mergedCurbs);
      curbGeos.forEach((g) => g.dispose());
    }

    // Carved Sandakada Pahana (Moonstone) at the courtyard entrance
    addSandakadaEntrance(0, 0, 7.2);
    addSandakadaEntrance(0, 0, -9.8);

    // Courtyard Temple Pillars & Warm Torchlights
    addHelaPillar(-5.4, 0, 12.5, 6.8, 0.58, true, false);
    addHelaPillar(5.4, 0, 12.5, 6.8, 0.58, true, false);
    addHelaPillar(-5.4, 0, -1.5, 7.4, 0.62, true, true);
    addHelaPillar(5.4, 0, -1.5, 7.4, 0.62, true, true);

    // Barrier Gate #1 before the Lion Paws Stairway
    this._addShadowBarrier(0, 0, -11.6, 8.8, 5.8, 'act1');

    // =========================================================================
    // ZONE 2: THE COLOSSAL LION PAWS (සිංහ පාදය) & GRAND ASCENT — z: -12 to -39
    // Merged visual steps (2 draw calls instead of 24!) + SILKY-SMOOTH physics ramp & guardrails!
    // =========================================================================
    const stepCount = 24;
    const floorStepGeos = [];
    const brickStepGeos = [];
    for (let i = 0; i < stepCount; i++) {
      const t = (i + 1) / stepCount;
      const sy = t * 12.0;
      const sz = -12.0 - t * 26.0;
      const gStep = new THREE.BoxGeometry(10.8, sy + 4.0, 1.38);
      gStep.translate(0, sy - (sy + 4.0) * 0.5, sz);
      (i % 2 === 0 ? floorStepGeos : brickStepGeos).push(gStep);
    }
    const mergedFloorSteps = new THREE.Mesh(mergeGeometries(floorStepGeos), templeFloor);
    mergedFloorSteps.receiveShadow = true;
    this.scene.add(mergedFloorSteps);
    const mergedBrickSteps = new THREE.Mesh(mergeGeometries(brickStepGeos), sigiriyaBrick);
    mergedBrickSteps.receiveShadow = true;
    this.scene.add(mergedBrickSteps);
    floorStepGeos.forEach((g) => g.dispose());
    brickStepGeos.forEach((g) => g.dispose());

    // Continuous friction-free physics ramp ending EXACTLY flush with the Summit edge (z=-38.0, y=12.0 — zero step-jump!)
    this.physics.addRamp(-5.4, 5.4, -12.0, 0.0, -38.0, 12.0);

    // Subtle carved brick stair balustrades + invisible side guardrails so you never slip off on mobile!
    for (const side of [-1, 1]) {
      const railMesh = new THREE.Mesh(new THREE.BoxGeometry(0.65, 1.15, 29.8), sigiriyaBrick);
      railMesh.position.set(side * 5.65, 6.4, -25.4);
      railMesh.rotation.x = Math.atan2(12.0, 26.8);
      railMesh.castShadow = true;
      railMesh.receiveShadow = true;
      this.scene.add(railMesh);

      this.physics.addStaticBox(side * 5.75, 6.5, -25.4, 0.9, 18.0, 27.4, {
        isFloor: false,
        solidWall: true,
        tag: 'stair_guardrail'
      });
    }

    // ICONIC GIANT SCULPTED SIGIRIYA LION PAWS (සිංහ පාදය) flanking the stairway!
    this._buildColossalLionPaw(-6.4, 4.0, -24.5, -1);
    this._buildColossalLionPaw(6.4, 4.0, -24.5, 1);

    // Stairway Torches
    this._addTorch(-5.4, 5.2, -18.5, false);
    this._addTorch(5.4, 5.2, -18.5, false);
    this._addTorch(-5.4, 11.2, -33.5, true);
    this._addTorch(5.4, 11.2, -33.5, false);

    // =========================================================================
    // ZONE 3: SIGIRIYA SUMMIT PALACE (සීගිරි මාලිගය) & DANDU MONARA PAD — y = 12.0
    // =========================================================================
    addPlatform(0, 12.0, -56, 36, 3.6, 36, templeFloor, true);

    // Carved Sandakada Pahana welcoming Ravana to his Summit Palace + Iconic Rock-Cut Royal Pool (Pokuna)!
    addSandakadaEntrance(0, 12.0, -40.8);
    const summitPool = new THREE.Mesh(new THREE.PlaneGeometry(7.5, 5.2).rotateX(-Math.PI / 2), pondWater);
    summitPool.position.set(10.5, 12.14, -56.5);
    this.scene.add(summitPool);
    const poolRim = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.24, 5.9), sigiriyaBrick);
    poolRim.position.set(10.5, 12.02, -56.5);
    this.scene.add(poolRim);

    // Sacred Summit Palace Brick Ruin Walls & Pavilion Columns (framed cleanly around the central royal aisle!)
    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2;
      const px = Math.cos(ang) * 14.2;
      const pz = -56 + Math.sin(ang) * 14.2;
      addHelaPillar(px, 12.0, pz, 7.6, 0.68, true, i === 0 || i === 3);
    }

    // Elevated Golden Launch Pedestal for the Dandu Monara (දඬු මොනරය)!
    const pad = new THREE.Mesh(new THREE.CylinderGeometry(5.2, 6.2, 0.55, 24), sigiriyaBrick);
    pad.position.set(0, 12.28, -64);
    pad.receiveShadow = true;
    this.scene.add(pad);
    this.physics.addStaticBox(0, 12.28, -64, 9.2, 0.55, 9.2, { isFloor: true, solidWall: false, tag: 'launch_pad' });

    const padRing = new THREE.Mesh(new THREE.TorusGeometry(5.15, 0.14, 8, 36), goldArmor);
    padRing.rotation.x = Math.PI / 2;
    padRing.position.set(0, 12.56, -64);
    this.scene.add(padRing);

    // Volumetric Sunbeam shining directly down onto the Dandu Monara!
    const beam = new THREE.Mesh(
      new THREE.ConeGeometry(6.8, 30, 18, 1, true),
      new THREE.MeshBasicMaterial({
        color: 0xffd782,
        transparent: true,
        opacity: 0.13,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      })
    );
    beam.position.set(0, 26, -64);
    this.scene.add(beam);

    // =========================================================================
    // THROWABLE GRANITE MONOLITH BOULDERS (for Ravana Demi-God Surge!)
    // =========================================================================
    const boulderPos = [
      [-4.2, 0.85, -3.2],
      [4.4, 0.85, -4.0],
      [-3.5, 0.85, -8.5],
      [-7.5, 12.9, -48.5],
      [7.5, 12.9, -48.5],
      [-8.5, 12.9, -58.0],
      [8.5, 12.9, -58.0]
    ];
    boulderPos.forEach(([bx, by, bz]) => this.spawnThrowableBoulder(new THREE.Vector3(bx, by, bz)));

    // Grounded Grand Valley Staircase (merged steps + full-depth masonry foundation + carved brick balustrades!)
    const vStepGeos = [];
    const vBaseGeos = [];
    for (let i = 0; i < 16; i++) {
      const t = (i + 1) / 16;
      const sy = -t * 16.0;
      const sz = 18.0 + t * 24.0;
      const hFromValley = Math.max(0.6, sy - -16.2);
      const tread = new THREE.BoxGeometry(9.0, 0.55, 1.75);
      tread.translate(0, sy - 0.27, sz);
      vStepGeos.push(tread);
      const support = new THREE.BoxGeometry(9.4, hFromValley, 1.75);
      support.translate(0, -16.2 + hFromValley * 0.5, sz);
      vBaseGeos.push(support);
    }
    const vStepsMesh = new THREE.Mesh(mergeGeometries(vStepGeos), this.mats.templeFloor);
    vStepsMesh.receiveShadow = true;
    this.scene.add(vStepsMesh);
    const vBaseMesh = new THREE.Mesh(mergeGeometries(vBaseGeos), this.mats.sigiriyaBrick);
    vBaseMesh.receiveShadow = true;
    this.scene.add(vBaseMesh);
    vStepGeos.forEach((g) => g.dispose());
    vBaseGeos.forEach((g) => g.dispose());

    // Flanking carved red-brick balustrades + solid side guardrails along the Valley Staircase!
    const vSlopeAng = Math.atan2(16.0, 24.0);
    for (const side of [-1, 1]) {
      const vRail = new THREE.Mesh(new THREE.BoxGeometry(0.75, 1.25, 29.2), this.mats.sigiriyaBrick);
      vRail.position.set(side * 4.85, -7.8, 30.0);
      vRail.rotation.x = vSlopeAng;
      vRail.castShadow = true;
      vRail.receiveShadow = true;
      this.scene.add(vRail);
      this.physics.addStaticBox(side * 4.9, -8.0, 30.0, 0.9, 17.0, 24.6, {
        isFloor: false,
        solidWall: true,
        tag: 'valley_stair_rail'
      });
    }
    this.physics.addRamp(-4.5, 4.5, 17.8, 0.0, 42.2, -16.0);
  }

  _buildOpenWorldLandmarks() {
    this.landmarkAnim = buildSriLankanLandmarks(this);
    // Share the high-craft scrolling frothy waterfall texture with Sigiriya's East Monsoon Waterfall too!
    if (this.waterfallMesh && this.landmarkAnim?.waterfallTex) {
      this.waterfallMesh.material.map = this.landmarkAnim.waterfallTex;
      this.waterfallMesh.material.needsUpdate = true;
    }
  }

  // Mini Fun Culturally Authentic Sri Lankan Interactions (Light Brass Pahana Lamps, Ring Temple Bells, Float Nelum Lotuses!)
  _buildCulturalInteractions() {
    const { goldArmor, teakWood, glowMap } = this.mats;
    const brassBaseGeo = new THREE.CylinderGeometry(0.14, 0.34, 0.22, 10);
    const brassStemGeo = new THREE.CylinderGeometry(0.055, 0.08, 1.15, 8);
    const brassBowlGeo = new THREE.CylinderGeometry(0.32, 0.14, 0.16, 10);
    const brassFinialGeo = new THREE.ConeGeometry(0.09, 0.28, 8);

    // 1. Traditional Sri Lankan Standing Brass Oil Lamps (පහන — Pahana) you can light!
    const lampSpots = [
      [2.8, 0, 10.6, 'Sigiriya Water Gardens'],
      [5.4, 12.0, -56.5, 'Sigiriya Summit Pool'],
      [82, -14.6, 5, 'Dalada Maligawa Courtyard'],
      [-130.5, -15.85, -29.5, 'Ravana Cave Sanctum']
    ];
    lampSpots.forEach(([x, y, z, place]) => {
      const g = new THREE.Group();
      g.position.set(x, y, z);
      const b = new THREE.Mesh(brassBaseGeo, goldArmor);
      b.position.y = 0.11;
      const st = new THREE.Mesh(brassStemGeo, goldArmor);
      st.position.y = 0.72;
      const bowl = new THREE.Mesh(brassBowlGeo, goldArmor);
      bowl.position.y = 1.32;
      const fin = new THREE.Mesh(brassFinialGeo, goldArmor);
      fin.position.y = 1.54;
      g.add(b, st, bowl, fin);

      // Soft pulsing cue glow before lighting, turns into bright dancing golden oil flame when lit!
      const flame = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: glowMap,
          color: 0xffb848,
          transparent: true,
          opacity: 0.35,
          blending: THREE.AdditiveBlending
        })
      );
      flame.position.y = 1.62;
      flame.scale.set(0.65, 0.65, 1);
      g.add(flame);

      this.scene.add(g);
      this.physics.addStaticCylinder(x, z, y, y + 1.8, 0.38, 'pahana');
      this.culturalSpots.push({
        type: 'lamp',
        si: 'පහන දල්වන්න',
        actionLabel: 'LIGHT • පහන',
        place,
        pos: g.position,
        lit: false,
        flame,
        phase: Math.random() * 6
      });
    });

    // 2. Sacred Sri Lankan Hanging Brass Temple Bells (ඝණ්ටාරය — Ghantara) you can ring!
    const bellSpots = [
      [-9.5, 12.0, -45.5, 'Sigiriya Summit Sanctuary'],
      [-163.5, 42.0, 128.0, 'Sri Pada Sacred Peak']
    ];
    bellSpots.forEach(([x, y, z, place]) => {
      const g = new THREE.Group();
      g.position.set(x, y, z);
      for (const sx of [-0.75, 0.75]) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 2.6, 6), teakWood);
        post.position.set(sx, 1.3, 0);
        g.add(post);
      }
      const beam = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.16, 0.2), teakWood);
      beam.position.y = 2.55;
      g.add(beam);

      const bellPivot = new THREE.Group();
      bellPivot.position.set(0, 2.45, 0);
      const bellBody = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.72, 12), goldArmor);
      bellBody.position.y = -0.58;
      bellPivot.add(bellBody);
      const bellRim = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.05, 6, 16).rotateX(Math.PI / 2), goldArmor);
      bellRim.position.y = -0.92;
      bellPivot.add(bellRim);
      g.add(bellPivot);

      this.scene.add(g);
      this.physics.addStaticCylinder(x, z, y, y + 2.6, 0.65, 'bell');
      this.culturalSpots.push({
        type: 'bell',
        si: 'ඝණ්ටාරය නාද කරන්න',
        actionLabel: 'RING • ඝණ්ටාරය',
        place,
        pos: g.position,
        bellPivot,
        swingEnergy: 0,
        phase: 0
      });
    });

    // 3. Blooming Nelum Lotus Offering Spots (නෙළුම් පූජාව) by Water Gardens & Ravana Lagoon!
    const lotusSpots = [
      [-5.1, 0, 4.5, -7.8, 0.2, 4.5, 'Sigiriya Lotus Pond'],
      [-94.5, -15.85, -48, -98.5, -15.72, -52, 'Ravana Falls Lagoon']
    ];
    lotusSpots.forEach(([x, y, z, wx, wy, wz, place]) => {
      const marker = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: glowMap,
          color: 0xffa6d0,
          transparent: true,
          opacity: 0.65,
          blending: THREE.AdditiveBlending
        })
      );
      marker.position.set(x, y + 0.75, z);
      marker.scale.set(1.2, 1.2, 1);
      this.scene.add(marker);
      this.culturalSpots.push({
        type: 'lotus',
        si: 'නෙළුම් මලක් පුදන්න',
        actionLabel: 'LOTUS • නෙළුම්',
        place,
        pos: new THREE.Vector3(x, y, z),
        waterStart: new THREE.Vector3(wx, wy, wz),
        marker,
        cooldown: 0
      });
    });
  }

  findNearestCulturalSpot(playerPos, maxDist = 4.2) {
    let best = null;
    let bestD = maxDist;
    for (let i = 0; i < this.culturalSpots.length; i++) {
      const s = this.culturalSpots[i];
      if (s.type === 'lamp' && s.lit) continue;
      if (s.cooldown > 0) continue;
      const d = s.pos.distanceTo(playerPos);
      if (d < bestD) {
        bestD = d;
        best = s;
      }
    }
    return best;
  }

  triggerCulturalSpot(spot, ravana, audio, haptics) {
    if (!spot) return null;
    if (spot.type === 'lamp') {
      spot.lit = true;
      spot.flame.material.color.setHex(0xff9c2a);
      spot.flame.material.opacity = 0.96;
      spot.flame.scale.set(1.55, 2.05, 1);
      ravana.hp = Math.min(ravana.maxHp, ravana.hp + 20);
      ravana.shakti = Math.min(100, ravana.shakti + 30);
      audio.playLampIgnite();
      haptics.lore();
      return { si: 'පහන දැල්වුණා', en: `Brass oil lamp lit at ${spot.place}.` };
    }
    if (spot.type === 'bell') {
      spot.swingEnergy = 1.0;
      spot.phase = 0;
      spot.cooldown = 1.2;
      ravana.hp = Math.min(ravana.maxHp, ravana.hp + 25);
      audio.playTempleBell();
      haptics.takeoff();
      return { si: 'ඝණ්ටාර නාදය', en: `Temple bell echoes across ${spot.place}.` };
    }
    if (spot.type === 'lotus') {
      spot.cooldown = 1.5;
      if (!this._lotusPadGeo) this._addLotusFlower(spot.waterStart.x, spot.waterStart.y, spot.waterStart.z);
      const g = new THREE.Group();
      g.position.copy(spot.waterStart);
      g.add(new THREE.Mesh(this._lotusPadGeo, this.mats.foliageDeep));
      const petal = new THREE.Mesh(this._lotusPetalGeo, this._lotusPetalMat);
      petal.position.y = 0.16;
      petal.scale.setScalar(1.35);
      g.add(petal);
      const halo = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: this.mats.glowMap,
          color: 0xffb2d8,
          transparent: true,
          opacity: 0.78,
          blending: THREE.AdditiveBlending
        })
      );
      halo.position.y = 0.35;
      halo.scale.set(1.5, 1.5, 1);
      g.add(halo);
      this.scene.add(g);
      this.floatingLotuses.push({ group: g, vx: (Math.random() - 0.5) * 0.45, vz: (Math.random() - 0.5) * 0.45, age: 0 });
      ravana.hp = Math.min(ravana.maxHp, ravana.hp + 15);
      audio.playLotusRipple();
      haptics.lore();
      return { si: 'නෙළුම් පූජාව', en: `A glowing lotus drifts across ${spot.place}.` };
    }
    return null;
  }

  // Gentle expanding white water rings when Ravana wades through shallow Galle Bay ocean water!
  spawnWaterRipple(x, y, z) {
    if (this.time - this._lastRippleTime < 0.36) return;
    this._lastRippleTime = this.time;
    if (!this._rippleGeo) {
      this._rippleGeo = new THREE.RingGeometry(0.28, 0.42, 18).rotateX(-Math.PI / 2);
    }
    const mat = new THREE.MeshBasicMaterial({
      color: 0xf4fcff,
      transparent: true,
      opacity: 0.72,
      depthWrite: false
    });
    const mesh = new THREE.Mesh(this._rippleGeo, mat);
    mesh.position.set(x, y, z);
    this.scene.add(mesh);
    this.waterRipples.push({ mesh, age: 0 });
  }

  _addElephant(x, y, z, yaw) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = yaw;
    const grey = new THREE.MeshStandardMaterial({ color: 0x5c5754, roughness: 0.88 });
    const ivory = new THREE.MeshStandardMaterial({ color: 0xf7eed8, roughness: 0.4 });

    // Body
    const body = new THREE.Mesh(new THREE.SphereGeometry(1.65, 12, 10), grey);
    body.scale.set(0.95, 1.0, 1.42);
    body.position.set(0, 2.35, 0);
    body.castShadow = true;
    g.add(body);

    // 4 Sturdy Legs
    for (const [lx, lz] of [[-0.85, 1.1], [0.85, 1.1], [-0.85, -1.1], [0.85, -1.1]]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.32, 2.0, 8), grey);
      leg.position.set(lx, 1.0, lz);
      leg.castShadow = true;
      g.add(leg);
    }

    // Head, Flapping Ears, Trunk & Tusks
    const head = new THREE.Mesh(new THREE.SphereGeometry(1.05, 12, 10), grey);
    head.position.set(0, 2.75, 2.15);
    g.add(head);

    const earL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.35, 1.15), grey);
    earL.position.set(-1.05, 2.75, 1.95);
    g.add(earL);
    const earR = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.35, 1.15), grey);
    earR.position.set(1.05, 2.75, 1.95);
    g.add(earR);

    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.14, 2.1, 8), grey);
    trunk.position.set(0, 1.75, 3.05);
    trunk.rotation.x = 0.25;
    g.add(trunk);

    for (const s of [-0.42, 0.42]) {
      const tusk = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.95, 6), ivory);
      tusk.position.set(s, 2.15, 3.05);
      tusk.rotation.x = Math.PI * 0.36;
      g.add(tusk);
    }

    this.scene.add(g);
    this.elephants.push({ group: g, earL, earR, trunk, homePos: new THREE.Vector3(x, y, z), phase: Math.random() * 6 });
  }

  _buildColossalLionPaw(x, y, z, side) {
    const { sigiriyaBrick, templeFloor } = this.mats;
    const g = new THREE.Group();
    g.position.set(x, y, z);

    // Massive terraced lion ankle/foreleg rising into Sigiriya Rock
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.7, 8.5, 10), sigiriyaBrick);
    leg.position.set(0, 4.2, -1.6);
    leg.castShadow = true;
    leg.receiveShadow = true;
    g.add(leg);

    // Broad sculpted Lion Paw Pad
    const pad = new THREE.Mesh(new THREE.BoxGeometry(4.4, 2.2, 4.6), sigiriyaBrick);
    pad.position.set(0, 1.1, 0.6);
    pad.castShadow = true;
    pad.receiveShadow = true;
    g.add(pad);

    // 3 Iconic Giant Carved Lion Toes & Ivory-Stone Claws facing South (+Z)
    for (let t = -1; t <= 1; t++) {
      const toe = new THREE.Mesh(new THREE.SphereGeometry(1.05, 10, 8), sigiriyaBrick);
      toe.position.set(t * 1.35, 0.95, 2.7 + (t === 0 ? 0.35 : 0));
      toe.scale.set(0.88, 0.95, 1.35);
      toe.castShadow = true;
      g.add(toe);

      const claw = new THREE.Mesh(new THREE.ConeGeometry(0.45, 1.45, 6), templeFloor);
      claw.position.set(t * 1.35, 0.65, 3.85 + (t === 0 ? 0.35 : 0));
      claw.rotation.x = Math.PI * 0.42;
      claw.castShadow = true;
      g.add(claw);
    }

    // Slight regal outward angle
    g.rotation.y = side * 0.14;
    this.scene.add(g);

    // Solid collider around Lion Paw & sculpted foreleg (leaves central stairway x=-4.5..4.5 completely open!)
    this.physics.addStaticBox(x + side * 0.85, y + 4.2, z + 0.3, 4.1, 9.2, 6.8, {
      isFloor: false,
      solidWall: true,
      tag: 'lion_paw'
    });
  }

  _buildFloraAndFauna() {
    // 1. Swaying Sri Lankan Coconut Palms around the Water Gardens & Summit Edge
    const palmCoords = [
      [-13.5, 0, 12.5, 1.05],
      [13.5, 0, 13.0, 1.12],
      [-13.8, 0, -4.5, 0.98],
      [13.8, 0, -5.0, 1.08],
      [-16.2, 12.0, -46.0, 0.95],
      [16.2, 12.0, -47.0, 1.0],
      [-16.5, 12.0, -68.0, 1.05],
      [16.5, 12.0, -68.0, 0.92]
    ];
    palmCoords.forEach(([x, y, z, sc]) => this._addCoconutPalm(x, y, z, sc));

    // 2. Blooming Frangipani / Araliya Temple Trees near the Water Gardens
    this._addAraliyaTree(-6.2, 0, 14.5);
    this._addAraliyaTree(6.2, 0, 14.5);
    this._addAraliyaTree(-12.5, 12.0, -41.5);
    this._addAraliyaTree(12.5, 12.0, -41.5);

    // 3. Animated Sri Lankan Peacocks (Monara) perched proudly by the Water Gardens!
    this._addPeacock(-5.8, 0.12, 8.2, 0.9);
    this._addPeacock(5.8, 0.12, 5.4, -1.1);
    this._addPeacock(-10.2, 12.05, -61.5, 0.6);

    // 4. Flocks of Sri Lankan Hill Eagles soaring in majestic thermals around Sigiriya!
    for (let i = 0; i < 9; i++) {
      this._addSoaringEagle(i);
    }
  }

  _initSharedPalmAndTreeGeos() {
    if (this._palmShared) return;

    // 1. Pre-merge 9 drooping coconut palm fronds into ONE single BufferGeometry (35 -> 3 draw calls per palm!)
    const frondParts = [];
    for (let f = 0; f < 9; f++) {
      const a = (f / 9) * Math.PI * 2;
      const mRot = new THREE.Matrix4().makeRotationY(a);

      const s1 = new THREE.BoxGeometry(1.4, 0.08, 0.42);
      s1.rotateZ(0.24);
      s1.translate(0.65, 0.28, 0);
      s1.applyMatrix4(mRot);
      frondParts.push(s1);

      const s2 = new THREE.BoxGeometry(1.5, 0.07, 0.52);
      s2.rotateZ(-0.26);
      s2.translate(1.95, 0.22, 0);
      s2.applyMatrix4(mRot);
      frondParts.push(s2);

      const s3 = new THREE.ConeGeometry(0.28, 1.45, 4);
      s3.scale(0.25, 1.0, 1.0);
      s3.rotateZ(-Math.PI * 0.72);
      s3.translate(3.05, -0.32, 0);
      s3.applyMatrix4(mRot);
      frondParts.push(s3);
    }
    const palmCrownGeo = mergeGeometries(frondParts);
    frondParts.forEach((g) => g.dispose());

    const cocoParts = [];
    for (let c = 0; c < 4; c++) {
      const ca = (c / 4) * Math.PI * 2;
      const g = new THREE.SphereGeometry(0.22, 7, 6);
      g.translate(Math.cos(ca) * 0.24, -0.18, Math.sin(ca) * 0.24);
      cocoParts.push(g);
    }
    const palmCocoGeo = mergeGeometries(cocoParts);
    cocoParts.forEach((g) => g.dispose());

    // Curved 4-segment merged palm trunk
    const trunkParts = [];
    let cy = 0;
    let cx = 0;
    for (let s = 0; s < 4; s++) {
      const seg = new THREE.CylinderGeometry(0.2 - s * 0.025, 0.25 - s * 0.025, 2.2, 7);
      seg.rotateZ(0.14 * (s + 0.5));
      seg.translate(cx, cy + 1.05, 0);
      trunkParts.push(seg);
      cx -= Math.sin(0.14 * (s + 0.5)) * 2.0;
      cy += Math.cos(0.14 * (s + 0.5)) * 2.0;
    }
    const palmTrunkGeo = mergeGeometries(trunkParts);
    trunkParts.forEach((g) => g.dispose());

    // 2. Pre-merge Araliya organic canopy + blossoms (16 -> 3 draw calls per tree!)
    const canopyParts = [];
    const clusterCoords = [
      [0, 3.7, 0, 1.55],
      [-1.1, 3.3, 0.65, 1.18],
      [1.15, 3.4, -0.55, 1.22],
      [0.2, 3.35, 1.05, 1.1],
      [-0.4, 3.5, -1.0, 1.15]
    ];
    clusterCoords.forEach(([px, py, pz, pr]) => {
      const g = new THREE.DodecahedronGeometry(pr, 1);
      g.scale(1.15, 0.72, 1.15);
      g.translate(px, py, pz);
      canopyParts.push(g);
    });
    const araliyaCanopyGeo = mergeGeometries(canopyParts);
    canopyParts.forEach((g) => g.dispose());

    const blossomParts = [];
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      const g = new THREE.SphereGeometry(0.15, 5, 5);
      g.translate(Math.cos(a) * 1.85, 3.6 + (i % 3) * 0.35, Math.sin(a) * 1.85);
      blossomParts.push(g);
    }
    const araliyaBlossomGeo = mergeGeometries(blossomParts);
    blossomParts.forEach((g) => g.dispose());

    this._palmShared = {
      palmTrunkGeo,
      palmCrownGeo,
      palmCocoGeo,
      palmTop: new THREE.Vector3(cx, cy, 0),
      cocoMat: new THREE.MeshStandardMaterial({ color: 0x5c7a26, roughness: 0.65 }),
      araliyaTrunkGeo: new THREE.CylinderGeometry(0.22, 0.36, 3.0, 7),
      araliyaCanopyGeo,
      araliyaBlossomGeo,
      blossomMat: new THREE.MeshBasicMaterial({ color: 0xfff6d6 })
    };
  }

  _addCoconutPalm(x, y, z, scale = 1.0) {
    this._initSharedPalmAndTreeGeos();
    const s = this._palmShared;
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.scale.set(x > 0 ? -scale : scale, scale, scale);

    g.add(new THREE.Mesh(s.palmTrunkGeo, this.mats.palmBark));

    const crown = new THREE.Group();
    crown.position.copy(s.palmTop);
    crown.add(new THREE.Mesh(s.palmCocoGeo, s.cocoMat));
    crown.add(new THREE.Mesh(s.palmCrownGeo, this.mats.foliageBright));
    g.add(crown);

    this.palmFronds.push({ crown, phase: Math.random() * 6 });
    this.scene.add(g);
    this.physics.addStaticCylinder(x, z, y, y + 6.5 * scale, 0.32 * scale, 'palm');
  }

  _addAraliyaTree(x, y, z) {
    this._initSharedPalmAndTreeGeos();
    const s = this._palmShared;
    const g = new THREE.Group();
    g.position.set(x, y, z);

    const trunk = new THREE.Mesh(s.araliyaTrunkGeo, this.mats.palmBark);
    trunk.position.y = 1.5;
    g.add(trunk);
    g.add(new THREE.Mesh(s.araliyaCanopyGeo, this.mats.foliageBright));
    g.add(new THREE.Mesh(s.araliyaBlossomGeo, s.blossomMat));
    this.scene.add(g);
    this.physics.addStaticCylinder(x, z, y, y + 4.0, 0.38, 'araliya');
  }

  _buildInstancedGrass() {
    // Lightweight single-draw-call InstancedMesh tropical grass tufts across valley clearings & pond rims!
    const count = this.mobile ? 170 : 640;
    const bladeGeo = new THREE.ConeGeometry(0.22, 1.2, 4);
    bladeGeo.translate(0, 0.55, 0);
    const grassMat = new THREE.MeshStandardMaterial({ color: 0x3f7a34, roughness: 0.82 });
    attachWind(grassMat, 0.16);
    const inst = new THREE.InstancedMesh(bladeGeo, grassMat, count);
    const dummy = new THREE.Object3D();

    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = 26 + Math.random() * 145;
      const gx = Math.cos(a) * r;
      const gz = -20 + Math.sin(a) * r;
      // Skip grass inside Ravana Cave interior & Galle beach sand so blades never poke through flagstones/sand!
      const inCave = gx < -104 && gx > -145 && gz > -40 && gz < -18;
      const onBeach = gz > 132 && Math.abs(gx) < 62;
      const gy = this.getTerrainHeight ? this.getTerrainHeight(gx, gz) : -16.0;
      dummy.position.set(gx, inCave || onBeach ? -40 : gy, gz);
      dummy.rotation.set((Math.random() - 0.5) * 0.25, Math.random() * Math.PI, (Math.random() - 0.5) * 0.25);
      const sc = 0.7 + Math.random() * 0.9;
      dummy.scale.set(sc, sc, sc);
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);
    }
    inst.instanceMatrix.needsUpdate = true;
    this.scene.add(inst);
    this.grass = inst;

    if (!this.mobile) {
      const fernCount = 280;
      const fernGeo = new THREE.ConeGeometry(0.34, 0.55, 4);
      fernGeo.translate(0, 0.22, 0);
      const fernMat = new THREE.MeshStandardMaterial({ color: 0x2f6a30, roughness: 0.8 });
      attachWind(fernMat, 0.22);
      const ferns = new THREE.InstancedMesh(fernGeo, fernMat, fernCount);
      for (let i = 0; i < fernCount; i++) {
        const a = Math.random() * Math.PI * 2;
        const r = 18 + Math.random() * 120;
        const gx = Math.cos(a) * r;
        const gz = -16 + Math.sin(a) * r;
        const gy = this.getTerrainHeight ? this.getTerrainHeight(gx, gz) : -16;
        dummy.position.set(gx, gy, gz);
        dummy.rotation.set(0, Math.random() * Math.PI, 0);
        dummy.scale.setScalar(0.8 + Math.random() * 0.7);
        dummy.updateMatrix();
        ferns.setMatrixAt(i, dummy.matrix);
      }
      ferns.instanceMatrix.needsUpdate = true;
      this.scene.add(ferns);
      this.ferns = ferns;
    }
  }

  _buildAtmosphereCloudsAndMist() {
    // 1. Drifting Lowland Valley Mist swirling around the base of Sigiriya & Ravana Falls!
    const mistCoords = [
      [-32, -8, -48, 42],
      [34, -7, -56, 44],
      [-86, -10, -52, 46],
      [82, -9, -112, 42],
      [12, -9, -98, 48],
      [-48, -10, 26, 40]
    ];
    mistCoords.forEach(([x, y, z, sz]) => {
      const sp = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: this.mats.mistMap,
          color: 0xffdfc4,
          transparent: true,
          opacity: 0.32,
          depthWrite: false
        })
      );
      sp.position.set(x, y, z);
      sp.scale.set(sz * 1.8, sz * 0.65, 1);
      this.scene.add(sp);
      this.mistLayers.push({ sprite: sp, baseX: x, phase: Math.random() * 6 });
    });

    // 2. High-Altitude Sunlit 3D Cloud Banks you can fly straight through on the Dandu Monara!
    const cloudCoords = [
      [-65, 52, -95, 24],
      [68, 56, -85, 26],
      [0, 62, -135, 32],
      [-95, 48, 12, 24],
      [98, 50, 28, 25],
      [28, 58, 62, 26]
    ];
    cloudCoords.forEach(([x, y, z, sz]) => {
      const sp = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: this.mats.mistMap,
          color: 0xffe4bc,
          transparent: true,
          opacity: 0.42,
          depthWrite: false
        })
      );
      sp.position.set(x, y, z);
      sp.scale.set(sz * 2.4, sz * 0.85, 1);
      this.scene.add(sp);
      this.clouds.push({ sprite: sp, speed: 0.6 + Math.random() * 0.6 });
    });
  }

  _addLotusFlower(x, y, z) {
    if (!this._lotusPadGeo) {
      this._lotusPadGeo = new THREE.CylinderGeometry(0.55, 0.55, 0.04, 10);
      this._lotusPetalGeo = new THREE.ConeGeometry(0.24, 0.28, 6);
      this._lotusPetalGeo.rotateX(Math.PI);
      this._lotusPetalMat = new THREE.MeshStandardMaterial({ color: 0xf48fb1, emissive: 0x451226, roughness: 0.5 });
    }
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.add(new THREE.Mesh(this._lotusPadGeo, this.mats.foliageDeep));
    const petal = new THREE.Mesh(this._lotusPetalGeo, this._lotusPetalMat);
    petal.position.y = 0.16;
    g.add(petal);
    this.scene.add(g);
  }

  _addPeacock(x, y, z, yaw) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = yaw;

    const blueMat = new THREE.MeshStandardMaterial({
      color: 0x0c4f82,
      emissive: 0x05223b,
      metalness: 0.45,
      roughness: 0.28
    });
    const legMat = new THREE.MeshStandardMaterial({ color: 0x5c4632, roughness: 0.8 });
    for (const s of [-0.08, 0.08]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.48, 5), legMat);
      leg.position.set(s, 0.24, 0);
      g.add(leg);
    }

    const body = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), blueMat);
    body.scale.set(0.72, 0.78, 1.45);
    body.position.set(0, 0.56, 0);
    g.add(body);

    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.095, 0.52, 8), blueMat);
    neck.position.set(0, 0.9, 0.24);
    neck.rotation.x = 0.22;
    g.add(neck);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 8), blueMat);
    head.position.set(0, 1.16, 0.29);
    g.add(head);

    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.025, 0.11, 5).rotateX(Math.PI / 2), this.mats.goldArmor);
    beak.position.set(0, 1.14, 0.39);
    g.add(beak);

    // Rich Iridescent Emerald-Gold Fanned Tail
    const fan = new THREE.Mesh(
      new THREE.CircleGeometry(0.95, 18, 0, Math.PI),
      this.mats.peacockWing
    );
    fan.position.set(0, 0.62, -0.28);
    fan.rotation.x = -0.22;
    g.add(fan);

    this.scene.add(g);
    this.peacocks.push({ group: g, fan, phase: Math.random() * 6 });
  }

  _addSoaringEagle(idx) {
    const g = new THREE.Group();
    const wingMat = new THREE.MeshStandardMaterial({ color: 0x3a2b22, roughness: 0.8, side: THREE.DoubleSide });
    const body = new THREE.Mesh(new THREE.ConeGeometry(0.22, 1.1, 5).rotateX(Math.PI / 2), wingMat);
    g.add(body);

    const lWing = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 0.6).rotateX(-Math.PI / 2), wingMat);
    lWing.position.x = -0.95;
    g.add(lWing);

    const rWing = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 0.6).rotateX(-Math.PI / 2), wingMat);
    rWing.position.x = 0.95;
    g.add(rWing);

    this.scene.add(g);
    this.eagles.push({
      group: g,
      lWing,
      rWing,
      radius: 34 + (idx % 4) * 16,
      height: 28 + (idx % 5) * 8,
      speed: 0.22 + (idx % 3) * 0.08,
      angle: (idx / 9) * Math.PI * 2
    });
  }

  _buildSkyRings() {
    // 14 Golden Sky Wind Rings forming a Grand Aerial Tour right past ALL 10 Sri Lankan Landmarks!
    const ringCoords = [
      [26, 30, -86, 'පිදුරංගල • Pidurangala Ahead'],
      [82, 34, -122, 'පිදුරංගල • Pidurangala Peak'],
      [34, 24, -158, 'රන්ගිරි දඹුල්ල • Dambulla Ahead'],
      [-28, 22, -156, 'රුවන්වැලිසෑය • Ruwanwelisaya Ahead'],
      [-86, 20, -118, 'රාවණ ඇල්ල • Ravana Falls & Cave'],
      [-98, 16, -34, 'ආරුක්කු නවයේ පාලම • Nine Arch Bridge'],
      [-118, 14, 34, 'ශ්‍රී පාදය • Sri Pada Peak Ahead'],
      [-152, 48, 108, 'ශ්‍රී පාදය • Sacred Peak'],
      [-76, 24, 146, 'ගාලු කොටුව • Galle Fort & Beach'],
      [4, 14, 174, 'ගාලු වෙරළ • Galle Golden Beach'],
      [62, 16, 86, 'ශ්‍රී දළදා මාලිගාව • Kandy Lake'],
      [104, 18, 2, 'කෝණේශ්වරම් • Koneswaram Cliff'],
      [148, 26, -54, 'සීගිරිය • Return to Sigiriya'],
      [62, 30, -56, 'සීගිරිය • Sigiriya Lion Rock']
    ];
    const sharedGeo = new THREE.TorusGeometry(5.2, 0.3, 10, 32);
    const sharedMat = new THREE.MeshStandardMaterial({
      color: 0xffe082,
      emissive: 0xffaa28,
      emissiveIntensity: 1.5,
      metalness: 0.85,
      roughness: 0.2
    });
    ringCoords.forEach(([rx, ry, rz, label], idx) => {
      const next = ringCoords[(idx + 1) % ringCoords.length];
      const mesh = new THREE.Mesh(sharedGeo, sharedMat);
      mesh.position.set(rx, ry, rz);
      // Aim each ring cleanly toward the next landmark along the tour route!
      mesh.lookAt(next[0], next[1], next[2]);
      mesh.visible = false;
      this.scene.add(mesh);
      this.skyRings.push({ mesh, pos: mesh.position, label, cooldown: 0 });
    });
  }

  setSkyRingsVisible(v) {
    this.skyRings.forEach((r) => {
      r.mesh.visible = v;
    });
  }

  _buildWaypointBeacon() {
    // Tall, unmistakable Golden Sky Beacon showing the player's next objective at all times!
    this.beaconGroup = new THREE.Group();
    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.35, 1.35, 36, 12, 1, true),
      new THREE.MeshBasicMaterial({
        color: 0xffd56a,
        transparent: true,
        opacity: 0.28,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      })
    );
    beam.position.y = 18;
    this.beaconGroup.add(beam);

    const ring = new THREE.Mesh(
      new THREE.RingGeometry(1.5, 2.0, 28).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({
        color: 0xffe082,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.85,
        blending: THREE.AdditiveBlending
      })
    );
    ring.position.y = 0.12;
    this.beaconGroup.add(ring);
    this.beaconRing = ring;

    this.scene.add(this.beaconGroup);
  }

  setBeacon(pos, visible = true) {
    this.beaconGroup.visible = visible;
    if (pos) this.beaconGroup.position.copy(pos);
  }

  _addTorch(x, y, z) {
    if (!this._torchBowlGeo) {
      this._torchBowlGeo = new THREE.CylinderGeometry(0.45, 0.24, 0.4, 8);
      this._torchFlameMat = new THREE.SpriteMaterial({
        map: this.mats.glowMap,
        color: 0xff9228,
        transparent: true,
        opacity: 0.9,
        blending: THREE.AdditiveBlending
      });
    }
    const bowl = new THREE.Mesh(this._torchBowlGeo, this.mats.goldArmor);
    bowl.position.set(x, y, z);
    this.scene.add(bowl);

    const flame = new THREE.Sprite(this._torchFlameMat);
    flame.position.set(x, y + 0.55, z);
    flame.scale.set(1.5, 1.9, 1);
    this.scene.add(flame);

    this.torches.push({ flame, baseY: y + 0.55, phase: Math.random() * 10 });
  }

  _addShadowBarrier(x, y, z, width, height, id) {
    const group = new THREE.Group();
    group.position.set(x, y + height * 0.5, z);

    const panel = new THREE.Mesh(
      new THREE.BoxGeometry(width, height, 0.45),
      new THREE.MeshStandardMaterial({
        color: 0x241214,
        emissive: 0xd94c18,
        emissiveIntensity: 1.15,
        transparent: true,
        opacity: 0.36
      })
    );
    group.add(panel);

    for (let i = -2; i <= 2; i++) {
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, height, 8), this.mats.darkArmor);
      bar.position.x = i * (width / 5.2);
      group.add(bar);
    }

    this.scene.add(group);
    const collider = this.physics.addStaticBox(x, y + height * 0.5, z, width, height, 0.9, {
      isFloor: false,
      solidWall: true,
      tag: `gate_${id}`
    });
    this.gates.push({ id, group, collider, open: false, pos: new THREE.Vector3(x, y + height * 0.4, z) });
  }

  unlockGate(id, audio, haptics) {
    const gate = this.gates.find((g) => g.id === id);
    if (!gate || gate.open) return;
    gate.open = true;
    gate.collider.active = false;
    this.scene.remove(gate.group);
    this.spawnShatterBurst(gate.pos, 16, 0xffc852);
    audio.playShatter();
    haptics.shatter();
  }

  spawnThrowableBoulder(pos) {
    const mesh = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.72, 0),
      new THREE.MeshStandardMaterial({
        map: this.mats.rockMap,
        bumpMap: this.mats.rockBump,
        bumpScale: 0.08,
        color: 0x8c7b6a,
        emissive: 0xffa838,
        emissiveIntensity: 0.25,
        roughness: 0.78
      })
    );
    mesh.position.copy(pos);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    this.scene.add(mesh);

    const body = this.physics.addDynamicBody(mesh, {
      radius: 0.7,
      mass: 6.2,
      restitution: 0.34,
      friction: 0.86,
      throwable: true
    });
    body.spawnPos = pos.clone();
    return body;
  }

  spawnShatterBurst(center, count = 12, emissiveHex = 0xffc44d) {
    const mat = new THREE.MeshStandardMaterial({
      color: 0x52453b,
      emissive: emissiveHex,
      emissiveIntensity: 1.5,
      roughness: 0.45,
      metalness: 0.45
    });
    for (let i = 0; i < count; i++) {
      const sz = 0.22 + Math.random() * 0.34;
      const mesh = new THREE.Mesh(new THREE.OctahedronGeometry(sz, 0), mat);
      mesh.position.copy(center).add(
        new THREE.Vector3((Math.random() - 0.5) * 1.5, (Math.random() - 0.2) * 1.5, (Math.random() - 0.5) * 1.5)
      );
      this.scene.add(mesh);
      this.physics.addDynamicBody(mesh, {
        radius: sz * 0.9,
        mass: 1.2,
        restitution: 0.45,
        isDebris: true,
        life: 3.0 + Math.random() * 1.4,
        velocity: new THREE.Vector3((Math.random() - 0.5) * 16, 5 + Math.random() * 12, (Math.random() - 0.5) * 16)
      });
    }
  }

  _buildFireflies() {
    const count = 200;
    const positions = new Float32Array(count * 3);
    this.flySpeeds = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 56;
      positions[i * 3 + 1] = 0.5 + Math.random() * 26;
      positions[i * 3 + 2] = 16 - Math.random() * 96;
      this.flySpeeds[i] = 0.45 + Math.random() * 1.2;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    this.fireflies = new THREE.Points(
      geo,
      new THREE.PointsMaterial({
        map: this.mats.glowMap,
        color: 0xffe485,
        size: 0.48,
        transparent: true,
        opacity: 0.82,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      })
    );
    this.scene.add(this.fireflies);
  }

  triggerRadiantSunrise() {
    this.keyLight.color.setHex(0xffe6a8);
    this.keyLight.intensity = 3.8;
    this.hemiLight.color.setHex(0xb8e0ff);
    this.hemiLight.intensity = 1.5;
    this.scene.fog.color.setHex(0x6e6258);
  }

  update(dt, focusPos) {
    this.time += dt;

    // Keep the sun and its shadow map on the same vector as the player moves.
    tickRealism(this.time);
    this.keyLight.position.copy(focusPos).add(this.sunOffset);
    this.keyLight.target.position.copy(focusPos);
    if (this.rimLight) {
      this.rimLight.position.copy(focusPos).add(-26, 14, 20);
      this.rimLight.target.position.copy(focusPos);
    }
    if (!this._sunDir) this._sunDir = this.sunOffset.clone().normalize();
    this.sunSprite.position.copy(focusPos).addScaledVector(this._sunDir, 290);

    if (this.motes) {
      const attr = this.motes.geometry.attributes.position;
      const seeds = this._moteSeed;
      for (let i = 0; i < seeds.length; i++) {
        const s = seeds[i];
        const drift = this.time * s.speed + s.phase;
        attr.setXYZ(
          i,
          focusPos.x + s.x + Math.sin(drift) * 1.4,
          focusPos.y + s.y + Math.sin(drift * 1.7) * 0.35,
          focusPos.z + s.z + Math.cos(drift * 0.8) * 1.1
        );
      }
      attr.needsUpdate = true;
    }

    if (this.rain?.visible && focusPos) {
      const attr = this.rain.geometry.attributes.position;
      for (let i = 0; i < this._rainSeed.length; i++) {
        const s = this._rainSeed[i];
        s.y -= s.speed * dt;
        if (s.y < -1) s.y = 16;
        attr.setXYZ(i, focusPos.x + s.x, focusPos.y + s.y, focusPos.z + s.z);
      }
      attr.needsUpdate = true;
    }

    // Animate rippling water reflections on Lotus Ponds & Ravana Lagoon!
    if (this.mats.waterNormal) {
      this.mats.waterNormal.offset.x = (this.time * 0.035) % 1;
      this.mats.waterNormal.offset.y = (this.time * 0.05) % 1;
    }

    // Drift valley mist & high-altitude sunset clouds gently
    for (const m of this.mistLayers) {
      m.sprite.position.x = m.baseX + Math.sin(this.time * 0.16 + m.phase) * 5.5;
    }
    for (const c of this.clouds) {
      c.sprite.position.x += c.speed * dt;
      if (c.sprite.position.x > 165) c.sprite.position.x = -165;
    }

    // Flicker warm Sri Lankan temple torches
    for (const t of this.torches) {
      const f = Math.sin(this.time * 9 + t.phase) * 0.12 + Math.sin(this.time * 16 + t.phase) * 0.06;
      t.flame.scale.set(1.45 + f, 1.85 + f * 1.4, 1);
      if (t.light) t.light.intensity = 3.1 + f * 3.5;
    }

    // Sway Coconut Palms gently in tropical highland breeze
    for (const p of this.palmFronds) {
      p.crown.rotation.z = Math.sin(this.time * 1.4 + p.phase) * 0.06;
      p.crown.rotation.x = Math.cos(this.time * 1.1 + p.phase) * 0.05;
    }

    // Animate proud Sri Lankan Peacocks fanning tails
    for (const pc of this.peacocks) {
      pc.fan.scale.setScalar(0.92 + Math.sin(this.time * 1.8 + pc.phase) * 0.1);
      pc.group.rotation.y += Math.sin(this.time * 0.6 + pc.phase) * dt * 0.15;
    }

    // Soaring Hill Eagles circling Sigiriya Rock!
    for (const e of this.eagles) {
      e.angle += e.speed * dt;
      const nx = Math.cos(e.angle) * e.radius;
      const nz = -52 + Math.sin(e.angle) * e.radius;
      e.group.position.set(nx, e.height + Math.sin(this.time * 1.5 + e.angle) * 2.2, nz);
      e.group.rotation.y = -e.angle;
      const flap = Math.sin(this.time * 4.5 + e.radius) * 0.28;
      e.lWing.rotation.z = flap;
      e.rWing.rotation.z = -flap;
    }

    // Gentle Sri Lankan Elephant ear flaps & trunk sway
    for (const el of this.elephants) {
      const f = Math.sin(this.time * 1.9 + el.phase);
      el.earL.rotation.y = 0.25 + f * 0.22;
      el.earR.rotation.y = -0.25 - f * 0.22;
      el.trunk.rotation.x = 0.25 + Math.sin(this.time * 1.2 + el.phase) * 0.14;
    }

    // Animate Nine Arch Bridge Ella Train, Galle Lighthouse beam, Beach Surf Waves & Oruwa Boats!
    if (this.landmarkAnim) {
      if (this.landmarkAnim.trainGroup) {
        const cx = this.landmarkAnim.trainCenter.x;
        this.landmarkAnim.trainGroup.position.x = cx + Math.sin(this.time * 0.28) * 24;
      }
      if (this.landmarkAnim.lighthouseBeam) {
        this.landmarkAnim.lighthouseBeam.rotation.y += dt * 0.9;
      }
      if (this.landmarkAnim.caveYantra) {
        this.landmarkAnim.caveYantra.rotation.y += dt * 0.85;
        this.landmarkAnim.caveYantra.position.y = -13.6 + Math.sin(this.time * 2.1) * 0.22;
      }
      if (this.landmarkAnim.waterfallTex) {
        this.landmarkAnim.waterfallTex.offset.y = (this.time * 1.15) % 1;
      }
      if (this.landmarkAnim.waterfallPlunge) {
        for (const p of this.landmarkAnim.waterfallPlunge) {
          const cyc = (this.time * 0.65 + p.phase) % 1;
          p.mesh.scale.setScalar(0.65 + cyc * 1.35);
          p.mesh.material.opacity = (1 - cyc) * 0.72;
        }
      }
      if (this.landmarkAnim.surfWaves) {
        for (const w of this.landmarkAnim.surfWaves) {
          const cycle = (this.time * 0.32 + w.phase) % 1;
          // Gentle wash inward toward golden sand, then recede cleanly
          w.mesh.position.z = w.baseZ - Math.sin(cycle * Math.PI) * 3.8;
          w.mesh.material.opacity = Math.sin(cycle * Math.PI) * 0.68;
        }
      }
      if (this.landmarkAnim.boats) {
        for (const b of this.landmarkAnim.boats) {
          b.group.position.y = b.baseY + Math.sin(this.time * 1.6 + b.phase) * 0.16;
          b.group.rotation.z = Math.sin(this.time * 1.3 + b.phase) * 0.055;
          b.group.rotation.x = Math.cos(this.time * 1.1 + b.phase) * 0.03;
        }
      }
    }

    // Animate Cultural Sri Lankan Interactions (Pahana Lamps, Swinging Temple Bells & Drifting Lotuses!)
    for (const s of this.culturalSpots) {
      if (s.cooldown > 0) s.cooldown -= dt;
      if (s.type === 'lamp') {
        if (s.lit) {
          const fl = Math.sin(this.time * 10 + s.phase) * 0.14;
          s.flame.scale.set(1.5 + fl, 2.0 + fl * 1.4, 1);
        } else {
          const pulse = 0.28 + Math.sin(this.time * 3 + s.phase) * 0.14;
          s.flame.material.opacity = pulse;
        }
      } else if (s.type === 'bell' && s.swingEnergy > 0.005) {
        s.phase += dt * 7.5;
        s.swingEnergy *= Math.pow(0.45, dt);
        s.bellPivot.rotation.z = Math.sin(s.phase) * 0.48 * s.swingEnergy;
      } else if (s.type === 'lotus' && s.marker) {
        s.marker.position.y = s.pos.y + 0.72 + Math.sin(this.time * 2.5) * 0.14;
      }
    }
    for (let i = this.floatingLotuses.length - 1; i >= 0; i--) {
      const fl = this.floatingLotuses[i];
      fl.age += dt;
      fl.group.position.x += fl.vx * dt;
      fl.group.position.z += fl.vz * dt;
      fl.group.rotation.y += dt * 0.4;
      if (fl.age > 24) {
        this.scene.remove(fl.group);
        this.floatingLotuses.splice(i, 1);
      }
    }
    for (let i = this.waterRipples.length - 1; i >= 0; i--) {
      const r = this.waterRipples[i];
      r.age += dt;
      const t = r.age / 1.1;
      r.mesh.scale.setScalar(1 + t * 3.8);
      r.mesh.material.opacity = Math.max(0, (1 - t) * 0.72);
      if (t >= 1) {
        this.scene.remove(r.mesh);
        r.mesh.material.dispose();
        this.waterRipples.splice(i, 1);
      }
    }

    // Beacon pulse
    if (this.beaconGroup.visible) {
      this.beaconRing.scale.setScalar(1 + Math.sin(this.time * 4) * 0.15);
    }

    // Sky rings shimmer
    for (const r of this.skyRings) {
      if (r.cooldown > 0) r.cooldown -= dt;
      if (r.mesh.visible) r.mesh.rotation.z += dt * 1.1;
    }

    // Drifting golden fireflies
    const attr = this.fireflies.geometry.attributes.position;
    for (let i = 0; i < this.flySpeeds.length; i++) {
      let y = attr.getY(i) + this.flySpeeds[i] * dt;
      let x = attr.getX(i) + Math.sin(this.time * 1.4 + i) * 0.35 * dt;
      if (y > 28) y = 0.6;
      attr.setXYZ(i, x, y, attr.getZ(i));
    }
    attr.needsUpdate = true;
  }
}
