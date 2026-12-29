// Isolated diagnostic/optional narrow lifecycle fix. Never run per frame.
const level=/^tower:[01]:[^:]+:[^:]+leveltex$/;
const internal=t=>t?.getInternalTexture?.()||t?._texture||null;
const uid=t=>t?.uniqueId??t?._uniqueId??null;
const isLevelRow=r=>r.kind==='DynamicTexture'&&level.test(r.name)&&r.size?.width===256&&r.size?.height===128;
export function summarizeFortTextureInventory(snapshot){
  const wrappers=snapshot.wrappers||[], rows=wrappers.filter(isLevelRow);
  return {label:snapshot.label,count:wrappers.length,distinctKnownInternal:snapshot.distinctKnownInternal,unknownInternal:snapshot.unknownInternal,
    towerLabels:rows.length,towerLabelOwned:rows.filter(r=>r.owners?.length).length,
    towerLabelUnowned:rows.filter(r=>!r.owners?.length).map(r=>({uid:r.uid,internalUid:r.internalUid,name:r.name})),
    otherWrappers:wrappers.length-rows.length};
}
export function compareSameSceneTexturePhase(before,after){
  const indexed=s=>new Map(s.wrappers.map(r=>[r.uid,r]));
  const a=indexed(before),b=indexed(after);
  if(a.size!==before.wrappers.length||b.size!==after.wrappers.length||a.has(null)||b.has(null))throw Error('missing/nonunique scene wrapper IDs');
  for(const [k,v] of a)if(b.has(k)){const n=b.get(k);if(v.name!==n.name||v.kind!==n.kind)throw Error('scene identity mismatch');}
  const compact=r=>({uid:r.uid,internalUid:r.internalUid,name:r.name,kind:r.kind,owners:r.owners?.map(o=>({kind:o.kind,name:o.name,uid:o.uid}))||[],towerLabel:isLevelRow(r)});
  return {before:before.label,after:after.label,added:[...b.values()].filter(r=>!a.has(r.uid)).map(compact),
    removed:[...a.values()].filter(r=>!b.has(r.uid)).map(compact)};
}
// Call immediately when replacing the material-cloned label texture inside createFort.
// The replacement is the same new texture the old code allocated. Do not reuse a
// template texture or skip creating the replacement; existing label state/updates unchanged.
export function replaceFortLabelTexture(scene,sourceMaterial,targetMaterial,replacement){
  const prior=targetMaterial.diffuseTexture, source=sourceMaterial?.diffuseTexture;
  let safe=false,reason='unproven-clone';
  try {
    const a=internal(prior), b=internal(source), c=internal(replacement);
    const dyn=t=>t?.getClassName?.()==='DynamicTexture'&&t.getSize?.()?.width===256&&t.getSize?.()?.height===128&&level.test(t.name||'');
    if(targetMaterial!==sourceMaterial&&prior!==source&&prior!==replacement&&source!==replacement&&dyn(prior)&&dyn(source)&&dyn(replacement)&&
      prior.name===source.name&&a&&b&&c&&a!==b&&a!==c&&b!==c&&[uid(a),uid(b),uid(c)].every(x=>x!==null)&&new Set([uid(a),uid(b),uid(c)]).size===3&&
      scene.textures?.includes(prior)&&scene.textures.includes(source)&&scene.textures.includes(replacement)&&
      !scene.textures.some(t=>t!==prior&&internal(t)===a)){
      const mats=new Set([...(scene.materials||[]),...(scene.multiMaterials||[]),targetMaterial,sourceMaterial]);
      for(const m of [...mats])for(const child of m?.subMaterials||[])if(child)mats.add(child);
      const owners=[...mats].filter(m=>m?.getActiveTextures?.()?.includes(prior));
      safe=owners.length===1&&owners[0]===targetMaterial&&scene.environmentTexture!==prior&&
        !(scene.customRenderTargets||[]).includes(prior)&&!(scene.lights||[]).some(l=>l.getShadowGenerator?.()?.getShadowMap?.()===prior);
      if(!safe)reason='shared-or-untracked-owner';
    }
  }catch{safe=false;reason='ownership-query-failed'}
  replacement.hasAlpha=true;
  targetMaterial.diffuseTexture=replacement;
  if(safe&&targetMaterial.diffuseTexture===replacement&&sourceMaterial.diffuseTexture===source){
    // Clone was just created locally, is now detached, and owns a distinct
    // internal texture. Dispose only that exact object, never a scene-wide sweep.
    const priorUid=uid(prior),priorInternalUid=uid(internal(prior));prior.dispose();return {disposed:true,priorUid,priorInternalUid};
  }
  return {disposed:false,reason};
}
// For independent boots only: stable descriptive multiplicity, not identity.
// Use matching exact scene/camera/assets/time before any optional camera change.
export function compareTextureInventoryMultiplicity(before,after){
  const collect=s=>{
    const out=new Map();
    for(const row of s.wrappers){
      const ownerNames=(row.owners||[]).map(o=>[o.kind,o.name]).sort((a,b)=>JSON.stringify(a).localeCompare(JSON.stringify(b)));
      const label=JSON.stringify([row.name,row.kind,row.url||'',row.size?.width??null,row.size?.height??null,ownerNames]);
      out.set(label,(out.get(label)||0)+1);
    }
    return out;
  };
  const a=collect(before),b=collect(after),keys=new Set([...a.keys(),...b.keys()]);
  return [...keys].map(k=>({descriptor:JSON.parse(k),before:a.get(k)||0,after:b.get(k)||0,delta:(b.get(k)||0)-(a.get(k)||0)})).filter(r=>r.delta!==0).sort((a,b)=>Math.abs(b.delta)-Math.abs(a.delta));
}
