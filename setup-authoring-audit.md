# VYVU Lite v0.71 — setup authoring candidate (not released)

## Clean animation library
- New v3 local-storage namespace; v2 and legacy libraries remain intact for export/rollback and are not played in the lab.
- First setup candidates use the same editable DesignerCore keyframe format and designer playback/IK path, rather than enabling the old workout setup animations.
- Configuration transitions wait for authored playback; back reverses from the actual playhead, and the new-exercise action unwinds the selection history.

## First batch
Seated chest press, machine shoulder press, machine row, leg press, each with selectorized and plate-loaded equipment (8 distinct catalogue grip paths). Machine selection authors a clearance-aware approach, seat entry, seated stance; contact is added after reaching the handles. Leg press adds two individual foot-placement keys after establishing hand support. Load/form selections that do not change the pose do not move the torso. No repetition animations were created.

## Catalogue coverage
The current resolver enumerates 1,249 distinct exercise/station/equipment/grip paths; strict/partial form and slider loads are not counted as additional setup paths.
- 8 candidate authored.
- 648 mapped but awaiting authored setup.
- 589 missing specialist geometry/contact targets.
- 4 invalid existing mappings: flat and close-grip bench press resolve to a seated chest-press model in two machine types each; excluded from authoring until corrected.
See setup-animation-coverage.csv and setup-coverage.test.js.

## QA completed
- 48 apparatus/body combinations (8 variants × six body profiles), 23,974 sampled frames at 24 samples/s, including forward and reverse. Joint-center penetration checks against oriented boxes and cylinders during the revealed mount/exit phase, nominal 40 kg test geometry. Zero remaining detected penetrations at sampled joints, no floor failures, maximum requested grip error 0.000048 model units, maximum sampled upper/forearm rotation 0.192 rad per frame, maximum sampled hand-palm direction change 0.496 rad.
- Three route revisions following actual apparatus geometry probes; fixed chest press support-post and leg press footplate conflicts. Added shoulder-width/hand-spread and equipment envelope clearance.
- Offline three-quarter mesh projection contact sheet (actual skinned body vertices and apparatus triangles; excludes separate hair/face/hand meshes). Examined 20 frames for four variants.
- Mock UI checks: clean namespace, authored playback, deferred navigation, grip anchor, reversing, preserved v2 storage, persistence.
- Existing designer UI/axis regressions retained.

## Reference form requirements
- ACE seated chest press: supported back, feet planted, handles near chest level: https://www.acefitness.org/resources/everyone/exercise-library/188/seated-chest-press/
- ACE seated row: upright supported position and reach without rounding the shoulders: https://www.acefitness.org/resources/everyone/exercise-library/168/seated-row/
- ACE seated leg press: back supported, feet flat against footplate, stabilize with handles: https://www.acefitness.org/resources/everyone/exercise-library/154/seated-leg-press/

## Release blockers
This is a candidate, not visual or instructional certification. Local Chromium executable was missing, so live WebGL timeline and mobile playback could not be visually observed against real footage. Joint-center probes are not a full skin/mesh collision test; nominal load does not validate all plate-stack extremes, and changing a body profile after an authored clip has been cached needs dedicated retargeting verification. Complete these before merging. Next authoring batches: cable attachments and regrips, free weight pickups/reracks, hang/jump/dismount sequences, then floor/cardio and specialist apparatus. Each must receive its own contact/clearance, continuity and visual review.
