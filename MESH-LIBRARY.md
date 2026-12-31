# VYVU Lite 0.55 — Mesh Library

## Asset review scope
53 inspectable models: 16 reused runtime meshes, 35 new original procedural meshes, and 2 CreativeTrio CC0 meshes. This is the initial batch of the master mesh list; model review, exercise integration, joint articulation, collision proxies and scale calibration remain separate tasks.

## Third-party provenance
| Model | Creator | License | Original source | Modifications |
|---|---|---|---|---|
| Hex dumbbell | CreativeTrio | CC0 1.0 | https://poly.pizza/m/PW9q10xh5g | Original triangle geometry, UV-colour sampling, sage/rubber palette, flat normals, scale normalization. |
| Compact treadmill | CreativeTrio | CC0 1.0 | https://poly.pizza/m/9hYy4Zmk67 | Original triangle geometry, UV-colour sampling, sage/rubber palette, flat normals, scale normalization. |

License: https://creativecommons.org/publicdomain/zero/1.0/
Imported geometry is bundled locally, with no runtime external requests or original textures. Existing VYVU EZ-bar provenance remains unchanged.

## Controls
Cube tool in the regular toolbar; horizontal swipe navigates cyclically, vertical drag tilts, slow turntable rotation shows all sides; keyboard arrows and mouse wheel available on desktop. Mesh IDs, names, categories and build functions are held in VYVU_MESH_REGISTRY. The independent inspection renderer never modifies exercise geometry, body composition or the workout rig.

## Validation
All 53 model factories executed; finite positions and normals, matching vertex attributes, nonempty triangles and in-range indices verified. JavaScript syntax checked; mocked WebGL/DOM test passed open, render-buffer upload, both swipe directions and close. Device-level visual testing and exercise rig integration remain outstanding.

Rollback: rollback-v0.54-mesh-library.

## 0.56 geometry audit
All 53 model factories audited. The gallery camera now puts positive view-space Z nearer the camera; explicit width axes prevent 90-degree twists on sagittal pads. Rounded box bevels, continuous filleted tube sweeps, revolved plate and roller profiles, and crease-aware sourced normals improve real geometry, not just shading. Covered coplanar triangles are discarded and partially covered triangles clipped; final Float32 triangles are checked for winding, duplicate faces and degeneracy. Legacy station meshes get inspection-only bevels while their workout collision and animation geometry stays unchanged. A five-model bounded cache avoids repeating mesh construction on back-swipes. Automated validation: `node mesh-audit.test.js`. Native iPhone visual verification remains pending.
Rollback: rollback-v0.55-mesh-audit.
