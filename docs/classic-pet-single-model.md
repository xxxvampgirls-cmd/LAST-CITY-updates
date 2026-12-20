# Classic: one visible model per summoned companion

With the original blue Ninja and Shustrik selected, tapping the summon button in the mobile 3D match drew two silhouettes at the same position. The legacy cached pose `p1:*` was still queued alongside the equipped companion rig. Only the non-rigged renderer now receives that legacy pose. The companion pool and 2D/fallback paths remain intact.

The real browser regression checks the selected native companion and the render packet from an actual summon. It fails if the packet also includes the old cached mesh. Hero stats, pet behavior, coin credit and Evolution are unchanged.
