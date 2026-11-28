// Moods for Photo Mode and the night scenes. Each one sets sky tint, sun or moon,
// fog, and whether the Ruwanwelisaya tank is showing.
export const VISTAS = {
  jungle: {
    id: 'jungle',
    label: 'Jungle',
    key: 0xffe2b8,
    keyIntensity: 2.55,
    hemiSky: 0xc5d7c2,
    hemiGround: 0x243828,
    hemi: 1.2,
    fog: 0xb4c4b2,
    fogDensity: 0.0031,
    sky: 0xc5d4c2,
    exposure: 1.12,
    rays: 0.2,
    haze: 0.22,
    night: false,
    rain: false,
    uplight: 0,
    grade: 'none',
    camera: { pos: [58, -6, 42], look: [18, -12, 4] }
  },
  village: {
    id: 'village',
    label: 'Village',
    key: 0xffd09a,
    keyIntensity: 3.1,
    hemiSky: 0xffe0c0,
    hemiGround: 0x5a4630,
    hemi: 1.28,
    fog: 0xe7d2b4,
    fogDensity: 0.002,
    sky: 0xffd7ae,
    exposure: 1.2,
    rays: 0.18,
    haze: 0.16,
    night: false,
    rain: false,
    uplight: 0,
    grade: 'warm',
    camera: { pos: [68, -4.5, 36], look: [90, -13.5, 6] }
  },
  day: {
    id: 'day',
    label: 'Day',
    key: 0xffe0b0,
    keyIntensity: 3.45,
    hemiSky: 0xd4ebff,
    hemiGround: 0x3c5234,
    hemi: 1.62,
    fog: 0xb7c4c2,
    fogDensity: 0.00225,
    sky: 0xffffff,
    exposure: 1.18,
    rays: 0.14,
    haze: 0.16,
    night: false,
    rain: false,
    uplight: 0,
    grade: 'none',
    camera: null
  },
  golden: {
    id: 'golden',
    label: 'Golden Sigiriya',
    key: 0xffc56a,
    keyIntensity: 3.9,
    hemiSky: 0xffd7a4,
    hemiGround: 0x6a4a2c,
    hemi: 1.25,
    fog: 0xf0c49a,
    fogDensity: 0.0017,
    sky: 0xffc98a,
    exposure: 1.28,
    rays: 0.34,
    haze: 0.2,
    night: false,
    rain: false,
    uplight: 0,
    grade: 'warm',
    camera: { pos: [28, 22, 18], look: [0, 8, -40] }
  },
  dawn: {
    id: 'dawn',
    label: 'Jungle Dawn',
    key: 0xf0d2b0,
    keyIntensity: 1.7,
    hemiSky: 0xc5d4ee,
    hemiGround: 0x2a3330,
    hemi: 0.85,
    fog: 0xc9d5dc,
    fogDensity: 0.0048,
    sky: 0xb7c6dc,
    exposure: 1.05,
    rays: 0.26,
    haze: 0.28,
    night: false,
    rain: false,
    uplight: 0,
    grade: 'cool',
    camera: { pos: [-18, 6, 24], look: [8, 2, -20] }
  },
  sunset: {
    id: 'sunset',
    label: 'Galle Sunset',
    key: 0xff8a4a,
    keyIntensity: 2.8,
    hemiSky: 0xffb089,
    hemiGround: 0x4a3228,
    hemi: 1.05,
    fog: 0xf0b090,
    fogDensity: 0.0024,
    sky: 0xff9a72,
    exposure: 1.16,
    rays: 0.2,
    haze: 0.18,
    night: false,
    rain: false,
    uplight: 0,
    grade: 'warm',
    camera: { pos: [18, -6, 150], look: [-2, -12, 176] }
  },
  flight: {
    id: 'flight',
    label: 'Above the Clouds',
    key: 0xfff0d2,
    keyIntensity: 3.2,
    hemiSky: 0xdcecff,
    hemiGround: 0x8aa0b0,
    hemi: 1.4,
    fog: 0xd5e2ee,
    fogDensity: 0.00115,
    sky: 0xffffff,
    exposure: 1.2,
    rays: 0.1,
    haze: 0.1,
    night: false,
    rain: false,
    uplight: 0,
    grade: 'none',
    camera: { pos: [40, 78, 10], look: [-20, 24, -80] }
  },
  temple: {
    id: 'temple',
    label: 'Temple Night',
    key: 0x9eb4ff,
    keyIntensity: 0.42,
    hemiSky: 0x1c2c55,
    hemiGround: 0x14120e,
    hemi: 0.35,
    fog: 0x12182c,
    fogDensity: 0.0034,
    sky: 0x24345c,
    exposure: 0.96,
    rays: 0.02,
    haze: 0.08,
    night: true,
    rain: false,
    uplight: 6,
    grade: 'moon',
    camera: { pos: [108, -4, 28], look: [89, -8, 14] }
  },
  monsoon: {
    id: 'monsoon',
    label: 'Monsoon',
    key: 0xc5ccd4,
    keyIntensity: 1.15,
    hemiSky: 0xb7c0c8,
    hemiGround: 0x3a403c,
    hemi: 0.7,
    fog: 0xb9c2c6,
    fogDensity: 0.0065,
    sky: 0x9aa3aa,
    exposure: 0.98,
    rays: 0.04,
    haze: 0.3,
    night: false,
    rain: true,
    uplight: 0,
    grade: 'cool',
    camera: { pos: [12, 8, 16], look: [0, 2, -24] }
  },
  moonlit: {
    id: 'moonlit',
    label: 'Moonlit Stupa',
    key: 0xc5d4ff,
    keyIntensity: 0.72,
    hemiSky: 0x243868,
    hemiGround: 0x12151c,
    hemi: 0.42,
    fog: 0x1a2744,
    fogDensity: 0.0028,
    sky: 0x1a2748,
    exposure: 1.02,
    rays: 0.05,
    haze: 0.1,
    night: true,
    rain: false,
    uplight: 22,
    grade: 'moon',
    camera: { pos: [-78, -13.6, -72], look: [-96, -2, -138] }
  }
};

