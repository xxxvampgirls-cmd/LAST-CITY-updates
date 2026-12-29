// Conservative perspective-only render cohorts, existing static LOD index sets.
// WeakMap caches hysteresis per actual instance; no layout or gameplay edits.
export function partitionPerspectiveLod(items,camera,level,state,threshold=36){
 const near=[],far=[];
 for(let i=0;i<items.length;i++){
  const a=items[i];
  if(!camera||level>=2){near.push(i);state.delete(a);continue;}
  const h=a.renderHeight||a.height,r=a.renderRadius||a.r,dist=Math.max(1,Math.hypot(a.x-camera.x,(a.renderGround||0)+h*.5-camera.y,a.y-camera.z));
  // bound projected diameter conservatively at nearest sphere surface.
  const size=Math.max(h,r*2)*camera.focal/dist,previous=state.get(a)===true;
  const lower=Number.isFinite(size)&&size<threshold*(previous?1.10:.90);
  state.set(a,lower);(lower?far:near).push(i);
 }
 return {near,far};
}
export function copyCohortMatrices(matrices,cohorts,near,far){
 for(const [target,indices] of [[near,cohorts.near],[far,cohorts.far]])for(let i=0;i<indices.length;i++){const j=indices[i]*16;target.set(matrices.subarray(j,j+16),i*16);}
}
