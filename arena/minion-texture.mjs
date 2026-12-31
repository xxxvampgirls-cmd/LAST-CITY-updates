// Owner-approved isolated Sakura minion texture reference. No pose/geometry/index/color edits.
import {UV_BASE64,ALBEDO_BASE64,EYE_BASE64,POSE_FINGERPRINTS} from './minion-surface-data.mjs';
import {applyIvoryMinionLacquer} from './minion-ivory-pigment.mjs';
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
 let report={active:false,reason:'disabled'},ivoryControl=null;
 function reset(){
  if(ivoryControl&&typeof window!=='undefined'){if(window.setMinionIvoryPreview===ivoryControl.set)delete window.setMinionIvoryPreview;if(window.inspectMinionIvoryPreview===ivoryControl.inspect)delete window.inspectMinionIvoryPreview;ivoryControl=null;}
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
  let ivoryReport=null;
  const ivoryRequested=typeof location!=='undefined'&&new URLSearchParams(location.search).get('minionIvory')==='1';
  const ivoryQA=ivoryRequested&&new URLSearchParams(location.search).get('minionIvoryQA')==='1';
  function texture(name,payload,gamma){
   const data=atlasBytes(payload);
   if(name==='minion-lacquer-atlas'&&ivoryRequested){
    const candidate=ivoryQA?data.slice():data;
    ivoryReport=applyIvoryMinionLacquer(candidate,atlasBytes(EYE_BASE64));
    if(ivoryQA&&ivoryReport.ok)ivoryControl={source:data,candidate,active:false};
   }if(data.length!==SIZE*SIZE*4)throw Error('invalid atlas payload');
   const t=B.RawTexture.CreateRGBATexture(data,SIZE,SIZE,scene,true,false,B.Texture.TRILINEAR_SAMPLINGMODE);t.name=name;t.gammaSpace=gamma;t.wrapU=t.wrapV=B.Texture.CLAMP_ADDRESSMODE;textures.push(t);return t
  }
  material.albedoTexture=texture('minion-lacquer-atlas',ALBEDO_BASE64,true);
  material.emissiveTexture=texture('minion-eye-only-atlas',EYE_BASE64,true);
  material.emissiveColor=new B.Color3(.85,.85,.85);
  if(ivoryControl){
    const q=ivoryControl,albedo=material.albedoTexture,eye=material.emissiveTexture,internal=albedo.getInternalTexture();
    if(typeof albedo.update!=='function'||!internal)return fail('existing minion atlas update unsupported');
    const valid=()=>material.albedoTexture===albedo&&material.emissiveTexture===eye&&albedo.getInternalTexture()===internal&&scene.textures.includes(albedo)&&scene.textures.includes(eye);
    const set=on=>{if(typeof on!=='boolean'||!valid())return false;albedo.update(on?q.candidate:q.source);q.active=on;return valid();};
    const inspect=()=>({active:q.active,ok:valid(),changed:ivoryReport.changed,albedo:albedo.uniqueId,eyes:eye.uniqueId,poseCount:entries.length,rawBytes:q.source.length});
    q.set=set;q.inspect=inspect;window.setMinionIvoryPreview=set;window.inspectMinionIvoryPreview=inspect;
  }
  for(const [k,m] of entries){
    const team=k[1]==='1'?1:0,buf=buffers[team].createVertexBuffer(K.UVKind,0,2);
    const row={mesh:m,buffer:buf,useVertexColors:m.useVertexColors};rows.push(row);
    m.setVerticesBuffer(buf);m.useVertexColors=false;
    if(m.getVertexBuffer(K.UVKind)!==buf||buf.getWrapperBuffer()!==buffers[team])throw Error('UV buffer sharing unavailable')
  }
  report={active:true,reason:null,count:rows.length,verticesPerPose:V,trianglesAdded:0,drawsAdded:0,newUvBuffers:2,uvBytes:2*V*2*4,textureRawBytes:2*SIZE*SIZE*4,estimatedTextureMipBytes:Math.ceil(2*SIZE*SIZE*4*4/3),materialTextureCount:2,eyeOnly:true,retainsOriginalColors:true,ivory:ivoryReport};
  return {...report,reset,info:()=>report}
 }catch(e){return fail(String(e?.message||e))}
}
