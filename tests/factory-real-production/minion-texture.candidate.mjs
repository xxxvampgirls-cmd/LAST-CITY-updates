// Owner-approved isolated Sakura minion texture reference. No pose/geometry/index/color edits.
import {UV_BASE64,ALBEDO_BASE64,EYE_BASE64,POSE_FINGERPRINTS} from './minion-surface-data.mjs';
import {ceramicPalette,bytesHash} from './minion-ceramic-palette.mjs';
const V=9711,COUNT=110,SIZE=256;
// Decode directly where supported. Avoid the intermediate per-byte JS array on older phones.
export function atlasBytes(s){
 if(typeof Uint8Array.fromBase64==='function')return Uint8Array.fromBase64(s);
 const raw=atob(s),out=new Uint8Array(raw.length);
 for(let i=0;i<raw.length;i++)out[i]=raw.charCodeAt(i);
 return out;
}
export function teamUVs(u){
 if(!(u instanceof Float32Array)||u.length!==V*2)throw Error('invalid UV payload');
 const red=new Float32Array(u.length);
 for(let i=0;i<u.length;i+=2){
   const x=u[i],y=u[i+1];
   if(!(x>=0&&x<=1&&y>=0&&y<.5))throw Error('minion atlas team bounds');
   red[i]=x;red[i+1]=y+.5;
 }
 return [u,red];
}
export function minionTextureFingerprint(p){
 if(!(p instanceof Float32Array))return null;
 let h=2166136261,j=0x9e3779b9;for(let v of new Uint32Array(p.buffer,p.byteOffset,p.length)){h=Math.imul(h^v,16777619)>>>0;j=(Math.imul(j^v,2246822519)+3266489917)>>>0}return [h,j]
}
export function prepareMinionTexture(B,scene,entries,material){
 const K=B.VertexBuffer,engine=scene.getEngine(),buffers=[],textures=[],rows=[];
 const old={albedoTexture:material?.albedoTexture,emissiveTexture:material?.emissiveTexture,emissiveColor:material?.emissiveColor};
 let report={active:false,reason:'disabled'},previewControl=null;
 function reset(){
  if(previewControl&&globalThis.setMinionCeramicPreview===previewControl){delete globalThis.setMinionCeramicPreview;delete globalThis.minionCeramicInspect;}previewControl=null;
  for(const row of rows.splice(0)){
    const m=row.mesh;if(m.isDisposed?.())continue;
    const bound=m.getVertexBuffer(K.UVKind);
    if(bound===row.buffer){m.removeVerticesData(K.UVKind);m.useVertexColors=row.useVertexColors}
  }
  if(material&&!material.isDisposed?.()){
    if(textures.includes(material.albedoTexture))material.albedoTexture=old.albedoTexture;
    if(textures.includes(material.emissiveTexture)){material.emissiveTexture=old.emissiveTexture;material.emissiveColor=old.emissiveColor}
  }
  for(const t of textures.splice(0))t.dispose();for(const b of buffers.splice(0))b.dispose();
  report={active:false,reason:'reset'};return true
 }
 function fail(reason){reset();report={active:false,reason};return {...report,reset,info:()=>report}}
 if(scene.isDisposed||engine.isWebGPU||B.Engine.Version!=='9.39.0'||material?.name!=='painted-battle-minion-lit'||material.getClassName?.()!=='PBRMaterial'||material.unlit||material.disableLighting||old.albedoTexture||old.emissiveTexture||old.emissiveColor?.asArray().some(x=>x!==0)||material.albedoColor?.asArray().some(x=>x!==1)||!Array.isArray(entries)||entries.length!==COUNT)return fail('exact lit Sakura minion profile required');
 const keys=new Set();
 for(const [k,m] of entries){
  const f=POSE_FINGERPRINTS[k],p=m?.getVerticesData(K.PositionKind),actual=minionTextureFingerprint(p),ix=m?.getIndices();
  if(!f||keys.has(k)||!actual||f.some((x,i)=>x!==actual[i])||m.name!=='cached-'+k||m.isDisposed?.()||!scene.meshes.includes(m)||m.getTotalVertices()!==V||m.getTotalIndices()!==V||!ix||ix.length!==V||ix.some((x,i)=>x!==i)||!m.useVertexColors||m.isVerticesDataPresent(K.UVKind)||m.hasVertexAlpha||m.geometry?.meshes?.length!==1||m.subMeshes?.length!==1||!m.isVerticesDataPresent(K.NormalKind)||!m.isVerticesDataPresent(K.ColorKind))return fail('exact source pose/attribute guard: '+k);
  keys.add(k)
 }
 try{
  const teams=teamUVs(new Float32Array(atlasBytes(UV_BASE64).buffer));
  for(const a of teams)buffers.push(new B.Buffer(engine,a,false,2));
  function texture(name,payload,gamma){
   const data=atlasBytes(payload);if(data.length!==SIZE*SIZE*4)throw Error('invalid atlas payload');
   const t=B.RawTexture.CreateRGBATexture(data,SIZE,SIZE,scene,true,false,B.Texture.TRILINEAR_SAMPLINGMODE);t.name=name;t.gammaSpace=gamma;t.wrapU=t.wrapV=B.Texture.CLAMP_ADDRESSMODE;textures.push(t);return t
  }
  material.albedoTexture=texture('minion-lacquer-atlas',ALBEDO_BASE64,true);
  material.emissiveTexture=texture('minion-eye-only-atlas',EYE_BASE64,true);
  material.emissiveColor=new B.Color3(.85,.85,.85);
  for(const [k,m] of entries){
    const team=k[1]==='1'?1:0,buf=buffers[team].createVertexBuffer(K.UVKind,0,2);
    const row={mesh:m,buffer:buf,useVertexColors:m.useVertexColors};rows.push(row);
    m.setVerticesBuffer(buf);m.useVertexColors=false;
    if(m.getVertexBuffer(K.UVKind)!==buf||buf.getWrapperBuffer()!==buffers[team])throw Error('UV buffer sharing unavailable')
  }
  report={active:true,reason:null,count:rows.length,verticesPerPose:V,trianglesAdded:0,drawsAdded:0,newUvBuffers:2,uvBytes:2*V*2*4,textureRawBytes:2*SIZE*SIZE*4,estimatedTextureMipBytes:Math.ceil(2*SIZE*SIZE*4*4/3),materialTextureCount:2,eyeOnly:true,retainsOriginalColors:true};
  if(new URLSearchParams(globalThis.location?.search||'').get('minionCeramic')==='1'){
   const t=material.albedoTexture,eye=material.emissiveTexture,base=atlasBytes(ALBEDO_BASE64),alt=ceramicPalette(base),sourceEye=bytesHash(atlasBytes(EYE_BASE64));
   report.ceramic={prepared:true,active:false,hash:bytesHash(base),eyeHash:sourceEye};
   previewControl=enabled=>{
    if(!report.active||!report.ceramic?.prepared||material.albedoTexture!==t||material.emissiveTexture!==eye||t.isDisposed?.()||typeof t.update!=='function'||rows.length!==COUNT||rows.some(row=>row.mesh.isDisposed?.()||row.mesh.getVertexBuffer(K.UVKind)!==row.buffer||row.mesh.material!==material))return false;
    const data=enabled?alt:base;t.update(data);report.ceramic.active=!!enabled;report.ceramic.hash=bytesHash(data);return true
   };
   globalThis.setMinionCeramicPreview=previewControl;globalThis.minionCeramicInspect=()=>({...report.ceramic,poseCount:rows.length,materialTextureCount:2,albedoSame:material.albedoTexture===t,eyeSame:material.emissiveTexture===eye,uvBindingsSame:rows.every(row=>row.mesh.getVertexBuffer(K.UVKind)===row.buffer)});
  }
  return {...report,reset,info:()=>report}
 }catch(e){return fail(String(e?.message||e))}
}
