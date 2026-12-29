# ART-INTEGRATED-GROVE-1810-029 — Integrated Environment Production
29 Dec 2026, 04:44 IL. Lab only, Classic 181.0 base. Direct owner brief at04:31: one coherent reference area, 12 reusable natural compositions, no new laboratory or isolated object polish. Existing 001–028 methods reused. Test area: Sakura landmark grove at (1047.49,2279.83), paired counterpart, actual existing terrain and vegetation.

## What changed as one package
- Twelve executable composition recipes: Sakura carpet, moss stone shoulder, bamboo understory, petal wildflower edge, stone scree meadow, woodland glade, trail fern, maple litter, slope grass, orchard flowers, shaded root pocket and open verge bloom. Their shape (crescent, ribbon, fan, island), size, plant height, density, palette and flower ratio differ. They seek existing legal anchors, not random free scattering.
- Reallocated 162 real existing grass/flower decorations (81 pairs); number in each 415-radius reference region 25→81. All 12 recipes active on each paired side, actual 6–9 plants per composition. Asset count remains 548 grass+30 flower decorations, total world 2235 objects. No new asset, texture, atlas, batch or extra render pass.
- Coherent ground foundation around 22 existing real stone/tree anchor sites. Broad feathered moss, warm earth, leaf/petal litter and taper from anchor to surrounding plants baked in the existing ground atlas. Original road and river layer remains.
- Visual vertical hierarchy on 134 existing meshes: 20 main broad stones, 90 lower companion ledges, 24 canopy accents. Use same stock authored material and geometry, modify only y-scale, same x/z, rendered horizontal radius, original authored position/radius and source count. Unique Sakura landmark unchanged. Inner canyon assets are not the distant mountain background, which stays untouched.
- A prior selected lab; B low planting+ground beds alone too incremental; C first hierarchy left local canyon spires unaddressed, so D corrects complete composition (reference canyon plus common painted anchor base) in the same major package. D preferred for visual review. The new vegetation and lower stone silhouettes are clearly visible in the native third-person camera. Still not declared 8/10 or 9/10; want independent art evaluation of the entire scene.

## Actual QA
5 pure tests red/green, including deterministic recipes, exactly paired species budget, clearance, fail closed, original x/y/radius+height fields unchanged, inner-canyon reference scope only. A/B/C/D six actual native views each: overhead day/night, third-person day/night, reverse day, mirror overhead. 10 native rigs per view. A and D same time, camera/target within 4.55e-13 world units, same lighting. All strategic arrays and 97² bank exact. All 162 moved decor actual rendered radii pass edgeBandClear. All 2235 world records, all nondecor original horizontal placements/radii and unique landmark unchanged. D's ground palette changes intentionally; B and C palette identical. Native source snapshots verified programmatically. No hero/pet/map mechanic edits. Full regression and physical device test not performed for this art-only package, mandatory before production publication.

| view | draw calls A/D | active triangles A→D | textures A/D | CPU render median (software) A→D ms |
|---|---:|---:|---:|---:|
| Day overhead |116 /116|303810→304410|134/134|5.1→5.7|
| Night overhead |147 /147|319508→320108|134/134|5.5→6.1|
| Day third |201 /201|754933→755021|136/136|8.8→8.1|
| Night third |289 /289|800639→800727|136/136|9.1→10.1|
| Reverse third |174 /174|789723→789779|136/136|6.8→6.9|
| Mirror overhead |111 /111|320290→320890|140/140|6.1→7.0|

Same texture count and draw count in all six matched views, local visibility increases +56 to +600 active triangles. Selected D ground+asset preparation 3716ms vs A3144.5ms software wall time; complete boot 64.12s vs62.94s, not a matched throughput benchmark, includes network and browser. No physical GPU timer/FPS claim. Zero page/shader errors across all captures. Whole-frame max RGB difference >12 A/D 10.04–21.29% across views, not quality score. In camera shots the rocky skyline is visibly varied and lower, and understory connects better; the area still has scope for refined terrain composition and natural material integration. Do not spread until reviewed.

## Deliverables
Six native comparison JPGs A/D: day-overhead, night-overhead, day-third, night-third, reverse-day, mirror-overhead. Seven Library files including this report; exact actual engine frames, no generated concept art. D is local opt-in integratedNature=D, same prior selected lab query and runtime otherwise; production 181.0 and pending exact181.1 PR220 untouched.
