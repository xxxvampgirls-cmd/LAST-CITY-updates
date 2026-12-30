// Private candidate: mutate existing cascade DynamicTexture pixels and shared
// material only, no new texture/material/mesh/pass. Alpha is texture-shaped,
// geometry must independently provide a connected/tapered water silhouette.
const N=128,TAU=Math.PI*2,clamp=x=>Math.max(0,Math.min(1,x));
const smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
export function cascadePixel(x,y){
 const u=TAU*(x+.5)/N,v=TAU*(y+.5)/N;
 // Seamless narrow elongated streaks, slow vertical modulation, no uniform cyan.
 const strand=smooth((Math.sin(13*u+.18*Math.sin(2*v+3*u))+.57*Math.sin(7*u-.38*Math.sin(v))+.24*Math.sin(23*u+v)+.15)/1.9);
 const streak=strand*(.46+.54*smooth((Math.sin(3*v+5*u)+.5*Math.sin(5*v-2*u)+1.5)/3));
 const foam=smooth((streak-.34)/.65),tone=.30*strand+.70*foam;
 return [Math.round(94+112*tone),Math.round(145+79*tone),Math.round(153+68*tone),Math.round(43+143*streak)];
}
export function buildCascadePixels(){
 const data=new Uint8ClampedArray(N*N*4);for(let y=0;y<N;y++)for(let x=0;x<N;x++)data.set(cascadePixel(x,y),(y*N+x)*4);return data;
}
// The source uses UV v=localY*.68. A fixed texture feature shifts opposite
// to the offset; positive offset moves down when geometry's v increases up.
export function cascadeVOffset(time,uvSlope=.68){if(!Number.isFinite(time)||!(uvSlope>0))return null;return time*.85;}
const originals=new WeakMap();
function guard(scene){
 const flows=scene?.meshes?.filter(q=>/^classic \/ Falls_flow[01]$/.test(q.name))||[];
 if(flows.length!==2||new Set(flows.map(q=>q.name)).size!==2)return null;
 const material=flows[0].material,texture=material?.diffuseTexture,size=texture?.getSize?.();
 if(!material||material.name!=='cascade foam'||flows[1].material!==material||texture?.name!=='cascade'||size?.width!==N||size?.height!==N||typeof texture.getContext!=='function'||typeof texture.update!=='function')return null;
 if(scene.meshes.some(q=>q.material===material&&!flows.includes(q))||scene.materials?.some(m=>m!==material&&m.diffuseTexture===texture))return null;
 return {material,texture,ctx:texture.getContext()};
}
export function toggleCascadeMaterial(scene,enabled){
 const g=guard(scene);if(!g)return {ok:false,reason:'existing cascade material/texture scope mismatch'};
 const {material,texture,ctx}=g,old=originals.get(texture);
 if(!enabled){
  if(!old)return {ok:true,restored:false};
  ctx.putImageData(old.pixels,0,0);texture.update(false);texture.hasAlpha=old.hasAlpha;material.useAlphaFromDiffuseTexture=old.useAlpha;material.alpha=old.alpha;originals.delete(texture);return {ok:true,restored:true};
 }
 if(old)return {ok:true,already:true};
 const before={pixels:ctx.getImageData(0,0,N,N),hasAlpha:texture.hasAlpha,useAlpha:material.useAlphaFromDiffuseTexture,alpha:material.alpha};
 const image=ctx.createImageData(N,N);image.data.set(buildCascadePixels());
 // Do not touch UV offsets, wrap mode, texture identity or existing material lighting.
 try{ctx.putImageData(image,0,0);texture.update(false);texture.hasAlpha=true;material.useAlphaFromDiffuseTexture=true;material.alpha=.74;originals.set(texture,before);return {ok:true,texture:texture.name,material:material.name,alpha:material.alpha};}
 catch(e){try{ctx.putImageData(before.pixels,0,0);texture.update(false);texture.hasAlpha=before.hasAlpha;material.useAlphaFromDiffuseTexture=before.useAlpha;material.alpha=before.alpha;}catch{}return {ok:false,reason:String(e.message||e)};}
}
