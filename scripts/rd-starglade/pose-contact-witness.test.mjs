import assert from 'node:assert/strict';
import fs from 'node:fs';import vm from 'node:vm';
import {createHash} from 'node:crypto';
import {compileSoleWitness,auditPoseContacts} from './pose-contact-witness.mjs';
const file=f=>fs.readFileSync(new URL(f,import.meta.url)),sha=b=>createHash('sha256').update(b).digest('hex');
const model=file('../../arena/apk-minion.js'),loader=file('../../arena/mesh-loader.js');
assert.equal(sha(model),'83b5157a17f48b34f91c9ca2ea53315d3bc4efb7f798ac07ce58a828649032ea');assert.equal(sha(loader),'4b70809de2d3f71a47ecbccbe0892f57c9e5497d6046fa653050c36a9d7bd994');
vm.runInThisContext(loader.toString());globalThis.window=globalThis;vm.runInThisContext(model.toString());
const m=LCMesh.parse(LCMesh.from64(LC_MINION_GLTF),true),rest=m.frame('idle',0);assert.equal(m.triangles,3237);
// Confirm exact named feet via original GLB primitive order manifest (already audited from source).
const raw=Buffer.from(LC_MINION_GLTF,'base64'),doc=JSON.parse(raw.subarray(20,20+raw.readUInt32LE(12)).toString());let offset=0;const feet=[];for(const node of doc.nodes)if(node.mesh!==undefined)for(const pr of doc.meshes[node.mesh].primitives){const count=doc.accessors[pr.indices].count;if(/^Foot\.[LR]$/.test(node.name))feet.push({id:node.name,vertices:Array.from({length:count},(_,k)=>offset+k)});offset+=count;}assert.equal(offset,3237*3);
assert.equal(feet.length,2);assert.deepEqual(feet.map(f=>f.vertices.length),[99,102]);
const s=compileSoleWitness(rest,{stride:6,axis:2,feet,soleBand:.035});assert(s.ok,s.reason);
const clips={};for(const [clip,count] of [['idle',1],['walk',24],['run',24],['attack',6]]){const f=Array.from({length:count},(_,k)=>({time:k/count,pose:m.frame(clip,k/count)}));const a=auditPoseContacts(s,f,{contactTolerance:.055,penetrationTolerance:.035});assert(a.ok,a.reason);clips[clip]=a.summary;}
const synth=[0,0,0,1,0,0,0,1,0,1,1,1,2,2,1],w=compileSoleWitness(synth,{feet:[{id:'foot',vertices:[0,1,2]}]});assert(w.ok);
const bad=synth.slice();bad[11]=-.2;
const q=auditPoseContacts(w,[{time:0,pose:bad}]);assert(q.ok);assert.equal(q.summary.nonFootLowestFrames,1);assert.equal(q.summary.soleGapFrames,1);assert.ok(q.summary.worstNamedSoleGap>.19);
let shifted=synth.slice();for(let i of [0,3,6])shifted[i]-=1;
const a=auditPoseContacts(w,[{time:0,pose:synth,stance:['foot'],root:[0,0,0],yaw:0},{time:1,pose:shifted,stance:['foot'],root:[1,0,0],yaw:0}]);assert.ok(a.summary.explicitStanceDrift.foot<1e-12);
const slip=auditPoseContacts(w,[{time:0,pose:synth,stance:['foot'],root:[0,0,0],yaw:0},{time:1,pose:synth,stance:['foot'],root:[1,0,0],yaw:0}]);assert.ok(Math.abs(slip.summary.explicitStanceDrift.foot-1)<1e-12);
assert.equal(auditPoseContacts(w,[{time:0,pose:synth,stance:['foot']}]).ok,false);
assert.equal(auditPoseContacts(w,[{time:0,pose:[1,2,3]}]).ok,false);
assert.equal(compileSoleWitness(rest,{stride:6,feet:[{id:'bad',vertices:[999999]}]}).ok,false);
const report={status:'SOURCE_OFFLINE_WITNESS_PASS',sourceSHA256:sha(model),loaderSHA256:sha(loader),actualClipSamples:55,actualTriangles:m.triangles,namedFeet:s.witness.map(x=>({id:x.id,soleCorners:x.vertices.length,restMin:x.restMinimum})),clips,contractTests:6,sourceGeometryUnchanged:true,noActualStanceInput:true,gameplayRootUnchanged:true};
fs.writeFileSync(new URL('pose-contact-validation.json',import.meta.url),JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));
