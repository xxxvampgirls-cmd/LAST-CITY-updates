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

test('Silver Ninja wields his own moonsteel blade, preserving two-hand support',async()=>{
 const {CLASSIC_WEAPONS,classicWeaponGeometry}=await import('../arena/classic-weapon-kit.mjs');
 const spec=CLASSIC_WEAPONS[5],g=classicWeaponGeometry(5);
 assert.match(spec.name,/^Серебряный ниндзя: /);
 assert.equal(spec.id,'oni','retain the Classic actor and mesh identifier');
 assert.deepEqual(spec.secondary,[-8,0,0]);
 const xs=Array.from(g.positions).filter((_,i)=>i%3===0);
 assert.ok(Math.max(...xs)>=43&&Math.min(...xs)<=-10);
 const detail=Array.from({length:g.positions.length/3},(_,i)=>i).filter(i=>xs[i]>37);
 assert.ok(detail.length>=8,'blade tip should be modeled, not just painted');
 assert.ok(detail.some(i=>g.colors[i*4+2]-g.colors[i*4]>.15),'moonsteel bevel should have a visible blue inlay');
});
