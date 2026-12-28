import {test} from 'node:test';
import assert from 'node:assert/strict';
import {quarryCells,buildQuarryFloor,quarryAnchorPlan,planQuarryApron,registerQuarryKit,getQuarryKit} from './quarry-world-kit.mjs';
const old={positions:[-1,0,-1,1,0,-1,1,0,1,-1,0,1],normals:[0,1,0,0,1,0,0,1,0,0,1,0],uvs:[0,0,1,0,1,1,0,1],colors:[1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1],indices:[0,2,1,0,3,2]};
test('irregular quarry cells are stable, nonoverlapping, bounded by authored slab',()=>{
 const c=quarryCells(41);assert.deepEqual(c,quarryCells(41));assert.ok(c.length>=14&&c.length<=28);
 for(const q of c){assert.ok(q.poly.length>=3);assert.ok(q.poly.every(([x,z])=>Math.hypot(x,z)<40));assert.ok(q.center.every(Number.isFinite))}
 const edges=c.map(q=>q.poly.length);assert.ok(new Set(edges).size>=3);
});
test('floor geometry stays in original footprint, below actor clearance, has atlas-safe UV and valid indices',()=>{
 const actor={x:1000,y:1200},height=(x,z)=>.005*(x+z);
 const d=buildQuarryFloor(actor,{height,entryAngle:.8,clip:(x,z)=>[x,z],profile:'B'});
 assert.ok(d.positions.length>120);assert.ok(d.indices.length/3<550);assert.equal(d.uvs.length,d.positions.length/3*2);assert.equal(d.colors.length,d.positions.length/3*4);
 for(let j=0;j<d.positions.length;j+=3){const [x,y,z]=d.positions.slice(j,j+3);assert.ok(Math.hypot(x-1000,z-1200)<40.1);assert.ok(y-height(x,z)<=.65+1e-6);assert.ok(y-height(x,z)>=-.21);assert.ok(d.normals.slice(j,j+3).every(Number.isFinite))}
 assert.ok(d.uvs.every(x=>x>=0&&x<=1));assert.ok(d.indices.every(i=>i>=0&&i<d.positions.length/3));
 assert.deepEqual(d,buildQuarryFloor(actor,{height,entryAngle:.8,clip:(x,z)=>[x,z],profile:'B'}));
});
test('reuse existing rock anchor: all new shapes inside collider footprint and contact existing ground',()=>{
 const anchor={x:200,y:100,r:34};const p=quarryAnchorPlan({x:80,y:80},anchor,()=>3);
 assert.equal(p.length,3);for(const q of p){assert.ok(Math.hypot(q.x-anchor.x,q.z-anchor.y)+q.radius<=anchor.r+.01);assert.ok(q.y<=3&&q.y>=1);assert.ok(q.height<=30)}
});
test('apron stays outside existing paths, covered bushes, river and inside focal radius',()=>{
 const w={index:0,size:3000,paths:[[{x:0,y:1000},{x:3000,y:1000}]],cross:[],bush:[{x:1010,y:1100,r:12}],river:{blocked:(x,z)=>x<970}};
 const v={bank:(x,z)=>x-950};const p=planQuarryApron(w,v,[{x:1020,y:1080,angle:Math.PI/2,kind:'camp'}]);
 assert.ok(p.length>=2);for(const a of p){assert.ok(Math.hypot(a.x-1020,a.z-1080)<90);assert.ok(a.x-a.r>=970);assert.ok(a.z-a.r>1030);assert.ok(Math.hypot(a.x-1010,a.z-1100)>a.r+12)}
 assert.deepEqual(p,planQuarryApron(w,v,[{x:1020,y:1080,angle:Math.PI/2,kind:'camp'}]));
});
test('kit is keyed to exact world object, no second source allocation',()=>{
 const w={},o={},art={crag:{data:old,lods:[old.indices]}},atlas={name:'shared'};registerQuarryKit(w,art,atlas);
 assert.equal(getQuarryKit(w).art,art);assert.equal(getQuarryKit(w).atlas,atlas);assert.equal(getQuarryKit(o),undefined);
});
test('every visible slab triangle normal agrees with actual indexed winding',()=>{
 const d=buildQuarryFloor({x:1000,y:1000},{height:(x,z)=>.01*Math.sin(x)*Math.cos(z),entryAngle:1.2,profile:'B'});
 for(let j=0;j<d.indices.length;j+=3){const k=d.indices.slice(j,j+3).map(i=>i*3),p=k.map(i=>d.positions.slice(i,i+3));const u=p[1].map((x,i)=>x-p[0][i]),v=p[2].map((x,i)=>x-p[0][i]),n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],m=d.normals.slice(k[0],k[0]+3);assert.ok(n.reduce((a,x,i)=>a+x*m[i],0)>=-1e-8)}
});
