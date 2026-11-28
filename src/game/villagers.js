import * as THREE from 'three';

// Living Friendly Sri Lankan Villagers & Artisans (Builders, Potters/Crafters, Courtyard Sweepers, Beach Boat-Makers & Stilt Fishermen!)
export class HeladivaVillagers {
  constructor(scene, physics, mats) {
    this.scene = scene;
    this.physics = physics;
    this.mats = mats;
    this.npcs = [];
    this.time = 0;

    this._initSharedGeos();
    this._spawnAllVillagers();
  }

  _initSharedGeos() {
    this.geos = {
      head: new THREE.SphereGeometry(0.15, 10, 10),
      torso: new THREE.CylinderGeometry(0.19, 0.16, 0.56, 10),
      sarong: new THREE.CylinderGeometry(0.18, 0.23, 0.82, 10),
      arm: new THREE.CylinderGeometry(0.055, 0.048, 0.52, 7),
      hair: new THREE.SphereGeometry(0.155, 8, 8, 0, Math.PI * 2, 0, Math.PI * 0.65),
      pot: new THREE.CylinderGeometry(0.16, 0.22, 0.34, 10),
      wheel: new THREE.CylinderGeometry(0.42, 0.42, 0.08, 12),
      broomStick: new THREE.CylinderGeometry(0.022, 0.022, 1.35, 5),
      broomHead: new THREE.ConeGeometry(0.18, 0.36, 7),
      hammerHandle: new THREE.CylinderGeometry(0.024, 0.024, 0.42, 5),
      hammerHead: new THREE.BoxGeometry(0.18, 0.09, 0.09),
      woodBeam: new THREE.BoxGeometry(0.16, 2.6, 0.16)
    };
    this.sharedMats = {
      whiteCloth: new THREE.MeshStandardMaterial({ color: 0xf4efe2, roughness: 0.78 }),
      saffronCloth: new THREE.MeshStandardMaterial({ color: 0xd98428, roughness: 0.76 }),
      indigoCloth: new THREE.MeshStandardMaterial({ color: 0x264b78, roughness: 0.78 }),
      tealCloth: new THREE.MeshStandardMaterial({ color: 0x1e6b62, roughness: 0.78 }),
      terracottaPot: new THREE.MeshStandardMaterial({ color: 0xb85832, roughness: 0.68 }),
      hair: new THREE.MeshStandardMaterial({ color: 0x171210, roughness: 0.8 }),
      wood: this.mats.teakWood
    };
  }

  _buildVillagerBody(sarongMat, topMat) {
    const g = new THREE.Group();
    const { head, torso, sarong, arm, hair } = this.geos;

    const lower = new THREE.Mesh(sarong, sarongMat);
    lower.position.y = 0.42;
    lower.castShadow = true;
    g.add(lower);

    const upper = new THREE.Mesh(torso, topMat);
    upper.position.y = 1.08;
    upper.castShadow = true;
    g.add(upper);

    const headMesh = new THREE.Mesh(head, this.mats.skin);
    headMesh.position.y = 1.54;
    headMesh.castShadow = true;
    g.add(headMesh);

    const hairMesh = new THREE.Mesh(hair, this.sharedMats.hair);
    hairMesh.position.set(0, 1.56, -0.02);
    g.add(hairMesh);

    const leftArm = new THREE.Group();
    leftArm.position.set(-0.24, 1.32, 0);
    const laM = new THREE.Mesh(arm, this.mats.skin);
    laM.position.y = -0.24;
    leftArm.add(laM);
    g.add(leftArm);

    const rightArm = new THREE.Group();
    rightArm.position.set(0.24, 1.32, 0);
    const raM = new THREE.Mesh(arm, this.mats.skin);
    raM.position.y = -0.24;
    rightArm.add(raM);
    g.add(rightArm);

    return { group: g, upper, headMesh, leftArm, rightArm };
  }

