# LAST CITY EVOLUTION
Independent from Classic. Target 60 FPS mobile, measure actual frame times. No per-frame rebuilding of city geometry. Static meshes merged by material, destructible cells separate, capped pooled debris, no rigid body simulation for cosmetic particles.

0.2 Foundation: independent Babylon scene, camera, keyboard/touch, collision, city, FPS, tool selection, mining and building vertical slice.
0.3 Destruction: material-specific damage, cracks, debris, sounds, resource drops, navigation updates.
0.4 Builder: walls, stairs, bridges, repair, resource costs.
0.5 Underworld: mines, tunnels, hidden rooms.
0.6 Combat: enemies, combos, dodge, block, parkour.
0.7 Evolution: professions, pets, transformations.
0.8 Clan war: 5v5 bots, territory and objectives.
0.9 Apocalypse: day/night, dragon and world events.
1.0: balance, mobile performance, regression tests, complete matches.
Each stage requires playable build, version, actual performance test and no regression in Classic.

## Release 1.0: Siege of Clans
Five playable roles: Kiba gatherer (axe/pickaxe), Takumi engineer (build/repair), Oni defender (shield), Ronin assault (katana/combo), Yuki summoner (minion buffs/healing). Solo testing uses allied AI roles. Team resources fund walls, bridges and automatic ballista/cannon/crystal/fire turrets. Minion waves spawn automatically, including melee, ranged, heavy, sapper and siege units. Route selection and navigation must respond to destroyed or rebuilt walls. Win by destroying enemy main hut/core after breaching defensive towers. Inner fortress is harder, with layered defenses and reinforcements. Cap active units and projectiles, batch meshes, pool effects, stagger AI/pathfinding; measure actual mobile FPS. Original retro AY-style music or previously supplied tracks only when reuse rights are established. Classic stays independent.

## Minion Factory and team economy
Initial tuning: first wave at 30s, every 30s thereafter, five units per team (3 melee, 1 ranged, 1 heavy). Barracks produce troops, farm supplies food, workshop unlocks siege units. Free basic waves preserve comeback potential even if production is damaged; upgrades and resource-funded optional waves depend on production. Siege opportunity every 120s, shared team budget, cooldown and route ping. Yuki commands waves, Kiba gathers, Takumi builds, Oni protects, Ronin assaults. Minions automatically target enemy defenses and core, reroute after topology changes. Limit initially 40 active minions total, pooled projectiles and debris, staggered AI ticks. Tune timings after actual playtests. Match target 15–20 min, escalating defenses and comeback safeguards.

## FINAL SIMPLICITY RULE — supersedes earlier restrictive roles and multi-building production
All five heroes can gather, build, repair, fight and deploy minions; specialties are bonuses only. Context-sensitive interaction automatically selects tool. One minion camp per team replaces mandatory farm/barracks/workshop management. Automatic five-unit waves every 30 seconds; any hero can buy an extra wave or upgrade camp using shared resources. Two basic resources (wood and stone), no food upkeep. Four core controls: attack, gather/interact, build, minions. Keep team coordination optional and avoid mandatory specialist dependencies. Prioritize simple readable gameplay and actual FPS tests.

## Design override: simplicity and interchangeable heroes
This supersedes any earlier exclusive profession restrictions. All five heroes can gather, build, repair, fight, and operate minion production; specialties are bonuses only. Four primary mobile actions: attack, contextual interact, build, signature ability. Automatically choose appropriate tool for nearby target. One shared resource currency initially; no manual feeding or complex production chains. Basic five-unit waves automatic every 30 seconds; any hero may request extra wave at barracks using shared resources and shared cooldown. Farm/barracks upgrades optional, never mandatory for basic play. Clear objective: destroy towers then enemy chief hut. AI allies cover missing tasks. Prioritize intuitive controls and fun over simulation complexity. Validate in actual matches before calling release 1.0.

## World rebuild and art direction
180x180 world, two Japanese towns, three routes, river crossings, forest ambushes, mining districts and recognizable landmarks. RC3 introduces procedural houses, roofs, trees, rocks and larger distances; actual terrain collision, bridge-only crossing and multi-route navigation still need implementation. Art direction: stylized voxel Japanese fantasy, warm lanterns, contrasting team colors, readable silhouettes, original Classic robot. Five distinct hero meshes with weapons and walk/attack/build/hit/death animations; tower tiers with rotating weapons, muzzle flash, projectile trails, impact, damage states. Destruction: cracks, bounded debris, dust, audio, material-specific response. HUD: minimap, team status, health bars, wave countdown, contextual interaction, build preview, victory screen. Audio: positional robot quacks, ambient zones, original AY-inspired soundtrack or licensed existing tracks. Performance: spatial chunks, instancing, culling, bounded effects, AI ticks, adaptive resolution, measure on phone. Release gate: full 5v5 bot match, win/loss, collision/navigation, balanced economy, no regressions in Classic; actual browser and mobile tests required.
