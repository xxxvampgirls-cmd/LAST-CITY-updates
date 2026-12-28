import {test} from 'node:test';import assert from 'node:assert/strict';
import {coherentQuarryFloor,quarryLandmarkPlan,planQuarryTerrace,trimToRetainingBase,neutralSource} from './quarry-landmark-kit.mjs';
import {buildQuarryFloor} from './quarry-world-kit.mjs';
const actor={x:1500,y:2230},anchor={x:1435,y:2327,r:32};
test('coherent worked stone palette leaves topology and normals untouched',()=>{
 const a=buildQuarryFloor(actor,{profile:'B'}),b=coherentQuarryFloor(a);
 for(const n of ['positions','normals','indices'])assert.deepEqual(b[n],a[n]);assert.notDeepEqual(b.uvs,a.uvs);assert.ok(b.uvs.every(x=>x>=0&&x<=1));
});
test('all landmark props stay inside existing rock collider; lamp foot rests on retained tier',()=>{
 const p=quarryLandmarkPlan(actor,anchor,()=>7);assert.equal(p.length,3);
 for(const q of p){assert.ok(Math.hypot(q.x-anchor.x,q.z-anchor.y)+q.radius<anchor.r);assert.ok(q.y+q.height<7+anchor.r*1.7)}
 const lamp=p.find(x=>x.kind==='lamp');assert.ok(Math.abs(lamp.y-(7+13*(anchor.r/34)*1.37))<1e-8);assert.ok(lamp.height>18);
});
test('retaining base preserves original floor accents; discards only upper existing anchor structure',()=>{
 const create=n=>({positions:Array(n*3).fill(0),normals:Array(n*3).fill(0),uvs:Array(n*2).fill(.5),colors:Array(n*4).fill(1),indices:Array.from({length:n},(_,i)=>i)});
 const a=create(240),b=create(60),d=trimToRetainingBase(a,b);
 assert.equal(d.positions.length/3,140);assert.ok(d.indices.every(x=>x<140));assert.deepEqual(d.positions.slice(0,180),b.positions);
});
test('neutral atlas mapping retains source indices, positions and original colors as bounded modulation',()=>{
 const a={data:{positions:[0,0,0,1,0,0,0,1,0],normals:[0,1,0,0,1,0,0,1,0],colors:[.3,.5,.8,1,.3,.5,.8,1,.3,.5,.8,1],indices:[0,1,2]},lods:[[0,1,2]]};
 const b=neutralSource(a);assert.equal(b.data.positions,a.data.positions);assert.equal(b.data.indices,a.data.indices);assert.equal(b.data.uvs.length,6);assert.ok(b.data.colors.every(x=>x>=0&&x<=1));
});
test('quarry terrace is broad rather than line, bounded and refuses protected terrain',()=>{
 const w={size:3000,index:0,paths:[],cross:[],bush:[],river:{blocked:()=>false}},v={bank:()=>150};
 const a=planQuarryTerrace(w,v,actor,anchor);assert.ok(a.length>=2);assert.ok(a.every(p=>p.r>=16&&p.r<=33));assert.equal(planQuarryTerrace({...w,river:{blocked:()=>true}},v,actor,anchor).length,0);
});
