import test from'node:test';import assert from'node:assert/strict';import fs from'node:fs';import{recoverNativeTerrain}from'./architecture-044-native-terrain-fixture.mjs';import{planArchitectureGroundSite044,settleArchitectureDebris044}from'./architecture-ground-composition-044.mjs';
const read=f=>JSON.parse(fs.readFileSync(new URL('./rendered-turbo-precinct-044/C/'+f+'.json',import.meta.url))),role=read('role-support'),audit=read('architecture-audit'),snap=read('snapshot'),places=audit.placements.filter(p=>role.placements.some(q=>q.id===p.id)),samples=role.placements.flatMap(p=>[...p.floor,...p.roles.flatMap(q=>q.samples)]).concat(places.flatMap(p=>p.samples)),terrain=recoverNativeTerrain(samples),plans=places.map(p=>planArchitectureGroundSite044(p,role.raw[p.visualKey],role.placements.find(q=>q.id===p.id),terrain.height)),rect=(a,b,c,d)=>[[a,b],[c,b],[c,d],[a,d]];
test('actual native 044 triangle terrain reconstructed exactly from 2106 independent measured support samples; no guessed missing terrain',()=>{
 assert.equal(terrain.samples,2106);assert.equal(terrain.vertices,60);assert.equal(terrain.rank,60);assert.equal(terrain.solved,60);assert.equal(terrain.verified,2106);assert.ok(terrain.maxError<1e-10);assert.equal(terrain.height(0,0),null);
 for(const p of samples)assert.ok(Math.abs(terrain.height(p.x??p.worldX,p.z??p.worldZ)-p.terrainY)<1e-10)
});
test('existing matrix locked, whole footprint incl exact extrema and actual stair toes/floor complete where evidence supports',()=>{
 assert.equal(plans.length,3);assert.ok(plans.every(p=>p.supportReady&&p.supportMissing===0&&p.floorClearance>=0&&p.floorClearance<.35&&p.datumShift===0&&p.roles.every(a=>a.maxGap<=-.69&&a.maxWitnessDelta<1e-10)));
 assert.deepEqual(plans.map(p=>p.full.missing),[0,1,3]);assert.deepEqual(plans.map(p=>p.ok),[true,false,false]);assert.ok(plans[0].toe.withinNaturalStep&&plans[1].toe.withinNaturalStep);assert.equal(plans[2].toe,null);assert.ok(plans[2].threshold.decorativeSillOnly&&plans[2].threshold.rise>14);
 assert.ok(plans.every(p=>p.steps.every(q=>q.minTreadClearance>=.08)));assert.ok(plans.every((p,i)=>p.matrix.every((a,j)=>a===places[i].matrix[j])));
 const p=places[0],m=p.matrix.slice();m[12]+=.1;assert.equal(planArchitectureGroundSite044({...p,matrix:m},role.raw[p.visualKey],role.placements[0],terrain.height).ok,false);
 console.log(plans.map(p=>({id:p.id,full:p.full.samples.length,missing:p.full.missing,floor:p.floorClearance,exposed:p.maxExposedSupport,toe:p.toe&&[p.toe.minRise,p.toe.maxRise],threshold:p.threshold.rise,warnings:p.warnings})));
});
test('actual footprint rigid debris support, original floor preserved, slope/route/outside rejection',()=>{
 const opts={garden:role.westGarden,donors:snap.items.filter(a=>a.westGarden)},west=plans[1],east=plans[2],run=(p,kind,support,footprint)=>settleArchitectureDebris044(p,{id:kind,kind,support,footprint,bottomY:0},terrain.height,opts);
 for(const p of [west,east]){const q=run(p,'tile','floor',rect(-1,-.95,-.75,-.70));assert.ok(q.ok&&q.maxGap===0&&q.unchangedXZ&&q.requiresFullNativeAudit);const overlap=run(p,'timber','floor',rect(-.15,1,.15,1.2));assert.equal(overlap.reason,'existing route or donor overlap');assert.equal(run(p,'tile','terrain',rect(3,3,3.1,3.1)).reason,'outside existing protected visual envelope')}
 assert.equal(run(west,'masonry','terrain',rect(-1.98,-1.72,-1.77,-1.54)).reason,'rigid debris cannot follow slope');const accepted=run(east,'masonry','terrain',rect(-1.98,-1.72,-1.77,-1.54));assert.ok(accepted.ok&&accepted.spread<2.2&&accepted.maxGap<=2.2);
 assert.equal(snap.items.length,2235);assert.equal(opts.donors.length,83);
});
