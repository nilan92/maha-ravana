// Sri Lankan Mythic Web Audio Engine + Automatic Drop-In Envato Elements MP3/WAV Loader + Temple Canyon Reverb
const SFX = '/assets/envato-web-pack/sfx';
const STEP_URLS = {
  grass: ['01', '04', '07', '10'].map((n) => `${SFX}/footsteps-grass/footsteps_grass_${n}.mp3`),
  stone: ['01', '05', '09', '13'].map((n) => `${SFX}/footsteps-on-stone-walking/footsteps_stone_${n}.mp3`),
  sand: ['01', '04', '07', '10'].map((n) => `${SFX}/footsteps-sand/footsteps_sand_${n}.mp3`),
  clash: ['01', '04', '07', '10'].map((n) => `${SFX}/sword-clash/sword_clash_${n}.mp3`),
  click: ['01', '02', '03', '04'].map((n) => `${SFX}/ui-click/ui_click_${n}.mp3`)
};
const ONES = {
  whoosh: `${SFX}/sword-whoosh/sword_whoosh.mp3`,
  level: `${SFX}/level-up/level_up.mp3`,
  roar: `${SFX}/monster-roar/monster_roar.mp3`,
  blast: `${SFX}/magic-blast-explosion/magic_blast_explosion.mp3`
};
const BEDS = {
  jungle: `${SFX}/lively-jungle-ambience-with-birds-and-insects/jungle_morning_ambience_loop.mp3`,
  ocean: `${SFX}/ocean-waves/ocean_waves_loop.mp3`,
  engine: `${SFX}/spaceship-engine-hum/engine_hum_loop.mp3`,
  wind: `${SFX}/wind-howl-01/wind_howl_01.mp3`,
  crowd: `${SFX}/large-crowd-murmur/crowd_murmur.mp3`
};

export class MythicAudio {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.reverbSend = null;
    this.noiseBuffer = null;
    this.muted = false;
    this.initialized = false;

    this.combatIntensity = 0;
    this.flightMode = false;
    this.drumTimer = 0;
    this.drumStep = 0;
    this.fluteTimer = 1.4;
    this.fluteIdx = 0;
    this.windGain = null;
    this.windFilter = null;
    this.surfGain = null;
    this.surfFilter = null;
    this.surfPhase = 0;
    this.fallsGain = null;

