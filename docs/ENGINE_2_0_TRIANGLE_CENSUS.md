# Classic 181.0 — real indexed triangle attribution, 28 Dec 2026

Production remained unchanged. Original public Classic 181.0 WebGL/Babylon, Ultra, mobile 832×384 DPR 2.8125, 10 rigs. Controlled original simulation with frozen render checkpoints and unchanged gameplay. No physical-device FPS measurement. Instrumentation counts indexed triangle draws and instancing directly, with mesh context in main render and auxiliary rendering. Scene activeIndices/3 and actual draws agree within 10–12 triangles (small non-scene draws).

## Why the count can spike with little change in draw-call count
First pass (20 MOBA views, 80 frames, match seconds 219–459) found 172115–556823 active triangles, no errors. At t390 highest: bamboo 105264 triangles/43 instances in one draw; pine 47520/20; flower 30600/25; cedar 17520/15; mesh 30000. Auxiliary passes 213418 indexed triangles at that frame, 24 calls. A batch's draw-call count barely changes as visible instance count multiplies triangles.

Second pass (48 frames, t390 and459, two MOBA views and four actual perspective yaws at each stage, no errors) identified the large load when using the third-person camera:
- t390 MOBA player 301751 triangles, third person max1612168 (5.34×). Fourth yaw 1484273. Actual indexed GL draw count for max1612180.
- t459 MOBA player433897, center209494; third person 1096823–1193854 triangles, directly reproduces magnitude of physical report 1126400 (not exact conditions).
- t390 third yaw0: auxiliary mesh draws plus main repeats: maple 120170 each, bamboo117650 each, pine103722 each, node0 138899 each. Main bloom or UI not the source. Top25 auxiliary entries alone 583785 triangles. t459 third yaw0: Sakura 97412 each, bamboo86880 each, flower85680 main, node078899 each; top25 auxiliary alone434549.
- Auxiliary rendering source attributed through Babylon mesh _processRendering/_draw wrappers; repeated auxiliary draws consistent with shadow-map geometry. Verify actual target identity using shadow-map render observables before choosing a fix; don't claim exact shadow totals or hardware speedup yet.
- Cause is camera-dependent visible instancing and repeated auxiliary geometry, not simply hero count or shader preflight failure. The user's report lacked camera mode and release identifier; cannot assert exact cause of every physical stall. Need compare same camera, scene, quality, shadow and physical device.

Next: third-person per-instance conservative frustum/visibility (maintain offscreen casters whose shadows cross view) and separately shadow-caster proxy/LOD for distant foliage, preserve silhouettes and nearby shadows; use actual geometric counter, equal-camera image checks, 4 yaw directions, no blanket visual downgrade. Existing earlier conservative camera visibility pilot had no performance gain on its single view; change method based on these newly identified batches. No engine release until tested and approved.
