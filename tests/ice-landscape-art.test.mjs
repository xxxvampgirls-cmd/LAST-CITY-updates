import test from 'node:test';import assert from 'node:assert/strict';import * as M from '../arena/ice-landscape-art.mjs';
const post=(x,y,r=24)=>({x,y,r});
test('grotto links stay in original disk union and never span entrances or non-overlapping posts',()=>{
 const cave={posts:[...Array.from({length:5},(_,i)=>post(i*45,100)),...Array.from({length:5},(_,i)=>post(i*45,300))]};
 const links=M.iceGrottoLinks(cave);
 assert.equal(links.length,8);
 assert.ok(links.every(l=>l.a.y===l.b.y&&l.halfWidth>0));
 for(const l of links) {
  for(let i=0;i<=20;i++)for(let j=-8;j<=8;j++){
   const p={x:l.a.x+(l.b.x-l.a.x)*i/20,y:l.a.y+j/8*l.halfWidth};
   assert.ok(Math.min(Math.hypot(p.x-l.a.x,p.y-l.a.y)-l.a.r,Math.hypot(p.x-l.b.x,p.y-l.b.y)-l.b.r)<=0);
  }
 }
 assert.equal(M.iceGrottoLinks({posts:[post(0,0),post(49,0)]}).length,0);
});
test('garden compositions vary and mirror safely inside existing rock sites',()=>{
 const w={size:3000},recs=[];
 for(let i=0;i<16;i++){
   const a=M.iceGardenPlan(w,{x:120+i*19.3,y:2370+i*2.1,r:25}),b=M.iceGardenPlan(w,{x:3000-120-i*19.3,y:3000-2370-i*2.1,r:25});
   assert.deepEqual(a.parts,b.parts);assert.ok(Math.abs(Math.abs(a.rot-b.rot)-Math.PI)<1e-8);
   for(const p of a.parts)assert.ok(Math.hypot(p.x,p.y)+p.radius<=.99);
   recs.push(JSON.stringify(a.parts));
 }
 assert.ok(new Set(recs).size>=3);const a=M.iceGardenPlan(w,{x:200,y:2800,r:25}),b=M.iceGardenPlan(w,{x:2800,y:200,r:25});assert.deepEqual(a.parts,b.parts);assert.ok(Math.abs(Math.abs(a.rot-b.rot)-Math.PI)<1e-8);
});
test('rock ridge and snow garden mesh stay normalized with matched snow faces',()=>{
 for(const p of [M.iceRidgeMesh(),M.iceGardenMound()]){
   assert.ok(p.rock.indices.length>0&&p.snow.indices.length>0);
   assert.ok(p.rock.positions.every(Number.isFinite)&&p.snow.positions.every(Number.isFinite));
   const tris=new Set(Array.from({length:p.rock.indices.length/3},(_,i)=>p.rock.indices.slice(i*3,i*3+3).join(',')));
   for(let i=0;i<p.snow.indices.length;i+=3)assert.ok(tris.has(p.snow.indices.slice(i,i+3).join(',')));
   assert.ok(p.rock.indices.length/3<400);
 }
});
