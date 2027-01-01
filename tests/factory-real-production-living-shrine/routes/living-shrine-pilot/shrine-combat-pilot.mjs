// Exact visual-only Temple1 pilot in existing lab. Never writes gameplay state.
import {parseShrineSegments} from './shrine-segment-loader.mjs';
import {splitShrineWalls} from './shrine-wall-fracture.mjs';
import {Destruction} from './destruction-core.mjs';
export const SHRINE=Object.freeze({asset:'shrine',id:'ordinary-shrine-west',x:724.1256185494964,z:551.4446459656789,visualRadius:28.48,radius:32,sourceSHA:'24f8bf8db690b266922bdc0763abe562458e946f029300fc961089e7c741e75b',matrix:Object.freeze([-8.346546743901408,0,2.8144140197440595,0,0,8.808278425587098,0,0,-2.8144140197440595,0,-8.346546743901408,0,724.7156192933631,28.4364851522496,553.1943774384025,1])});
const near=(a,b,e=1e-6)=>Number.isFinite(a)&&Math.abs(a-b)<=e;
const fail=s=>{throw Error('Temple1 visual pilot: '+s)};
const roleStarts=[0,12,24,36,6452,6652];
const roleFace=f=>roleStarts.some(s=>f>=s&&f<s+12);
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const toWorld=(p,M)=>[M[0]*p[0]+M[8]*p[2]+M[12],M[5]*p[1]+M[13],M[2]*p[0]+M[10]*p[2]+M[14]];
function toLocal(p,M){const X=p.x-M[12],Z=p.y-M[14],det=M[0]*M[10]-M[2]*M[8];return [(X*M[10]-Z*M[8])/det,(Z*M[0]-X*M[2])/det]}
export function sourceArrays(source){
 const positions=new Float32Array(13673*3),normals=new Float32Array(13673*3),colors=new Float32Array(13673*4),indices=new Uint16Array(6676*3),allowed=new Set(),bottom=new Set();
 let lo=Infinity,hi=-Infinity;
 for(const p of source.parts)for(let i=0;i<p.sourceVertices.length;i++){const v=p.sourceVertices[i];const xyz=p.positions.slice(i*3,i*3+3).map((q,j)=>q+p.center[j]);positions.set(xyz,v*3);normals.set(p.normals.slice(i*3,i*3+3),v*3);colors.set(p.colors.slice(i*4,i*4+4),v*4);lo=Math.min(lo,positions[v*3+1]);hi=Math.max(hi,positions[v*3+1]);}
 for(const p of source.parts)for(let j=0;j<p.sourceFaces.length;j++){const f=p.sourceFaces[j],vv=p.indices.slice(j*3,j*3+3).map(i=>p.sourceVertices[i]);indices.set(vv,f*3);if(roleFace(f)){
  for(const v of vv)if(near(positions[v*3+1],0))allowed.add(v);
  if(vv.every(v=>near(positions[v*3+1],0)))vv.forEach(v=>bottom.add(v));
 }}
 const pigment=(c,y)=>Math.fround(Math.pow(Math.max(0,c),.46)*(.74+.27*Math.min(1,(y-lo)/(hi-lo)*1.8)));
 for(let v=0;v<13673;v++)for(let k=0;k<3;k++)colors[v*4+k]=pigment(colors[v*4+k],positions[v*3+1]);
 return {positions,normals,colors,indices,pigment,allowed,bottom};
}
function exactArray(a,b){return a?.length===b?.length&&Array.from(a).every((v,i)=>v===b[i])}
function checkGround(source,native,q,witness){
 if(!q?.ok||!q.sites?.has(SHRINE.id)||q.sites.size!==2||!q.sites.get(SHRINE.id).every((v,j)=>near(v,SHRINE.matrix[j],.003))||q.report?.triangles!==6676||q.report.vertices!==13673||q.report.roles?.length!==6||!q.report.roles.every(r=>r.bySite?.length===2&&r.bySite.every(s=>s.maxGap<-.30&&s.topClearance>=.30)))fail('existing fitted pair authority unavailable');
 if(!witness?.ok||witness.siteId!==SHRINE.id||witness.triangles!==6676||witness.vertices!==13673||witness.matrix?.length!==16||!witness.matrix.every((v,j)=>near(v,Math.fround(SHRINE.matrix[j]),.003))||witness.roles?.length!==6||!witness.roles.every(r=>r.maxGap<-.30&&r.topClearance>=.30))fail('actual opaque contact witness unavailable');
 const original=sourceArrays(source);
 for(const name of ['positions','normals','colors','indices'])if(!exactArray(native?.[name],q.data?.[name]))fail('live mesh differs from accepted pair '+name);
 if(native.uvs?.length||!exactArray(native.indices,original.indices)||!exactArray(native.colors,original.colors)||native.positions.length!==original.positions.length||native.normals.length!==original.normals.length)fail('source attributes/material pigment drift');
 let changes=0;
 for(let i=0;i<native.positions.length;i++){const v=Math.floor(i/3),y=i%3===1,q=native.positions[i];if(q!==original.positions[i]){if(!y||!original.allowed.has(v)||q>0||q< -1.65)fail('unapproved lower extension');changes++;}if(native.normals[i]!==original.normals[i]&&(!original.bottom.has(v)||!Number.isFinite(native.normals[i])))fail('unapproved normal');}
 for(const v of original.bottom){const l=Math.hypot(...native.normals.slice(v*3,v*3+3));if(!near(l,1,1e-3))fail('fitted bottom normal drift');}
 if(changes!==q.report.changedPositionComponents||!changes)fail('ground change count drift');
 return original;
}
function retainNative(p,native){
 const xyz=p.sourceVertices.map(v=>Array.from(native.positions.slice(v*3,v*3+3))),lo=xyz[0].map((_,k)=>Math.min(...xyz.map(q=>q[k]))),hi=xyz[0].map((_,k)=>Math.max(...xyz.map(q=>q[k]))),center=lo.map((q,k)=>(q+hi[k])/2);
 return {...p,center,bounds:lo.map((q,k)=>hi[k]-q),positions:xyz.flatMap(q=>q.map((v,k)=>v-center[k])),normals:p.sourceVertices.flatMap(v=>Array.from(native.normals.slice(v*3,v*3+3))),colors:p.sourceVertices.flatMap(v=>Array.from(native.colors.slice(v*4,v*4+4)))};
}
export async function prepareShrineVisual({bytes,manifest,native,groundResult,contactWitness,groundWorld,material}){
 if(typeof groundWorld!=='function'||!material||material.name!==undefined&&typeof material.name!=='string')fail('existing material or native ground missing');
 const source=await parseShrineSegments(bytes,manifest),orig=checkGround(source,native,groundResult,contactWitness),split=splitShrineWalls(source),M=Array.from(contactWitness.matrix);
 const parts=split.parts.map(p=>!p.generatedFrom?retainNative(p,native):({...p,colors:Float32Array.from(p.colors,(v,i)=>i%4===3?1:orig.pigment(v,p.positions[Math.floor(i/4)*3+1]+p.center[1]))}));
 if(parts.length!==293||parts.reduce((n,p)=>n+p.indices.length/3,0)!==7084)fail('fracture recipe drift');
 const ground=(x,z)=>{const w=toWorld([x,0,z],M),y=groundWorld(w[0],w[2]);if(!Number.isFinite(y))fail('native ground outside measured extent');return (y-M[13])/M[5];};
 for(const p of parts.filter(p=>p.anchored))ground(p.center[0],p.center[2]);
 return {parts,matrix:M,material,visualOnly:true,sourceSHA:source.sourceSha256,solver:new Destruction({parts,mode:'adaptive',maxBodies:48,maxPairs:180,ground}),budget:{intactSourceTriangles:6676,breakableTriangles:7084,addedTriangles:408,maxBodies:48,maxPairs:180,maxReplacementBatches:3,newMaterials:0,newTextures:0}};
}
// Selection uses only the exact ordinary rock's existing gameplay segment predicate.
// No target lists, HP, nav or visibility effects are changed. Other blockers reject.
function segmentD(a,b,p){const dx=b.x-a.x,dy=b.y-a.y,d=dx*dx+dy*dy,t=d?clamp(((p.x-a.x)*dx+(p.y-a.y)*dy)/d,0,1):0;return Math.hypot(a.x+dx*t-p.x,a.y+dy*t-p.y)}
export function previewCoverResistance({origin,target,energy,capacity,rocks,isLegal,isVisible}){
 if(![energy,capacity].every(v=>Number.isFinite(v)&&v>=0)||!origin||!target||typeof isLegal!=='function'||typeof isVisible!=='function'||!isLegal(origin)||!isLegal(target)||!isVisible(target)||Math.hypot(origin.x-target.x,origin.y-target.y)>190)return {ok:false};
 const hits=rocks.filter(p=>segmentD(origin,target,p)<p.r*.82);
 if(hits.length!==1||hits[0].x!==SHRINE.x||hits[0].y!==SHRINE.z||hits[0].r!==32)return {ok:false};
 return {ok:true,previewOnly:true,absorbed:Math.min(energy,capacity),residual:Math.max(0,energy-capacity),originalLOSBlocked:true,gameplayDamageUnchanged:true};
}
export function createShrineCombatPilot(prepared,{isLegalCastOrigin,isSiteVisible,rocks}){
 if(!prepared?.visualOnly||prepared.sourceSHA!==SHRINE.sourceSHA||typeof isLegalCastOrigin!=='function'||typeof isSiteVisible!=='function'||!Array.isArray(rocks)||rocks.filter(p=>p.x===SHRINE.x&&p.y===SHRINE.z&&p.r===32).length!==1)fail('existing site/cast authority required');
 let pending=null,seen=new Set(),disabled=false;
 function nearest(origin,reach){const [lx,lz]=toLocal(origin,prepared.matrix),c=[];
  for(const p of prepared.parts){if(p.tier!==0||p.subkind!=='wall-panel'||prepared.solver.byId.get(p.id)?.status!=='fixed')continue;
   const x=clamp(lx,p.center[0]-p.bounds[0]/2,p.center[0]+p.bounds[0]/2),z=clamp(lz,p.center[2]-p.bounds[2]/2,p.center[2]+p.bounds[2]/2),[wx,,wz]=toWorld([x,p.center[1],z],prepared.matrix),target={x:wx,y:wz},distance=Math.hypot(wx-origin.x,wz-origin.y);
   if(distance<=reach&&rocks.filter(r=>segmentD(origin,target,r)<r.r*.82).every(r=>r.x===SHRINE.x&&r.y===SHRINE.z&&r.r===32))c.push({id:p.id,distance,point:[lx,p.center[1],lz]});
  }return c.sort((a,b)=>a.distance-b.distance||a.id.localeCompare(b.id))[0];
 }
 return {
  acceptCast(e){if(disabled||pending||e?.team!==0||e.hero!==4||e.ultimate!=='Солнечная вспышка'||e.local!==true||e.duel||e.valid!==true||typeof e.token!=='string'||seen.has(e.token)||!near(e.impact-e.born,.18)||!near(e.reach,190)||!e.origin||!isLegalCastOrigin(e.origin)||!isSiteVisible(SHRINE))return {ok:false};
   const target=nearest(e.origin,e.reach);if(!target)return {ok:false};pending={...e,origin:{...e.origin},target};seen.add(e.token);return {ok:true,target:target.id};},
  advance(time,{live,valid,duel=false}={}){if(disabled||!pending||!Number.isFinite(time)||time+1e-9<pending.impact)return null;const e=pending;pending=null;if(!live||!valid||duel||!isLegalCastOrigin(e.origin)||!isSiteVisible(SHRINE))return {ok:false};
   const t=nearest(e.origin,e.reach);if(!t||t.id!==e.target.id)return {ok:false};const r=prepared.solver.hit(t.id,1,t.point);
   // In the renderer replace only this exact thin instance after first hit.
   // Hide that instance's original emissive windows, not its mirror. Rubble batches
   // remain cosmetic and must never change original rock/cover/nav authority.
   return {ok:r.hit,visualOnly:true,token:e.token,target:t.id,detached:r.detached,originalInstance:'ordinary-shrine-west',suppressOriginalWestWindows:r.hit,keepRubbleCollision:true,groundTraceOrigin:e.origin,stats:prepared.solver.snapshot().stats};},
  stepVisual(dt){if(disabled)return null;try{prepared.solver.step(dt);return prepared.solver.snapshot()}catch(e){disabled=true;pending=null;prepared.solver.reset();return {ok:false,restoreOriginal:true,reason:e.message};}},
  reset(){pending=null;seen.clear();disabled=false;prepared.solver.reset()},snapshot(){return prepared.solver.snapshot()}
 };
}