  _spawnAllVillagers() {
    // 1. COURTYARD SWEEPERS / CLEANERS (පවිත්‍ර කරන්නන් — sweeping Araliya petals with traditional brooms!)
    this._addSweeper(-3.2, 0, 12.6, 0.5, this.sharedMats.whiteCloth, this.sharedMats.whiteCloth);
    this._addSweeper(3.6, 12.0, -44.2, -0.8, this.sharedMats.tealCloth, this.sharedMats.whiteCloth);
    this._addSweeper(-82, -14.2, -124, 0.9, this.sharedMats.whiteCloth, this.sharedMats.whiteCloth); // Ruwanwelisaya!

    // 2. POTTERS & CRAFT ARTISANS (කලාකරුවන් — spinning clay pots on potter's wheel & weaving!)
    this._addCrafter(3.5, 0, 12.6, -2.0, this.sharedMats.indigoCloth, this.sharedMats.saffronCloth);
    this._addCrafter(76, -14.6, 6, 0.4, this.sharedMats.saffronCloth, this.sharedMats.whiteCloth); // Kandy Dalada Courtyard!

    // 3. STONE BUILDERS & MASONS (ගල් වඩුවන් — chiseling granite blocks & building timber scaffolds!)
    this._addBuilder(-6.8, 0, -5.8, 1.1, this.sharedMats.indigoCloth, this.mats.skin);
    this._addBuilder(9.2, 12.0, -58.5, -1.6, this.sharedMats.tealCloth, this.mats.skin);
    this._addBuilder(-8, -14.6, -152, 0.2, this.sharedMats.saffronCloth, this.mats.skin); // Dambulla!

    // 4. BEACH BOAT-BUILDERS, STILT FISHERMEN & RAVANA CAVE SAGE (ධීවරයන් සහ ගුහා ඍෂිවරයා!)
    this._addBuilder(-12, -15.5, 174, 0.4, this.sharedMats.indigoCloth, this.mats.skin, 'boat');
    this._addStiltFisherman(28, -16.1, 184, 0.2);
    this._addStiltFisherman(34, -16.1, 186, -0.15);
    this._addStiltFisherman(-28, -16.1, 185, 0.3);
    this._addCaveSage(-133, -15.9, -29.5, Math.PI * 0.5); // Wise Sage inside explorable Ravana Cave!

    // 5. SRI PADA PILGRIM GUIDES (වන්දනාකරු — Stage 1 Makara Thorana Gate & Stage 3 Indikatupana Ridge!)
    this._addPilgrimGuide(-99.8, -15.85, 124.2, 0.4, 1);
    this._addPilgrimGuide(-139.8, 22.0, 125.0, 0.35, 3);
  }

  _addPilgrimGuide(x, y, z, yaw, stageNum) {
    const v = this._buildVillagerBody(this.sharedMats.whiteCloth, this.sharedMats.whiteCloth);
    v.group.position.set(x, y, z);
    v.group.rotation.y = yaw;
    // Pilgrim wooden walking staff (Sarayatiya)
    const staff = new THREE.Mesh(this.geos.broomStick, this.sharedMats.wood);
    staff.position.set(0, -0.32, 0.14);
    v.rightArm.add(staff);

    this.scene.add(v.group);
    this.physics.addStaticCylinder(x, z, y, y + 1.8, 0.46, 'npc');
    const isBase = stageNum === 1;
    this.npcs.push({
      role: 'pilgrim',
      si: isBase ? 'වන්දනා මගපෙන්වන්නා' : 'ඉඳිකටුපාන වන්දනාකරු',
      en: isBase ? 'Sri Pada Trail Guide' : 'Indikatupana Pilgrim',
      greeting: isBase
        ? 'Karunawai! Ready for 5,500 steps—or are you cheating with the Dandu Monara?'
        : 'Karunawai! My calves are crying, but the clouds up here are worth every step.',
      chats: isBase
        ? [
            'Karunawai! Real pilgrims climb ~5,500 steps across 4 stages—don’t worry, we built you a scenic shortcut up the ridge.',
            'First stop is Seetha Gangula, the icy stream. Fun fact: pilgrims wash their feet there before the steep climb!',
            'Tradition says never ask "are we there yet?"—just greet everyone "Karunawai!" and your legs magically keep going.'
          ]
        : [
            'Welcome to Indikatupana! Legend says the Buddha paused right here to stitch a torn robe—so pilgrims still tie white thread to the rails.',
            'Ahead is Mahagiridamba—the steepest chain-rail climb! Even kings hold the iron chains when the mountain mist rolls in.',
            'Ring the summit bell once for each time you’ve climbed Sri Pada. And watch sunrise cast a triangle shadow over the clouds!'
          ],
      group: v.group,
      pos: v.group.position,
      baseYaw: yaw,
      v,
      reactTimer: 0,
      phase: stageNum * 2.1,
      update: (dt, t, n) => {
        if (n.reactTimer > 0) {
          v.leftArm.rotation.set(-1.15, 0, -0.58);
          v.rightArm.rotation.set(-1.15, 0, 0.58);
          v.upper.rotation.x = 0.22;
        } else {
          v.upper.rotation.x = Math.sin(t * 1.5 + n.phase) * 0.05;
          v.rightArm.rotation.set(-0.42, 0, -0.08);
          v.leftArm.rotation.set(-0.2 + Math.sin(t * 1.3 + n.phase) * 0.06, 0, 0.14);
        }
      }
    });
  }

