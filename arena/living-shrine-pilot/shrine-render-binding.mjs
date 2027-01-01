// Source-only binding into existing Classic world batch; never creates a collider,
// gameplay rock or material. Three existing-lab merged visual buckets maximum.
import {SHRINE,prepareShrineVisual} from './shrine-combat-pilot.mjs';
import {AUTHORITY_SHA,createAcceptedShrineVisual} from './shrine-authority-visual.mjs';
const match=a=>a?.asset==='shrine'&&a.x===SHRINE.x&&a.y===SHRINE.z;
const buckets={fixed:'fixed',dynamic:'moving',settled:'rubble',culled:'rubble'};
export function shrineBatchIdentity(batch){
 const source=batch?.ordinaryShrineGround;
 if(!source?.ok||source.sites?.size!==2||batch.mesh?.name!=='classic / shrine:ordinary-ground-pair'||batch.items?.length!==2||batch.items.filter(match).length!==1||batch.far||batch.lods||batch.extraLightPlans||batch.mesh.material==null||batch.mesh.getTotalIndices()!==20028)return null;
 return batch.items.find(match);
}
function pack(B,states,definitions){
 const p=[],n=[],c=[],i=[];let base=0;
 for(const st of states){
  const q=definitions.get(st.id),M=B.Matrix.RotationYawPitchRoll(st.rotation[1],st.rotation[0],st.rotation[2]).m;
  for(let j=0;j<q.positions.length;j+=3){const [x,y,z]=q.positions.slice(j,j+3),[a,b,d]=q.normals.slice(j,j+3);p.push(M[0]*x+M[4]*y+M[8]*z+st.position[0],M[1]*x+M[5]*y+M[9]*z+st.position[1],M[2]*x+M[6]*y+M[10]*z+st.position[2]);n.push(M[0]*a+M[4]*b+M[8]*d,M[1]*a+M[5]*b+M[9]*d,M[2]*a+M[6]*b+M[10]*d);}
  c.push(...q.colors);for(const ix of q.indices)i.push(ix+base);base+=q.positions.length/3;
 }
 return {positions:Float32Array.from(p),normals:Float32Array.from(n),colors:Float32Array.from(c),indices:Uint16Array.from(i)};
}
export function createShrineRenderer({B,scene,batch,prepared,shadow}){
 const site=shrineBatchIdentity(batch);if(!site||prepared.material!==batch.mesh.material)throw Error('exact fitted batch/material identity');
 const defs=new Map(prepared.parts.map(p=>[p.id,p])),records=new Map(),mat=prepared.material,ghost=batch.ghost?.material;
 const destroy=r=>{if(!r)return;if(r.caster)shadow?.removeShadowCaster(r.mesh);r.mesh.dispose();};
 let mode='none';
 function applyMode(r){const visible=mode!=='none';if(mode==='ghost'&&!ghost)throw Error('original ghost material unavailable');r.mesh.material=mode==='ghost'?ghost:mat;r.mesh.setEnabled(visible);const cast=visible&&mode==='opaque'&&!!shadow;if(cast!==r.caster){if(cast)shadow.addShadowCaster(r.mesh);else shadow.removeShadowCaster(r.mesh);r.caster=cast;}}
 function sync(snapshot){
  const groups={fixed:[],moving:[],rubble:[]};for(const st of snapshot.parts)groups[buckets[st.status]].push(st);
  for(const [key,states] of Object.entries(groups)){
   const current=records.get(key),signature=states.map(s=>s.id).join(',');
   if(!states.length){destroy(current);records.delete(key);continue;}
   if(current?.signature===signature&&key!=='moving')continue;
   const data=pack(B,states,defs);
   if(current?.signature===signature){current.mesh.updateVerticesData(B.VertexBuffer.PositionKind,data.positions,true,false);current.mesh.updateVerticesData(B.VertexBuffer.NormalKind,data.normals,false,false);current.mesh.thinInstanceRefreshBoundingInfo(true);continue;}
   destroy(current);const mesh=new B.Mesh('Living Shrine preview / '+key,scene);
   try{Object.assign(new B.VertexData(),data).applyToMesh(mesh,true);mesh.material=mat;mesh.useVertexColors=true;mesh.isPickable=false;mesh.checkCollisions=false;mesh.receiveShadows=true;mesh.thinInstanceSetBuffer('matrix',Float32Array.from(prepared.matrix),16,false);mesh.thinInstanceCount=1;mesh.thinInstanceRefreshBoundingInfo(true);mesh.freezeWorldMatrix();const r={mesh,signature,caster:false};records.set(key,r);applyMode(r);}
   catch(e){mesh.dispose();throw e;}
  }
 }
 return {site,sync,setMode(next){if(!['opaque','ghost','none'].includes(next))throw Error('unknown shrine visibility');if(mode===next)return;mode=next;for(const r of records.values())applyMode(r)},dispose(){for(const r of records.values())destroy(r);records.clear()},status(){return {mode,batches:records.size,triangles:[...records.values()].reduce((v,r)=>v+r.mesh.getTotalIndices()/3,0),materials:[...new Set([...records.values()].map(r=>r.mesh.material.name))],newMaterials:0,newTextures:0}}};
}
export async function bindLiveShrine({B,scene,batch,bytes,manifest,captureWitness,groundWorld,shadow,initialSnapshot}){
 const site=shrineBatchIdentity(batch);if(!site||typeof captureWitness!=='function'||typeof groundWorld!=='function')throw Error('native fitted shrine unavailable');
 const q=batch.ordinaryShrineGround,m=batch.mesh,native={positions:m.getVerticesData(B.VertexBuffer.PositionKind),normals:m.getVerticesData(B.VertexBuffer.NormalKind),colors:m.getVerticesData(B.VertexBuffer.ColorKind),indices:m.getIndices(),uvs:m.getVerticesData(B.VertexBuffer.UVKind)},witness=captureWitness(SHRINE.id);
 const prepared=await prepareShrineVisual({bytes,manifest,native,groundResult:q,contactWitness:witness,groundWorld,material:m.material});
 if(shrineBatchIdentity(batch)!==site||!captureWitness(SHRINE.id)?.ok)throw Error('live source changed during binding');
 const r=createShrineRenderer({B,scene,batch,prepared,shadow}),v=createAcceptedShrineVisual(prepared,{authoritySHA:AUTHORITY_SHA,isSiteVisible:()=>r.status().mode==='opaque',accentEnabled:new URLSearchParams(globalThis.location?.search||'').get('livingShrineDust')==='1'});r.setMode('opaque');
 const init=v.consume(initialSnapshot);if(!init.ok){r.dispose();throw Error(init.reason)}
 let active=false,disabled=false,lastTime=null;
 const contactAudit=new URLSearchParams(globalThis.location?.search||'').get('ordinaryShrineNativeAudit')==='1';
 // Read-only native inspection, using the actual solver and renderer rotation,
 // local center terrain sample; not a claim about every irregular surface point.
 function rubbleContact(){
  if(!contactAudit)return null;const rows=[];
  for(const p of prepared.solver.parts){if(!['culled','settled'].includes(p.status))continue;
   const M=B.Matrix.RotationYawPitchRoll(p.rotation[1],p.rotation[0],p.rotation[2]).m;
   const [w,h,d]=p.bounds,extent=(Math.abs(M[1])*w+Math.abs(M[5])*h+Math.abs(M[9])*d)*.5;
   const floor=prepared.solver.ground(p.position[0],p.position[2]),gap=p.position[1]-extent-floor;rows.push({id:p.id,status:p.status,gap});
  }
  return {count:rows.length,culled:rows.filter(q=>q.status==='culled').length,settled:rows.filter(q=>q.status==='settled').length,min:rows.length?Math.min(...rows.map(q=>q.gap)):null,max:rows.length?Math.max(...rows.map(q=>q.gap)):null,rows};
 }

 function rollback(reason){active=false;disabled=true;r.dispose();v.reset();return {ok:false,restoreOriginal:true,reason};}
 return {site,active:()=>active,dispose(){r.dispose();v.reset();active=false;disabled=true},setMode(next){if(disabled)return;try{r.setMode(next)}catch(e){return rollback(e.message)}},consume(snapshot,currentOrigin){
  if(disabled)return {ok:false};let out;
  try{out=v.consume(snapshot,currentOrigin);if(out.restoreOriginal)return rollback(out.reason);if(out.ok&&out.changed){r.sync(v.snapshot());active=true;}return out;}catch(e){return rollback(e.message)}
 },step(t){if(disabled||!active||!Number.isFinite(t))return;if(lastTime===null){lastTime=t;return}const dt=Math.max(0,Math.min(.1,t-lastTime));lastTime=t;if(dt===0)return;try{const state=v.step(dt);if(state?.restoreOriginal)return rollback(state.reason);if(state)r.sync(state);}catch(e){return rollback(e.message)}},status(){return {...r.status(),active,disabled,site:[site.x,site.y],...(contactAudit?{rubbleContact:rubbleContact()}:{})}}};
}
