// WebGL/WebGPU-independent deterministic loader for a validated Sakura pack.
const names=new Set(['sakura','sakura-rich','maple','maple-rich','pine','bamboo','bush','grass','flower','crag','limestone','basalt','peak','sakura-landmark']);
const fail=reason=>{throw new Error('Invalid nature pack: '+reason)};
export function decodeNaturePack(input){
 const u=input instanceof Uint8Array?input:new Uint8Array(input);if(u.byteLength<12||u.byteLength>8_000_000)fail('size');
 const dv=new DataView(u.buffer,u.byteOffset,u.byteLength);
 if(dv.getUint32(0,false)!==0x4c434e32||dv.getUint16(4,true)!==1)fail('header');
 const count=dv.getUint16(6,true),len=dv.getUint32(8,true),start=12+Math.ceil(len/4)*4;
 if(count!==names.size||len>60000||start>u.byteLength)fail('manifest header');
 let m;try{m=JSON.parse(new TextDecoder().decode(u.subarray(12,12+len)))}catch{fail('manifest JSON')}
 if(!Array.isArray(m.entries)||m.entries.length!==count||m.bodyBytes!==u.byteLength-start)fail('manifest structure');
 const out=Object.create(null);const seen=new Set(),used=[];
 function block(offset,n,size){if(!Number.isSafeInteger(offset)||!Number.isSafeInteger(n)||offset<0||n<0||offset%size||offset+n*size>m.bodyBytes)fail('block range');used.push([offset,offset+n*size]);return start+offset}
 for(const e of m.entries){
  const {name,n,bounds}=e;if(!names.has(name)||seen.has(name)||!Number.isInteger(n)||n<3||n>=65535)fail('asset descriptor');seen.add(name);
  if(!Array.isArray(bounds)||bounds.length!==2||!bounds.every(q=>Array.isArray(q)&&q.length===3&&q.every(Number.isFinite))||bounds[0].some((v,i)=>v>=bounds[1][i]))fail('bounds');
  const pos=new Float32Array(n*3),normal=new Float32Array(n*3),colors=new Float32Array(n*3),uvs=new Float32Array(n*2);
  let at=block(e.pos,n*3,2);for(let j=0;j<pos.length;j++)pos[j]=bounds[0][j%3]+dv.getUint16(at+j*2,true)/65535*(bounds[1][j%3]-bounds[0][j%3]);
  at=block(e.normal,n*3,2);for(let j=0;j<normal.length;j+=3){let x=dv.getInt16(at+j*2,true)/32767,y=dv.getInt16(at+(j+1)*2,true)/32767,z=dv.getInt16(at+(j+2)*2,true)/32767;const l=Math.hypot(x,y,z);if(l<.98||l>1.02)fail('normal');normal[j]=x/l;normal[j+1]=y/l;normal[j+2]=z/l}
  at=block(e.col,n*3,1);for(let j=0;j<colors.length;j++)colors[j]=dv.getUint8(at+j)/255;
  at=block(e.uv,n*2,2);for(let j=0;j<uvs.length;j++)uvs[j]=dv.getUint16(at+j*2,true)/65535;
  if(!Array.isArray(e.levels)||e.levels.length!==4)fail('LODs');const levels=[];
  for(const q of e.levels){if(!Array.isArray(q)||q.length!==2||q[1]<3||q[1]%3||q[1]>30000)fail('LOD descriptor');let at=block(q[0],q[1],2);const arr=new Uint16Array(q[1]);for(let j=0;j<arr.length;j++){arr[j]=dv.getUint16(at+j*2,true);if(arr[j]>=n)fail('index')}levels.push(arr)}
  if(levels.some((q,i)=>i>0&&q.length>levels[i-1].length))fail('LOD order');
  out[name]={positions:pos,normals:normal,colors,uvs,levels,bounds};
 }
 used.sort((a,b)=>a[0]-b[0]);for(let i=1;i<used.length;i++)if(used[i][0]<used[i-1][1])fail('overlapping blocks');
 return out;
}
export async function fetchNaturePack(url,{signal,fetcher=fetch}={}){
 const r=await fetcher(url,{signal,cache:'force-cache'});if(!r.ok)throw new Error('Nature pack HTTP '+r.status);
 let raw=new Uint8Array(await r.arrayBuffer());if(raw[0]===31&&raw[1]===139){if(typeof DecompressionStream!=='function')throw new Error('Nature pack decompression unsupported');raw=new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());}
 return decodeNaturePack(raw)
}
