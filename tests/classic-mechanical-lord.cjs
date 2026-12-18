const test=require('node:test'),assert=require('node:assert/strict');
const {step,reset,patternHit,PROFILE}=require('../arena/classic-mechanical-lord.js');
const boss=()=>({x:200,y:200,hp:1000,max:1000,angle:0,home:{x:200,y:200}});
const target=(x,y)=>({x,y,hp:400});
const api=(events)=>({walkable:()=>true,body:()=>true,clear:()=>true,
 event:(kind,z)=>events.push([kind,z.monsterAction,z.lordState.phase]),
 hit:(q,z,p)=>events.push(['hit',z.monsterAction,p.kind])});
test('phase changes choose different warned and timed specials',()=>{
 const z=boss(),h=target(267,200),events=[],a=api(events);
 for(let i=0;i<210;i++)step(z,i/60,1/60,[h],a);
 assert.ok(events.some(e=>e[0]==='hit'&&e[2]==='slam'));
 z.hp=590;z.lordState.specialAt=3.5;events.length=0;
 for(let i=210;i<530;i++)step(z,i/60,1/60,[h],a);
 assert.ok(events.some(e=>e[0]==='hit'&&e[2]==='sweep'));
 z.hp=290;z.lordState.specialAt=9;events.length=0;
 for(let i=530;i<900;i++)step(z,i/60,1/60,[h],a);
 assert.ok(events.some(e=>e[0]==='enrage'));assert.ok(events.some(e=>e[0]==='hit'&&e[2]==='pulse'));
});
test('warned sectors, disks and donut follow fixed geometry',()=>{
 const h=target(270,200),p={x:200,y:200,radius:99,angle:0,kind:'sweep',arc:.72};
 assert.ok(patternHit(p,h));h.y=280;assert.equal(patternHit(p,h),false);
 const q={...p,kind:'pulse',radius:112,inner:44};assert.equal(patternHit(q,target(219,200)),false);assert.ok(patternHit(q,target(275,210)));
});
test('death cancels an armed pattern, fires only one event and does not alter respawn HP',()=>{
 const z=boss(),h=target(267,200),events=[],a=api(events);
 for(let i=0;i<30;i++)step(z,i/60,1/60,[h],a);
 z.hp=0;for(let i=30;i<95;i++)step(z,i/60,1/60,[h],a);
 assert.equal(events.filter(e=>e[0]==='death').length,1);assert.equal(events.filter(e=>e[0]==='hit').length,0);
 z.hp=1000;reset(z,2,true);assert.equal(z.monsterAction,'Respawn');assert.equal(z.hp,1000);
});
test('no death or active attack before the original scheduled Lord spawn',()=>{
 const z=boss();z.hp=0;const e=[],a=api(e);step(z,.01,.01,[],a);step(z,64,.01,[],a);
 assert.equal(z.monsterAction,'Dormant');assert.deepEqual(e,[]);
 z.hp=1000;step(z,65,.01,[],a);assert.equal(z.monsterAction,'Respawn');assert.equal(e[0][0],'respawn');
});
