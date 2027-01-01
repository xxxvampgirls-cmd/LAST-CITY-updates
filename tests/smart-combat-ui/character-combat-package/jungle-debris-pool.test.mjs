import test from 'node:test';import assert from 'node:assert/strict';import {createJungleDebrisPool} from '../../../arena/classic-pose-batch.mjs';
const vec=()=>({x:0,y:0,z:0,set(x,y,z){Object.assign(this,{x,y,z})},setAll(v){this.set(v,v,v)}});
const made={boxes:0,clones:0,materials:0,disposedMeshes:0,disposedMaterials:0};
function mesh(name){return {name,position:vec(),rotation:vec(),scaling:vec(),enabled:true,setEnabled(x){this.enabled=x},clone(n){made.clones++;return mesh(n)},dispose(){made.disposedMeshes++}}}
const B={MeshBuilder:{CreateBox(name,opts){assert.equal(opts.size,1);made.boxes++;return mesh(name)}},StandardMaterial:class{constructor(name){this.name=name;made.materials++}dispose(){made.disposedMaterials++}},Color3:class{constructor(...rgb){this.rgb=rgb}}};
test('pool keeps one shared geometry and one material per type, resets transforms and caps live objects',()=>{
 const p=createJungleDebrisPool(B,{},2);
 const a=p.take('juk',[.7,.48,.15],3.5,[1,2,3]),b=p.take('juk',[.7,.48,.15],6.1,[4,5,6]);
 assert.ok(a&&b);assert.equal(a.material,b.material);assert.equal(made.boxes,1);assert.equal(made.clones,2);assert.equal(made.materials,1);
 assert.equal(p.take('juk',[.7,.48,.15],4,[0,0,0]),null);
 assert.deepEqual([a.m.scaling.x,a.m.position.y,a.m.rotation.y],[3.5,2,0]);a.m.rotation.set(1,2,3);
 assert.equal(p.release(a.m),true);assert.equal(a.m.enabled,false);assert.equal(p.release(a.m),false);
 const c=p.take('lord',[.35,.48,.3],4,[7,8,9]);assert.equal(c.m,a.m);assert.notEqual(c.material,b.material);assert.deepEqual([c.m.scaling.x,c.m.rotation.x,c.m.rotation.y,c.m.position.z],[4,0,0,9]);
 assert.equal(made.clones,2);assert.equal(made.materials,2);assert.deepEqual(p.info(),{active:2,free:0,meshes:2,materials:2,template:true});
 p.reset();assert.equal(c.m.enabled,false);assert.equal(b.m.enabled,false);assert.equal(p.info().active,0);assert.equal(p.info().free,2);
 p.dispose();assert.equal(made.disposedMeshes,3);assert.equal(made.disposedMaterials,2);assert.equal(p.take('juk',[1,0,0],3,[0,0,0]),null);p.dispose();
});
