// Real current normal-paint adapter. No old/cached atlas replacement. Only
// 2 existing canvas regions read/written; current stone atlas supplies pigment.
import {SITES,planPrecinct} from './bridge-precinct-pigment.mjs';
const stable=x=>Array.isArray(x)?x.map(stable):x&&typeof x==='object'?Object.fromEntries(Object.keys(x).sort().filter(k=>x[k]!==undefined&&typeof x[k]!=='function').map(k=>[k,stable(x[k])])):x;
const fp=v=>{let a=2166136261,b=0x9e3779b9;const s=JSON.stringify(stable(v));for(const q of new TextEncoder().encode(s)){a=Math.imul(a^q,16777619)>>>0;b=Math.imul((b+q)^0x9e3779b9,2246822519)>>>0;}return [s.length,a.toString(16),b.toString(16)].join(':')};
const geometry=w=>({index:w.index,size:w.size,paths:w.paths,cross:w.cross,rocks:w.rocks,bush:w.bush,bases:w.bases.map(q=>[q.x,q.y,q.r??null,q.kind]),towers:w.towers.map(q=>[q.x,q.y,q.r??null,q.kind]),camps:w.camps.map(q=>[q.x,q.y,q.r??null,q.kind]),bosses:w.bosses.map(q=>[q.x,q.y,q.r??null,q.kind])});
export const sourceFingerprint=({layout,valley,world})=>fp([layout,Array.from(valley.samples),valley.bridges,geometry(world)]);
export const SOURCE='784811:8e671760:cf3a0fbb';
class BridgePrecinctRollbackError extends Error {constructor(writeError,rollbackErrors){super('bridge precinct canvas rollback failed; abandon partially painted canvas',{cause:writeError});this.name='BridgePrecinctRollbackError';this.rollbackErrors=rollbackErrors;}}
export function paintBridgePrecinct(canvas,{world,valley,layout,stoneAtlas,stoneRGB,enabled=false,verifiedStoneBlob}={}){
 const hold=reason=>({ok:false,applied:false,reason});
 if(!enabled)return {ok:true,applied:false,reason:'default-off'};
 if(canvas?.width!==2048||canvas?.height!==2048||layout?.length!==2193||world?.index!==0||valley?.n!==128)return hold('wrong profile');
 try{if(sourceFingerprint({layout,valley,world})!==SOURCE)return hold('exact terrain/layout/strategy drift');}catch{return hold('malformed source');}
 if(verifiedStoneBlob!=='9538dd0fd469e6ee408d8cc4add91acef366cd79')return hold('stone atlas source unverified');
 try{
  let stone=stoneRGB;
  if(!stone){if((stoneAtlas?.naturalWidth||stoneAtlas?.width)!==1024||(stoneAtlas?.naturalHeight||stoneAtlas?.height)!==512)return hold('wrong current stone atlas');
   const temp=document.createElement('canvas');temp.width=1024;temp.height=512;const g=temp.getContext('2d',{willReadFrequently:true});g.drawImage(stoneAtlas,0,0);const data=g.getImageData(0,0,1024,512).data;stone=new Uint8Array(1024*512*3);for(let i=0,j=0;i<data.length;i+=4,j+=3){stone[j]=data[i];stone[j+1]=data[i+1];stone[j+2]=data[i+2];}
  }
  const ctx=canvas.getContext('2d'),images=SITES.map(s=>({s,image:ctx.getImageData(s.px,s.pz,s.w,s.h)})),sourcePatches=Object.fromEntries(images.map(({s,image})=>[s.id,image.data]));
  const result=planPrecinct({world,valley,layout,sourcePatches,stoneRGB:stone});
  if(!result.ok||result.reports.some(r=>r.changed<1000||r.minBank<45||r.minRoad<64||r.maxMask>.85))return hold(result.reason||'contact-mask guard');
  // Prepare both writes first, retain prior current paint for rollback.
  const writes=images.map(({s,image})=>{const next=ctx.createImageData(s.w,s.h);next.data.set(result.patches.find(p=>p.site.id===s.id).data);return {s,image,next}});
  try{for(const {s,next} of writes)ctx.putImageData(next,s.px,s.pz);}catch(e){const rollbackErrors=[];for(const {s,image} of writes)try{ctx.putImageData(image,s.px,s.pz)}catch(error){rollbackErrors.push(error)}if(rollbackErrors.length)throw new BridgePrecinctRollbackError(e,rollbackErrors);return hold('current canvas write failed; restored');}
  return {ok:true,applied:true,report:result.reports,source:SOURCE,addedGeometry:0,addedObjects:0,addedTextures:0,addedDraws:0,oldAtlasSubstitution:false};
 }catch(e){if(e instanceof BridgePrecinctRollbackError)throw e;return hold(String(e.message||e))}
}
