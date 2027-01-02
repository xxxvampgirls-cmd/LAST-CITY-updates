import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const module=fs.readFileSync('arena/minion-lit.mjs','utf8'),engine=fs.readFileSync('arena/babylon-engine.mjs','utf8');
const predicate=name=>{const m=module.match(new RegExp('export const '+name+'=([^\\n;]+);'));assert.ok(m,'missing exact selector '+name);return vm.runInNewContext(m[1])};
test('only the two existing destroyed-tower cached poses are eligible',()=>{
 const p=predicate('isCachedTowerWreckKey');
 const all=[];for(let type of ['tower','base','hero','m0','m1'])for(let team=0;team<2;team++)for(let alive=0;alive<2;alive++)for(let pose=0;pose<8;pose++)all.push(type+':'+team+':'+alive+':'+pose);
 assert.deepEqual(all.filter(p),['tower:0:0:0','tower:1:0:0']);
 const minion=predicate('isCachedMinionKey');assert.equal(minion('m0:walk:1'),true);assert.equal(minion('tower:0:0:0'),false);
});
test('tower wreck material is opt-in and shares exact existing camera readiness controller',()=>{
 assert.match(engine,/settings\.get\('towerRubbleLit'\)==='1'\?createMinionLighting\(B,scene,camera,dynamic\.material,\{poseKind:'tower-wreck'\}\):null/);
 assert.match(module,/poseFilter=rubble\?isCachedTowerWreckKey:isCachedMinionKey/);
 assert.match(module,/rubble&&\(neutralPigment\|\|textureRequested\)/);
 assert.match(module,/rubble&&entries\.length!==2/);
 assert.match(engine,/rubbleLighting\?\.syncCameraMode\(\)/);assert.match(engine,/rubbleLighting\?\.reset\(\)/);assert.match(engine,/rubbleLighting\?\.dispose\(\)/);
 assert.match(engine,/rubbleLighting\.prepare\(poses,scope\)/);
});

