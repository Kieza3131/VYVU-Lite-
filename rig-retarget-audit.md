# VYVU Lite v0.63 — setup rig retargeting
Rollback: v0.62, bc7c4d787f2ff84db0635fb307680ffb5f9d6c94.

## Findings and fixes
* The free-weight render path previously ran the legacy setup clip, a separate anchor IK pass, then shared motion IK. Equipment and hand meshes separately generated axes. The new adapter treats clips as staging intent and solves arms once at the final contact pass, with independent dumbbells carried by the solved hand.
* The previous elbow pole was projected in world space, causing unstable solutions under body turns and near straight arm extension. Transport the bend plane in torso coordinates; evaluate the full elbow circle, favour anatomical clearance/expected exercise plane, then bound shoulder and forearm rotations. The same-side elbow constraint applies except for intentional commando centreline grips.
* Wrist orientation is now a persistent, bounded hand basis with a physical shaft frame and grip-specific palm direction; the hand renderer consumes it directly. Rig continuity is preserved across body morphs. Corrected machine shoulder/chest press spacing and leg press handle placement/plane.
* Old clips and procedural station plans still provide approach/choreography; direct drag/release and ragdoll physics retain their existing solver. This is not a biomechanical certification or new repetition library.

## Verification
* 1,249 catalogue rows accounted for; 660 connected, 589 pending. Static connected checks: zero errors.
* Broad pre-final dynamic pass: 579 station paths × six profiles = 3,474 runs, 260,250 samples; no ready grip errors >0.02 model units or shoulder step >45 degrees. Flagged transient wrist, palm and elbow issues informed final corrections.
* Final targeted station rerun: 164 paths × six profiles = 984 runs, 74,160 samples; zero ready grip gaps >0.02, zero shoulder >45°, forearm >60°, or palm >90° per 50 ms sample. Only commando was permitted to approach/cross the midline marginally. Transient wrist alignment flags remain, particularly narrow/awkward geometry; more validation needed.
* Actual free-weight runtime adapter: broad intermediate 456 runs, 72,984 samples; final 48 dumbbell cases (8,898 samples) plus 16 heavier 165 kg cases (2,966 samples); no opposite-side dumbbells, no 180° arm or palm flips, final grip error below 0.02.
* Existing motion, mount/hinge, wearable and mesh tests passed. CPU body/rig contact sheets visually inspected for balanced/full profiles, 4 machine and 6 dumbbell setups. JavaScript syntax checked.
* Actual iPhone/Safari rendering, extreme grip/load combinations, animation aesthetics and realistic force-based biomechanics are not certified by numerical or CPU preview tests.
