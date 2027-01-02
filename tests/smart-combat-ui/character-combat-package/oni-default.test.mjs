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
 return {frame(fx,recognized=fx,heavies=[]){calls.length=0;update({combatFx:fx,cam:{x:100,y:100},time:4,fxBudget:'Ultra',premiumOniWaves:new Set(recognized),premiumHeavyAccents:new Set(heavies)},()=>0);return structuredClone(calls)},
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

test('the actual synchronized heavy hit inside the recognized cone may share pigment; unrelated contacts keep additive',()=>{
 const a=fixture(flag),age=(1-cast.life)*cast.max-cast.windup;
 const linked={...other,a:{x:145,y:100},life:1-age/.48,angle:0};
 const baseline=fixture(base);assert.deepEqual(baseline.frame([cast,linked],[cast],[linked]),a.frame([cast,linked],[cast],[linked]));
 assert.equal(a.blend('shard'),2);assert.equal(a.blend('ribbon'),1);
 for(const bad of [{...linked,a:{x:50,y:100}},{...linked,a:{x:500,y:100}},{...linked,life:.95},{...linked,angle:Math.PI}]){a.frame([cast,bad],[cast],[bad]);assert.equal(a.blend('shard'),1)}
 a.frame([cast,linked],[cast],[]);assert.equal(a.blend('shard'),1);
 a.frame([cast,linked,charging],[cast],[linked]);assert.equal(a.blend('shard'),1);
});


test('ordinary 190 production profile automatically uses accepted Oni pigment; explicit zero and legacy profile preserve stock blend',()=>{
 const current=fixture(base+'&productionPreview=1'),off=fixture(base+'&productionPreview=1&oniImpactPigment=0'),legacy=fixture(base+'&productionPreview=0');
 const ordinary=fixture(flag+'&productionPreview=1');
 assert.deepEqual(current.frame([cast]),ordinary.frame([cast]));
 assert.equal(current.blend('shard'),2);assert.equal(current.blend('ribbon'),1);
 off.frame([cast]);legacy.frame([cast]);assert.equal(off.blend('shard'),1);assert.equal(legacy.blend('shard'),1);
 current.frame([charging]);assert.equal(current.blend('shard'),1);current.frame([]);assert.equal(current.blend('shard'),1);
});
