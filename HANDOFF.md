# Handoff — MAHA RAVANA

Last updated: 2026-11-28. Status: **This is https://github.com/nilan92/maha-ravana. The about page, multi-page Vite build, robots.txt, sitemap.xml, and the drop-in GLB manifest are kept. Normal play uses zone light across Sigiriya, the jungle, villages, the Galle coast, the moonlit stupa, and flight. Envato plants, huts, rocks, palms, and SFX share the same GLB loader. `npm ci` and `npm run build` succeed, including dist/index.html, dist/about.html, dist/robots.txt, and dist/sitemap.xml.**

## Goal

Keep the owner's Vite + three.js game, make it noticeably better, and make phones the primary way to play. The look is not limited to Photo Mode. Walking, fighting, flying and the story screens use the same sky, fog and light.

## What's done

- Original archive imported untouched. sha256 `1306aa15c6ffd1471c2b524007ebc0c89d447ee6cd2a5342622275ecea062db5`.
- Phone viewport, touch, audio unlock, ECO/HD, HUD, defeat, coach, PWA, Photo Mode, moonlit tank.
- **Live zones during play** (`src/game/liveMood.js`). Where you stand picks the light:
  - Sigiriya, Sri Pada, Ella: golden hour
  - Jungle: misty green daylight
  - Kandy and Dambulla: warm village afternoon
  - Galle and Koneswaram: sunset
  - Ravana Falls: dawn mist
  - Ruwanwelisaya: moonlit tank (the white dome stays the game's own model)
  - Flying above the island: high bright sky
  Photo Mode still overrides this until you close it. The title and the opening story sit in the Sigiriya golden hour. The HUD shows the place name.
- A cool rim light follows the player, so Ravana, villagers, wildlife, wardens and the Dandu Monara read against the sky in every zone.
- Envato pack is in `public/assets/envato-web-pack/` (checksum `d6fde8ffc7105833673847ac3ef1f566ec4b02ba5053def595f5af55f156c5c4`). Meshopt GLBs load with `GLTFLoader.setMeshoptDecoder`. Jungle plants are instanced, with larger meshes near the middle of the island and smaller palms and bushes farther out. Phones get fewer of them. Huts sit in the villages, layered rocks on the cliffs, stylized palms on the Galle sand, and the Borobudur model at Dambulla.
- SFX from the pack play on footsteps (grass, stone, sand), sword whoosh and clash, UI clicks, level-up on a new act, monster roar when a warden winds up, magic blast on the Surya bolt and lightning, jungle and wind beds, ocean near the coast, crowd murmur near villages, and the engine hum while flying. Loops and one-shots are fetched on first use, not at boot.
- CC0 jungle soil, cliff stone and beach sand, plus Kiara dawn and Spruit sunrise as image-based light. Night scenes keep the procedural environment so the moonlit stupa stays blue.
- WebGPU: `bootRenderer` uses `WebGPURenderer` only when `navigator.gpu.requestAdapter()` returns a real adapter. Otherwise the game uses the classic `WebGLRenderer` (a WebGL2 context). This machine's headless Chrome has no adapter, so play is WebGL. On a real WebGPU device the post pass is TSL bloom plus a vignette, and the tank uses the flipped-dome reflection. The planar `Reflector` and the WebGL `EffectComposer` (crevice darkening, bloom, ACES output) stay on the classic renderer, because `WebGPURenderer`'s own WebGL2 backend cannot run them.

## In progress

Nothing blocking. Plants stream in after the first second, one model at a time, so the forest fills in rather than appearing on the first frame.

## Known issues

- Not verified on a physical iPhone.
- Adaptive quality only steps down.
- Google fonts still load from Google. The service worker does not precache the first visit.
- Story defeat only triggers from life reaching 0.
- The Viking mesh is in the pack and unused. See CREDITS.md.
- Hut, rock, stupa and palm meshes shipped without UVs. The game projects box UVs so the textures show. The hut unwrap is only approximate.
- Envato plant loads are serial so a desktop forest takes longer to appear than a phone forest.
- Headless Chrome here does not expose a WebGPU adapter, so the TSL post path was not captured in the screenshots.

## Prioritised next steps

1. On a real iPhone: first tap starts music, the joystick does not scroll, and the strike button stays above the home indicator.
2. If a desktop GPU is available, confirm `window.__gpuBackend === 'webgpu'` and that HD bloom still appears.
3. If the forest feels thin on a phone, raise the instance counts in `src/engine/envatoDress.js` only after a device stays near 60fps.

## How to run

```bash
npm install
npm run dev      # http://127.0.0.1:4317
npm run build
npm run preview  # same port, production bundle
```
