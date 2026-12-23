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
export function beginRevive(u,time,position){u.reviveUntil=time+1.5;if(position){u.x=position.x;u.y=position.y}}
export function reviveAction(u,action,moving,hasRevive,time){
 if(!hasRevive||moving||action!=='Idle'||!(u.reviveUntil>time)){u.reviveUntil=0;return action}
 return 'Revive';
}
export function stopMonsterFX(u){
 const fx=u.monsterFX;u.monsterFX=null;if(!fx)return;
 for(const g of fx.animationGroups){g.stop();g.dispose()}
 for(const n of fx.rootNodes)n.dispose();
 for(const s of fx.skeletons)s.dispose();
}
export function playMonsterFX(u,container,offset,clip,seconds){
 stopMonsterFX(u);if(!container||!(seconds>0))return false;
 try{
  const fx=container.instantiateModelsToScene(n=>'final04-fx-'+n,false,{doNotInstantiate:true});u.monsterFX=fx;
  for(const n of fx.rootNodes){n.parent=u.root;n.position.addInPlace(offset)}
  for(const g of fx.animationGroups)g.stop();
  const group=fx.animationGroups.find(g=>g.name.toLowerCase().endsWith(clip.toLowerCase()));
  if(!group){stopMonsterFX(u);return false}
  group.onAnimationGroupEndObservable.addOnce(()=>{if(u.monsterFX===fx)stopMonsterFX(u)});
  group.start(false,1.5/seconds);return true;
 }catch(e){stopMonsterFX(u);console.warn('Final04 FX fallback',e);return false}
}
