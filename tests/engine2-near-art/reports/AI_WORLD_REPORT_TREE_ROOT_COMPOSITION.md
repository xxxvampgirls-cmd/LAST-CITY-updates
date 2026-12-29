# WORLD BOT — LIVING NATURE root composition v2
Isolated local composition to address 037's tiny pigment-only visual change. Four existing trees and physical rock/strategy anchors remain exact; no new mesh, material, foliage count or global spread.

Source: restored actual F030 layout, original plant recipes/paired marker pool, 037's real root positions. Select only F integrated donors of complexes 0 and 1 within 106 units of respective actual trees. 26 original donor pairs (52 records) are re-seated, with each member assigned a real tree rather than a fake mirror. Every unselected record, all donor species/order, F integrated recipe/garden role/source markers, all existing strategic rock/tree positions and geometry remain unchanged. Added provenance fields treeCompositionSpecies, treeCompositionLayer/Role, treeCompositionSourceX/Y/R, treeCompositionPairId. Original authored radius is a strict upper bound. Full original edgeBandClear +2 for both authored/rendered clearance, no rock exemptions for plant geometry.

- Sakura root toe: 13 plants incl 2 original flowers, compact smaller petal-side tufts and larger layered leafy shoulder.
- Maple: 13 incl 3 flowers, elongated asymmetric warm-leaf shoulder.
- Pine: 13 incl 2 flowers, taller low understory fan and larger outer mats.
- Bamboo: 13 incl 3 flowers, compressed/laterally elongated leaf pocket.
Across actual F snapshot + reconstructed 128-grid terrain: root distances summed before 2751.4→after1953.1 (-29.0%). Flat guard fixture per-site source→result average world distance: Sakura48.6→39.2; Pine54.9→42.3; Bamboo48.1→36.3; Maple59.8→32.2. Each 13-member group fully connected by original authored radius adjacency; no repeating circular bed. Placement strict clearance means some foliage remains on legal adjacent stone shoulder rather than intruding inside gameplay obstacles. Geometry and art of the existing trees/rocks remain untouched.

API: planTreeRootComposition(w,v,treePlan,decor) -> {version,decor,sites,groups,changes,moved}. treePlan from actual tree-ground-integration (or native corrected root output), pass F030 decor before populate. sites include compositionPoints/Count, groups have points, anchor, source roots and angle. Changes index/pairId/species/asset/from/to/rootDistanceBefore/After. Root integration/native close screenshots and independent visual acceptance remain required.

QA: node --test tree-root-composition.test.mjs 2/2. Actual compressed F fixture with actual pack roots; nonflat authored terrain reconstruction/clearance, immutable source arrays, exact species count/provenance, full connectivity and no donor radius expansion. No production changes or claimed visual score.
