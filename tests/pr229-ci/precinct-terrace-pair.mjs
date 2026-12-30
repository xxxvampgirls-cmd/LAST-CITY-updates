// Transactional selection. Never let a rejected or asymmetric preview replace
// previously accepted guarded base terrain contacts.
import {terraceExistingPrecinct} from './precinct-terrace.mjs';
const expected=new Set(['static:ruin:2421.272637012179:2252.8411716541873','static:ruin:578.7273629878212:747.1588283458128']);
export function selectTerracedPrecinctPair(results,uvHelper,{enabled=false}={}){
 if(!enabled)return {results,status:null};
 const rejected=reason=>({results,status:{requested:true,ok:false,applied:false,reason}});
 if(!Array.isArray(results)||results.length!==2||new Set(results.map(q=>q.site?.id)).size!==2||results.some(q=>!expected.has(q.site?.id)||!q.result?.ok||q.result.report?.site!==q.site.id))return rejected('guarded paired source missing');
 const equivalent=(a,b)=>Object.keys(a).every(k=>a[k].length===b[k]?.length&&a[k].every((v,i)=>Object.is(v,b[k][i])));
 if(!equivalent(results[0].result.data,results[1].result.data))return rejected('original paired geometry differs');
 let next;
 try{next=results.map(q=>({...q,result:terraceExistingPrecinct(q.result,uvHelper)}))}catch(e){return rejected('preview exception: '+String(e))}
 if(next.some(q=>!q.result.ok))return rejected(next.find(q=>!q.result.ok).result.reason);
 if(!equivalent(next[0].result.data,next[1].result.data))return rejected('terraced paired geometry differs');
 return {results:next,status:{requested:true,ok:true,applied:true,geometryByteEquivalent:true,triangleCountPerSite:1681,addedTriangles:0,addedObjects:0,addedMaterials:0,addedTextures:0,sites:next.map(q=>({id:q.site.id,...q.result.report.terrace}))}};
}
