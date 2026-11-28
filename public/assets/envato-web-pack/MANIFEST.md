# Lankesh: Trials of Lanka — compact Envato asset pack

Web-ready subset of Envato Elements assets for the three.js phone game **Lankesh: Trials of Lanka**.

**Licence (applies to every file in this pack):** Envato Elements, Lifetime Commercial License, project 'Lankesh Trials of Lanka game'

Do not redistribute the pack itself outside this project. Keep this manifest with the files.

## How this pack was prepared

- **3D:** Each model was converted from FBX to `.glb` with Facebook FBX2glTF, then compressed with `gltfpack -cc -ce ext` (EXT_meshopt_compression + KHR_mesh_quantization). Textures stay external (not embedded) so the jungle atlas is not duplicated 80+ times.
- **Textures:** resized to 1024px max (2048px for the two rock sets' BaseColor and Normal). JPG, or PNG where there is useful alpha. Duplicate Diffuse / Glossiness (and unused spec/gloss Reflection + IOR) maps were dropped.
- **Jungle Plant Set 1:** only useful individual plant/tree meshes and the shared atlas. The 22 MB combined showcase FBX, Sketchfab FBX, Blend, USDZ, Spline, cover, and the two large assembled sample trees were dropped. `sample_hollow_log` was kept as a useful prop.
- **three.js loading:** use `GLTFLoader` with `MeshoptDecoder` (and `KHR_mesh_quantization` is handled by the loader). Example:

```js
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
const loader = new GLTFLoader();
loader.setMeshoptDecoder(MeshoptDecoder);
```

- **SFX:** WAV/MP3 sources re-encoded as MP3, 96 kbps mono for one-shots and 128 kbps stereo for beds/loops. Long ocean and engine beds trimmed to 60 s with short fades for seamless-ish looping. Multi-take sets kept 4 variations (all 4 UI clicks).

## File listing

### 3D Borobudur Stupa Model

Source Envato item: **3D Borobudur Stupa Model** (`3d-borobudur-stupa-model`)

Licence: Envato Elements, Lifetime Commercial License, project 'Lankesh Trials of Lanka game'

| File | Size | What it is |
|---|---:|---|
| `3d/3d-borobudur-stupa-model/15_a.glb` | 192.4 KB | Borobudur-style stupa mesh, meshopt GLB. Assign 15_a.png (albedo + alpha) in three.js. |
| `3d/3d-borobudur-stupa-model/15_a.png` | 424.7 KB | Stupa albedo with alpha, 1024px PNG. |
### Ethnic Round Hut with Thatched Roof

Source Envato item: **Ethnic Round Hut with Thatched Roof** (`ethnic-round-hut-with-thatched-roof`)

Licence: Envato Elements, Lifetime Commercial License, project 'Lankesh Trials of Lanka game'

| File | Size | What it is |
|---|---:|---|
| `3d/ethnic-round-hut-with-thatched-roof/cottage.glb` | 27.7 KB | Thatched round hut mesh, meshopt GLB. Assign cottage_unwrap.jpg (albedo) and cottage_opacity.jpg (cutout). |
| `3d/ethnic-round-hut-with-thatched-roof/cottage_opacity.jpg` | 43.2 KB | Hut opacity / cutout map, 1024px JPG. |
| `3d/ethnic-round-hut-with-thatched-roof/cottage_unwrap.jpg` | 260.7 KB | Hut unwrap / albedo, 1024px JPG. |
### Jungle Plant Set 1 - Cube World

Source Envato item: **Jungle Plant Set 1 - Cube World** (`jungle-plant-set-1-cube-world`)

Licence: Envato Elements, Lifetime Commercial License, project 'Lankesh Trials of Lanka game'

| File | Size | What it is |
|---|---:|---|
| `3d/jungle-plant-set-1-cube-world/models/banana_stamm_LOD_group.glb` | 10.0 KB | Individual plant/tree mesh (banana stamm), meshopt GLB. Material references `../textures/cubeworld_jungle.png` and keeps KHR_texture_transform UV scale/offset from the original FBX. |
| `3d/jungle-plant-set-1-cube-world/models/banana_stamm_top_LOD_group.glb` | 10.6 KB | Individual plant/tree mesh (banana stamm top), meshopt GLB. Material references `../textures/cubeworld_jungle.png` and keeps KHR_texture_transform UV scale/offset from the original FBX. |
| `3d/jungle-plant-set-1-cube-world/models/banana_tree_big_LOD_group.glb` | 83.4 KB | Individual plant/tree mesh (banana tree big), meshopt GLB. Material references `../textures/cubeworld_jungle.png` and keeps KHR_texture_transform UV scale/offset from the original FBX. |
| `3d/jungle-plant-set-1-cube-world/models/banana_tree_leafs_LOD_group.glb` | 71.2 KB | Individual plant/tree mesh (banana tree leafs), meshopt GLB. Material references `../textures/cubeworld_jungle.png` and keeps KHR_texture_transform UV scale/offset from the original FBX. |
| `3d/jungle-plant-set-1-cube-world/models/banana_tree_small_LOD_group.glb` | 79.1 KB | Individual plant/tree mesh (banana tree small), meshopt GLB. Material references `../textures/cubeworld_jungle.png` and keeps KHR_texture_transform UV scale/offset from the original FBX. |
| `3d/jungle-plant-set-1-cube-world/models/big_tree_foliage_group_LOD_group.glb` | 211.8 KB | Individual plant/tree mesh (big tree foliage group), meshopt GLB. Material references `../textures/cubeworld_jungle.png` and keeps KHR_texture_transform UV scale/offset from the original FBX. |
| `3d/jungle-plant-set-1-cube-world/models/big_tree_foliage_single_LOD_group.glb` | 42.7 KB | Individual plant/tree mesh (big tree foliage single), meshopt GLB. Material references `../textures/cubeworld_jungle.png` and keeps KHR_texture_transform UV scale/offset from the original FBX. |
| `3d/jungle-plant-set-1-cube-world/models/branch_L_LOD_group.glb` | 10.5 KB | Individual plant/tree mesh (branch L), meshopt GLB. Material references `../textures/cubeworld_jungle.png` and keeps KHR_texture_transform UV scale/offset from the original FBX. |
| `3d/jungle-plant-set-1-cube-world/models/branch_straight_LOD_group.glb` | 8.7 KB | Individual plant/tree mesh (branch straight), meshopt GLB. Material references `../textures/cubeworld_jungle.png` and keeps KHR_texture_transform UV scale/offset from the original FBX. |
| `3d/jungle-plant-set-1-cube-world/models/bush_square_big_flower_LOD_group.glb` | 84.2 KB | Individual plant/tree mesh (bush square big flower), meshopt GLB. Material references `../textures/cubeworld_jungle.png` and keeps KHR_texture_transform UV scale/offset from the original FBX. |
| `3d/jungle-plant-set-1-cube-world/models/bush_square_big_leaves_LOD_group.glb` | 51.4 KB | Individual plant/tree mesh (bush square big leaves), meshopt GLB. Material references `../textures/cubeworld_jungle.png` and keeps KHR_texture_transform UV scale/offset from the original FBX. |
| `3d/jungle-plant-set-1-cube-world/models/bush_square_big_plain_LOD_group.glb` | 22.5 KB | Individual plant/tree mesh (bush square big plain), meshopt GLB. Material references `../textures/cubeworld_jungle.png` and keeps KHR_texture_transform UV scale/offset from the original FBX. |
| `3d/jungle-plant-set-1-cube-world/models/bush_square_small_flower_LOD_group.glb` | 45.1 KB | Individual plant/tree mesh (bush square small flower), meshopt GLB. Material references `../textures/cubeworld_jungle.png` and keeps KHR_texture_transform UV scale/offset from the original FBX. |
| `3d/jungle-plant-set-1-cube-world/models/bush_square_small_leaves_LOD_group.glb` | 28.3 KB | Individual plant/tree mesh (bush square small leaves), meshopt GLB. Material references `../textures/cubeworld_jungle.png` and keeps KHR_texture_transform UV scale/offset from the original FBX. |
| `3d/jungle-plant-set-1-cube-world/models/bush_square_small_plain_LOD_group.glb` | 12.5 KB | Individual plant/tree mesh (bush square small plain), meshopt GLB. Material references `../textures/cubeworld_jungle.png` and keeps KHR_texture_transform UV scale/offset from the original FBX. |
| `3d/jungle-plant-set-1-cube-world/models/bushes_small_orange_berries_LOD_group.glb` | 59.1 KB | Individual plant/tree mesh (bushes small orange berries), meshopt GLB. Material references `../textures/cubeworld_jungle.png` and keeps KHR_texture_transform UV scale/offset from the original FBX. |
| `3d/jungle-plant-set-1-cube-world/models/bushes_small_plain_LOD_group.glb` | 51.4 KB | Individual plant/tree mesh (bushes small plain), meshopt GLB. Material references `../textures/cubeworld_jungle.png` and keeps KHR_texture_transform UV scale/offset from the original FBX. |
| `3d/jungle-plant-set-1-cube-world/models/bushes_small_purple_berries_LOD_group.glb` | 60.1 KB | Individual plant/tree mesh (bushes small purple berries), meshopt GLB. Material references `../textures/cubeworld_jungle.png` and keeps KHR_texture_transform UV scale/offset from the original FBX. |
| `3d/jungle-plant-set-1-cube-world/models/bushes_small_red_berries_LOD_group.glb` | 60.2 KB | Individual plant/tree mesh (bushes small red berries), meshopt GLB. Material references `../textures/cubeworld_jungle.png` and keeps KHR_texture_transform UV scale/offset from the original FBX. |
| `3d/jungle-plant-set-1-cube-world/models/bushes_star_leaves_big_LOD_group.glb` | 69.9 KB | Individual plant/tree mesh (bushes star leaves big), meshopt GLB. Material references `../textures/cubeworld_jungle.png` and keeps KHR_texture_transform UV scale/offset from the original FBX. |
| `3d/jungle-plant-set-1-cube-world/models/bushes_star_leaves_small_LOD_group.glb` | 51.4 KB | Individual plant/tree mesh (bushes star leaves small), meshopt GLB. Material references `../textures/cubeworld_jungle.png` and keeps KHR_texture_transform UV scale/offset from the original FBX. |
| `3d/jungle-plant-set-1-cube-world/models/fern_tree_big_LOD_group.glb` | 156.7 KB | Individual plant/tree mesh (fern tree big), meshopt GLB. Material references `../textures/cubeworld_jungle.png` and keeps KHR_texture_transform UV scale/offset from the original FBX. |
| `3d/jungle-plant-set-1-cube-world/models/fern_tree_small_LOD_group.glb` | 152.6 KB | Individual plant/tree mesh (fern tree small), meshopt GLB. Material references `../textures/cubeworld_jungle.png` and keeps KHR_texture_transform UV scale/offset from the original FBX. |
| `3d/jungle-plant-set-1-cube-world/models/leafs1_LOD_group.glb` | 12.8 KB | Individual plant/tree mesh (leafs1), meshopt GLB. Material references `../textures/cubeworld_jungle.png` and keeps KHR_texture_transform UV scale/offset from the original FBX. |
| `3d/jungle-plant-set-1-cube-world/models/leafs2_LOD_group.glb` | 7.6 KB | Individual plant/tree mesh (leafs2), meshopt GLB. Material references `../textures/cubeworld_jungle.png` and keeps KHR_texture_transform UV scale/offset from the original FBX. |
| `3d/jungle-plant-set-1-cube-world/models/leafs3_LOD_group.glb` | 5.1 KB | Individual plant/tree mesh (leafs3), meshopt GLB. Material references `../textures/cubeworld_jungle.png` and keeps KHR_texture_transform UV scale/offset from the original FBX. |
| `3d/jungle-plant-set-1-cube-world/models/leafs_LOD_group.glb` | 99.6 KB | Individual plant/tree mesh (leafs), meshopt GLB. Material references `../textures/cubeworld_jungle.png` and keeps KHR_texture_transform UV scale/offset from the original FBX. |
| `3d/jungle-plant-set-1-cube-world/models/leafs_branch_LOD_group.glb` | 72.8 KB | Individual plant/tree mesh (leafs branch), meshopt GLB. Material references `../textures/cubeworld_jungle.png` and keeps KHR_texture_transform UV scale/offset from the original FBX. |
| `3d/jungle-plant-set-1-cube-world/models/leaves_pile_big_LOD_group.glb` | 89.6 KB | Individual plant/tree mesh (leaves pile big), meshopt GLB. Material references `../textures/cubeworld_jungle.png` and keeps KHR_texture_transform UV scale/offset from the original FBX. |
| `3d/jungle-plant-set-1-cube-world/models/leaves_pile_small_LOD_group.glb` | 24.9 KB | Individual plant/tree mesh (leaves pile small), meshopt GLB. Material references `../textures/cubeworld_jungle.png` and keeps KHR_texture_transform UV scale/offset from the original FBX. |
| `3d/jungle-plant-set-1-cube-world/models/log1_LOD_group.glb` | 8.6 KB | Individual plant/tree mesh (log1), meshopt GLB. Material references `../textures/cubeworld_jungle.png` and keeps KHR_texture_transform UV scale/offset from the original FBX. |
| `3d/jungle-plant-set-1-cube-world/models/log2_LOD_group.glb` | 11.5 KB | Individual plant/tree mesh (log2), meshopt GLB. Material references `../textures/cubeworld_jungle.png` and keeps KHR_texture_transform UV scale/offset from the original FBX. |
| `3d/jungle-plant-set-1-cube-world/models/log3_LOD_group.glb` | 12.5 KB | Individual plant/tree mesh (log3), meshopt GLB. Material references `../textures/cubeworld_jungle.png` and keeps KHR_texture_transform UV scale/offset from the original FBX. |
| `3d/jungle-plant-set-1-cube-world/models/log4_LOD_group.glb` | 14.1 KB | Individual plant/tree mesh (log4), meshopt GLB. Material references `../textures/cubeworld_jungle.png` and keeps KHR_texture_transform UV scale/offset from the original FBX. |
| `3d/jungle-plant-set-1-cube-world/models/palm_tree_big_LOD_group.glb` | 133.4 KB | Individual plant/tree mesh (palm tree big), meshopt GLB. Material references `../textures/cubeworld_jungle.png` and keeps KHR_texture_transform UV scale/offset from the original FBX. |
| `3d/jungle-plant-set-1-cube-world/models/palm_tree_big_red_LOD_group.glb` | 149.9 KB | Individual plant/tree mesh (palm tree big red), meshopt GLB. Material references `../textures/cubeworld_jungle.png` and keeps KHR_texture_transform UV scale/offset from the original FBX. |
| `3d/jungle-plant-set-1-cube-world/models/palm_tree_small_LOD_group.glb` | 148.9 KB | Individual plant/tree mesh (palm tree small), meshopt GLB. Material references `../textures/cubeworld_jungle.png` and keeps KHR_texture_transform UV scale/offset from the original FBX. |
| `3d/jungle-plant-set-1-cube-world/models/palm_tree_small_red_LOD_group.glb` | 152.7 KB | Individual plant/tree mesh (palm tree small red), meshopt GLB. Material references `../textures/cubeworld_jungle.png` and keeps KHR_texture_transform UV scale/offset from the original FBX. |
| `3d/jungle-plant-set-1-cube-world/models/sample_hollow_log.glb` | 58.6 KB | Individual plant/tree mesh (sample hollow log), meshopt GLB. Material references `../textures/cubeworld_jungle.png` and keeps KHR_texture_transform UV scale/offset from the original FBX. |
| `3d/jungle-plant-set-1-cube-world/models/stump_LOD_group.glb` | 40.7 KB | Individual plant/tree mesh (stump), meshopt GLB. Material references `../textures/cubeworld_jungle.png` and keeps KHR_texture_transform UV scale/offset from the original FBX. |
| `3d/jungle-plant-set-1-cube-world/models/vine1_LOD_group.glb` | 19.5 KB | Individual plant/tree mesh (vine1), meshopt GLB. Material references `../textures/cubeworld_jungle.png` and keeps KHR_texture_transform UV scale/offset from the original FBX. |
| `3d/jungle-plant-set-1-cube-world/models/vine2_LOD_group.glb` | 19.5 KB | Individual plant/tree mesh (vine2), meshopt GLB. Material references `../textures/cubeworld_jungle.png` and keeps KHR_texture_transform UV scale/offset from the original FBX. |
| `3d/jungle-plant-set-1-cube-world/models/vine_big_curve_brown_LOD_group.glb` | 5.6 KB | Individual plant/tree mesh (vine big curve brown), meshopt GLB. Material references `../textures/cubeworld_jungle.png` and keeps KHR_texture_transform UV scale/offset from the original FBX. |
| `3d/jungle-plant-set-1-cube-world/models/vine_horizontal_curve_big_green_LOD_group.glb` | 5.5 KB | Individual plant/tree mesh (vine horizontal curve big green), meshopt GLB. Material references `../textures/cubeworld_jungle.png` and keeps KHR_texture_transform UV scale/offset from the original FBX. |
| `3d/jungle-plant-set-1-cube-world/models/vine_horizontal_curve_small_green_LOD_group.glb` | 5.6 KB | Individual plant/tree mesh (vine horizontal curve small green), meshopt GLB. Material references `../textures/cubeworld_jungle.png` and keeps KHR_texture_transform UV scale/offset from the original FBX. |
| `3d/jungle-plant-set-1-cube-world/models/vine_small_curve_brown_LOD_group.glb` | 5.6 KB | Individual plant/tree mesh (vine small curve brown), meshopt GLB. Material references `../textures/cubeworld_jungle.png` and keeps KHR_texture_transform UV scale/offset from the original FBX. |
| `3d/jungle-plant-set-1-cube-world/models/vine_vertical_curled_brown_LOD_group.glb` | 6.2 KB | Individual plant/tree mesh (vine vertical curled brown), meshopt GLB. Material references `../textures/cubeworld_jungle.png` and keeps KHR_texture_transform UV scale/offset from the original FBX. |
| `3d/jungle-plant-set-1-cube-world/models/vine_vertical_curled_green_LOD_group.glb` | 6.2 KB | Individual plant/tree mesh (vine vertical curled green), meshopt GLB. Material references `../textures/cubeworld_jungle.png` and keeps KHR_texture_transform UV scale/offset from the original FBX. |
| `3d/jungle-plant-set-1-cube-world/models/vine_vertical_straight_brown_LOD_group.glb` | 5.0 KB | Individual plant/tree mesh (vine vertical straight brown), meshopt GLB. Material references `../textures/cubeworld_jungle.png` and keeps KHR_texture_transform UV scale/offset from the original FBX. |
| `3d/jungle-plant-set-1-cube-world/models/vine_vertical_straight_green_LOD_group.glb` | 5.0 KB | Individual plant/tree mesh (vine vertical straight green), meshopt GLB. Material references `../textures/cubeworld_jungle.png` and keeps KHR_texture_transform UV scale/offset from the original FBX. |
| `3d/jungle-plant-set-1-cube-world/textures/cubeworld_jungle.png` | 200.1 KB | Shared cube-world jungle atlas, 1024px PNG. Identical atlas also ships with Jungle Plant Set 2. Individual plant GLBs reference this via ../textures/cubeworld_jungle.png and keep their KHR_texture_transform UV scale/offset. |
### Jungle Plant Set 2 - Cube World

Source Envato item: **Jungle Plant Set 2 - Cube World** (`jungle-plant-set-2-cube-world`)

Licence: Envato Elements, Lifetime Commercial License, project 'Lankesh Trials of Lanka game'

| File | Size | What it is |
|---|---:|---|
| `3d/jungle-plant-set-2-cube-world/models/dandelion_double_balls_LOD_group.glb` | 24.2 KB | Individual plant/tree mesh (dandelion double balls), meshopt GLB. Material references `../textures/cubeworld_jungle.png` and keeps KHR_texture_transform UV scale/offset from the original FBX. |
| `3d/jungle-plant-set-2-cube-world/models/dandelion_flower_and_ball_LOD_group.glb` | 28.0 KB | Individual plant/tree mesh (dandelion flower and ball), meshopt GLB. Material references `../textures/cubeworld_jungle.png` and keeps KHR_texture_transform UV scale/offset from the original FBX. |
| `3d/jungle-plant-set-2-cube-world/models/dandelion_flower_big_and_small_LOD_group.glb` | 28.1 KB | Individual plant/tree mesh (dandelion flower big and small), meshopt GLB. Material references `../textures/cubeworld_jungle.png` and keeps KHR_texture_transform UV scale/offset from the original FBX. |
| `3d/jungle-plant-set-2-cube-world/models/dandelion_leaves_LOD_group.glb` | 18.0 KB | Individual plant/tree mesh (dandelion leaves), meshopt GLB. Material references `../textures/cubeworld_jungle.png` and keeps KHR_texture_transform UV scale/offset from the original FBX. |
| `3d/jungle-plant-set-2-cube-world/models/flower_double_purple_LOD_group.glb` | 7.6 KB | Individual plant/tree mesh (flower double purple), meshopt GLB. Material references `../textures/cubeworld_jungle.png` and keeps KHR_texture_transform UV scale/offset from the original FBX. |
| `3d/jungle-plant-set-2-cube-world/models/flower_double_red_LOD_group.glb` | 17.2 KB | Individual plant/tree mesh (flower double red), meshopt GLB. Material references `../textures/cubeworld_jungle.png` and keeps KHR_texture_transform UV scale/offset from the original FBX. |
| `3d/jungle-plant-set-2-cube-world/models/flower_double_white_LOD_group.glb` | 17.4 KB | Individual plant/tree mesh (flower double white), meshopt GLB. Material references `../textures/cubeworld_jungle.png` and keeps KHR_texture_transform UV scale/offset from the original FBX. |
| `3d/jungle-plant-set-2-cube-world/models/flower_double_yellow_LOD_group.glb` | 7.6 KB | Individual plant/tree mesh (flower double yellow), meshopt GLB. Material references `../textures/cubeworld_jungle.png` and keeps KHR_texture_transform UV scale/offset from the original FBX. |
| `3d/jungle-plant-set-2-cube-world/models/flower_red1_LOD_group.glb` | 12.7 KB | Individual plant/tree mesh (flower red1), meshopt GLB. Material references `../textures/cubeworld_jungle.png` and keeps KHR_texture_transform UV scale/offset from the original FBX. |
| `3d/jungle-plant-set-2-cube-world/models/flower_red_low_LOD_group.glb` | 11.7 KB | Individual plant/tree mesh (flower red low), meshopt GLB. Material references `../textures/cubeworld_jungle.png` and keeps KHR_texture_transform UV scale/offset from the original FBX. |
| `3d/jungle-plant-set-2-cube-world/models/flower_single_purple_LOD_group.glb` | 5.2 KB | Individual plant/tree mesh (flower single purple), meshopt GLB. Material references `../textures/cubeworld_jungle.png` and keeps KHR_texture_transform UV scale/offset from the original FBX. |
| `3d/jungle-plant-set-2-cube-world/models/flower_single_red_LOD_group.glb` | 10.1 KB | Individual plant/tree mesh (flower single red), meshopt GLB. Material references `../textures/cubeworld_jungle.png` and keeps KHR_texture_transform UV scale/offset from the original FBX. |
| `3d/jungle-plant-set-2-cube-world/models/flower_single_white_LOD_group.glb` | 9.8 KB | Individual plant/tree mesh (flower single white), meshopt GLB. Material references `../textures/cubeworld_jungle.png` and keeps KHR_texture_transform UV scale/offset from the original FBX. |
| `3d/jungle-plant-set-2-cube-world/models/flower_single_yellow_LOD_group.glb` | 5.2 KB | Individual plant/tree mesh (flower single yellow), meshopt GLB. Material references `../textures/cubeworld_jungle.png` and keeps KHR_texture_transform UV scale/offset from the original FBX. |
| `3d/jungle-plant-set-2-cube-world/models/flower_trio_purple_LOD_group.glb` | 10.1 KB | Individual plant/tree mesh (flower trio purple), meshopt GLB. Material references `../textures/cubeworld_jungle.png` and keeps KHR_texture_transform UV scale/offset from the original FBX. |
| `3d/jungle-plant-set-2-cube-world/models/flower_trio_red_LOD_group.glb` | 23.9 KB | Individual plant/tree mesh (flower trio red), meshopt GLB. Material references `../textures/cubeworld_jungle.png` and keeps KHR_texture_transform UV scale/offset from the original FBX. |
| `3d/jungle-plant-set-2-cube-world/models/flower_trio_white_LOD_group.glb` | 24.2 KB | Individual plant/tree mesh (flower trio white), meshopt GLB. Material references `../textures/cubeworld_jungle.png` and keeps KHR_texture_transform UV scale/offset from the original FBX. |
| `3d/jungle-plant-set-2-cube-world/models/flower_trio_yellow_LOD_group.glb` | 10.2 KB | Individual plant/tree mesh (flower trio yellow), meshopt GLB. Material references `../textures/cubeworld_jungle.png` and keeps KHR_texture_transform UV scale/offset from the original FBX. |
| `3d/jungle-plant-set-2-cube-world/models/flower_yellow1_LOD_group.glb` | 11.1 KB | Individual plant/tree mesh (flower yellow1), meshopt GLB. Material references `../textures/cubeworld_jungle.png` and keeps KHR_texture_transform UV scale/offset from the original FBX. |
| `3d/jungle-plant-set-2-cube-world/models/flower_yellow_low_LOD_group.glb` | 11.6 KB | Individual plant/tree mesh (flower yellow low), meshopt GLB. Material references `../textures/cubeworld_jungle.png` and keeps KHR_texture_transform UV scale/offset from the original FBX. |
| `3d/jungle-plant-set-2-cube-world/models/grass_flower_balls_high_LOD_group.glb` | 48.3 KB | Individual plant/tree mesh (grass flower balls high), meshopt GLB. Material references `../textures/cubeworld_jungle.png` and keeps KHR_texture_transform UV scale/offset from the original FBX. |
| `3d/jungle-plant-set-2-cube-world/models/grass_flower_balls_low_LOD_group.glb` | 48.1 KB | Individual plant/tree mesh (grass flower balls low), meshopt GLB. Material references `../textures/cubeworld_jungle.png` and keeps KHR_texture_transform UV scale/offset from the original FBX. |
| `3d/jungle-plant-set-2-cube-world/models/grass_tulip_flower_red_LOD_group.glb` | 48.0 KB | Individual plant/tree mesh (grass tulip flower red), meshopt GLB. Material references `../textures/cubeworld_jungle.png` and keeps KHR_texture_transform UV scale/offset from the original FBX. |
| `3d/jungle-plant-set-2-cube-world/models/grass_tulip_flower_white_LOD_group.glb` | 47.5 KB | Individual plant/tree mesh (grass tulip flower white), meshopt GLB. Material references `../textures/cubeworld_jungle.png` and keeps KHR_texture_transform UV scale/offset from the original FBX. |
| `3d/jungle-plant-set-2-cube-world/models/heliconia_big_LOD_group.glb` | 44.3 KB | Individual plant/tree mesh (heliconia big), meshopt GLB. Material references `../textures/cubeworld_jungle.png` and keeps KHR_texture_transform UV scale/offset from the original FBX. |
| `3d/jungle-plant-set-2-cube-world/models/heliconia_leaves_LOD_group.glb` | 36.1 KB | Individual plant/tree mesh (heliconia leaves), meshopt GLB. Material references `../textures/cubeworld_jungle.png` and keeps KHR_texture_transform UV scale/offset from the original FBX. |
| `3d/jungle-plant-set-2-cube-world/models/heliconia_small_LOD_group.glb` | 45.9 KB | Individual plant/tree mesh (heliconia small), meshopt GLB. Material references `../textures/cubeworld_jungle.png` and keeps KHR_texture_transform UV scale/offset from the original FBX. |
| `3d/jungle-plant-set-2-cube-world/models/lotus_flower_pink_LOD_group.glb` | 25.6 KB | Individual plant/tree mesh (lotus flower pink), meshopt GLB. Material references `../textures/cubeworld_jungle.png` and keeps KHR_texture_transform UV scale/offset from the original FBX. |
| `3d/jungle-plant-set-2-cube-world/models/lotus_flower_white_LOD_group.glb` | 25.1 KB | Individual plant/tree mesh (lotus flower white), meshopt GLB. Material references `../textures/cubeworld_jungle.png` and keeps KHR_texture_transform UV scale/offset from the original FBX. |
| `3d/jungle-plant-set-2-cube-world/models/lotus_leaf_big_LOD_group.glb` | 10.8 KB | Individual plant/tree mesh (lotus leaf big), meshopt GLB. Material references `../textures/cubeworld_jungle.png` and keeps KHR_texture_transform UV scale/offset from the original FBX. |
| `3d/jungle-plant-set-2-cube-world/models/lotus_leaf_small_LOD_group.glb` | 10.8 KB | Individual plant/tree mesh (lotus leaf small), meshopt GLB. Material references `../textures/cubeworld_jungle.png` and keeps KHR_texture_transform UV scale/offset from the original FBX. |
| `3d/jungle-plant-set-2-cube-world/models/oval_leave_plant_flower_LOD_group.glb` | 60.7 KB | Individual plant/tree mesh (oval leave plant flower), meshopt GLB. Material references `../textures/cubeworld_jungle.png` and keeps KHR_texture_transform UV scale/offset from the original FBX. |
| `3d/jungle-plant-set-2-cube-world/models/oval_leave_plant_plain_LOD_group.glb` | 35.0 KB | Individual plant/tree mesh (oval leave plant plain), meshopt GLB. Material references `../textures/cubeworld_jungle.png` and keeps KHR_texture_transform UV scale/offset from the original FBX. |
| `3d/jungle-plant-set-2-cube-world/models/philodendron_green_large_LOD_group.glb` | 44.6 KB | Individual plant/tree mesh (philodendron green large), meshopt GLB. Material references `../textures/cubeworld_jungle.png` and keeps KHR_texture_transform UV scale/offset from the original FBX. |
| `3d/jungle-plant-set-2-cube-world/models/philodendron_green_small_LOD_group.glb` | 35.1 KB | Individual plant/tree mesh (philodendron green small), meshopt GLB. Material references `../textures/cubeworld_jungle.png` and keeps KHR_texture_transform UV scale/offset from the original FBX. |
| `3d/jungle-plant-set-2-cube-world/models/philodendron_orange_large_LOD_group.glb` | 44.5 KB | Individual plant/tree mesh (philodendron orange large), meshopt GLB. Material references `../textures/cubeworld_jungle.png` and keeps KHR_texture_transform UV scale/offset from the original FBX. |
| `3d/jungle-plant-set-2-cube-world/models/philodendron_orange_small_LOD_group.glb` | 35.3 KB | Individual plant/tree mesh (philodendron orange small), meshopt GLB. Material references `../textures/cubeworld_jungle.png` and keeps KHR_texture_transform UV scale/offset from the original FBX. |
| `3d/jungle-plant-set-2-cube-world/models/tall_grass_green_LOD_group.glb` | 29.9 KB | Individual plant/tree mesh (tall grass green), meshopt GLB. Material references `../textures/cubeworld_jungle.png` and keeps KHR_texture_transform UV scale/offset from the original FBX. |
| `3d/jungle-plant-set-2-cube-world/textures/cubeworld_jungle.png` | 200.1 KB | Shared cube-world jungle atlas, 1024px PNG. Identical atlas also ships with Jungle Plant Set 1. Individual plant GLBs reference this via ../textures/cubeworld_jungle.png and keep their KHR_texture_transform UV scale/offset. |
### Layered Rock Formation 2

Source Envato item: **Layered Rock Formation 2** (`layered-rock-formation-2`)

Licence: Envato Elements, Lifetime Commercial License, project 'Lankesh Trials of Lanka game'

| File | Size | What it is |
|---|---:|---|
| `3d/layered-rock-formation-2/Rock_03.glb` | 18.4 KB | Layered rock mesh (Rock_03), meshopt GLB. Assign the PBR maps in this folder (MeshStandardMaterial). |
| `3d/layered-rock-formation-2/Rock_03_AO.jpg` | 64.4 KB | Ambient occlusion, 1024px JPG. |
| `3d/layered-rock-formation-2/Rock_03_BaseColor.jpg` | 717.4 KB | Albedo / base color, 2048px JPG. |
| `3d/layered-rock-formation-2/Rock_03_Metallic.jpg` | 4.2 KB | Metallic (near-zero for stone), 1024px JPG. |
| `3d/layered-rock-formation-2/Rock_03_Normal.jpg` | 1.68 MB | Normal map, 2048px JPG 4:4:4 (quality 90). |
| `3d/layered-rock-formation-2/Rock_03_Roughness.jpg` | 168.9 KB | Roughness, 1024px JPG. |
### Layered Rock Formation

Source Envato item: **Layered Rock Formation** (`layered-rock-formation`)

Licence: Envato Elements, Lifetime Commercial License, project 'Lankesh Trials of Lanka game'

| File | Size | What it is |
|---|---:|---|
| `3d/layered-rock-formation/Rock_04.glb` | 13.5 KB | Layered rock mesh (Rock_04), meshopt GLB. Assign the PBR maps in this folder (MeshStandardMaterial). |
| `3d/layered-rock-formation/Rock_04_AO.jpg` | 63.2 KB | Ambient occlusion, 1024px JPG. |
| `3d/layered-rock-formation/Rock_04_BaseColor.jpg` | 658.2 KB | Albedo / base color, 2048px JPG. |
| `3d/layered-rock-formation/Rock_04_Metallic.jpg` | 4.2 KB | Metallic (near-zero for stone), 1024px JPG. |
| `3d/layered-rock-formation/Rock_04_Normal.jpg` | 1.60 MB | Normal map, 2048px JPG 4:4:4 (quality 90). |
| `3d/layered-rock-formation/Rock_04_Roughness.jpg` | 173.5 KB | Roughness, 1024px JPG. |
### Stylized Palm Tree Tropical Foliage

Source Envato item: **Stylized Palm Tree Tropical Foliage** (`stylized-palm-tree-tropical-foliage`)

Licence: Envato Elements, Lifetime Commercial License, project 'Lankesh Trials of Lanka game'

| File | Size | What it is |
|---|---:|---|
| `3d/stylized-palm-tree-tropical-foliage/cartoon_palm_tree_2_bark.jpg` | 52.4 KB | Trunk bark albedo, max dimension 1024px JPG (original was 398×2048). |
| `3d/stylized-palm-tree-tropical-foliage/cartoon_palm_tree_2_bark_NORM.jpg` | 168.5 KB | Trunk bark normal map, max dimension 1024px JPG. |
| `3d/stylized-palm-tree-tropical-foliage/cartoon_palm_tree_texture.png` | 838.2 KB | Leaf/frond albedo with alpha, 1024px PNG. |
| `3d/stylized-palm-tree-tropical-foliage/cartoon_palm_tree_texture_NORM.jpg` | 577.0 KB | Leaf/frond normal map, 1024px JPG 4:4:4. |
| `3d/stylized-palm-tree-tropical-foliage/cartoon_palm_tree_texture_mask.jpg` | 39.1 KB | Leaf mask, 1024px JPG. |
| `3d/stylized-palm-tree-tropical-foliage/cartoon_palm_tree_v2.glb` | 8.6 KB | Stylized tropical palm tree mesh, meshopt GLB. Assign the leaf (with alpha) and bark maps in this folder. |
### Viking 02

Source Envato item: **Viking 02** (`viking-02`)

Licence: Envato Elements, Lifetime Commercial License, project 'Lankesh Trials of Lanka game'

| File | Size | What it is |
|---|---:|---|
| `3d/viking-02/Viking_02.glb` | 29.4 KB | Warrior / viking character mesh, meshopt GLB. The material already points at Viking_DefaultMaterial_Diffuse.jpg (placeholder 1×1 PNG replaced with this URI). KHR_texture_transform was kept from the FBX conversion — disable it if UVs look over-tiled. |
| `3d/viking-02/Viking_DefaultMaterial_Diffuse.jpg` | 96.2 KB | Character diffuse / albedo, 1024px JPG (from 4096 TGA). |
### Footsteps Grass

Source Envato item: **Footsteps Grass** (`footsteps-grass`)

Licence: Envato Elements, Lifetime Commercial License, project 'Lankesh Trials of Lanka game'

| File | Size | What it is |
|---|---:|---|
| `sfx/footsteps-grass/footsteps_grass_01.mp3` | 9.5 KB | Grass footstep one-shot (footsteps_grass_01), mono 96 kbps MP3. |
| `sfx/footsteps-grass/footsteps_grass_04.mp3` | 9.5 KB | Grass footstep one-shot (footsteps_grass_04), mono 96 kbps MP3. |
| `sfx/footsteps-grass/footsteps_grass_07.mp3` | 9.5 KB | Grass footstep one-shot (footsteps_grass_07), mono 96 kbps MP3. |
| `sfx/footsteps-grass/footsteps_grass_10.mp3` | 9.5 KB | Grass footstep one-shot (footsteps_grass_10), mono 96 kbps MP3. |
### Footsteps on Stone Walking

Source Envato item: **Footsteps on Stone Walking** (`footsteps-on-stone-walking`)

Licence: Envato Elements, Lifetime Commercial License, project 'Lankesh Trials of Lanka game'

| File | Size | What it is |
|---|---:|---|
| `sfx/footsteps-on-stone-walking/footsteps_stone_01.mp3` | 5.6 KB | Stone footstep one-shot (footsteps_stone_01), mono 96 kbps MP3. |
| `sfx/footsteps-on-stone-walking/footsteps_stone_05.mp3` | 5.6 KB | Stone footstep one-shot (footsteps_stone_05), mono 96 kbps MP3. |
| `sfx/footsteps-on-stone-walking/footsteps_stone_09.mp3` | 5.6 KB | Stone footstep one-shot (footsteps_stone_09), mono 96 kbps MP3. |
| `sfx/footsteps-on-stone-walking/footsteps_stone_13.mp3` | 5.9 KB | Stone footstep one-shot (footsteps_stone_13), mono 96 kbps MP3. |
### Footsteps Sand

Source Envato item: **Footsteps Sand** (`footsteps-sand`)

Licence: Envato Elements, Lifetime Commercial License, project 'Lankesh Trials of Lanka game'

| File | Size | What it is |
|---|---:|---|
| `sfx/footsteps-sand/footsteps_sand_01.mp3` | 8.0 KB | Sand footstep one-shot (footsteps_sand_01), mono 96 kbps MP3. |
| `sfx/footsteps-sand/footsteps_sand_04.mp3` | 8.0 KB | Sand footstep one-shot (footsteps_sand_04), mono 96 kbps MP3. |
| `sfx/footsteps-sand/footsteps_sand_07.mp3` | 8.0 KB | Sand footstep one-shot (footsteps_sand_07), mono 96 kbps MP3. |
| `sfx/footsteps-sand/footsteps_sand_10.mp3` | 8.0 KB | Sand footstep one-shot (footsteps_sand_10), mono 96 kbps MP3. |
### Large Crowd Murmur

Source Envato item: **Large Crowd Murmur** (`large-crowd-murmur`)

Licence: Envato Elements, Lifetime Commercial License, project 'Lankesh Trials of Lanka game'

| File | Size | What it is |
|---|---:|---|
| `sfx/large-crowd-murmur/crowd_murmur.mp3` | 90.1 KB | Village / crowd murmur bed (short; loop or layer) with short fades (stereo 128 kbps). |
### Level Up

Source Envato item: **Level Up** (`level-up`)

Licence: Envato Elements, Lifetime Commercial License, project 'Lankesh Trials of Lanka game'

| File | Size | What it is |
|---|---:|---|
| `sfx/level-up/level_up.mp3` | 35.9 KB | Level-up / success sting. 3.03s. |
### Lively Jungle Ambience with Birds and Insects

Source Envato item: **Lively Jungle Ambience with Birds and Insects** (`lively-jungle-ambience-with-birds-and-insects`)

Licence: Envato Elements, Lifetime Commercial License, project 'Lankesh Trials of Lanka game'

| File | Size | What it is |
|---|---:|---|
| `sfx/lively-jungle-ambience-with-birds-and-insects/jungle_morning_ambience_loop.mp3` | 663.7 KB | Jungle morning ambience with birds, insects and wind; loop-friendly with short fades (stereo 128 kbps). Original 42.4s, kept in full. |
### Magic Blast Explosion

Source Envato item: **Magic Blast Explosion** (`magic-blast-explosion`)

Licence: Envato Elements, Lifetime Commercial License, project 'Lankesh Trials of Lanka game'

| File | Size | What it is |
|---|---:|---|
| `sfx/magic-blast-explosion/magic_blast_explosion.mp3` | 32.8 KB | Magic blast / explosion. 2.77s. |
### Monster Roar

Source Envato item: **Monster Roar** (`monster-roar`)

Licence: Envato Elements, Lifetime Commercial License, project 'Lankesh Trials of Lanka game'

| File | Size | What it is |
|---|---:|---|
| `sfx/monster-roar/monster_roar.mp3` | 31.9 KB | Monster roar. 2.69s. |
### Ocean Waves

Source Envato item: **Ocean Waves** (`ocean-waves`)

Licence: Envato Elements, Lifetime Commercial License, project 'Lankesh Trials of Lanka game'

| File | Size | What it is |
|---|---:|---|
| `sfx/ocean-waves/ocean_waves_loop.mp3` | 938.4 KB | Ocean waves loop; trimmed to 60s from 68s with 150ms fades for seamless-ish looping (stereo 128 kbps). |
### Spaceship Engine Hum

Source Envato item: **Spaceship Engine Hum** (`spaceship-engine-hum`)

Licence: Envato Elements, Lifetime Commercial License, project 'Lankesh Trials of Lanka game'

| File | Size | What it is |
|---|---:|---|
| `sfx/spaceship-engine-hum/engine_hum_loop.mp3` | 938.7 KB | Engine / vehicle hum loop (usable for the Dandu Monara); trimmed to 60s from 71s with 150ms fades for seamless-ish looping (stereo 128 kbps). |
### Sword Clash

Source Envato item: **Sword Clash** (`sword-clash`)

Licence: Envato Elements, Lifetime Commercial License, project 'Lankesh Trials of Lanka game'

| File | Size | What it is |
|---|---:|---|
| `sfx/sword-clash/sword_clash_01.mp3` | 21.8 KB | Sword clash one-shot (sword_clash_01), mono 96 kbps MP3. |
| `sfx/sword-clash/sword_clash_04.mp3` | 23.3 KB | Sword clash one-shot (sword_clash_04), mono 96 kbps MP3. |
| `sfx/sword-clash/sword_clash_07.mp3` | 23.0 KB | Sword clash one-shot (sword_clash_07), mono 96 kbps MP3. |
| `sfx/sword-clash/sword_clash_10.mp3` | 24.2 KB | Sword clash one-shot (sword_clash_10), mono 96 kbps MP3. |
### Sword Whoosh

Source Envato item: **Sword Whoosh** (`sword-whoosh`)

Licence: Envato Elements, Lifetime Commercial License, project 'Lankesh Trials of Lanka game'

| File | Size | What it is |
|---|---:|---|
| `sfx/sword-whoosh/sword_whoosh.mp3` | 33.7 KB | Sword whoosh. 2.85s. |
### UI Click

Source Envato item: **UI Click** (`ui-click`)

Licence: Envato Elements, Lifetime Commercial License, project 'Lankesh Trials of Lanka game'

| File | Size | What it is |
|---|---:|---|
| `sfx/ui-click/ui_click_01.mp3` | 7.4 KB | UI click one-shot (ui_click_01), mono 96 kbps MP3. |
| `sfx/ui-click/ui_click_02.mp3` | 6.8 KB | UI click one-shot (ui_click_02), mono 96 kbps MP3. |
| `sfx/ui-click/ui_click_03.mp3` | 6.2 KB | UI click one-shot (ui_click_03), mono 96 kbps MP3. |
| `sfx/ui-click/ui_click_04.mp3` | 6.2 KB | UI click one-shot (ui_click_04), mono 96 kbps MP3. |
### Wind Howl 01

Source Envato item: **Wind Howl 01** (`wind-howl-01`)

Licence: Envato Elements, Lifetime Commercial License, project 'Lankesh Trials of Lanka game'

| File | Size | What it is |
|---|---:|---|
| `sfx/wind-howl-01/wind_howl_01.mp3` | 165.1 KB | Wind howl bed (short; loop or trigger) with short fades (stereo 128 kbps). |

## Dropped from the originals (not in this pack)

| Source item | What was dropped | Reason | Original size |
|---|---|---|---:|
| 3D Borobudur Stupa Model | 15 a.blend, 15 a.obj, original 3000px PNG, FBX after GLB conversion | Blend/OBJ not needed; texture replaced by 1024px PNG; mesh shipped as meshopt GLB | — |
| Ethnic Round Hut with Thatched Roof | [OBJ] cottage obj (obj+mtl); original 4048px textures; FBX after GLB conversion | FBX/OBJ replaced by meshopt GLB; textures resized to 1024px and renamed to cottage_unwrap.jpg / cottage_opacity.jpg | — |
| Jungle Plant Set 1 - Cube World | models/jungle_plants_1.fbx (combined showcase) | Keep individual plant meshes, not the 22 MB combined showcase | 21.4 MB |
| Jungle Plant Set 1 - Cube World | models/jungle_plants_1_sketchfab.fbx | Sketchfab copy of the combined set | 7.8 MB |
| Jungle Plant Set 1 - Cube World | models/jungle_plants_1.blend | Blend source not needed for three.js | 59.9 MB |
| Jungle Plant Set 1 - Cube World | models/jungle_plants_1.usdz, jungle_plants_1_sample.usdz | USDZ not needed for three.js | 47.2 MB |
| Jungle Plant Set 1 - Cube World | models/jungle_plants_1_set.spline | Spline authoring file, not a runtime mesh | 190.9 MB |
| Jungle Plant Set 1 - Cube World | models/sample_big_tree_1.fbx, sample_big_tree_2.fbx | Large assembled showcase trees; individual trunk/foliage/palm FBXs were kept and converted instead | 12.6 MB |
| Jungle Plant Set 1 - Cube World | cover.png, models/.DS_Store | Preview / junk | 3.5 MB |
| Jungle Plant Set 2 - Cube World | models/jungle_plants_2.fbx, .blend, .usdz, jungle_plants_2_set.spline, cover.png, .DS_Store | Combined showcase / authoring / preview; individual plant meshes kept | 29.6 MB |
| Layered Rock Formation | Extras/Rock_04_Diffuse.png | Duplicate of BaseColor | 4.2 MB |
| Layered Rock Formation | Extras/Rock_04_Glossiness.png | Duplicate/inverse of Roughness (spec/gloss workflow) | 1.8 MB |
| Layered Rock Formation | Extras/Rock_04_Reflection.png, Rock_04_ior.png | Spec/gloss extras, not used in three.js metallic-roughness | 25 KB |
| Layered Rock Formation | [OBJ] Rock_04 (obj+mtl); FBX after GLB conversion | Mesh shipped as meshopt GLB | — |
| Layered Rock Formation 2 | Extras/Rock_03_Diffuse.png | Duplicate of BaseColor | 4.5 MB |
| Layered Rock Formation 2 | Extras/Rock_03_Glossiness.png | Duplicate/inverse of Roughness (spec/gloss workflow) | 1.9 MB |
| Layered Rock Formation 2 | Extras/Rock_03_Reflection.png, Rock_03_ior.png | Spec/gloss extras, not used in three.js metallic-roughness | 25 KB |
| Layered Rock Formation 2 | [OBJ] Rock_03 (obj+mtl); FBX after GLB conversion | Mesh shipped as meshopt GLB | — |
| Stylized Palm Tree Tropical Foliage | [BLEND] cartoon_palm_tree_v2.blend | Blend source not needed for three.js | 30.0 MB |
| Stylized Palm Tree Tropical Foliage | [OBJ] cartoon_palm_tree_v2 (obj+mtl) and original 2048 TGA textures; FBX after GLB conversion | Mesh shipped as meshopt GLB; textures converted to 1024px JPG/PNG | — |
| Viking 02 | Original 4096 TGA diffuse; FBX after GLB conversion | Texture resized to 1024px JPG; mesh shipped as meshopt GLB | 48.0 MB |
| Footsteps Grass | Footsteps Grass 2, 3, 5, 6, 8, 9, 11, 12 (wav/mp3) | Kept 4 of 12 one-shot variations (1, 4, 7, 10) | — |
| Footsteps Grass | Footsteps Grass Loop 1–4.wav | Kept one-shot variations instead of pre-baked loops | — |
| Footsteps on Stone Walking | Footsteps_Stone_Walk_02–04, 06–08, 10–12, 14–15.wav | Kept 4 of 15 one-shot variations (01, 05, 09, 13) | — |
| Footsteps on Stone Walking | Footsteps_Stone_Walk_Full_Loop2.wav | Kept one-shot variations instead of pre-baked loop | — |
| Footsteps Sand | Footstep Sand 2, 3, 5, 6, 8, 9, 11, 12 (wav/mp3) | Kept 4 of 12 one-shot variations (1, 4, 7, 10) | — |
| Footsteps Sand | Footsteps Sand Loop 1–5.wav | Kept one-shot variations instead of pre-baked loops | — |
| Sword Clash | Sword Clash 2, 3, 5, 6, 8, 9 (wav/mp3) | Kept 4 of 10 one-shot variations (1, 4, 7, 10) | — |
| Ocean Waves | Tail of Ocean Waves.wav after 60s (original 68.0s) and the source WAV/320k MP3 | Trimmed long loop to 60s; re-encoded 128 kbps stereo MP3 | — |
| Spaceship Engine Hum | Tail of Spaceship Engine Hum.wav after 60s (original 71.2s) and the source WAV/320k MP3 | Trimmed long loop to 60s; re-encoded 128 kbps stereo MP3 | — |
| All SFX items | Source WAV (and any pre-existing higher-bitrate MP3) files | Replaced by the compact MP3s in this pack | — |

## Loading notes for three.js

- Every `.glb` requires `GLTFLoader.setMeshoptDecoder(MeshoptDecoder)`.
- Plant GLBs already reference `../textures/cubeworld_jungle.png` and include `KHR_texture_transform` so the shared atlas is applied with the original UV scale/offset. Keep that relative path, or update the URI if you relocate the atlas.
- The viking GLB references `Viking_DefaultMaterial_Diffuse.jpg` in the same folder. It also carries a `KHR_texture_transform`; if the character looks over-tiled, remove that extension.
- Stupa, hut, rocks and palm GLBs do not auto-bind textures (the source FBXs had no usable ASCII texture paths, or used typo filenames). Assign maps yourself on `MeshStandardMaterial`. The stupa and palm leaf textures have alpha — set `transparent` / `alphaTest` as needed.
- One-shot footsteps/clashes should be played at random from the 4 variations. Beds (`*_loop.mp3`, `wind_howl_01.mp3`, `crowd_murmur.mp3`) are loop-friendly with short end fades.

## Reassembly of the delivered archive

If you received split base64 parts instead of the `.tgz`:

```bash
cat envato_pack_part*_base64.txt | base64 -d > envato_pack.tgz
sha256sum envato_pack.tgz   # must match the sha256 recorded with the parts
tar -xzf envato_pack.tgz
```

