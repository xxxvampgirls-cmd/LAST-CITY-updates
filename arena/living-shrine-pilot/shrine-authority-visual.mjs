// Render consumer for exact accepted fictional Living Shrine authority snapshot
// runtime pin 23085615739eb1b62e9f039967e52c58363eae1f477ec1fb85d0777017577b4b.
// Does not calculate resistance, HP, damage or cast validity.
import {SHRINE} from './shrine-combat-pilot.mjs';
export const AUTHORITY_SHA='23085615739eb1b62e9f039967e52c58363eae1f477ec1fb85d0777017577b4b';
const near=(a,b)=>Number.isFinite(a)&&Math.abs(a-b)<1e-6;
function local(origin,M){const x=origin.x-M[12],z=origin.y-M[14],d=M[0]*M[10]-M[8]*M[2];return [(x*M[10]-z*M[8])/d,(z*M[0]-x*M[2])/d]}
export function createAcceptedShrineVisual(prepared,{authoritySHA,isSiteVisible}){
 if(!prepared?.visualOnly||prepared.sourceSHA!==SHRINE.sourceSHA||authoritySHA!==AUTHORITY_SHA||typeof isSiteVisible!=='function')throw Error('Exact combined preview authority/source required');
 let serial=null,seen=0,lastId=0,disabled=false;
 function reset(){serial=null;seen=0;lastId=0;disabled=false;prepared.solver.reset();}
 return {reset,consume(snapshot,receiptOrigin){
  if(disabled||!snapshot||snapshot.site?.x!==SHRINE.x||snapshot.site?.y!==SHRINE.z||snapshot.site?.r!==32||snapshot.site?.zone!=='ruins'||snapshot.capacity!==240||!Number.isInteger(snapshot.serial)||!Number.isInteger(snapshot.accepted)||snapshot.accepted<0)return {ok:false,reason:'wrong authority snapshot'};
  if(serial===null){if(snapshot.accepted!==0)return {ok:false,reason:'must begin before first accepted hit'};serial=snapshot.serial;}
  if(snapshot.serial!==serial)return {ok:false,reason:'reset required for new match'};
  if(snapshot.accepted===seen)return {ok:true,changed:false};
  const e=snapshot.last;
  if(snapshot.accepted!==seen+1||!e||!Number.isInteger(e.id)||e.id<=lastId||![e.time,e.incoming,e.absorbed,e.residual,e.remaining].every(Number.isFinite)||e.absorbed<0||e.residual<0||e.remaining<0||e.remaining>240||!near(e.incoming,e.absorbed+e.residual)||!near(snapshot.remaining,e.remaining)||e.stockHit!==(e.residual>0)||typeof e.broke!=='boolean'||(e.broke&&e.remaining!==0))return {ok:false,reason:'out of order/malformed accepted receipt'};
  // ReceiptOrigin must be supplied directly by the authoritative resolved event,
  // not from advance time's player position. No fabricated target or trace.
  if(e.absorbed>0&&(!receiptOrigin||!Number.isFinite(receiptOrigin.x)||!Number.isFinite(receiptOrigin.y)||!isSiteVisible(SHRINE)))return {ok:false,reason:'exact actual impact origin/visible shrine unavailable'};
  if(e.absorbed===0){seen=snapshot.accepted;lastId=e.id;return {ok:true,changed:false}} // no new fragments after cover depleted
  const [x,z]=local(receiptOrigin,prepared.matrix),fixed=p=>prepared.solver.byId.get(p.id)?.status==='fixed',panel=prepared.parts.filter(p=>p.tier===0&&p.subkind==='wall-panel'&&fixed(p)).sort((a,b)=>Math.hypot(a.center[0]-x,a.center[2]-z)-Math.hypot(b.center[0]-x,b.center[2]-z)||a.id.localeCompare(b.id))[0];
  if(!panel)return {ok:false,reason:'no intact selected lower panel'};
  const detached=new Set();
  try{
   function hit(p){if(!fixed(p)||p.anchored)return;for(const id of prepared.solver.hit(p.id,1,[x,p.center[1],z]).detached)detached.add(id)}
   hit(panel);
   // At actual authority's depletion edge, sever existing lower structural
   // supports, not the strategic footprint. No fresh gameplay resistance.
   if(e.broke){for(const p of prepared.parts.filter(p=>p.tier===0&&['wall-panel','post','lintel'].includes(p.subkind)))hit(p);}
   seen=snapshot.accepted;lastId=e.id;
   return {ok:true,changed:true,visualOnly:true,serial,id:e.id,absorbed:e.absorbed,residual:e.residual,broke:e.broke,detached:Array.from(detached),originalInstance:SHRINE.id,suppressOriginalWestWindows:true,keepRubbleCollision:true,stats:prepared.solver.snapshot().stats};
  }catch(err){disabled=true;prepared.solver.reset();return {ok:false,restoreOriginal:true,reason:err.message}}
 },step(dt){if(disabled)return null;try{prepared.solver.step(dt);return prepared.solver.snapshot()}catch(e){disabled=true;prepared.solver.reset();return {ok:false,restoreOriginal:true,reason:e.message}}},snapshot(){return prepared.solver.snapshot()}};
}
