// Load the user-supplied trial pack without redistributing extracted assets.
export async function loadSamurai(B,scene){
 const res=await fetch('./LowPolySamuraiTrialPack_v1.1.1.zip');if(!res.ok)throw Error('Samurai ZIP '+res.status);
 const buf=await res.arrayBuffer(),d=new DataView(buf),u=new Uint8Array(buf);let end=-1;
 for(let i=buf.byteLength-22;i>=Math.max(0,buf.byteLength-65557);i--)if(d.getUint32(i,true)===0x06054b50){end=i;break}
 if(end<0)throw Error('ZIP directory missing');let p=d.getUint32(end+16,true);
 for(let j=0;j<d.getUint16(end+10,true);j++){if(d.getUint32(p,true)!==0x02014b50)throw Error('Invalid ZIP directory');let n=d.getUint16(p+28,true),name=new TextDecoder().decode(u.subarray(p+46,p+46+n));
 if(name.endsWith('/GLB/SamuraiFreeModel.glb')){let off=d.getUint32(p+42,true),start=off+30+d.getUint16(off+26,true)+d.getUint16(off+28,true),bytes=u.slice(start,start+d.getUint32(p+20,true)),method=d.getUint16(p+10,true);if(method===8)bytes=new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());else if(method!==0)throw Error('Unsupported ZIP compression');if(bytes.length!==d.getUint32(p+24,true))throw Error('ZIP size mismatch');let url=URL.createObjectURL(new Blob([bytes],{type:'model/gltf-binary'}));try{return await B.SceneLoader.LoadAssetContainerAsync('',url,scene,undefined,'.glb')}finally{URL.revokeObjectURL(url)}}
 p+=46+n+d.getUint16(p+30,true)+d.getUint16(p+32,true)}throw Error('Samurai GLB missing');
}