  _addCaveSage(x, y, z, yaw) {
    const v = this._buildVillagerBody(this.sharedMats.saffronCloth, this.sharedMats.saffronCloth);
    v.group.position.set(x, y, z);
    v.group.rotation.y = yaw;
    this.scene.add(v.group);
    this.physics.addStaticCylinder(x, z, y, y + 1.8, 0.46, 'npc');
    this.npcs.push({
      role: 'sage',
      si: 'ගුහා ඍෂිවරයා',
      en: 'Ravana Cave Sage',
      greeting: 'Ayubowan, Maha Ravana! Best natural AC in Ella right here.',
      chats: [
        'Finally a quiet room! Real Ella Ravana Cave sits 1,370m high—and archaeologists actually found 25,000-year-old human traces inside.',
        'Folklore remembers Ravana as a polymath: astronomer, Ayurvedic physician, and inventor of the Ravanahatha bowed fiddle.',
        'Yes, the Dandu Monara peacock flyer is a legend—basically ancient Heladiva’s dream of skipping highland traffic!'
      ],
      group: v.group,
      pos: v.group.position,
      baseYaw: yaw,
      v,
      reactTimer: 0,
      phase: 0,
      update: (dt, t, n) => {
        if (n.reactTimer > 0) {
          v.leftArm.rotation.set(-1.15, 0, -0.58);
          v.rightArm.rotation.set(-1.15, 0, 0.58);
          v.upper.rotation.x = 0.24;
        } else {
          // Peaceful breathing & gentle meditative sway
          v.upper.rotation.x = Math.sin(t * 1.4) * 0.05;
          v.leftArm.rotation.set(-0.82, 0, -0.32);
          v.rightArm.rotation.set(-0.82, 0, 0.32);
        }
      }
    });
  }

