const test=require('node:test'),assert=require('node:assert/strict');
const {step,reset,damageScale,PROFILE}=require('../arena/classic-scarab.js');
const beetle=()=>({x:200,y:200,hp:130,max:130,angle:0,home:{x:200,y:200}});
const h=(x,y)=>({x,y,hp:400});
function simulate(z,target,steps,change,from=0){
 const events=[];let max=0,prev={x:z.x,y:z.y};
 const api={walkable:(x,y)=>x<258,clear:()=>true,body:(x,y,r)=>!target||Math.hypot(x-target.x,y-target.y)>r+12,
 hit:(q,z,lane)=>events.push(['hit',t,lane]),event:e=>events.push([e,t])};
 let t=from;for(let n=0;n<steps;n++){
  t=from+n/60;change?.(t,z,target);step(z,t,1/60,target?[target]:[],api);
  max=Math.max(max,Math.hypot(z.x-prev.x,z.y-prev.y));prev={x:z.x,y:z.y};
  assert.ok(z.x<258&&Math.hypot(z.x-200,z.y-200)<=PROFILE.leash+.01);
 }
 return {events,max};
}
test('reflex closes the shell and absorbs a fraction only while shut',()=>{
 const z=beetle();assert.equal(damageScale(z),1);
 simulate(z,h(238,200),20,(t,z,q)=>{if(t===0)z.flash=.3;});
 assert.equal(z.monsterAction,'Shell');assert.ok(damageScale(z)<1);
 simulate(z,null,100,null,.33333);assert.equal(damageScale(z),1);
});
test('charge is slow to telegraph, deals a single strike, is dodgeable, and uses swept steps',()=>{
 const z=beetle(),target=h(254,200),{events,max}=simulate(z,target,128);
 const warning=events.find(e=>e[0]==='warning'),hits=events.filter(e=>e[0]==='hit');
 assert.equal(hits.length,1);assert.ok(hits[0][1]-warning[1]>.68);assert.ok(max<=PROFILE.chargeSpeed/60+.01);
 const dodger=h(254,200),second=simulate(beetle(),dodger,118,(t,z,q)=>{if(z.attackTelegraph)q.y=246}).events;
 assert.equal(second.some(e=>e[0]==='hit'),false);
});
test('death once, no phantom hit and explicit wake-up on an ordinary spawn',()=>{
 const z=beetle();simulate(z,h(245,200),45);z.hp=0;
 const {events}=simulate(z,h(240,200),25,null,1);
 assert.equal(events.filter(e=>e[0]==='death').length,1);assert.equal(events.filter(e=>e[0]==='hit').length,0);
 z.hp=z.max;reset(z,2,true);assert.equal(z.monsterAction,'Respawn');
});
