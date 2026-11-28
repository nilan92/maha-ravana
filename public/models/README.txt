Drop-In 3D Assets (Envato Elements / Meshy / Sketchfab .glb Models)
====================================================================

1. Export or download game-ready `.glb` (glTF Binary) models — keep each under ~6 MB (1K/2K textures) for smooth mobile 60 FPS.
   - Tip: Envato Elements' "3D" section includes both 360° PNG renders (not 3D meshes) and real 3D meshes (.fbx / .obj / .glb). If an Envato model is .fbx or .obj, convert to .glb in Blender (File -> Export -> glTF 2.0 .glb).
   - License reminder: Paid Envato Elements assets cannot be redistributed in a public GitHub repo — switch your repo to Private before committing licensed third-party models.

2. Place your `.glb` file in this folder (`public/models/`) and add its filename to `public/models/manifest.json`.
   The same loader (`src/engine/modelLoader.js`, meshopt-aware) also places the world pack in `public/assets/envato-web-pack/`. Null manifest slots still use the built-in art and do not 404.
   - `ravana`       -> Maha Ravana rigged character (auto-scaled to 2.15m)
   - `dandu_monara` -> Dandu Monara flying peacock craft (auto-scaled to 2.8m height)
   - `elephant`     -> Sri Lankan elephants & calves (auto-cloned across all 7 herds)
   - `deer`         -> Spotted Axis deer (auto-cloned across all 6 spawns)
