const {test}=require('node:test'),a=require('node:assert/strict');
const life=require('../arena/classic-bush-life.js');
const zone={x:100,y:100,r:45},owner={x:100,y:100,id:1,angle:0},fox={x:78,y:100,state:'sit'};
const safe={active:true,zone,owner,fox,night:false,free:()=>true,clear:()=>true};
const tick=(s,t,o={})=>life.step(s,{...safe,...o,time:t});
function begin(s,opts={}){tick(s,1,opts);return tick(s,7,opts)}
test('Daytime curiosity plays a local butterfly vignette with a short hop and return',()=>{
 const s=life.create();const before=structuredClone({owner,fox,zone});
 a.equal(tick(s,0),null);const start=tick(s,6);a.equal(start.insect.kind,'butterfly');
 const hop=tick(s,7.2);a.ok(hop.fox.shelterLift>0);a.equal(hop.fox.testClip,'jump');a.ok(hop.insect.y>=0);
 const call=tick(s,8);a.equal(call.gesture,'recall');a.ok(call.fox.x!==fox.x);
 const end=tick(s,9);a.equal(end,null);a.deepEqual({owner,fox,zone},before);
 a.equal(tick(s,10),null);
});
test('Night uses a firefly and keeps visual positions inside the owner bush',()=>{
 const s=life.create();const opts={night:true};begin(s,opts);
 for(let t=7;t<10;t+=.1){const q=tick(s,t,opts);if(!q)continue;a.equal(q.insect.kind,'firefly');for(const p of [q.fox,q.insect])a.ok(Math.hypot(p.x-zone.x,p.z??p.y-zone.y)<=zone.r+1);}
});
test('Movement/combat/visibility loss interrupts immediately and does not leak from enemy fox',()=>{
 const s=life.create();a.ok(begin(s));a.equal(tick(s,7.2,{active:false}),null);a.equal(tick(s,8),null);
 const x=life.create();tick(x,1);a.equal(tick(x,7,{clear:()=>false}),null);
});
test('No scene starts if movement path would cross a rock or leave the bush; no mutable game state',()=>{
 const s=life.create();a.equal(begin(s,{free:()=>false}),null);
 const t=life.create();a.equal(begin(t,{fox:{x:160,y:100}}),null);
});
