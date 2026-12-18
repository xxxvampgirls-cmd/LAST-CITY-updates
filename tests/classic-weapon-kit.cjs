const {test}=require('node:test'),assert=require('node:assert/strict');
test('each original Classic weapon is distinct, bounded and GPU-ready',async()=>{
 const {CLASSIC_WEAPONS,classicWeaponGeometry}=await import('../arena/classic-weapon-kit.mjs');
 assert.equal(CLASSIC_WEAPONS.length,10);
 const meshes=[];
 for(let i=0;i<10;i++){
  const g=classicWeaponGeometry(i);
  assert.ok(g.indices.length>=100&&g.indices.length<2200);
  assert.equal(g.positions.length,g.normals.length);
  assert.equal(g.positions.length/3,g.colors.length/4);
  assert.ok(g.indices.every(j=>j<g.positions.length/3));
  assert.ok(g.positions.every(x=>Number.isFinite(x)&&Math.abs(x)<50));
  meshes.push(Buffer.from(g.positions.buffer).toString('base64'));
 }
 assert.equal(new Set(meshes).size,10);
});
