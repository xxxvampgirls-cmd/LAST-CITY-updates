// Final04 test adapter. Existing game simulation and original native monster views remain authoritative.
export function final04Enabled(mapIndex,flag){return mapIndex===0&&flag==='1'}
export function final04LOD(mobile,quality){return quality==='Ultra'?'LOD0':mobile||quality==='Low'?'LOD1':'LOD0'}
export function final04Files(lod,nativeLord){
 if(lod!=='LOD0'&&lod!=='LOD1')throw Error('invalid Final04 LOD');
 return ['juk','lord2','cherepaha',...(!nativeLord?['lord']:[])].map(type=>({type,url:'./classic-final04/'+type+'_rigged'+(lod==='LOD1'?'_LOD1':'')+'.glb?v=1'}));
}
export async function prepareFinal04({lod,nativeLord,signal,loaded,load,loadFallback,onError=()=>{}}){
 if(signal.aborted)return;
 const missing=[];
 // Bound peak decoder/texture allocation: load selected, not both LODs, sequentially.
 for(const {type,url} of final04Files(lod,nativeLord)){
  if(signal.aborted)return;
  if(loaded.has(type))continue;
  try{await load(type,url);if(!loaded.has(type)&&!signal.aborted)throw Error('asset not cached')}
  catch(e){if(signal.aborted)return;missing.push(type);onError(type,e)}
 }
 if(missing.length&&!signal.aborted)await loadFallback(missing);
}
export function beginRevive(u,time){u.reviveUntil=time+1.5}
export function reviveAction(u,action,moving,hasRevive,time){
 if(!hasRevive||moving||action!=='Idle'||!(u.reviveUntil>time)){u.reviveUntil=0;return action}
 return 'Revive';
}
