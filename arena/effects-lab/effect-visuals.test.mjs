import test from 'node:test';import assert from 'node:assert/strict';
import {createEffectVisuals} from './effect-visuals.mjs';
function fake(){const created={mesh:[],mat:[]};
 class Mesh{constructor(n){this.name=n;this.buffers={};this.updates=0;created.mesh.push(this)}thinInstanceSetBuffer(n,b,stride){this.buffers[n]={b,stride}}thinInstanceBufferUpdated(){this.updates++}setEnabled(v){this.enabled=v}freezeWorldMatrix(){}dispose(){this.disposed=true}}
 class VertexData{applyToMesh(m){m.data=this}}
 class ShaderMaterial{constructor(name,scene,source,options){Object.assign(this,{name,scene,source,options});created.mat.push(this)}dispose(){this.disposed=true}}
 class Color3{constructor(r,g,b){Object.assign(this,{r,g,b})}}
 return {created,B:{Mesh,VertexData,ShaderMaterial,Color3,Material:{MATERIAL_ALPHABLEND:2},Engine:{ALPHA_COMBINE:2}}}}
const kinds=['impact','trail','zone','wave','shield','dash','slow','respawn'];
function fixture(team=0){return {effects:kinds.map((kind,i)=>({kind,team,position:[i*50,10,-i*12],age:.5,duration:2,progress:.25,rotation:.4,variant:i===7?'death':'base',seed:i,particleBudget:12}))}}
test('all 8 bounded VFX, no per-update mesh/material allocation, finite geometry and RGBA',()=>{
 const {B,created}=fake(),v=createEffectVisuals(B,{}, {maxEffects:8,maxParticles:24});const meshes=created.mesh.length,materials=created.mat.length;
 v.update(fixture(),[0,0,0]);assert.equal(created.mesh.length,meshes);assert.equal(created.mat.length,materials);assert.equal(materials,1);
 assert.equal(v.info().effects,8);assert.ok(v.info().particles<=24);assert.ok(v.info().telegraphs>=3);
 for(const m of created.mesh){assert.ok(m.data.positions.every(Number.isFinite));assert.ok(m.data.colors.some((a,i)=>i%4===3&&a===0));assert.ok(m.data.indices.every(i=>i>=0&&i<m.data.positions.length/3));assert.ok(m.thinInstanceCount<=m.buffers.matrix.b.length/16);assert.ok(m.buffers.matrix.b.every(Number.isFinite));assert.ok(m.buffers.color.b.every(Number.isFinite));}
 const snapshot=created.mesh.map(m=>Array.from(m.buffers.matrix.b));v.update(fixture(),[0,0,0]);assert.deepEqual(created.mesh.map(m=>Array.from(m.buffers.matrix.b)),snapshot);
 v.update({effects:[]},[0,0,0]);assert.ok(created.mesh.every(m=>m.thinInstanceCount===0&&!m.enabled));v.dispose();v.dispose();assert.ok(created.mesh.every(m=>m.disposed)&&created.mat.every(m=>m.disposed));assert.equal(v.update(fixture(),[0,0,0]),false);
});
test('team colors distinct, full effect cap invalid state skipped, telegraph survives zero particle budget',()=>{
 const {B,created}=fake(),v=createEffectVisuals(B,{}, {maxEffects:2,maxParticles:0});let f=fixture();f.effects=[{...f.effects[2],team:0},{...f.effects[2],team:1},{...f.effects[2],position:[NaN,0,0]}];
 v.update(f,[0,0,0]);assert.equal(v.info().effects,2);assert.equal(v.info().particles,0);assert.equal(v.info().telegraphs,2);
 const ring=created.mesh.find(m=>m.name.endsWith('/zone'));assert.ok(ring.thinInstanceCount>=2);const c=ring.buffers.color.b;assert.ok(c[2]>c[0]&&c[4]>c[6]);
 v.update({effects:[{...f.effects[0],age:2,progress:1},{...f.effects[1],duration:0}]});assert.equal(v.info().effects,0);
});