  _addSweeper(x, y, z, yaw, sarongMat, topMat) {
    const v = this._buildVillagerBody(sarongMat, topMat);
    v.group.position.set(x, y, z);
    v.group.rotation.y = yaw;

    // Traditional coconut-rib broom (Idala) held in both hands
    const broom = new THREE.Group();
    broom.position.set(0, -0.45, 0.14);
    broom.rotation.x = 0.55;
    broom.add(new THREE.Mesh(this.geos.broomStick, this.sharedMats.wood));
    const head = new THREE.Mesh(this.geos.broomHead, this.sharedMats.saffronCloth);
    head.position.y = -0.68;
    broom.add(head);
    v.rightArm.add(broom);

    this.scene.add(v.group);
    this.physics.addStaticCylinder(x, z, y, y + 1.8, 0.42, 'npc');
    this.npcs.push({
      role: 'sweeper',
      si: 'පවිත්‍ර කරන්නා',
      en: 'Courtyard Keeper',
      greeting: 'Ayubowan, Maha Ravana! Just swept—please wipe those royal boots.',
      chats: [
        'Sweeping 5th-century Water Gardens is no joke—these are among Asia’s oldest landscaped gardens, and the fountains still work in rain!',
        'No pumps, no electricity—just buried clay pipes and gravity pushing water up through limestone holes. Genius, right?',
        'My broom is an Idala, hand-tied from coconut leaf ribs. Zero plastic, lasts ages, and doubles as a great peacock shooer.'
      ],
      group: v.group,
      pos: v.group.position,
      baseYaw: yaw,
      v,
      reactTimer: 0,
      phase: Math.random() * 6,
      update: (dt, t, n) => {
        if (n.reactTimer > 0) {
          // Warm Ayubowan hands-folded bow!
          v.leftArm.rotation.set(-1.1, 0, -0.55);
          v.rightArm.rotation.set(-1.1, 0, 0.55);
          v.upper.rotation.x = 0.22;
          broom.visible = false;
        } else {
          broom.visible = true;
          const sw = Math.sin(t * 3.8 + n.phase);
          v.upper.rotation.x = 0.14;
          v.upper.rotation.y = sw * 0.26;
          v.rightArm.rotation.set(-0.65, 0, sw * 0.45);
          v.leftArm.rotation.set(-0.55, 0, -0.25 + sw * 0.35);
        }
      }
    });
  }

