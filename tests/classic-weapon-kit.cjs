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

test('Forest Guardian carries the jade antler sickle with its original two-hand support',async()=>{
 const {CLASSIC_WEAPONS,classicWeaponGeometry}=await import('../arena/classic-weapon-kit.mjs');
 const spec=CLASSIC_WEAPONS[6],g=classicWeaponGeometry(6);
 assert.match(spec.name,/^Хранитель леса: /);
 assert.equal(spec.id,'zhnec');
 assert.deepEqual(spec.secondary,[-8,0,0]);
 const tip=Array.from({length:g.positions.length/3},(_,i)=>i).filter(i=>g.positions[3*i]>38&&g.positions[3*i+1]<0);
 assert.ok(tip.length>=5,'blade hooks back below the shaft');
 assert.ok(Array.from({length:g.colors.length/4},(_,i)=>i).some(i=>g.colors[i*4+1]-g.colors[i*4]>.17&&g.colors[i*4+1]-g.colors[i*4+2]>.06),'visible jade spine inlay');
});

test('Lava Golem carries the same Ember Seal artifact in the lobby and match',async()=>{
 const {readFile}=require('node:fs/promises');
 const {CLASSIC_WEAPONS,classicWeaponGeometry,LAVA_FOCUS_MOUNT}=await import('../arena/classic-weapon-kit.mjs');
 const spec=CLASSIC_WEAPONS[8],g=classicWeaponGeometry(8);
 assert.match(spec.name,/^Лавовый голем: Печать жаровни$/);
 assert.equal(spec.id,'sindikat','retain the existing scene mesh identifier');
 assert.equal(spec.secondary,null,'keep the original one-handed launch animation');
 assert.ok(LAVA_FOCUS_MOUNT.scale>.55&&LAVA_FOCUS_MOUNT.scale<.8);
 const support=Array.from({length:g.positions.length/3},(_,i)=>i).filter(i=>g.positions[i*3]>30&&Math.abs(g.positions[i*3+1])>4);
 const hot=support.filter(i=>g.colors[i*4]>.9&&g.colors[i*4+1]-g.colors[i*4+2]>.2);
 assert.ok(support.length>18&&hot.length>10,'the tips and warm crystal should be true visible geometry');
 const [match,lobby]=await Promise.all(['babylon-engine.mjs','index.html'].map(f=>readFile(require('node:path').resolve(__dirname,'../arena',f),'utf8')));
 assert.match(match,/8:LAVA_FOCUS_MOUNT\.scale/);
 assert.match(lobby,/isLava\?kit\.LAVA_FOCUS_MOUNT\.scale/);
 assert.match(lobby,/previewHero===8\?'Pistol_Idle_Loop'/);
});
