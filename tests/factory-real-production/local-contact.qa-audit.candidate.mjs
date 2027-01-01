// Preview-only bundle of independently reviewed local visible defect corrections.
// No R6 ruin foundation or pending outlet changes. Optional private R7 review stages only after exact R6 success.
import {prepareEdgeContinuityR6,R6_SECTORS} from './edge-continuity-r6.mjs';
import {buildLairRecess} from './lair-recess.mjs';
import {fitShoulderWings} from './shoulder-wing.mjs';
import {terrainIndex} from './terrain-sampler.mjs';
import {captureExteriorSupportInventory} from './exterior-native-support-inventory.mjs';
import {createLocalContactSourceAudit} from './local-contact-source-audit.mjs';
const terrainKeys=['positions','indices','uvs','normals'],archKeys=['positions','indices','colors','normals'];
const vertexKinds={positions:'position',indices:'indices',uvs:'uv',normals:'normal',colors:'color'};
export function eligibleLocalContact({world,terrain,mobile,quality,requested}){return requested===true&&world?.index===0&&world.size===3000&&terrain?.n===128&&mobile===true&&quality==='Ultra';}
function getUnique(scene,name,n=1){const ms=scene.meshes.filter(m=>m.name===name);if(ms.length!==n)throw Error('expected existing mesh count '+name);return n===1?ms[0]:ms}
function read(mesh,keys){const actual=mesh.getVerticesDataKinds().slice().sort(),expected=keys.filter(k=>k!=='indices').map(k=>vertexKinds[k]).sort();if(actual.join(',')!==expected.join(','))throw Error('unexpected vertex streams '+mesh.name);
 if(mesh.thinInstanceCount||mesh.geometry?.meshes?.length!==1||!mesh.material)throw Error('mesh not exclusively owned static geometry '+mesh.name);
 return Object.fromEntries(keys.map(k=>[k,Array.from(k==='indices'?mesh.getIndices():mesh.getVerticesData(vertexKinds[k]))]));}
function same(a,b,keys){return keys.every(k=>a[k]?.length===b[k]?.length&&a[k].every((v,i)=>v===b[k][i]))}
function makeRecord(mesh,old,next,keys){if(!keys.every(k=>next[k]?.length&&next[k].every(Number.isFinite)))throw Error('candidate data invalid '+mesh.name);return {mesh,old,next,keys,geometry:mesh.geometry,material:mesh.material,world:Array.from(mesh.getWorldMatrix().m)}}
export function prepareLocalContactBundle({B,scene,terrain,sourceRows,world}){
 try{
 if(world?.index!==0||world.size!==3000||terrain?.n!==128)return {ok:false,reason:'unsupported world/profile'};
 const shelf=getUnique(scene,'valley shelf'),tiles=Object.fromEntries(R6_SECTORS.map(x=>[x.name,getUnique(scene,x.name)])),arch=getUnique(scene,'night hunt connected stone lairs'),shoulders=getUnique(scene,'night hunt mountain shoulder',2);
 const tileData=Object.fromEntries(Object.entries(tiles).map(([name,m])=>[name,read(m,terrainKeys)])),shelfData=read(shelf,terrainKeys),archData=read(arch,archKeys),shoulderData=shoulders.map(m=>read(m,terrainKeys));
 const r=prepareEdgeContinuityR6({terrain,shelf:shelfData,tiles:tileData,sourceRows,world}),a=buildLairRecess(archData),w=fitShoulderWings({terrain,sourceRows,shoulders:shoulderData});
 if(!r.ok||!a.ok||!w.ok)return {ok:false,reason:'local contact source guard rejected',details:{perimeter:r.reason,arch:a.reason,wings:w.reason}};
 const records=[...r.tiles.map(g=>makeRecord(tiles[g.name],tileData[g.name],g,terrainKeys)),makeRecord(shelf,shelfData,r.shelf,terrainKeys),makeRecord(arch,archData,a,archKeys),...shoulders.map((m,i)=>makeRecord(m,shoulderData[i],w.shoulders[i],terrainKeys))];
 return {ok:true,records,report:{perimeter:r.report,arch:a.report,wings:w.report,scope:'reviewed local shelf/panel/notch corrections only'}};
 }catch(e){return {ok:false,reason:String(e.message||e)}}
}
function set(B,r,g){const d=new B.VertexData();for(const k of r.keys)d[k]=g[k];d.applyToMesh(r.mesh);r.mesh.refreshBoundingInfo(true);}
export function applyLocalContactBundle(B,prepared){
 if(!prepared?.ok)return {ok:false,reason:'bundle not source-verified'};
 const changed=[];
 try{
 // Validate all source arrays and scene identities before the first write.
 for(const r of prepared.records)if(r.mesh.geometry!==r.geometry||r.mesh.material!==r.material||!same(read(r.mesh,r.keys),r.old,r.keys)||Array.from(r.mesh.getWorldMatrix().m).some((v,i)=>v!==r.world[i]))throw Error('live source drift '+r.mesh.name);
 for(const r of prepared.records){changed.push(r);set(B,r,r.next);if(r.mesh.material!==r.material||Array.from(r.mesh.getWorldMatrix().m).some((v,i)=>v!==r.world[i]))throw Error('geometry identity drift '+r.mesh.name);}
 return {ok:true,report:prepared.report,records:prepared.records.map(r=>({name:r.mesh.name,indices:r.mesh.getTotalIndices(),material:r.material.name}))};
 }catch(e){
 let restorationErrors=[];for(const r of changed.reverse())try{set(B,r,r.old);r.mesh.material=r.material;if(!same(read(r.mesh,r.keys),r.old,r.keys))throw Error('restore data mismatch');}catch(err){restorationErrors.push(String(err.message||err));}
 return {ok:false,reason:String(e.message||e),restorationErrors};
 }
}

