const {test}=require('node:test'), assert=require('node:assert/strict');
const {createMatch,createGrid}=require('../arena/evolution-match.js');
test('routes cross river through a bridge and avoid a newly built wall',()=>{
 const grid=createGrid(()=>false), a={x:15,z:-20}, b={x:15,z:20};
 const route=grid.route(a,b); assert.ok(route.length>3);
 assert.ok(route.filter(p=>Math.abs(p.z)<4).every(p=>[0,32,-32].some(x=>Math.abs(p.x-x)<3.5)));
 grid.setStructures([{x:0,z:0,radius:2,hp:1}]);
 assert.ok(grid.route(a,b).every(p=>Math.hypot(p.x,p.z)>=2));
});
test('five heroes per team and five robots per wave; bounded units',()=>{
 const m=createMatch(); assert.deepEqual([0,1].map(t=>m.units.filter(u=>u.team===t&&u.kind==='hero').length),[5,5]);
 for(let i=0;i<300;i++)m.step(.1);
 assert.equal(m.units.filter(u=>u.kind==='robot').length,10);
 for(let i=0;i<2200&&!m.winner&&m.winner!==0;i++)m.step(.1);
 assert.ok(m.units.filter(u=>u.kind==='robot').length<=40);
});
test('construction is paid, spatially valid, obstructs movement, and can be repaired',()=>{
 const m=createMatch(); assert.equal(m.build('wall',{x:10,z:-67}),false);
 const b=m.build('wall',{x:2,z:-68}); assert.ok(b);
 assert.equal(m.gold,65); assert.equal(m.free(b.x,b.z),false);
 b.hp-=50; assert.ok(m.repair()); assert.equal(b.hp,b.maxHp); assert.equal(m.gold,55);
});
test('fresh solo match with unattended bots can finish using normal combat rules',()=>{
 const m=createMatch(); const deaths=[]; for(let i=0;i<12000&&m.winner===null;i++){m.step(.1); for(const e of m.drain())if(e.type==='destroy')deaths.push(e.target);}
 assert.notEqual(m.winner,null);
 assert.ok(deaths.filter(x=>x.kind==='tower').length>=3);
 assert.ok(deaths.some(x=>x.kind==='core'));
});
test('seeking the reachable edge of a larger fort is sufficient to attack it',()=>{
 const m=createMatch(); const core=m.structures.find(o=>o.kind==='core'&&o.team===1);
 for(const o of [...m.units,...m.structures])if(o.team===1&&o!==core)o.hp=0;
 m.player.x=4.9;m.player.z=core.z;
 assert.equal(m.attack(),true);
 assert.ok(core.hp<core.maxHp);
});
