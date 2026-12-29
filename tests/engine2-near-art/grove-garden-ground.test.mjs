import test from 'node:test';import assert from 'node:assert/strict';
let mod;try{mod=await import('./grove-garden-ground.mjs')}catch{}
const w={size:3000,rocks:[{x:1070,y:2260,r:38},{x:1190,y:2320,r:32},{x:1930,y:740,r:38},{x:1810,y:680,r:32}],paths:[[{x:930,y:2100},{x:930,y:2500}]],cross:[],bush:[]},v={bank:()=>999};
const plan={focus:{x:1047,y:2280},groups:[{x:1122,y:2298,anchor:{x:1070,y:2260}}]};
test('connected root/plant field and world/mirror path guards',()=>{
 assert.equal(typeof mod?.gardenGroundField,'function');const f=mod.buildGardenGroundField(w,v,plan);
 assert.ok(f.anchors.length>=4&&f.links.length>=2);
 assert.ok(mod.gardenGroundField(f,1128,2290).weight>.4);
 assert.equal(mod.gardenGroundField(f,930,2280).weight,0);
 assert.equal(mod.gardenGroundField(f,1500,1500).weight,0);
 const a=mod.gardenGroundField(f,1128,2290),b=mod.gardenGroundField(f,1872,710);assert.equal(a.weight,b.weight);
});
test('no unauthorized painting over river, or missing focus',()=>{
 assert.equal(typeof mod?.buildGardenGroundField,'function');assert.equal(mod.gardenGroundField(mod.buildGardenGroundField(w,{bank:()=>0},plan),1128,2290).weight,0);assert.equal(mod.gardenGroundField(mod.buildGardenGroundField(w,v,{}),1128,2290).weight,0)
});
test('refined living bed has less bare soil while keeping identical strategic guard',()=>{
 assert.equal(typeof mod?.buildGardenGroundField,'function');const e=mod.buildGardenGroundField(w,v,plan),f=mod.buildGardenGroundField(w,v,plan,{refine:true});
 assert.ok(mod.gardenGroundField(f,1090,2270).soil<mod.gardenGroundField(e,1090,2270).soil);
 assert.equal(mod.gardenGroundField(f,930,2280).weight,0);
});
