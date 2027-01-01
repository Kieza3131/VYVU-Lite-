# VYVU Lite 0.62 — Motion Engine 2.0 foundation (experimental)
This is an incremental rig migration, not a clinically validated full human biomechanical simulator. The v0.61 production branch remains unchanged.

## Implemented
- Shared articulated skeleton hierarchy and solved landmark viewer (append ?rig=1 after deployment).
- Common lab contact solve for station and free-weight staging. Shoulder-girdle translation, continuous elbow-plane optimization, forearm-to-shaft alignment, contact-aware acquisition and explicit requested-vs-locked grip residuals. Existing procedural exercise drivers provide targets.
- Pelvis/lumbar/thoracic transforms and blended trunk skinning. The existing avatar morph and hand surface systems are preserved.
- Fixed-step load-sensitive suspension, one-hand-at-a-time pull/dip regrip, and coupled belt feedback. Chain loop length constraints through plate bore; rope tails fixed-step with persistent segment length.
- Reachable pickup planning instead of moving props to solved hands; fixes floor pickup and rowing footplates, treadmill approach, behind-neck bar approach, commando jump acquisition. Portable prop targets constrained before solving the hands.
- Ready requires residual grip error below 20 model mm. Repetitions still disabled for incomplete Lab demonstrations.

## Regression evidence (development snapshots)
- Catalogue: 1,249 enumerated, 660 mapped setup routes, 589 pending specialist routes. Latest static endpoint/mesh check on the balanced reference: no errors; grip residual below 0.001 model units.
- 306 station/body scenarios over 37,026 frames at 30 Hz, six body profiles. Locked grip error below 0.001 model units; max shoulder frame rotation about 0.26 rad in the latest complete run; max foot target error 0.027 model units.
- Full dynamic station catalogue sweep: 579 station routes x 6 bodies, 260,250 samples at 20 Hz. No pelvis jumps over 0.10 units or grounded ankle target errors over 0.05 units. During development, six final-grip flags on the behind-neck bar were discovered; corrected and verified across six bodies at 60 Hz. 41 flagged configurations rechecked across all six shapes at 60 Hz (54,138 samples): no final grip gaps over 0.02 or shoulder steps over 45 degrees; moderate wrist-axis mismatch and transient acquisition remain on some paths. Pull-up catch refined subsequently and tested on four fat-mass profiles.
- 212 actual-speed station setup tests (49,412 samples); final requested grip limit asserted. Existing arm, wearable, mesh and mount tests passed. Mesa GLES2 compiled and linked the revised body shader. Browser/iPhone visual validation unavailable.
- The engine includes an articulated spine blend and simplified shoulder girdle; joints are not yet a fully torque-controlled anatomical skeleton. Existing hand surface generation still uses grip axes and inferred palm orientation, not a full wrist torque model. Some specialist routes and collision/support dynamics require migration; no claim of all configurations being instructional-ready.
