// Parse existing approved game asset only. No embedded asset geometry, textures, or colors.
const SHA='24f8bf8db690b266922bdc0763abe562458e946f029300fc961089e7c741e75b';
const BLOB='184ef8bcf2a68681d7a572e5861d47f786a9f2a1';
const fail=m=>{throw Error('Temple1 segment source: '+m)};
function arrayBytes(input){
 if(input instanceof ArrayBuffer)return new Uint8Array(input);
 if(ArrayBuffer.isView(input))return new Uint8Array(input.buffer,input.byteOffset,input.byteLength);
 return fail('invalid input');
}
async function verify(bytes){
 if(!globalThis.crypto?.subtle)fail('WebCrypto SHA256 unavailable');
 const d=await crypto.subtle.digest('SHA-256',bytes);
 const actual=Array.from(new Uint8Array(d),v=>v.toString(16).padStart(2,'0')).join('');
 if(actual!==SHA)fail('unexpected asset SHA256: '+actual);
}
function checkManifest(m){
 if(m?.schema!=='LAST_CITY_SHRINE_SEGMENTS_1'||m.sourceSha256!==SHA||m.sourceGitBlob!==BLOB||m.parts?.length!==259)fail('manifest source/schema mismatch');
 const expected={foundation:4,wall:92,beam:51,roof:112}, counts={},ids=new Map(),faces=new Set();
 for(const p of m.parts){
  if(!Object.hasOwn(expected,p.kind)||typeof p.subkind!=='string'||![0,1].includes(p.tier)||!Array.isArray(p.sourceFaces)||!p.sourceFaces.length||!Array.isArray(p.supports)||typeof p.anchored!=='boolean'||p.anchored!==(p.kind==='foundation')||p.id!==p.kind+'-'+String(p.sourceFaces[0]).padStart(4,'0')||ids.has(p.id))fail('invalid manifest part');
  counts[p.kind]=(counts[p.kind]||0)+1;ids.set(p.id,p);
  let prev=-1;for(const f of p.sourceFaces){if(!Number.isInteger(f)||f<=prev||f<0||f>=6676||faces.has(f))fail('duplicate/invalid source face');prev=f;faces.add(f)}
 }
 if(faces.size!==6676||Object.keys(expected).some(k=>counts[k]!==expected[k]))fail('manifest incomplete or incorrect class counts');
 function ancestor(id,visited=[]){
  if(visited.includes(id)||!ids.has(id))fail('invalid support ancestry');
  const p=ids.get(id);if(p.anchored){if(p.supports.length)fail('foundation dependency');return true}
  if(!p.supports.length)fail('missing support');return p.supports.every(x=>ancestor(x,[...visited,id]));
 }
 for(const id of ids.keys())ancestor(id);
}
export async function parseShrineSegments(input,manifest) {
 const bytes=arrayBytes(input);if(bytes.byteLength!==533460)fail('source byte length mismatch');
 await verify(bytes);checkManifest(manifest);
 const d=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
 if(d.getUint32(0,true)!==0x46546c67||d.getUint32(4,true)!==2||d.getUint32(8,true)!==bytes.length)fail('GLB 2 header');
 const jl=d.getUint32(12,true),binAt=28+jl;
 if(d.getUint32(16,true)!==0x4e4f534a||d.getUint32(24+jl,true)!==0x004e4942||binAt+d.getUint32(20+jl,true)!==bytes.length)fail('GLB chunk layout');
 const j=JSON.parse(new TextDecoder().decode(bytes.subarray(20,20+jl))),p=j.meshes?.[0]?.primitives?.[0];
 if(j.meshes?.length!==1||j.meshes[0].primitives.length!==1||p.material!==0||j.materials?.length!==1||Object.keys(p.attributes).sort().join(',')!=='COLOR_0,NORMAL,POSITION')fail('unexpected source attributes/material');
 function accessor(i,count,width,componentType) {
  const a=j.accessors[i],v=j.bufferViews[a.bufferView],size=componentType===5126?4:2;
  if(a.count!==count||a.componentType!==componentType||v.byteStride||v.buffer!==0||a.sparse||a.normalized)fail('unexpected accessor');
  const start=binAt+(v.byteOffset||0)+(a.byteOffset||0),length=count*width*size;
  if(start<binAt||start+length>bytes.length)fail('accessor bounds');
  const unpack=componentType===5126?'getFloat32':'getUint16';
  return Array.from({length:count*width},(_,k)=>d[unpack](start+k*size,true));
 }
 const P=accessor(p.attributes.POSITION,13673,3,5126),N=accessor(p.attributes.NORMAL,13673,3,5126),C=accessor(p.attributes.COLOR_0,13673,3,5126),I=accessor(p.indices,20028,1,5123),used=new Set();
 const parts=manifest.parts.map(m=>{
  const sourceVertices=[],map=new Map(),indices=[];
  for(const f of m.sourceFaces)for(let q=0;q<3;q++){const v=I[f*3+q];if(v>=13673)fail('source index overflow');if(!map.has(v)){if(used.has(v))fail('original vertex shared by exported parts');used.add(v);map.set(v,sourceVertices.length);sourceVertices.push(v)}indices.push(map.get(v));}
  let lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
  for(const v of sourceVertices)for(let k=0;k<3;k++){lo[k]=Math.min(lo[k],P[v*3+k]);hi[k]=Math.max(hi[k],P[v*3+k])}
  const center=lo.map((x,k)=>(x+hi[k])/2),bounds=lo.map((x,k)=>hi[k]-x),positions=[],normals=[],colors=[],sourceNegativeZeroPositionOffsets=[];
  for(const v of sourceVertices){
   for(let k=0;k<3;k++){const x=P[v*3+k];if(Object.is(x,-0))sourceNegativeZeroPositionOffsets.push(positions.length);positions.push(x-center[k]);normals.push(N[v*3+k]);colors.push(C[v*3+k]);}colors.push(1);
  }
  return {id:m.id,kind:m.kind,subkind:m.subkind,tier:m.tier,positions,indices,colors,normals,center,bounds,supports:[...m.supports],anchored:m.anchored,material:0,uvs:null,sourceVertices,sourceFaces:[...m.sourceFaces],sourceNegativeZeroPositionOffsets};
 });
 if(used.size!==13673)fail('missing original vertices');
 return {schema:manifest.schema,sourceSha256:SHA,sourceGitBlob:BLOB,coordinate:manifest.coordinate,materials:j.materials,uvsPresent:false,parts};
}
export async function loadShrineSegments(assetURL,manifestURL,{signal}={}) {
 const [a,m]=await Promise.all([fetch(assetURL,{signal}),fetch(manifestURL,{signal})]);if(!a.ok||!m.ok)fail('source or manifest fetch error');
 return parseShrineSegments(await a.arrayBuffer(),await m.json());
}
