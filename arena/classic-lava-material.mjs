const maskUrl=new URL('./classic-heroes/lava-incandescence.webp?v=1',import.meta.url).href;

// The desktop/mobile models share UV0. This optional painted layer adds no
// geometry, per-frame work, light source or shadow cost.
export function addLavaIncandescence(B,scene,container,heroId){
 if(heroId!==8||scene.isDisposed)return false;
 const surfaces=container.materials.filter(m=>m?.getClassName()==='PBRMaterial'&&m.albedoTexture&&!m.emissiveTexture);
 if(!surfaces.length)return false;
 const texture=new B.Texture(maskUrl,scene,false,false,B.Texture.TRILINEAR_SAMPLINGMODE,undefined,()=>{
  for(const m of surfaces)if(m.emissiveTexture===texture){m.emissiveTexture=null;m.emissiveColor.copyFromFloats(0,0,0)}
  texture.dispose();
 });
 texture.name='Classic lava • hot fissures';
 texture.gammaSpace=true;
 texture.wrapU=texture.wrapV=B.Texture.CLAMP_ADDRESSMODE;
 for(const m of surfaces){m.emissiveTexture=texture;m.emissiveColor.copyFromFloats(.67,.48,.34)}
 const owner=container.meshes.find(m=>m.material===surfaces[0]);
 owner?.onDisposeObservable.addOnce(()=>texture.dispose());
 return true;
}
