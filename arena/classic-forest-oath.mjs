const amber=new URL('./classic-heroes/forest-oath-amber.webp',import.meta.url);
const surface=new URL('./classic-heroes/forest-oath-surface.webp',import.meta.url);
export const forestMobileModel=new URL('./classic-heroes/forest-oath-mobile.glb.gz',import.meta.url);
const installed=new WeakSet();
let mobileBytes;
export async function loadForestOathMobile(B,scene,fallback){
 if(typeof DecompressionStream!=='function')return fallback();
 try{
  mobileBytes??=fetch(forestMobileModel).then(async r=>{
   if(!r.ok)throw Error('Forest model '+r.status);
   const bytes=new Uint8Array(await r.arrayBuffer());
   if(bytes[0]!==31||bytes[1]!==139)return bytes;
   return new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  }).catch(e=>{mobileBytes=undefined;throw e});
  const url=URL.createObjectURL(new Blob([await mobileBytes],{type:'model/gltf-binary'}));
  try{return await B.SceneLoader.LoadAssetContainerAsync('',url,scene,undefined,'.glb')}finally{URL.revokeObjectURL(url)}
 }catch(e){
  if(scene.isDisposed)throw e;
  return fallback();
 }
}
// An engraved emblem / paired eyes / wrist marks, and a mapped material
// finish. Front artwork only: no additional meshes, lights or ticking VFX.
export function addForestOathFinish(B,scene,container,heroId){
 if(heroId!==2||scene.isDisposed)return false;
 const items=container.materials.filter(m=>m?.getClassName()==='PBRMaterial'&&m.albedoTexture&&!m.emissiveTexture&&!m.metallicTexture&&!installed.has(m));
 if(!items.length)return false;
 const previous=items.map(m=>({
   m,metallic:m.metallic,roughness:m.roughness,emissive:m.emissiveColor.clone?.()??null,
   green:m.useRoughnessFromMetallicTextureGreen,alpha:m.useRoughnessFromMetallicTextureAlpha,
   blue:m.useMetallnessFromMetallicTextureBlue
 }));
 const make=(url,name,gamma,restore)=>{
  const tex=new B.Texture(url.href,scene,false,false,B.Texture.TRILINEAR_SAMPLINGMODE,undefined,()=>{
   queueMicrotask(()=>{restore(tex);if(!tex.isDisposed)tex.dispose()});
  });
  tex.name=name;tex.gammaSpace=gamma;tex.wrapU=tex.wrapV=B.Texture.CLAMP_ADDRESSMODE;return tex;
 };
 const et=make(amber,'Forest Oath • amber etching',true,tex=>{
  for(const {m,emissive} of previous)if(m.emissiveTexture===tex){
   m.emissiveTexture=null;
   if(emissive)m.emissiveColor.copyFrom(emissive);else m.emissiveColor.copyFromFloats(0,0,0);
  }
 });
 const mt=make(surface,'Forest Oath • stone, foliage and brass',false,tex=>{
  for(const {m,metallic,roughness,green,alpha,blue} of previous)if(m.metallicTexture===tex){
   m.metallicTexture=null;m.metallic=metallic;m.roughness=roughness;
   m.useRoughnessFromMetallicTextureGreen=green;m.useRoughnessFromMetallicTextureAlpha=alpha;
   m.useMetallnessFromMetallicTextureBlue=blue;
  }
 });
 for(const m of items){
  installed.add(m);
  m.emissiveTexture=et;m.emissiveColor.copyFromFloats(.58,.55,.50);
  m.metallicTexture=mt;m.metallic=1;m.roughness=1;
  m.useRoughnessFromMetallicTextureGreen=true;m.useRoughnessFromMetallicTextureAlpha=false;
  m.useMetallnessFromMetallicTextureBlue=true;
 }
 const owner=container.meshes.find(m=>m.material===items[0]);
 const release=()=>{for(const t of [et,mt])if(!t.isDisposed)t.dispose()};
 if(owner)owner.onDisposeObservable.addOnce(release);else scene.onDisposeObservable.addOnce(release);
 return true;
}