    // Optional studio-recorded Envato audio buffers (auto-loaded from /audio/*.mp3 if present!)
    this.sfxBuffers = {};
    this.musicTracks = {}; // { sigiriya, combat, flight } -> { audioEl, gainNode }
    this.hasCustomMusic = false;
    this.vista = 'day';
    this._sets = {};
    this._beds = {};
  }

  unlock() {
    if (this.initialized) {
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      this._primeMusic();
      this._ensureCustomMusicPlaying();
      return;
    }
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    this.ctx = new AudioCtx();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 0.78;
    this.master.connect(this.ctx.destination);

    // Lightweight procedural Sigiriya stone canyon reverb (1.6s stereo tail)
    this._setupReverb();

    const sr = this.ctx.sampleRate;
    this.noiseBuffer = this.ctx.createBuffer(1, sr * 2, sr);
    const data = this.noiseBuffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;

    this._startAmbientBed();
    this._loadDropInSfx();
    this._primeMusic();
    this._loadSet('grass', STEP_URLS.grass);
    this._loadSet('click', STEP_URLS.click);
    this.initialized = true;
  }

  _setupReverb() {
    const ctx = this.ctx;
    const len = Math.floor(ctx.sampleRate * 1.45);
    const impulse = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = impulse.getChannelData(ch);
      for (let i = 0; i < len; i++) {
        const decay = Math.pow(1 - i / len, 2.8);
        d[i] = (Math.random() * 2 - 1) * decay * 0.45;
      }
    }
    const conv = ctx.createConvolver();
    conv.buffer = impulse;
    this.reverbSend = ctx.createGain();
    this.reverbSend.gain.value = 0.28;
    this.reverbSend.connect(conv);
    conv.connect(this.master);
  }

  // Play looping tracks inside the same tap that created the AudioContext.
  // A fetch().then(play) is no longer a user gesture on iPhone Safari.
  _primeMusic() {
    if (!this.ctx || this._musicPrimed) {
      this._ensureCustomMusicPlaying();
      return;
    }
    this._musicPrimed = true;
    const musicMap = {
      sigiriya: '/audio/music_sigiriya.mp3',
      combat: '/audio/music_combat.mp3',
      flight: '/audio/music_flight.mp3'
    };
    Object.entries(musicMap).forEach(([key, url]) => {
      const el = new Audio();
      el.loop = true;
      el.preload = 'auto';
      el.playsInline = true;
      el.setAttribute('playsinline', '');
      el.crossOrigin = 'anonymous';
      el.src = url;
      const src = this.ctx.createMediaElementSource(el);
      const gain = this.ctx.createGain();
      gain.gain.value = 0;
      src.connect(gain);
      gain.connect(this.master);
      this.musicTracks[key] = { el, gain };
      el.addEventListener(
        'canplay',
        () => {
          this.hasCustomMusic = true;
        },
        { once: true }
      );
      el.play().catch(() => {});
    });
  }

  // Auto-detects any Envato MP3/WAV files dropped into public/audio/ without breaking if absent!
  _loadDropInSfx() {
    const sfxMap = {
      sword: '/audio/sfx_sword.mp3',
      impact: '/audio/sfx_impact.mp3',
      shatter: '/audio/sfx_shatter.mp3',
      horn: '/audio/sfx_horn.mp3',
      wings: '/audio/sfx_wings.mp3'
    };

    Object.entries(sfxMap).forEach(([key, url]) => {
      fetch(url)
        .then((res) => {
          if (!res.ok) return null;
          const ct = res.headers.get('content-type') || '';
          if (ct.includes('text/html')) return null; // Vite SPA fallback guard
          return res.arrayBuffer();
        })
        .then((buf) => (buf ? this.ctx.decodeAudioData(buf) : null))
        .then((decoded) => {
          if (decoded) this.sfxBuffers[key] = decoded;
        })
        .catch(() => {});
    });
  }

  _ensureCustomMusicPlaying() {
    Object.values(this.musicTracks).forEach((t) => {
      if (t.el.paused) t.el.play().catch(() => {});
    });
  }

  _playBuffer(key, volume = 0.7, pitchJitter = 0.1) {
    const buf = this.sfxBuffers[key];
    if (!buf || !this.ctx || this.muted) return false;
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    src.playbackRate.value = 1 + (Math.random() - 0.5) * 2 * pitchJitter;
    const g = this.ctx.createGain();
    g.gain.value = volume;
    src.connect(g);
    g.connect(this.master);
    if (this.reverbSend) g.connect(this.reverbSend);
    src.start(this.ctx.currentTime);
    return true;
  }

  setMuted(m) {
    this.muted = m;
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(m ? 0 : 0.78, this.ctx.currentTime, 0.06);
    }
  }

  setPaused(paused) {
    if (!this.initialized || !this.ctx) return;
    if (paused) {
      this.ctx.suspend().catch(() => {});
      Object.values(this.musicTracks).forEach((t) => {
        if (!t.el.paused) t.el.pause();
      });
    } else {
      this.ctx.resume().catch(() => {});
      this._ensureCustomMusicPlaying();
    }
  }

  _startAmbientBed() {
    const ctx = this.ctx;
    const now = ctx.currentTime;

    this.droneGain = ctx.createGain();
    this.droneGain.gain.value = 0.065;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 390;
    this.droneGain.connect(lp);
    lp.connect(this.master);

    [98.0, 146.83, 196.0].forEach((f, idx) => {
      const osc = ctx.createOscillator();
      osc.type = idx === 0 ? 'triangle' : 'sine';
      osc.frequency.value = f;
      const g = ctx.createGain();
      g.gain.value = idx === 0 ? 0.45 : 0.24;
      osc.connect(g);
      g.connect(this.droneGain);
      osc.start(now);
    });

    const windSrc = ctx.createBufferSource();
    windSrc.buffer = this.noiseBuffer;
    windSrc.loop = true;

    this.windFilter = ctx.createBiquadFilter();
    this.windFilter.type = 'bandpass';
    this.windFilter.frequency.value = 360;
    this.windFilter.Q.value = 2.4;

    this.windGain = ctx.createGain();
    this.windGain.gain.value = 0.04;

    windSrc.connect(this.windFilter);
    this.windFilter.connect(this.windGain);
    this.windGain.connect(this.master);
    windSrc.start(now);

    // Spatial Galle Beach Rolling Ocean Surf Ambient Layer
    const surfSrc = ctx.createBufferSource();
    surfSrc.buffer = this.noiseBuffer;
    surfSrc.loop = true;
    this.surfFilter = ctx.createBiquadFilter();
    this.surfFilter.type = 'lowpass';
    this.surfFilter.frequency.value = 460;
    this.surfGain = ctx.createGain();
    this.surfGain.gain.value = 0.0001;
    surfSrc.connect(this.surfFilter);
    this.surfFilter.connect(this.surfGain);
    this.surfGain.connect(this.master);
    surfSrc.start(now);

    // Spatial Waterfall Rush Layer (Ravana Falls & Sigiriya Waterfall)
    const fallsSrc = ctx.createBufferSource();
    fallsSrc.buffer = this.noiseBuffer;
    fallsSrc.loop = true;
    const fallsBp = ctx.createBiquadFilter();
    fallsBp.type = 'bandpass';
    fallsBp.frequency.value = 740;
    fallsBp.Q.value = 0.9;
    this.fallsGain = ctx.createGain();
    this.fallsGain.gain.value = 0.0001;
    const insectSrc = ctx.createBufferSource();
    insectSrc.buffer = this.noiseBuffer;
    insectSrc.loop = true;
    const insectHp = ctx.createBiquadFilter();
    insectHp.type = 'highpass';
    insectHp.frequency.value = 2400;
    const insectBp = ctx.createBiquadFilter();
    insectBp.type = 'bandpass';
    insectBp.frequency.value = 5200;
    insectBp.Q.value = 5.5;
    this.insectGain = ctx.createGain();
    this.insectGain.gain.value = 0.01;
    insectSrc.connect(insectHp);
    insectHp.connect(insectBp);
    insectBp.connect(this.insectGain);
    this.insectGain.connect(this.master);
    insectSrc.start(now);

    fallsSrc.connect(fallsBp);
    fallsBp.connect(this.fallsGain);
    this.fallsGain.connect(this.master);
    fallsSrc.start(now);
  }

  update(dt, combatLevel, isFlying = false, flightSpeed = 0, listenerPos = null) {
    if (!this.initialized || !this.ctx || this.muted) return;
    this.combatIntensity += (combatLevel - this.combatIntensity) * Math.min(1, dt * 2.5);
    this.flightMode = isFlying;
    this.surfPhase += dt * 0.72;
    if (this.insectGain) {
      const chirp = 0.65 + 0.35 * Math.sin(this.surfPhase * 1.7);
      const bed = isFlying ? 0.004 : 0.014;
      this.insectGain.gain.setTargetAtTime(bed * chirp, this.ctx.currentTime, 0.25);
    }

    const now = this.ctx.currentTime;

    // Spatial Ambient Acoustics: Galle Beach Surf, Ravana Falls Rush & Ravana Cave Cavern Reverb!
    if (listenerPos) {
      // 1. Galle Beach Surf (z > 125)
      if (this.surfGain && this.surfFilter) {
        const beachProx = Math.max(0, Math.min(1, (listenerPos.z - 122) / 55)) * Math.max(0, 1 - Math.abs(listenerPos.x) / 95);
        const swell = 0.45 + 0.55 * Math.sin(this.surfPhase);
        this.surfGain.gain.setTargetAtTime(beachProx * (0.045 + swell * 0.075), now, 0.2);
        this.surfFilter.frequency.setTargetAtTime(280 + swell * 460, now, 0.2);
      }
      // 2. Waterfall Proximity (Ravana Falls (-112,-52) & Sigiriya East Falls (22,-48))
      if (this.fallsGain) {
        const dRavana = Math.hypot(listenerPos.x + 112, listenerPos.z + 52);
        const dSig = Math.hypot(listenerPos.x - 22.5, listenerPos.z + 48);
        const minD = Math.min(dRavana, dSig);
        const fProx = Math.max(0, Math.min(1, 1 - minD / 48));
        this.fallsGain.gain.setTargetAtTime(fProx * fProx * 0.09, now, 0.2);
      }
      // 3. Deep Echoing Cavern Reverb inside Explorable Ravana Cave!
      if (this.reverbSend) {
        const inCave = listenerPos.x < -109 && listenerPos.x > -143 && listenerPos.z > -38 && listenerPos.z < -21 && listenerPos.y < -8;
        this.reverbSend.gain.setTargetAtTime(inCave ? 0.62 : 0.28, now, 0.25);
      }
      const beach = Math.max(0, Math.min(1, (listenerPos.z - 122) / 55)) * Math.max(0, 1 - Math.abs(listenerPos.x) / 95);
      const nearVillage =
        Math.hypot(listenerPos.x - 88, listenerPos.z - 12) < 46 ||
        Math.hypot(listenerPos.x, listenerPos.z + 158) < 40 ||
        (listenerPos.z > 140 && Math.abs(listenerPos.x) < 40);
      const inland = listenerPos.z < 118 && !isFlying;
      this._bed('jungle', BEDS.jungle, inland ? 0.16 : 0.02);
      this._bed('ocean', BEDS.ocean, beach * 0.28);
      this._bed('engine', BEDS.engine, isFlying ? 0.2 : 0);
      this._bed('wind', BEDS.wind, isFlying || this.vista === 'monsoon' ? 0.14 : 0.025);
      this._bed('crowd', BEDS.crowd, !isFlying && nearVillage ? 0.14 : 0);
    }

    // Crossfade custom Envato music tracks seamlessly if present!
    if (this.hasCustomMusic) {
      if (this.droneGain) this.droneGain.gain.setTargetAtTime(0.015, now, 0.4);
      const flightW = isFlying && this.musicTracks.flight ? 0.62 : 0;
      const combatW = !isFlying && this.musicTracks.combat ? this.combatIntensity * 0.58 : 0;
      const baseW = !isFlying && this.musicTracks.sigiriya ? Math.max(0.15, 0.52 - combatW * 0.6) : 0;
      if (this.musicTracks.sigiriya) this.musicTracks.sigiriya.gain.gain.setTargetAtTime(baseW, now, 0.35);
      if (this.musicTracks.combat) this.musicTracks.combat.gain.gain.setTargetAtTime(combatW, now, 0.25);
      if (this.musicTracks.flight) this.musicTracks.flight.gain.gain.setTargetAtTime(flightW, now, 0.35);
    }

    if (this.windGain && this.windFilter) {
      const targetWind = isFlying ? 0.1 + Math.min(0.14, flightSpeed * 0.004) : 0.04;
      const targetFreq = isFlying ? 520 + flightSpeed * 18 : 340;
      this.windGain.gain.setTargetAtTime(targetWind, now, 0.12);
      this.windFilter.frequency.setTargetAtTime(targetFreq, now, 0.12);
    }

    // Procedural Yak Bera & Batanala layers play whenever custom music isn't overriding them
    if (!this.hasCustomMusic) {
      if (this.combatIntensity > 0.18 || isFlying) {
        const intensity = isFlying ? Math.max(0.65, this.combatIntensity) : this.combatIntensity;
        const stepDur = 0.22 - intensity * 0.055;
        this.drumTimer += dt;
        if (this.drumTimer >= stepDur) {
          this.drumTimer -= stepDur;
          this._playYakBera(this.drumStep % 8, intensity);
          this.drumStep++;
        }
      }

      this.fluteTimer -= dt;
      if (this.fluteTimer <= 0) {
        this._playBatanalaNote();
        this.fluteTimer = isFlying ? 1.55 + Math.random() * 1.1 : 2.4 + Math.random() * 2.2;
      }
    }
  }

  _playYakBera(step, intensity) {
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const hits = ['low', null, 'high', 'low', 'low', 'high', null, 'high'];
    const type = hits[step];
    if (!type) return;

    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type === 'low' ? 'sine' : 'triangle';

    if (type === 'low') {
      osc.frequency.setValueAtTime(148, now);
      osc.frequency.exponentialRampToValueAtTime(62, now + 0.16);
      g.gain.setValueAtTime(0.18 * intensity, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    } else {
      osc.frequency.setValueAtTime(365, now);
      osc.frequency.exponentialRampToValueAtTime(195, now + 0.08);
      g.gain.setValueAtTime(0.1 * intensity, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
    }
    osc.connect(g);
    g.connect(this.master);
    if (this.reverbSend) g.connect(this.reverbSend);
    osc.start(now);
    osc.stop(now + 0.23);
  }

  _playBatanalaNote() {
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const motif = [392.0, 440.0, 493.88, 587.33, 659.25, 587.33, 493.88, 440.0];
    const freq = motif[this.fluteIdx % motif.length];
    this.fluteIdx++;

    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq * 0.96, now);
    osc.frequency.exponentialRampToValueAtTime(freq, now + 0.16);

    const lfo = ctx.createOscillator();
    const lfoG = ctx.createGain();
    lfo.frequency.value = 5.2;
    lfoG.gain.value = 3.5;
    lfo.connect(lfoG);
    lfoG.connect(osc.frequency);
    lfo.start(now);

    const g = ctx.createGain();
    const dur = 1.25;
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.055, now + 0.22);
    g.gain.setValueAtTime(0.048, now + 0.68);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);

    osc.connect(g);
    g.connect(this.master);
    if (this.reverbSend) g.connect(this.reverbSend);
    osc.start(now);
    osc.stop(now + dur + 0.05);
    lfo.stop(now + dur + 0.05);
  }

  playSlash(comboStep = 0) {
    if (!this.initialized || this.muted) return;
    this._loadSet('whoosh', [ONES.whoosh]);
    this._playSet('whoosh', 0.28);
    if (this._playBuffer('sword', 0.72, 0.12)) return;

    const ctx = this.ctx;
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.Q.value = 2.2;
    bp.frequency.setValueAtTime(1150 + comboStep * 280, now);
    bp.frequency.exponentialRampToValueAtTime(240, now + 0.19);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.3, now + 0.02);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.21);

    src.connect(bp);
    bp.connect(g);
    g.connect(this.master);
    src.start(now);
    src.stop(now + 0.23);

    const ring = ctx.createOscillator();
    const rg = ctx.createGain();
    ring.type = 'triangle';
    const pitch = 560 + comboStep * 140;
    ring.frequency.setValueAtTime(pitch, now);
    ring.frequency.exponentialRampToValueAtTime(pitch * 1.28, now + 0.11);
    rg.gain.setValueAtTime(0.085, now);
    rg.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
    ring.connect(rg);
    rg.connect(this.master);
    if (this.reverbSend) rg.connect(this.reverbSend);
    ring.start(now);
    ring.stop(now + 0.26);
  }

  playImpact(heavy = false) {
    if (!this.initialized || this.muted) return;
    if (heavy) {
      this._loadSet('clash', STEP_URLS.clash);
      this._playSet('clash', 0.46);
    }
    if (this._playBuffer('impact', heavy ? 0.85 : 0.55, 0.12)) return;

    const ctx = this.ctx;
    const now = ctx.currentTime;
    const sub = ctx.createOscillator();
    const sg = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(heavy ? 132 : 170, now);
    sub.frequency.exponentialRampToValueAtTime(34, now + (heavy ? 0.28 : 0.16));
    sg.gain.setValueAtTime(heavy ? 0.52 : 0.34, now);
    sg.gain.exponentialRampToValueAtTime(0.001, now + (heavy ? 0.32 : 0.18));
    sub.connect(sg);
    sg.connect(this.master);
    if (this.reverbSend) sg.connect(this.reverbSend);
    sub.start(now);
    sub.stop(now + 0.34);
  }

  playShatter() {
    if (!this.initialized || this.muted) return;
    if (this._playBuffer('shatter', 0.85, 0.08)) return;

    const ctx = this.ctx;
    const now = ctx.currentTime;
    this.playImpact(true);
    for (let i = 0; i < 4; i++) {
      const t = now + i * 0.04;
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 750 + i * 380;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.22 / (i * 0.4 + 1), t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.17);
      src.connect(bp);
      bp.connect(g);
      g.connect(this.master);
      if (this.reverbSend) g.connect(this.reverbSend);
      src.start(t);
      src.stop(t + 0.19);
    }
  }

  playFootstep(surface = 'stone') {
    if (!this.initialized || this.muted) return;
    const key = surface === 'sand' ? 'sand' : surface === 'grass' ? 'grass' : 'stone';
    this._loadSet(key, STEP_URLS[key]);
    if (this._playSet(key, 0.42)) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const flt = ctx.createBiquadFilter();
    const g = ctx.createGain();
    if (surface === 'sand' || surface === 'grass') {
      // Soft natural grass/sand brush footstep
      flt.type = 'bandpass';
      flt.frequency.value = surface === 'sand' ? 920 + Math.random() * 240 : 620 + Math.random() * 180;
      flt.Q.value = 1.1;
      g.gain.setValueAtTime(0.055, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.085);
    } else {
      // Crisp ancient granite flagstone step + subtle stone heel tap
      flt.type = 'lowpass';
      flt.frequency.value = 460 + Math.random() * 140;
      g.gain.setValueAtTime(0.075, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
    }
    src.connect(flt);
    flt.connect(g);
    g.connect(this.master);
    if (this.reverbSend && surface === 'stone') g.connect(this.reverbSend);
    src.start(now);
    src.stop(now + 0.09);
  }

  playSkyRing() {
    if (!this.initialized || this.muted) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    // Airy wind rush + luminous Sri Lankan pentatonic chime cascade!
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(420, now);
    bp.frequency.exponentialRampToValueAtTime(1650, now + 0.28);
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.001, now);
    ng.gain.linearRampToValueAtTime(0.18, now + 0.05);
    ng.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
    src.connect(bp);
    bp.connect(ng);
    ng.connect(this.master);
    src.start(now);
    src.stop(now + 0.36);

    [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
      const t = now + idx * 0.055;
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, t);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.11, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.72);
      osc.connect(g);
      g.connect(this.master);
      if (this.reverbSend) g.connect(this.reverbSend);
      osc.start(t);
      osc.stop(t + 0.75);
    });
  }

  playJump() {
    if (!this.initialized || this.muted) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(280, now);
    bp.frequency.exponentialRampToValueAtTime(780, now + 0.15);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.14, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.17);
    src.connect(bp);
    bp.connect(g);
    g.connect(this.master);
    src.start(now);
    src.stop(now + 0.19);
  }

  playLand(speed = 10) {
    if (!this.initialized || this.muted) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const str = Math.min(1, Math.max(0.25, speed / 18));
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(98, now);
    osc.frequency.exponentialRampToValueAtTime(30, now + 0.14);
    g.gain.setValueAtTime(0.34 * str, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.17);
    osc.connect(g);
    g.connect(this.master);
    osc.start(now);
    osc.stop(now + 0.18);
  }

  playDash() {
    if (!this.initialized || this.muted) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1500, now);
    bp.frequency.exponentialRampToValueAtTime(210, now + 0.25);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.26, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.27);
    src.connect(bp);
    bp.connect(g);
    g.connect(this.master);
    src.start(now);
    src.stop(now + 0.28);
  }

  playHakgediya(pitchMult = 1.0) {
    if (!this.initialized || this.muted) return;
    if (this._playBuffer('horn', 0.78, 0.05)) return;

    const ctx = this.ctx;
    const now = ctx.currentTime;
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    osc1.type = 'sawtooth';
    osc2.type = 'triangle';
    const f = 246.94 * pitchMult;
    osc1.frequency.setValueAtTime(f * 0.9, now);
    osc1.frequency.linearRampToValueAtTime(f, now + 0.26);
    osc1.frequency.setValueAtTime(f, now + 0.9);
    osc1.frequency.exponentialRampToValueAtTime(f * 0.88, now + 1.5);
    osc2.frequency.setValueAtTime(f * 2.0, now);

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 580 * pitchMult;
    bp.Q.value = 2.5;

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.26, now + 0.22);
    g.gain.setValueAtTime(0.22, now + 0.9);
    g.gain.exponentialRampToValueAtTime(0.001, now + 1.55);

    osc1.connect(bp);
    osc2.connect(bp);
    bp.connect(g);
    g.connect(this.master);
    if (this.reverbSend) g.connect(this.reverbSend);
    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + 1.6);
    osc2.stop(now + 1.6);
  }

  playVictoryChime() {
    if (!this.initialized || this.muted) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    [196.0, 293.66, 392.0, 493.88, 587.33].forEach((freq, i) => {
      const t = now + i * 0.095;
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.13, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, t + 1.55);
      osc.connect(g);
      g.connect(this.master);
      if (this.reverbSend) g.connect(this.reverbSend);
      osc.start(t);
      osc.stop(t + 1.6);
    });
  }

  playTelekinesisLaunch() {
    if (!this.initialized || this.muted) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(85, now);
    osc.frequency.exponentialRampToValueAtTime(360, now + 0.14);
    osc.frequency.exponentialRampToValueAtTime(60, now + 0.4);
    g.gain.setValueAtTime(0.36, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.44);
    osc.connect(g);
    g.connect(this.master);
    if (this.reverbSend) g.connect(this.reverbSend);
    osc.start(now);
    osc.stop(now + 0.46);
  }

  playSuryaBolt() {
    if (!this.initialized || this.muted) return;
    this.playBlast();
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(820, now);
    osc.frequency.exponentialRampToValueAtTime(210, now + 0.22);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 2200;
    g.gain.setValueAtTime(0.22, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    osc.connect(lp);
    lp.connect(g);
    g.connect(this.master);
    osc.start(now);
    osc.stop(now + 0.25);
  }

  playWingBeat() {
    if (!this.initialized || this.muted) return;
    if (this._playBuffer('wings', 0.65, 0.12)) return;

    const ctx = this.ctx;
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(420, now);
    lp.frequency.exponentialRampToValueAtTime(130, now + 0.28);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.16, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
    src.connect(lp);
    lp.connect(g);
    g.connect(this.master);
    src.start(now);
    src.stop(now + 0.32);
  }

  playAnimalCall(type) {
    if (!this.initialized || this.muted) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    if (type === 'elephant') {
      // Warm resonant brassy Elephant Trumpet salute!
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(190, now);
      osc.frequency.exponentialRampToValueAtTime(520, now + 0.24);
      osc.frequency.exponentialRampToValueAtTime(340, now + 0.65);
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 680;
      bp.Q.value = 2.4;
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.24, now + 0.08);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.72);
      osc.connect(bp);
      bp.connect(g);
      g.connect(this.master);
      if (this.reverbSend) g.connect(this.reverbSend);
      osc.start(now);
      osc.stop(now + 0.75);
    } else if (type === 'monkey') {
      // Playful Toque Macaque double-chirp!
      [0, 0.14].forEach((off) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(720, now + off);
        osc.frequency.exponentialRampToValueAtTime(1280, now + off + 0.09);
        g.gain.setValueAtTime(0.14, now + off);
        g.gain.exponentialRampToValueAtTime(0.001, now + off + 0.11);
        osc.connect(g);
        g.connect(this.master);
        osc.start(now + off);
        osc.stop(now + off + 0.12);
      });
    } else {
      // Serene chime for Deer, Peacock & Sea Turtle
      this.playVictoryChime();
    }
  }

  playTempleBell() {
    if (!this.initialized || this.muted) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    // Deep resonant Sri Lankan bronze temple bell (Ghantara) with authentic metallic overtones!
    const partials = [
      [220.0, 0.22, 3.2],
      [440.0, 0.14, 2.4],
      [607.2, 0.09, 1.8],
      [895.4, 0.05, 1.2]
    ];
    partials.forEach(([freq, amp, dur]) => {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(amp, now + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0008, now + dur);
      osc.connect(g);
      g.connect(this.master);
      if (this.reverbSend) g.connect(this.reverbSend);
      osc.start(now);
      osc.stop(now + dur + 0.05);
    });
  }

  playLampIgnite() {
    if (!this.initialized || this.muted) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    // Soft warm flame whoosh + serene golden triad
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const lp = ctx.createBiquadFilter();
    lp.type = 'bandpass';
    lp.frequency.setValueAtTime(320, now);
    lp.frequency.exponentialRampToValueAtTime(980, now + 0.24);
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.001, now);
    ng.gain.linearRampToValueAtTime(0.14, now + 0.04);
    ng.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
    src.connect(lp);
    lp.connect(ng);
    ng.connect(this.master);
    src.start(now);
    src.stop(now + 0.34);

    [293.66, 369.99, 440.0, 587.33].forEach((f, idx) => {
      const t = now + idx * 0.08;
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, t);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.085, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, t + 1.3);
      osc.connect(g);
      g.connect(this.master);
      if (this.reverbSend) g.connect(this.reverbSend);
      osc.start(t);
      osc.stop(t + 1.35);
    });
  }

  playLotusRipple() {
    if (!this.initialized || this.muted) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    // Serene water droplet + pentatonic lotus chime
    const drop = ctx.createOscillator();
    drop.type = 'sine';
    drop.frequency.setValueAtTime(420, now);
    drop.frequency.exponentialRampToValueAtTime(920, now + 0.09);
    const dg = ctx.createGain();
    dg.gain.setValueAtTime(0.12, now);
    dg.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    drop.connect(dg);
    dg.connect(this.master);
    if (this.reverbSend) dg.connect(this.reverbSend);
    drop.start(now);
    drop.stop(now + 0.14);
    this.playSkyRing();
  }

  setVista(id) {
    this.vista = id;
  }

  playUiClick() {
    if (!this.initialized || this.muted) return;
    this._loadSet('click', STEP_URLS.click);
    this._playSet('click', 0.35);
  }

  playLevelUp() {
    if (!this.initialized || this.muted) return;
    this._loadSet('level', [ONES.level]);
    this._playSet('level', 0.4);
  }

  playRoar() {
    if (!this.initialized || this.muted) return;
    this._loadSet('roar', [ONES.roar]);
    this._playSet('roar', 0.4);
  }

  playBlast() {
    if (!this.initialized || this.muted) return;
    this._loadSet('blast', [ONES.blast]);
    this._playSet('blast', 0.42);
  }

  _loadSet(key, urls) {
    if (!this.ctx || this._sets[key]) return;
    this._sets[key] = [];
    Promise.all(
      urls.map((url) =>
        fetch(url)
          .then((res) => res.arrayBuffer())
          .then((buf) => this.ctx.decodeAudioData(buf))
      )
    )
      .then((bufs) => {
        this._sets[key] = bufs;
      })
      .catch(() => {});
  }

  _playSet(key, volume = 0.5) {
    const set = this._sets[key];
    if (!set?.length || !this.ctx || this.muted) return false;
    const src = this.ctx.createBufferSource();
    src.buffer = set[(Math.random() * set.length) | 0];
    src.playbackRate.value = 0.96 + Math.random() * 0.08;
    const gain = this.ctx.createGain();
    gain.gain.value = volume;
    src.connect(gain);
    gain.connect(this.master);
    src.start();
    return true;
  }

  _bed(key, url, value) {
    if (!this.ctx) return;
    if (value > 0.01 && !this._beds[key]) {
      this._beds[key] = { loading: true };
      fetch(url)
        .then((res) => res.arrayBuffer())
        .then((buf) => this.ctx.decodeAudioData(buf))
        .then((buffer) => {
          const src = this.ctx.createBufferSource();
          src.buffer = buffer;
          src.loop = true;
          const gain = this.ctx.createGain();
          gain.gain.value = 0.0001;
          src.connect(gain);
          gain.connect(this.master);
          src.start();
          this._beds[key] = { gain };
        })
        .catch(() => {
          this._beds[key] = { failed: true };
        });
    }
    const bed = this._beds[key];
    if (bed?.gain) bed.gain.gain.setTargetAtTime(Math.max(0.0001, value), this.ctx.currentTime, 0.45);
  }

  playLightning() {
    if (!this.initialized || this.muted) return;
    this.playBlast();
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 850;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.38, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.52);
    src.connect(hp);
    hp.connect(g);
    g.connect(this.master);
    if (this.reverbSend) g.connect(this.reverbSend);
    src.start(now);
    src.stop(now + 0.55);
    this.playImpact(true);
  }
}
