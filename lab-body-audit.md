# VYVU Lite 0.61 — body solver regression
## Root causes addressed
- The live morph mesh used the baseline torso collision lookup with only a uniform scale correction. The lookup now rasterises the current torso triangles, and shape-specific cached paths are invalidated.
- IK now derives its hinge from the actual rest-bone plane and respects the two rigid link lengths and bend limits. The frame-to-frame stabilizer transports the previous elbow plane around the shoulder-to-grip axis, rather than estimating shoulder twist from a whole-joint rotation.
- Removed duplicate station/display stabilization and prevented residual lean from activating the interactive collision solver in normal playback. Soft-tissue contact uses bilateral torso distance and bounded progression.
- Side plank now supports the lower forearm, upper hand on hip and stacked feet.
- Belt uses real waist mounts and a continuous through-bore chain route. Grip markings use the lab palette on supported apparatus.

## Numerical regression
660 mapped grip paths, 589 pending specialist setup paths, 1,249 total. The catalogue enumeration was run against the balanced, lean, high-fat, fuller female and high-muscle profiles. One high-muscle side-plank reach failure was found and corrected. A dedicated side-plank support test checks actual elbow/hand contacts across six bodies. No claim of visual or instructional form certification is made.

- 30 arm trajectories / 9,414 arm-frame samples including deliberately reversing the elbow pole, 6 idle gesture samples, maximum sampled shoulder rotation 0.1015 rad per frame; locked grip drift below 0.001 model units.
- 212 station scenarios / 10,388 samples, 28 mount tests and 160 lever/rail samples.
- 66 gallery meshes passed finite/index/winding checks.
- Mock DOM/WebGL drawing and 80 kg pull-up belt regrip reached ready state. An offline mesh projection was inspected. Real browser WebGL and iPhone validation remain outstanding; the local browser executable was unavailable.

## Acceptance gate
Numerical coverage alone does not establish correct exercise form. Each demonstrated configuration must be reviewed for setup, anatomical movement, support/contact, equipment placement, grip, collision and repetition over relevant body types before being marked instructional-ready. No new repetition animations are enabled by this update.
