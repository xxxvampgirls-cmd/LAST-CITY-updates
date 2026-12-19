# Classic: Ninja forged crescent

This is the Ninja's weapon and presentation pass, not a replacement of his body or a gameplay change. The new original fictional prop has a curved ridge and bevel, gold ferrules, crossed cord on the grip, rivets and a small blue enamel seal. Directly modeled in the renderer's small mesh helper; no third-party models or textures were added.

- The new prop occupies one indexed mesh / one PBR material (1,212 triangles), replacing ten independently drawn meshes and materials. The separately pooled existing trail remains, with endpoints moved to the new blade geometry.
- In the lobby only, a lowered guard preserves the model's visible face. The axe rotates around the existing shaft to show the blade and sits clear of the nearby selector. Live combat retains both grip coordinates, existing gait/strike/foot rig, role, stats and cooldowns. Dancing still parks the weapon on the back as before.
- Atlas unchanged on Ninja and no changes to Sakura, other fighters, AI, Evolution, maps, balance or music.
- QA: geometry/normal/index/edge unit test; actual Babylon model inspected from four sides. Before/after phone lobby and actual browser 5×5 required for release. Do not present reduction in mesh count as measured 120 FPS.
