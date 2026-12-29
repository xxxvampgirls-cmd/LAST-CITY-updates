import test from 'node:test';import assert from 'node:assert/strict';
import {perspectiveTargets,validatePerspectiveManifest,warmPerspectiveMaterialOwners,installPerspectiveOwnerTrace} from './classic-1811-perspective-owner-preflight.mjs';
const B={Camera:{ORTHOGRAPHIC_CAMERA:1,PERSPECTIVE_CAMERA:0}},mkOwner=(i)=>({meshName:'mesh'+i,materialName:'mat'+i,materialClass:i?'PBRMaterial':'StandardMaterial',useInstances:!!i,thinInstances:!!i,visibility:1,receiveShadows:true,vertexColor:true,vertexAlpha:false});
const rows=perspectiveTargets.map((signature,i)=>({signature,owner:mkOwner(i),options:{family:i?'pbr':'default',defines:'#define CAMERA_PERSPECTIVE\n#define NORMAL'}}));
function fixture(fail=false){
 const camera={mode:1,projections:0,getProjectionMatrix(){this.projections++}},calls=[];
 const meshes=rows.map((r,i)=>{const d=r.owner,mesh={name:d.meshName,visibility:.8,receiveShadows:true,useVertexColors:true,hasVertexAlpha:false,thinInstanceCount:0,_thinInstanceDataStorage:{matrixData:new Float32Array(16)}};Object.defineProperty(mesh,'hasThinInstances',{get(){return this.thinInstanceCount>0}});
  mesh.material={name:d.materialName,getClassName:()=>d.materialClass,async forceCompilationAsync(m,o){calls.push({name:m.name,mode:camera.mode,visibility:m.visibility,thin:m.thinInstanceCount,use:o.useInstances});if(fail&&i===0)throw Error('mock compile failure')}};
  return mesh;
 });
 const scene={activeCamera:camera,meshes,getEngine:()=>({isWebGPU:false})},retention={entered:0,left:0,async withStandard(fn){this.entered++;try{return await fn()}finally{this.left++}}};
 return {camera,meshes,calls,scene,retention};
}
test('manifest demands exact both target hashes, family and positive perspective define; refuses ambiguous owner',()=>{
 assert.ok(validatePerspectiveManifest(rows));assert.equal(validatePerspectiveManifest(rows.slice(0,1)),null);
 assert.equal(validatePerspectiveManifest(rows.map(r=>({...r,options:{...r.options,defines:'#define CAMERA_ORTHOGRAPHIC'}}))),null);
 assert.equal(validatePerspectiveManifest(rows.map(r=>({...r,options:{...r.options,defines:'#define NOT_CAMERA_PERSPECTIVE'}}))),null);
 assert.equal(validatePerspectiveManifest([...rows,{...rows[0],owner:{...rows[0].owner,meshName:'other'}}]),null);
});
test('no manifest and ambiguous actual owner do not enter camera mode or compile',async()=>{
 const f=fixture();let r=await warmPerspectiveMaterialOwners(B,f.scene,f.camera,f.retention,null);assert.equal(r.active,false);assert.equal(f.calls.length,0);assert.equal(f.camera.projections,0);
 f.scene.meshes.push(f.meshes[0]);r=await warmPerspectiveMaterialOwners(B,f.scene,f.camera,f.retention,rows);assert.equal(r.active,false);assert.equal(f.camera.mode,1);assert.equal(f.retention.entered,0);
});
test('compile exactly two existing owner materials in perspective and restore visibility/count/mode, no verified claim',async()=>{
 const f=fixture(),r=await warmPerspectiveMaterialOwners(B,f.scene,f.camera,f.retention,rows);
 assert.equal(r.active,true);assert.equal(r.attempted,2);assert.equal(r.verified,false);
 assert.deepEqual(f.calls,[{name:'mesh0',mode:0,visibility:1,thin:0,use:false},{name:'mesh1',mode:0,visibility:1,thin:1,use:true}]);
 assert.equal(f.camera.mode,1);assert.equal(f.camera.projections,2);assert.ok(f.meshes.every(m=>m.visibility===.8&&m.thinInstanceCount===0));assert.equal(f.retention.entered,1);assert.equal(f.retention.left,1);
});
test('one compile failure still restores state, records failure and second owner; no unsupported buffer',async()=>{
 const f=fixture(true),r=await warmPerspectiveMaterialOwners(B,f.scene,f.camera,f.retention,rows);assert.equal(r.errors.length,1);assert.equal(r.attempted,2);assert.equal(f.camera.mode,1);assert.ok(f.meshes.every(m=>m.visibility===.8&&m.thinInstanceCount===0));assert.equal(f.retention.left,1);
 f.meshes[1]._thinInstanceDataStorage.matrixData=new Float32Array(0);
 const r2=await warmPerspectiveMaterialOwners(B,f.scene,f.camera,f.retention,rows);assert.equal(r2.active,false);
});
test('trace only returns known target links and cleanup restores originals even for material prototypes',()=>{
 const gl={shaderSource(){},attachShader(){},linkProgram(){}},eng={_gl:gl,createEffect(){const p={},s={},t={};gl.shaderSource(s,'vertex');gl.shaderSource(t,'fragment');gl.attachShader(p,s);gl.attachShader(p,t);gl.linkProgram(p);return 'effect'}};
 const materialProto={isReadyForSubMesh(m,s,i){return eng.createEffect('default',{defines:'#define CAMERA_PERSPECTIVE'})}};
 const mat=Object.assign(Object.create(materialProto),{name:'mat',getClassName:()=> 'StandardMaterial'}),mesh={name:'mesh',material:mat};
 const old=eng.createEffect,link=gl.linkProgram;
 const trace=installPerspectiveOwnerTrace({getEngine:()=>eng,materials:[mat],meshes:[mesh]});assert.ok(trace.active);assert.equal(mat.isReadyForSubMesh(mesh,null,true),'effect');assert.equal(trace.rows.length,0);
 trace.dispose();assert.equal(eng.createEffect,old);assert.equal(gl.linkProgram,link);assert.equal(Object.hasOwn(mat,'isReadyForSubMesh'),false);trace.dispose();
});
