# Classic character overhaul
Base: 0bb81d5. Only Classic paths; no new paid assets or stats.
1. Establish the real 10-hero match baseline (capture a common field composition, samples for each rig, frame distribution); inspect PROGRESS and existing authored clips.
2. Develop bounded analog acceleration, adapted poses/grounding and weapon integration, independent fox simulation/rendering, and opt-in character controls with isolated tests. Keep original weapons where appropriate and the original fox asset, not substitute leaves/cubes. Preserve player fox combat as-is and companion visuals for AI without extra damage.
3. Join and regression-test 5x5, touch/switch/speed/skeleton/colliders, all character poses (inspection), and device-like frame timings. Commit independently and use draft PR or tested stages if scope remains.
4. Before production, check latest main, CI, Render-served assets, visuals, performance impact and compatibility. RTX/mobile hardware results must be separated from software rendering.
