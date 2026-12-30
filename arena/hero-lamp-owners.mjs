// Exact customHeroes ownership, read-only and explicitly invoked, no material
// dirtying, compile, hidden render, camera mutation, or per-frame scanning.
export function inspectHeroLampOwners(scene,heroes,id){
 const hero=Number.isInteger(id)&&id>=0&&id<=9&&heroes?.get(id),c=scene?.activeCamera;
 if(!hero||!c||hero.root?.name!=='custom-hero-'+id||!Array.isArray(hero.a?.meshes)||!Array.isArray(scene.meshes))return {ok:false,reason:'exact loaded hero unavailable'};
 const container=new Set(hero.a.meshes),descendants=hero.root.getChildMeshes?.()||[];
 const owned=[...new Set([...container,...(hero.weapon?.mesh?[hero.weapon.mesh]:[]),...descendants])].filter(m=>m?.getTotalVertices?.()>0);
 if(!owned.length||owned.length>32||owned.some(m=>!scene.meshes.includes(m)||!m.subMeshes?.length)||owned.reduce((n,m)=>n+m.subMeshes.length,0)>64)return{ok:false,reason:'unsupported or excessive geometry owner scope'};
 const selected=new Set(owned),active=scene.getActiveMeshes?.(),pass=c.renderPassId;
 if(!active?.data||!Number.isInteger(active.length)||!Number.isInteger(pass))return{ok:false,reason:'rendered scene unavailable'};
 const activeSet=new Set(active.data.slice(0,active.length));
 const rows=owned.map(m=>({name:m.name,id:m.uniqueId,weapon:m===hero.weapon?.mesh,source:m===hero.weapon?.mesh?'mounted-weapon':container.has(m)?'asset-container':'root-descendant',active:activeSet.has(m),enabled:m.isEnabled?.()??null,visibility:m.visibility??null,receiveShadows:!!m.receiveShadows,bones:m.skeleton?.bones?.length??0,influencers:m.numBoneInfluencers??0,computeBonesUsingShaders:m.computeBonesUsingShaders??null,morphs:m.morphTargetManager?.numInfluencers??0,lightSources:(m.lightSources||m._lightSources||[]).map(l=>l.name),subMeshes:m.subMeshes.map(s=>{
  const mat=s.getMaterial?.()??m.material,e=s._drawWrappers?.[pass]?.effect;
  const sharedOutsideHero=scene.meshes.filter(other=>!selected.has(other)&&(other.material===mat||other.subMeshes?.some(ss=>ss.getMaterial?.()===mat))).length;
  return{index:s.materialIndex??null,indexCount:s.indexCount??null,material:mat?.name??null,materialId:mat?.uniqueId??null,class:mat?.getClassName?.()??null,unlit:mat?.unlit??null,maxLights:mat?.maxSimultaneousLights??null,transparencyMode:mat?.transparencyMode??null,alpha:mat?.alpha??null,sharedOutsideHero,key:e?.key??null,defines:e?.defines??null,ready:e?._isReady===true};
 })}));
 return{ok:true,hero:id,camera:c.mode,pass,rootEnabled:hero.root.isEnabled?.()??null,stealthAlpha:hero.stealthAlpha??null,deathAge:hero.deathAge??null,rows,note:'Actual existing owners and current camera pass draw wrappers only. Active does not imply current frame draw, trace exact GL separately.'};
}
