const maskUrl=new URL('./classic-heroes/energy-glow.webp?v=1',import.meta.url).href;

// Playable Krayn shares UV0 between the original and compact meshes. The
// mask lifts the existing teal stone inlays; it never illuminates bronze,
// moss or cloth and does not add geometry, light sources or frame work.
export function addEnergyIncandescence(B,scene,container,heroId){
 if(heroId!==9||scene.isDisposed)return false;
 const surface=container.materials.find(m=>m?.getClassName()==='PBRMaterial'&&m.albedoTexture&&!m.emissiveTexture);
 const owner=surface&&container.meshes.find(m=>m.material===surface);
 if(!owner)return false;
 const initial=[surface.emissiveColor.r,surface.emissiveColor.g,surface.emissiveColor.b];
 let disposed=false;
 const dispose=()=>{if(!disposed){disposed=true;texture.dispose()}};
 const texture=new B.Texture(maskUrl,scene,false,false,B.Texture.TRILINEAR_SAMPLINGMODE,undefined,()=>{
  if(surface.emissiveTexture===texture){
   surface.emissiveTexture=null;
   surface.emissiveColor.copyFromFloats(...initial);
  }
  dispose();
 });
 texture.name='Classic energy • teal inlays';
 texture.gammaSpace=true;
 texture.wrapU=texture.wrapV=B.Texture.CLAMP_ADDRESSMODE;
 surface.emissiveTexture=texture;
 surface.emissiveColor.copyFromFloats(.44,.54,.54);
 owner.onDisposeObservable.addOnce(dispose);
 return true;
}