// Stage R7 from already-applied exact R6. Never re-capture changed terrain;
// sourceRows must be same pre-mutation inventory used by the R6 guard.
export function prepareLairArtReview({scene,world,terrain,sourceRows,r6Prepared,r6Result,lairArtModules}){
 try{
  if(world?.index!==0||world.size!==3000||terrain?.n!==128||!r6Prepared?.ok||!r6Result?.ok||r6Result.report?.arch?.newTriangles!==218||r6Result.report?.perimeter?.sourcePoints!==16301)return {ok:false,reason:'exact R6 contact required'};
  const arch=getUnique(scene,'night hunt connected stone lairs'),shoulders=getUnique(scene,'night hunt mountain shoulder',2),tiles=Object.fromEntries(R6_SECTORS.map(s=>[s.name,getUnique(scene,s.name)]));
  const verify=(mesh,keys,indices)=>{const g=read(mesh,keys),r=r6Prepared.records.find(q=>q.mesh===mesh);if(!r||g.indices.length!==indices||mesh.geometry!==r.geometry||mesh.material!==r.material||Array.from(mesh.getWorldMatrix().m).some((v,i)=>v!==r.world[i]))throw Error('R6 mesh/source identity '+mesh.name);
   // Babylon may retain original JS Number arrays or Float32Array CPU streams.
   // Match its actual representation exactly, not an arbitrary tolerance.
   if(!keys.every(k=>{const fp32=k!=='indices'&&mesh.getVerticesData(vertexKinds[k]) instanceof Float32Array;return g[k].length===r.next[k].length&&g[k].every((v,i)=>v===(fp32?Math.fround(r.next[k][i]):r.next[k][i]));}))throw Error('R6 mesh/source drift '+mesh.name);
   return g;};
  const A=verify(arch,archKeys,654),W=shoulders.map(m=>verify(m,terrainKeys,1134)),T=Object.fromEntries(Object.entries(tiles).map(([k,m])=>[k,verify(m,terrainKeys,9408)]));
  if(typeof lairArtModules?.buildLairArt!=='function'||typeof lairArtModules?.blendLairContact!=='function')return {ok:false,reason:'exact R7 review modules unavailable'};
  const a=lairArtModules.buildLairArt(A),b=lairArtModules.blendLairContact({terrain,sourceRows,shoulders:W,tiles:T});
  if(!a.ok||!b.ok)return {ok:false,reason:'R7 source guard rejected',details:{architecture:a.ok?null:a.reason,blend:b.ok?null:b.reason}};
  if(a.report.oldTriangles!==218||a.report.newTriangles!==326||!a.report.mirroredLocalGeometry||a.report.sites?.length!==2||a.report.sites.some(q=>!q.openingContainsOriginal||q.recessAttachedEdges!==13)||b.report.points!==16301||b.report.blockers?.length!==0||b.report.extraTriangles!==0||b.report.extraVertices!==0||b.report.sites?.length!==2||b.report.sites.some(q=>q.newHeightMismatch>.001||q.newDegenerateUV!==0))return {ok:false,reason:'R7 result contract'};
  const records=[makeRecord(arch,A,a,archKeys),...shoulders.map((m,i)=>makeRecord(m,W[i],b.shoulders[i],terrainKeys)),...b.tiles.map(g=>{const m=tiles[g.name];if(!m)throw Error('unknown R7 tile');return makeRecord(m,T[g.name],g,terrainKeys)})];
  if(records.length!==5||new Set(records.map(q=>q.mesh)).size!==5)return {ok:false,reason:'R7 exact mesh count'};
  return {ok:true,records,report:{scope:'private R7 artistic comparison only',architecture:a.report,world:b.report,sourceRowsRetained:true}};
 }catch(e){return {ok:false,reason:String(e.message||e)}}
}
export function trySetupLocalContact({B,scene,world,terrain,batches,mobile,quality,requested,lairArtReview=false,lairArtModules,onLairArtReview,onSourceAudit}){
 if(!eligibleLocalContact({world,terrain,mobile,quality,requested}))return {ok:false,skipped:true,reason:'opt-in exact supported profile required'};
 let prepared,sourceRows;try{const surface=terrainIndex(B,scene,world.size),source=captureExteriorSupportInventory(B,batches,world.size,{height:surface.height});sourceRows=source.rows;if(typeof onSourceAudit==='function'){try{onSourceAudit(createLocalContactSourceAudit({scene,terrain,world,sourceRows,readMesh:read,excludedCount:source.excluded.length}));}catch(e){onSourceAudit({schema:'local-contact-source-audit-v1',ok:false,reason:String(e.message||e)});}}prepared=prepareLocalContactBundle({B,scene,terrain,sourceRows,world});}catch(e){return {ok:false,reason:String(e.message||e)}}
 if(!prepared.ok)return prepared;
 const result=applyLocalContactBundle(B,prepared);
 if(result.restorationErrors?.length)throw Error('local contact rollback failed: '+result.restorationErrors.join('; '));
 if(lairArtReview&&result.ok){
  const staged=prepareLairArtReview({scene,world,terrain,sourceRows,r6Prepared:prepared,r6Result:result,lairArtModules});
  result.lairArtReview={ok:staged.ok,applied:false,reason:staged.reason||null,details:staged.details||null,report:staged.report||null};
  if(staged.ok&&typeof onLairArtReview==='function'){
   // Expose a single explicit A/B application. Reuse exact transaction and
   // rollback on any late identity drift, preserving verified R6.
   let used=false;
   onLairArtReview(()=>{if(used)return {ok:false,reason:'R7 review already attempted'};used=true;const applied=applyLocalContactBundle(B,staged);if(applied.restorationErrors?.length)throw Error('R7 review rollback failed: '+applied.restorationErrors.join('; '));result.lairArtReview={...result.lairArtReview,applied:applied.ok,apply:applied};return applied});
  }
 }
 return result;
}
