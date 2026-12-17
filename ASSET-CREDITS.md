# Asset Credits

## 3D models (downloaded CC0 / CC-BY)

| Model | File | Creator | Source page | Download URL | Licence |
|-------|------|---------|-------------|--------------|---------|
| Clownfish | `assets/models/fish/clownfish.glb` | vinish.dev | https://vinish.dev/free-3d-models/sea-fish | https://vinish-models.pages.dev/sea-fish/clownfish.glb | CC BY 4.0 |
| Yellow Tang | `assets/models/fish/yellow-tang.glb` | vinish.dev | https://vinish.dev/free-3d-models/sea-fish | https://vinish-models.pages.dev/sea-fish/yellow-tang.glb | CC BY 4.0 |
| Cesium Milk Truck (car) | `assets/models/car/car.glb` | Analytical Graphics, Inc. | https://github.com/KhronosGroup/glTF-Sample-Models | https://github.com/KhronosGroup/glTF-Sample-Models/raw/master/2.0/CesiumMilkTruck/glTF-Binary/CesiumMilkTruck.glb | CC BY 4.0 |
| Rigged Figure (robot) | `assets/models/robot/robot.glb` | Cesium | https://github.com/KhronosGroup/glTF-Sample-Models | https://github.com/KhronosGroup/glTF-Sample-Models/raw/master/2.0/RiggedFigure/glTF-Binary/RiggedFigure.glb | CC BY 4.0 |

- Licence text: https://creativecommons.org/licenses/by/4.0/ — free for personal and commercial use; attribution required.
- Required attribution: **"Cesium Milk Truck" by Analytical Graphics, Inc., CC BY 4.0.** **"Rigged Figure" by Cesium, CC BY 4.0.** **"Clownfish" and "Yellow Tang" 3D models by vinish.dev (https://vinish.dev/free-3d-models/sea-fish/), CC BY 4.0.**
- Modifications made: none (only scaled at runtime to scene size).

## Eagle (no GLB downloaded)

No CC0 or CC-BY GLB eagle model was found. The Garuda scene uses a procedural BoxGeometry placeholder. Replace with a real GLB via `GLTFLoader` when a suitable file is available.


## Library

| Library | Version | File(s) | Licence |
|---------|---------|---------|---------|
| Three.js | 0.160.0 | `assets/lib/three/three.module.js`, `assets/lib/three/addons/loaders/GLTFLoader.js`, `assets/lib/three/addons/utils/BufferGeometryUtils.js` | MIT © three.js authors (https://github.com/mrdoob/three.js/blob/dev/LICENSE) |

Downloaded from https://cdn.jsdelivr.net/npm/three@0.160.0/ and stored locally —
no runtime CDN dependency.

## Performance notes

- Compress GLBs (draco / gltf-pipeline) and keep textures ≤1024 px for the 60fps target.
- On phones, reduce particle count (already capped at 700 below 700px) and scale bloom/voxel density down.