  _addCrafter(x, y, z, yaw, sarongMat, topMat) {
    const v = this._buildVillagerBody(sarongMat, topMat);
    v.group.position.set(x, y, z);
    v.group.rotation.y = yaw;

    // Spinning Wooden Potter's Wheel (Kumbal Saka) + solid wooden stand + Clay Pots in front of artisan!
    const wheelStand = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.18, 0.62, 8), this.sharedMats.wood);
    wheelStand.position.set(0, 0.31, 0.68);
    v.group.add(wheelStand);

    const wheel = new THREE.Mesh(this.geos.wheel, this.sharedMats.wood);
    wheel.position.set(0, 0.65, 0.68);
    v.group.add(wheel);

    const activePot = new THREE.Mesh(this.geos.pot, this.sharedMats.terracottaPot);
    activePot.position.set(0, 0.85, 0.68);
    v.group.add(activePot);

    // Finished clay pots arranged neatly beside the craftsperson!
    for (const [ox, oz, sc] of [[-0.72, 0.45, 0.9], [0.75, 0.52, 1.15], [0.55, 0.15, 0.8]]) {
      const p = new THREE.Mesh(this.geos.pot, this.sharedMats.terracottaPot);
      p.scale.setScalar(sc);
      p.position.set(ox, 0.18 * sc, oz);
      v.group.add(p);
    }

    this.scene.add(v.group);
    this.physics.addStaticCylinder(x, z, y, y + 1.8, 0.72, 'npc');
    this.npcs.push({
      role: 'crafter',
      si: 'හෙළ කලාකරුවා',
      en: 'Hela Potter & Artisan',
      greeting: 'Ayubowan, King! Don’t distract me or this pot turns into a pancake.',
      chats: [
        'Clay water pots (Kala Gediya) chill drinking water naturally by evaporation—Heladiva’s original eco-fridge!',
        'Ask any Sri Lankan grandma: curry cooked in a red terracotta Walanda just tastes better than metal pots.',
        'We spin these on a wooden Kumbal Saka wheel, then fire them into Pahana oil lamps you can light around Sigiriya.'
      ],
      group: v.group,
      pos: v.group.position,
      baseYaw: yaw,
      v,
      reactTimer: 0,
      phase: Math.random() * 6,
      update: (dt, t, n) => {
        wheel.rotation.y += dt * 4.5;
        activePot.rotation.y += dt * 4.5;
        if (n.reactTimer > 0) {
          v.leftArm.rotation.set(-1.1, 0, -0.55);
          v.rightArm.rotation.set(-1.1, 0, 0.55);
          v.upper.rotation.x = 0.2;
        } else {
          const shape = Math.sin(t * 5.2 + n.phase);
          v.upper.rotation.x = 0.18;
          v.leftArm.rotation.set(-0.95 + shape * 0.08, 0, -0.22);
          v.rightArm.rotation.set(-0.95 - shape * 0.08, 0, 0.22);
          activePot.scale.set(1 + shape * 0.04, 1 - shape * 0.04, 1 + shape * 0.04);
        }
      }
    });
  }

  _addBuilder(x, y, z, yaw, sarongMat, topMat, variant = 'stone') {
    const v = this._buildVillagerBody(sarongMat, topMat);
    v.group.position.set(x, y, z);
    v.group.rotation.y = yaw;

    // Hammer held in right hand
    const hammer = new THREE.Group();
    hammer.position.set(0, -0.46, 0.12);
    hammer.rotation.x = Math.PI * 0.45;
    hammer.add(new THREE.Mesh(this.geos.hammerHandle, this.sharedMats.wood));
    const hHead = new THREE.Mesh(this.geos.hammerHead, this.mats.darkArmor);
    hHead.position.y = 0.2;
    hammer.add(hHead);
    v.rightArm.add(hammer);

    // Stone block being carved OR teak boat keel on wooden trestle legs!
    if (variant === 'boat') {
      for (const tx of [-0.55, 0.55]) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.52, 0.55), this.sharedMats.wood);
        leg.position.set(tx, 0.26, 0.82);
        v.group.add(leg);
      }
      const beam = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.24, 0.34), this.sharedMats.wood);
      beam.position.set(0, 0.62, 0.82);
      beam.castShadow = true;
      v.group.add(beam);
    } else {
      const workBlock = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.72, 0.72), this.mats.sigiriyaBrick);
      workBlock.position.set(0, 0.36, 0.82);
      workBlock.castShadow = true;
      v.group.add(workBlock);
      for (const sx of [-0.9, 0.9]) {
        const post = new THREE.Mesh(this.geos.woodBeam, this.sharedMats.wood);
        post.position.set(sx, 1.3, 1.25);
        v.group.add(post);
      }
      const plank = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.14, 0.45), this.sharedMats.wood);
      plank.position.set(0, 1.85, 1.25);
      v.group.add(plank);
    }

    this.scene.add(v.group);
    this.physics.addStaticCylinder(x, z, y, y + 2.2, 0.95, 'npc');
    this.npcs.push({
      role: 'builder',
      si: variant === 'boat' ? 'ඔරු වඩුවා' : 'ගල් වඩුවා',
      en: variant === 'boat' ? 'Coastal Boat Builder' : 'Master Stone Mason',
      greeting:
        variant === 'boat'
          ? 'Ayubowan! Carving teak Oruwa boats for the southern sea.'
          : 'Ayubowan, Maha Ravana! Restoring the ancient masonry.',
      chats:
        variant === 'boat'
          ? [
              'An Oruwa is hollowed from a single log and balanced by an outrigger—basically impossible to flip even in big southern swells.',
              'Those curved bamboo booms are called Kolla. Zero nails needed when you lash them properly with coconut coir rope!',
              'Go ahead, wade straight into Galle bay—warm Indian Ocean water beats standing on hot midday sand any day.'
            ]
          : [
              'Spot that half-circle stone at the steps? That’s a Sandakada Pahana (Moonstone)—ancient Sri Lankan stone-carving flex!',
              'Up on the cliff is the Mirror Wall (Katapath Pawura), polished with lime, beeswax, and honey so shiny tourists scribbled 7th-century poems on it.',
              'Fun fact: Sigiriya’s giant Lion Paws were built in brick and lime plaster—visitors used to walk right through the lion’s mouth!'
            ],
      group: v.group,
      pos: v.group.position,
      baseYaw: yaw,
      v,
      reactTimer: 0,
      phase: Math.random() * 6,
      update: (dt, t, n) => {
        if (n.reactTimer > 0) {
          v.leftArm.rotation.set(-1.1, 0, -0.55);
          v.rightArm.rotation.set(-1.1, 0, 0.55);
          v.upper.rotation.x = 0.2;
        } else {
          // Rhythmic chisel & hammer strike!
          const strike = Math.pow(0.5 + 0.5 * Math.sin(t * 6.5 + n.phase), 3);
          v.upper.rotation.x = 0.12 + strike * 0.18;
          v.rightArm.rotation.set(-1.55 + strike * 1.1, 0, 0.12);
          v.leftArm.rotation.set(-0.78, 0, -0.22);
        }
      }
    });
  }

  _addStiltFisherman(x, y, z, yaw) {
    // Iconic Sri Lankan Southern Coast Stilt Fisherman (Ritipanna)!
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = yaw;

    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 3.8, 6), this.sharedMats.wood);
    pole.position.y = 1.9;
    g.add(pole);

    const crossbar = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.08, 0.12), this.sharedMats.wood);
    crossbar.position.set(0, 2.35, 0.18);
    g.add(crossbar);

    const v = this._buildVillagerBody(this.sharedMats.indigoCloth, this.sharedMats.whiteCloth);
    v.group.position.set(0, 2.15, 0.18);
    g.add(v.group);

    // Bamboo fishing rod arching out over the turquoise sea!
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.03, 3.6, 5), this.sharedMats.wood);
    rod.position.set(0, 0.9, 1.45);
    rod.rotation.x = 1.05;
    v.rightArm.add(rod);

    this.scene.add(g);
    this.npcs.push({
      role: 'fisher',
      si: 'රිටිපන්න ධීවරයා',
      en: 'Stilt Fisherman',
      greeting: 'Ayubowan! Core workout of champions up on this pole.',
      chats: [
        'Balance on a single stick in the surf for hours? That’s Ritipanna—southern Sri Lanka’s coolest fishing hack!',
        'Staying above the waves keeps our shadows off the water so sardines and spotted herrings swim right underneath.',
        'Bonus perk: best front-row view of Galle’s white 1939 Lighthouse sweeping the reefs at dusk.'
      ],
      group: g,
      pos: g.position,
      baseYaw: yaw,
      v,
      reactTimer: 0,
      phase: Math.random() * 6,
      update: (dt, t, n) => {
        v.rightArm.rotation.set(-0.75 + Math.sin(t * 1.4 + n.phase) * 0.08, 0, 0);
        v.leftArm.rotation.set(-0.4, 0, 0.15);
      }
    });
  }

  findNearestNpc(playerPos, maxDist = 4.6) {
    let best = null;
    let bestD = maxDist;
    for (let i = 0; i < this.npcs.length; i++) {
      const n = this.npcs[i];
      const d = n.pos.distanceTo(playerPos);
      if (d < bestD) {
        bestD = d;
        best = n;
      }
    }
    return best;
  }

  greetNpc(npc, ravana, audio, haptics) {
    if (!npc) return;
    npc.reactTimer = 2.8;
    if (npc.role !== 'fisher') {
      const dx = ravana.pos.x - npc.pos.x;
      const dz = ravana.pos.z - npc.pos.z;
      npc.group.rotation.y = Math.atan2(dx, dz);
    }
    ravana.hp = Math.min(ravana.maxHp, ravana.hp + 15);
    audio.playVictoryChime();
    haptics.lore();
  }

  update(dt, playerPos) {
    this.time += dt;
    for (let i = 0; i < this.npcs.length; i++) {
      const n = this.npcs[i];
      if (n.reactTimer > 0) n.reactTimer -= dt;
      // Distance-cull NPC animation beyond 85m for mobile 60 FPS!
      const dx = n.pos.x - playerPos.x;
      const dz = n.pos.z - playerPos.z;
      if (dx * dx + dz * dz < 7225 || n.reactTimer > 0) {
        n.update(dt, this.time, n);
      }
    }
  }
}
