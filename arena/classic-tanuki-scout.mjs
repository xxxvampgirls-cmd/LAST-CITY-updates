// Finish maps authored from the original playable Tanuki UV atlas.
const surface=new URL('./classic-heroes/tanuki-scout-surface.webp',import.meta.url);
const lenses=new URL('./classic-heroes/tanuki-scout-lenses.webp',import.meta.url);
const installed=new WeakSet();
export function addTanukiScoutFinish(B,scene,container,id){
 if(id!==4||scene.isDisposed)return false;
 const materials=container.materials.filter(m=>m?.getClassName()==='PBRMaterial'&&m.albedoTexture&&!m.metallicTexture&&!m.emissiveTexture&&!installed.has(m));
 if(!materials.length)return false;
 const old=materials.map(m=>({m,roughness:m.roughness,metallic:m.metallic,emissive:m.emissiveColor.clone(),
  green:m.useRoughnessFromMetallicTextureGreen,alpha:m.useRoughnessFromMetallicTextureAlpha,blue:m.useMetallnessFromMetallicTextureBlue}));
 const texture=(url,name,gamma,revert)=>{
  const t=new B.Texture(url.href,scene,false,false,B.Texture.TRILINEAR_SAMPLINGMODE,undefined,()=>queueMicrotask(()=>{
   for(const entry of old)revert(entry,t);
   t.dispose();
  }));
  t.name=name;t.gammaSpace=gamma;t.wrapU=t.wrapV=B.Texture.CLAMP_ADDRESSMODE;
  return t;
 };
 const s=texture(surface,'Tanuki scout: brass, fabric and glass',false,({m,roughness,metallic,green,alpha,blue},t)=>{
  if(m.metallicTexture!==t)return;
  m.metallicTexture=null;m.roughness=roughness;m.metallic=metallic;m.useRoughnessFromMetallicTextureGreen=green;m.useRoughnessFromMetallicTextureAlpha=alpha;m.useMetallnessFromMetallicTextureBlue=blue;
 });
 const l=texture(lenses,'Tanuki scout: blue lens fill',true,({m,emissive},t)=>{
  if(m.emissiveTexture!==t)return;
  m.emissiveTexture=null;m.emissiveColor.copyFrom(emissive);
 });
 for(const m of materials){
  installed.add(m);m.metallicTexture=s;m.metallic=1;m.roughness=1;m.useRoughnessFromMetallicTextureGreen=true;
  m.useRoughnessFromMetallicTextureAlpha=false;m.useMetallnessFromMetallicTextureBlue=true;
  m.emissiveTexture=l;m.emissiveColor.copyFromFloats(.22,.30,.34);
 }
 scene.onDisposeObservable.addOnce(()=>{s.dispose();l.dispose()});
 return true;
}
