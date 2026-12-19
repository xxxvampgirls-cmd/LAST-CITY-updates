// Share downloaded source bytes between lobby and match, but never share a scene container.
let sakuraBytes;
export const SAKURA_LOBBY='sakura-native';
export async function loadClassicSakura(B,scene){
 sakuraBytes??=fetch(new URL('./classic-heroes/sakura.glb.gz?v=sakura-model2',import.meta.url)).then(async r=>{
  if(!r.ok)throw Error('Sakura '+r.status);
  const bytes=new Uint8Array(await r.arrayBuffer());
  if(bytes[0]!==31||bytes[1]!==139)return bytes;
  return new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
 }).catch(e=>{sakuraBytes=undefined;throw e;});
 const url=URL.createObjectURL(new Blob([await sakuraBytes],{type:'model/gltf-binary'}));
 try{return await B.SceneLoader.LoadAssetContainerAsync('',url,scene,undefined,'.glb');}
 finally{URL.revokeObjectURL(url);}
}
