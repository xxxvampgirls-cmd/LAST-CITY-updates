const test=require('node:test'),assert=require('node:assert/strict');
const {step,reset,inside,PROFILE}=require('../arena/classic-plasma-beast.js');
const b=()=>({x:200,y:200,hp:130,max:130,angle:0,home:{x:200,y:200}});
const h=(x,y)=>({x,y,hp:400});
function run(z,h,steps,change,t=0){
 let marks=[],n=0,last=z.x;
 const api={walkable:(x,y)=>x<248||y>231,clear:()=>true,body:()=>true,
  event:(k)=>marks.push([k,t]),hit:(q,z,l)=>{if(inside(l,q))n++;}};
 for(let i=0;i<steps;i++){t+=1/60;change?.(z,h,t);step(z,t,1/60,h?[h]:[],api);
  assert.ok(Math.abs(z.x-last)<=PROFILE.speed/60+.1);last=z.x;}
 return {marks,n};
}
test('plasma attack has a telegraph, fires once and does not hit a sidestep',()=>{
 const a=b(),z=h(277,200),r=run(a,z,117);
 const warning=r.marks.find(x=>x[0]==='warning'),attack=r.marks.find(x=>x[0]==='attack');
 assert.ok(warning&&attack&&attack[1]-warning[1]>=.70);assert.equal(r.n,1);
 const q=run(b(),h(277,200),117,(z,h)=>{if(z.attackTelegraph)h.y=234;});
 assert.equal(q.n,0);
});
test('plasma hit checks the fixed corridor, not just distance to the shooter',()=>{
 const l={x:200,y:200,angle:0,reach:95,halfWidth:16};
 assert.ok(inside(l,h(252,215)));assert.equal(inside(l,h(252,218)),false);assert.equal(inside(l,h(299,200)),false);
});
test('return is constrained, special does not survive death, and recharge is exposed',()=>{
 const z=b(),target=h(280,200);run(z,target,60);z.hp=0;
 const r=run(z,target,60,null,1);assert.equal(r.n,0);assert.equal(r.marks.filter(m=>m[0]==='death').length,1);
 z.hp=130;reset(z,2,true);assert.equal(z.monsterAction,'Respawn');
});
