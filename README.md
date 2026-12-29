# VYVU Lite

A self-contained, original stylised avatar prototype designed for mobile WebGL. Open `index.html` directly or serve via GitHub Pages (Settings → Pages → Deploy from a branch → main → / (root)).

- Relative avatar height; independent bone, muscle and fat mass; modeled other lean tissue.
- Regional fat allocation and projection preserve model mass. Body volume is an illustrative density-based estimate, not a measured or validated anatomy model.
- One closed surface mesh, generated only when body parameters change.
- GPU vertex deformation for rotation inertia, exercise jiggle and local grab/press effects. Curl and squat are simplified motion previews rather than validated exercise biomechanics.
- No dependencies or continuous rendering when resting.

Run `node test.cjs` for topology, estimated volume and mocked WebGL interaction regressions. Real-device browser and frame-rate testing remains required.
