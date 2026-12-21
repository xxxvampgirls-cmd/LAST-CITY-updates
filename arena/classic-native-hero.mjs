// Share downloaded bytes between lobby and match, but never a scene container.
const mobilePath='./classic-heroes/sakura-marrow-mobile.glb.gz?v=172.5';
const originalPath='./classic-heroes/sakura.glb.gz?v=petal-guard1';
const codecDir=new URL('./classic-codecs/',import.meta.url);
const bytesByPath=new Map();
let preferOriginal=false;
export const SAKURA_LOBBY='sakura-native';

function configureCodecs(B){
 const url=name=>new URL(name,codecDir).href;
 B.MeshoptCompression.Configuration.decoder.url=url('meshopt_decoder.js');
 Object.assign(B.KhronosTextureContainer2.URLConfig,{
  jsDecoderModule:url('babylon.ktx2Decoder.js'),
  wasmUASTCToASTC:url('uastc_astc.wasm'),
  wasmUASTCToBC7:url('uastc_bc7.wasm'),
  wasmUASTCToRGBA_UNORM:url('uastc_rgba8_unorm_v2.wasm'),
  wasmUASTCToRGBA_SRGB:url('uastc_rgba8_srgb_v2.wasm'),
  wasmUASTCToR8_UNORM:url('uastc_r8_unorm.wasm'),
  wasmUASTCToRG8_UNORM:url('uastc_rg8_unorm.wasm'),
  jsMSCTranscoder:url('msc_basis_transcoder.js'),
  wasmMSCTranscoder:url('msc_basis_transcoder.wasm'),
  wasmZSTDDecoder:url('zstddec.wasm')
 });
}

function bytesFor(path){
 if(!bytesByPath.has(path)){
  bytesByPath.set(path,fetch(new URL(path,import.meta.url)).then(async r=>{
   if(!r.ok)throw Error('Sakura '+r.status);
   const bytes=new Uint8Array(await r.arrayBuffer());
   if(bytes[0]!==31||bytes[1]!==139)return bytes;
   return new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  }).catch(error=>{bytesByPath.delete(path);throw error;}));
 }
 return bytesByPath.get(path);
}

async function loadAsset(B,scene,path){
 const url=URL.createObjectURL(new Blob([await bytesFor(path)],{type:'model/gltf-binary'}));
 try{return await B.SceneLoader.LoadAssetContainerAsync('',url,scene,undefined,'.glb');}
 finally{URL.revokeObjectURL(url);}
}

const clipNames={Walk:'Walk_Fwd_Loop',Jog:'Jog_Fwd_Loop',Sprint:'Sprint_Loop',
 'Sword slash':'Attack01',Jab:'Attack02','Sword combo C':'Attack03',
 'Cartoon spell cast':'PetalSweep',Knockback:'Hit_Knockback'};

export async function loadClassicSakura(B,scene){
 if(!preferOriginal){
  let asset;
  try{
   configureCodecs(B);
   asset=await loadAsset(B,scene,mobilePath);
   for(const group of asset.animationGroups){
    if(!Object.hasOwn(clipNames,group.name))continue;
    if(group.name==='Cartoon spell cast'){
     for(const {target,animation} of group.targetedAnimations){
      if(target.name!=='Hips'||animation.targetProperty!=='position')continue;
      const rest=target.position;
      const tangent=v=>v?new B.Vector3(0,v.y,0):v;
      animation.setKeys(animation.getKeys().map(k=>{
       const value=k.value.clone();value.x=rest.x;value.z=rest.z;
       return {...k,value,inTangent:tangent(k.inTangent),outTangent:tangent(k.outTangent)};
      }));
     }
    }
    group.name=clipNames[group.name];
   }
   return asset;
  }catch(error){
   asset?.dispose();
   preferOriginal=true;
   bytesByPath.delete(mobilePath);
   console.warn('Sakura: using original Classic asset',error);
  }
 }
 return loadAsset(B,scene,originalPath);
}
