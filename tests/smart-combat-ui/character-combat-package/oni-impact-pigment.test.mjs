import test from 'node:test';
import assert from 'node:assert/strict';
import {combat} from '../../../arena/classic-combat.mjs';
const B={Engine:{ALPHA_ADD:1,ALPHA_COMBINE:2},Mesh:class{},VertexData:class{static ComputeNormals(){}applyToMesh(){}},MeshBuilder:{CreatePolyhedron:()=>({kind:'shard'}),CreateIcoSphere:()=>({kind:'smoke'})}};
const cast={a:{x:100,y:100},mode:'ultimate',style:3,reach:290,angle:0,cone:true,windup:.18,max:.75,life:1-.33333333333333/.75};
const charging={...cast,life:.9},other={...cast,mode:'crush',reach:38,max:.48},sakura={...cast,style:0,cone:false,reach:148};
function fixture(query){
 const prior=globalThis.location;globalThis.location={search:query};
 const resources=[],calls=[],changes=[];
 const batch=(name,mesh,hex,max,alpha)=>{
  let blend;
  const mat={get alphaMode(){return blend},set alphaMode(v){blend=v;changes.push([name,mesh.kind||'ribbon',v])}};
  const s={name,mesh,mat,hex,max,alpha};resources.push(s);return s;
 };
 try{
 const update=combat(B,{getEngine:()=>({getFps:()=>60})},batch,(s,...m)=>calls.push({name:s.name,kind:s.mesh.kind||'ribbon',m}),{name:'sparks',mesh:{}},{name:'debris',mesh:{}},true);
 return {frame(fx,recognized=fx){calls.length=0;update({combatFx:fx,cam:{x:100,y:100},time:4,fxBudget:'Ultra',premiumOniWaves:new Set(recognized)},()=>0);return structuredClone(calls)},
  blend(kind,name='fx 3'){return resources.find(r=>(r.mesh.kind||'ribbon')===kind&&r.name===name)?.mat.alphaMode},
  resources,changes};
 }finally{globalThis.location=prior}
}
const base='?nextControls=1&phase3=1&oniPerimeterContrast=1',flag=base+'&oniImpactPigment=1';
test('only isolated recognized Oni post-impact shards use alpha-combine, preserving every primitive and ribbon',()=>{
 const a=fixture(base),b=fixture(flag);
 assert.deepEqual(a.frame([cast]),b.frame([cast]));
 assert.equal(a.blend('shard'),1);assert.equal(b.blend('shard'),2);assert.equal(b.blend('ribbon'),1);
 assert.equal(a.resources.length,b.resources.length);
});
test('charging, simultaneous same-style warning/ordinary hit, unrecognized source and other heroes retain stock blend',()=>{
 const a=fixture(flag);
 a.frame([charging]);assert.equal(a.blend('shard'),1);
 a.frame([cast,charging]);assert.equal(a.blend('shard'),1);
 a.frame([cast,other],[cast]);assert.equal(a.blend('shard'),1);
 a.frame([cast],[]);assert.equal(a.blend('shard'),1);
 a.frame([cast,sakura],[cast]);assert.equal(a.blend('shard'),2);assert.equal(a.blend('shard','fx 0'),1);
});
test('when no eligible cast remains restore original material id without reallocating or reassigning same mode',()=>{
 const a=fixture(flag);a.frame([cast]);const shard=a.resources.find(x=>x.name==='fx 3'&&x.mesh.kind==='shard');
 assert.equal(shard.mat.alphaMode,2);let n=a.changes.length;a.frame([cast]);assert.equal(a.changes.length,n);
 const len=a.resources.length;a.frame([]);assert.equal(shard.mat.alphaMode,1);assert.equal(a.resources.length,len);
 a.frame([cast]);assert.equal(shard.mat.alphaMode,2);assert.equal(a.resources.length,len);
});