export function applyVista(world, scene, renderer, id) {
  const mood = VISTAS[id] || VISTAS.day;
  world.currentVista = mood.id;
  if (world.skyDome?.material?.color) world.skyDome.material.color.set(mood.sky);
  world.keyLight.color.set(mood.key);
  world.keyLight.intensity = mood.keyIntensity;
  world.hemiLight.color.set(mood.hemiSky);
  world.hemiLight.groundColor.set(mood.hemiGround);
  world.hemiLight.intensity = mood.hemi;
  scene.fog.color.set(mood.fog);
  scene.fog.density = mood.fogDensity;
  renderer.toneMappingExposure = mood.exposure;
  if (world.horizonHaze) {
    world.horizonHaze.visible = !mood.night;
    world.horizonHaze.material.opacity = mood.haze;
  }
  if (world.godRays) {
    for (const ray of world.godRays) ray.material.opacity = mood.rays;
  }
  if (world.rimLight) world.rimLight.intensity = mood.night ? 0.32 : mood.id === 'flight' ? 1.65 : 1.15;
  if (world.sunSprite) world.sunSprite.visible = !mood.night;
  if (world.nightSky) world.nightSky.visible = !!mood.night;
  if (world.rain) world.rain.visible = !!mood.rain;
  if (world.stupaUplight) {
    world.stupaUplight.intensity = mood.uplight;
    world.stupaUplight.visible = mood.uplight > 0;
  }
  const showTank = mood.id === 'moonlit';
  if (world.moonTank) {
    world.moonTank.group.visible = showTank;
    const mirror = showTank && !!world.hd && !!world.moonTank.reflector && world.backend !== 'webgpu';
    if (world.moonTank.reflector) world.moonTank.reflector.visible = mirror;
    world.moonTank.fake.visible = showTank && !mirror;
    if (world.moonTank.shine) world.moonTank.shine.visible = showTank && !mirror;
  }
  if (world.dayEnv || world.duskEnv || world.flatEnv) {
    const warm = mood.id === 'sunset' || mood.id === 'golden' || mood.id === 'village';
    scene.environment = mood.night ? world.flatEnv || null : warm ? world.duskEnv || world.dayEnv : world.dayEnv || world.flatEnv;
  }
  document.body.classList.remove('grade-warm', 'grade-cool', 'grade-moon');
  if (mood.grade && mood.grade !== 'none') document.body.classList.add(`grade-${mood.grade}`);
  return mood;
}
