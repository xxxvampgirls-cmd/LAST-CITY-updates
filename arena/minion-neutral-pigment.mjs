// Same opt-in minion RGB correction; exact original Float32 bits retained as
// three small signed ULP residuals per vertex. No original full RGB copy.
const isCachedMinionKey=k=>/^m[01]:(idle|walk|run|attack):\d+$/.test(k);
const NEUTRAL=.82,MAX_BYTES=16*1024*1024;
const tmp=new Float32Array(1),bits=new Uint32Array(tmp.buffer);
const toBits=x=>{tmp[0]=x;return bits[0]},fromBits=x=>{bits[0]=x;return tmp[0]};
function shape(n,c){return n instanceof Float32Array&&c instanceof Float32Array&&n.length>0&&n.length%3===0&&c.length===n.length/3*4}
function fingerprint(a){const arr=new Uint32Array(a.buffer,a.byteOffset,a.length);let x=2166136261,y=0x9e3779b9;for(const b of arr){x=Math.imul(x^b,16777619)>>>0;y=(Math.imul(y^b,2246822519)+3266489917)>>>0}return [x,y]}
const same=(a,b)=>a?.length===2&&b?.length===2&&a[0]===b[0]&&a[1]===b[1];
function factors(n,i){const x=n[i],y=n[i+1],z=n[i+2],len=Math.hypot(x,y,z);if(!Number.isFinite(len)||(len>1e-7&&Math.abs(len-1)>1e-4))return null;const d=Math.max(0,Math.min(1,-x*.45+y*.82-z*.34)),v=.64+.36*d;return [v,v*.99,.74+.26*d]}
export function encodeNeutralPigment(n,baked,{colors=true}={}){
 if(!shape(n,baked))return null;
 const residual=new Uint16Array(n.length/3),out=colors?new Float32Array(baked.length):null,oldBits=new Uint32Array(baked.buffer,baked.byteOffset,baked.length);
 // Hash predicted neutral bits in the no-output preflight, including alpha.
 let x=2166136261,y=0x9e3779b9;
 const hash=b=>{x=Math.imul(x^b,16777619)>>>0;y=(Math.imul(y^b,2246822519)+3266489917)>>>0};
 for(let i=0,j=0;i<n.length;i+=3,j+=4){
  const f=factors(n,i);if(!f||baked[j+3]!==1)return null;let code=0;
  for(let k=0;k<3;k++){
   const raw=baked[j+k]/f[k];if(!Number.isFinite(raw)||raw<0||raw>1+1e-6||oldBits[j+k]>0x3f800001)return null;
   const q=Math.fround(Math.min(1,raw)*NEUTRAL),p=toBits(q/NEUTRAL*f[k]),delta=oldBits[j+k]-p;
   if(delta< -3||delta>3)return null;
   code|=(delta+3)<<(3*k);if(out)out[j+k]=q;hash(toBits(q));
  }
  if(out)out[j+3]=1;hash(0x3f800000);residual[j/4]=code;
 }
 return {colors:out,residual,originalFingerprint:fingerprint(baked),normalFingerprint:fingerprint(n),neutralFingerprint:[x,y]};
}
export function neutralMinionPigment(n,baked){return encodeNeutralPigment(n,baked)?.colors??null}
export function decodeNeutralPigment(n,colors,encoded){
 if(!shape(n,colors)||!(encoded?.residual instanceof Uint16Array)||encoded.residual.length!==n.length/3||!same(fingerprint(n),encoded.normalFingerprint)||!same(fingerprint(colors),encoded.neutralFingerprint))return null;
 const out=new Float32Array(colors.length),outBits=new Uint32Array(out.buffer);
 for(let i=0,j=0;i<n.length;i+=3,j+=4){
  const f=factors(n,i),code=encoded.residual[j/4];if(!f||code>>9||colors[j+3]!==1)return null;
  for(let k=0;k<3;k++){const d=(code>>(3*k))&7;if(d===7)return null;const p=toBits(colors[j+k]/NEUTRAL*f[k]),v=p+d-3;if(v<0||v>0x3f800001)return null;outBits[j+k]=v;}
  out[j+3]=1;
 }
 return same(fingerprint(out),encoded.originalFingerprint)?out:null;
}
export function createNeutralMinionPigment(B,scene,source,{maxBytes=MAX_BYTES}={}){
 const K=B.VertexBuffer.ColorKind,N=B.VertexBuffer.NormalKind;let rows=[],report={active:false,reason:'disabled'};
 function reset(){
  const failed=[];for(const r of rows){if(r.mesh.isDisposed?.())continue;try{
   const current=r.mesh.getVerticesData(K),n=r.mesh.getVerticesData(N);
   if(same(fingerprint(current),r.originalFingerprint))continue;
   const restored=decodeNeutralPigment(n,current,r);if(!restored)throw Error('packed pigment rollback provenance drift');
   r.mesh.setVerticesData(K,restored,r.updatable,4);
   if(!same(fingerprint(r.mesh.getVerticesData(K)),r.originalFingerprint))throw Error('restored RGB mismatch');
  }catch{failed.push(r)}}
  rows=failed;report={active:false,reason:failed.length?'rollback failed':'disabled'};return !failed.length;
 }
 function apply(poses,material,enabled){
  if(!reset())return report;
  const fail=reason=>report={active:false,reason};
  if(!enabled)return report;
  if(B.Engine.Version!=='9.39.0'||scene.isDisposed||scene.getEngine().isWebGPU||source?.name!=='painted-battle'||source.unlit!==true||material?.name!=='painted-battle-minion-lit'||material.unlit!==false||material.disableLighting||material.albedoTexture||material.emissiveTexture||!material.emissiveColor||material.emissiveColor.asArray().some(v=>v!==0))return fail('exact lit pigment material not validated');
  const entries=[...poses].filter(([k])=>isCachedMinionKey(k));if(!entries.length)return fail('no cached robot poses');
  const plan=[];let bytes=0,rawBytes=0,largest=0,vertices=0;
  // Preflight exact owners and byte budget without constructing any arrays.
  for(const [key,p] of entries){const m=p.mesh;if(!m||m.name!=='cached-'+key||m.material!==material||m.hasVertexAlpha||!m.useVertexColors||!scene.meshes.includes(m)||m.isDisposed?.()||!m.isWorldMatrixFrozen||m.subMeshes?.length!==1||m.geometry?.meshes?.length!==1)return fail('exact cached robot owner drift');
   const before=m.getVerticesData(K),normals=m.getVerticesData(N);if(!shape(normals,before)||before.length!==m.getTotalVertices()*4||plan.some(r=>r.mesh===m))return fail('float32 color layout drift');
   bytes+=before.length/4*2;rawBytes+=before.byteLength;largest=Math.max(largest,before.byteLength);vertices+=before.length/4;plan.push({mesh:m,updatable:m.getVertexBuffer(K).isUpdatable()});
  }
  // Retained residual + transient largest original/candidate color pair.
  // 128 bytes per pose accounts for fingerprint/record metadata conservatively.
  const metadata=plan.length*128,peak=bytes+2*largest+metadata;
  if(peak>maxBytes)return {...fail('rollback CPU memory budget exceeded'),rawBytes,rollbackBytes:bytes,peakAdditionalBytes:peak,maxBytes};
  // Validate all encodings, holding only compact residuals, not full RGBA.
  for(const row of plan){const encoded=encodeNeutralPigment(row.mesh.getVerticesData(N),row.mesh.getVerticesData(K),{colors:false});if(!encoded)return fail('legacy paint ramp not losslessly reversible');Object.assign(row,encoded);delete row.colors;}
  try{
   for(const row of plan){const m=row.mesh,before=m.getVerticesData(K),n=m.getVerticesData(N);
    if(!same(fingerprint(before),row.originalFingerprint)||!same(fingerprint(n),row.normalFingerprint))throw Error('preflight provenance drift');
    const after=new Float32Array(before.length);
    for(let i=0,j=0;i<n.length;i+=3,j+=4){const f=factors(n,i);for(let k=0;k<3;k++)after[j+k]=Math.min(1,before[j+k]/f[k])*NEUTRAL;after[j+3]=1;}
    if(!same(fingerprint(after),row.neutralFingerprint))throw Error('expected neutral bits differ');
    rows.push(row);
    try{m.setVerticesData(K,after,row.updatable,4);if(!same(fingerprint(m.getVerticesData(K)),row.neutralFingerprint))throw Error('color upload mismatch')}
    catch(e){m.setVerticesData(K,before,row.updatable,4);throw e;}
   }
  }catch(e){if(!reset())return report;return fail('color upload failed: '+String(e?.message||e));}
  return report={active:true,count:rows.length,vertices,rawBytes,rollbackBytes:bytes,peakAdditionalBytes:peak,maxBytes,neutral:NEUTRAL,encoding:'exact signed float32 ULP residual (2 bytes/vertex)',reason:null};
 }
 return {apply,reset,info:()=>report};
}