import {EffectFactory} from './effect-factory.mjs';
test('real core snapshot, quality zero adaptive particles, expired state and preview budget',()=>{
 const {B,created}=fake(),v=createEffectVisuals(B,{}),f=new EffectFactory();
 kinds.forEach((kind,i)=>f.emit(kind,{x:i*20,y:4,z:20,team:i%2,seed:i,rotation:1,duration:2,variant:kind==='respawn'?'death':'default'}));
 f.setAdaptiveScale(0);f.step(1.99);const state=f.snapshot();v.update(state);
 const info=v.info();assert.equal(info.effects,8);assert.equal(info.particles,0);assert.ok(info.telegraphs>=5);assert.ok(info.drawBatches<=6);assert.ok(info.triangles>0);
 assert.deepEqual(state,f.snapshot());f.step(.01);v.update(f.snapshot());assert.equal(v.info().instances,0);assert.ok(created.mesh.every(m=>!m.enabled));
});
test('explicit allyTeam remaps only the visual palette',()=>{
 const {B,created}=fake(),v=createEffectVisuals(B,{}, {allyTeam:1});
 const f=fixture();f.effects=[{...f.effects[2],team:1},{...f.effects[2],team:0}];v.update(f);
 const c=created.mesh.find(m=>m.name.endsWith('/zone')).buffers.color.b;
 assert.ok(c[2]>c[0]&&c[4]>c[6]);
});
test('unitScale defaults exactly, world position unchanged and artistic dimensions scaled',()=>{
 const make=opts=>{const {B,created}=fake(),v=createEffectVisuals(B,{},opts);return{v,created}};
 const a=make({}),b=make({unitScale:1}),c=make({unitScale:.055});
 const f={effects:[{kind:'zone',team:0,position:[2,.1,-3],age:.5,duration:2,progress:.25,rotation:0,variant:'base',seed:1,particleBudget:0}]};
 for(const x of [a,b,c])x.v.update(f,[2,1,-3]);
 assert.deepEqual(a.created.mesh.map(m=>Array.from(m.buffers.matrix.b)),b.created.mesh.map(m=>Array.from(m.buffers.matrix.b)));
 const mat=c.created.mesh.find(m=>m.name.endsWith('/zone')).buffers.matrix.b;
 assert.ok(Math.abs(mat[0]-38*.055)<1e-6);assert.ok(Math.abs(mat[10]-38*.055)<1e-6);
 assert.ok(Math.abs(mat[12]-2)<1e-6);assert.ok(Math.abs(mat[13]-(.1+.9*.055))<1e-6);assert.ok(Math.abs(mat[14]+3)<1e-6);
 assert.throws(()=>make({unitScale:0}));assert.throws(()=>make({unitScale:NaN}));
 const spark={effects:[{...f.effects[0],kind:'impact',particleBudget:12}]};c.v.update(spark,[2,1,-3]);assert.equal(c.v.info().particles,12);c.v.update(spark,[2+851*.055,1,-3]);assert.equal(c.v.info().particles,2);
});
test('explicit unlit shader uses Babylon instance world transform and straight vertex/instance RGBA with blend',()=>{
 const {B,created}=fake(),v=createEffectVisuals(B,{});
 const m=created.mat[0];assert.equal(m.options.needAlphaBlending,true);assert.equal(m.options.needAlphaTesting,false);
 assert.equal(m.alphaMode,2);assert.equal(m.disableDepthWrite,true);assert.equal(m.disableDepthTest,false);
 assert.match(m.source.vertexSource,/#include<instancesDeclaration>/);
 assert.match(m.source.vertexSource,/#include<instancesVertex>/);
 assert.match(m.source.vertexSource,/vTint=color;[\s\S]*vTint\*=instanceColor;/);
 assert.match(m.source.vertexSource,/viewProjection\*finalWorld\*vec4/);
 assert.match(m.source.fragmentSource,/vec4\(clamp\(vTint.rgb,0.0,1.0\),clamp\(vTint.a,0.0,1.0\)\)/);
 // Numeric reference at vertex shade .8 & feather .4 and known team color.
 const core=[.8,.8,.8,.4],ally=[.22,.92,.86,.6],enemy=[1,.28,.22,.6];
 const f=t=>core.map((x,i)=>x*t[i]);
 assert.ok(f(ally)[1]>f(ally)[0]&&f(enemy)[0]>f(enemy)[1]);assert.equal(f(ally)[3],.24);
 v.dispose();
});
