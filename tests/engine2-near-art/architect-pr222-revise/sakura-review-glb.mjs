// Node 22+. Self-contained review GLB. No network, external images or npm packages.
import {deflateSync,crc32} from 'node:zlib';
const word=n=>{const b=Buffer.alloc(4);b.writeUInt32BE(n);return b};
function chunk(tag,data){
  const body=Buffer.concat([Buffer.from(tag),data]);
  return Buffer.concat([word(data.length),body,word(crc32(body))]);
}
function png(texture){
  const width=Math.sqrt(texture.length/4);
  if(![64,256,512].includes(width))throw Error('grain dimensions');
  const rows=Array.from({length:width},(_,i)=>Buffer.concat([Buffer.of(0),texture.subarray(i*width*4,(i+1)*width*4)]));
  return Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),
    chunk('IHDR',Buffer.concat([word(width),word(width),Buffer.of(8,6,0,0,0)])),
    chunk('IDAT',deflateSync(Buffer.concat(rows))),chunk('IEND',Buffer.alloc(0))]);
}
const pad=(bytes,value=0)=>Buffer.concat([bytes,Buffer.alloc((4-bytes.length%4)%4,value)]);
export function reviewGLB({mesh,texture,accepted,name="Sakura garden"}){
  const {positions,indices,uvs,colors}=mesh;
  if(!positions.length||positions.length/3>65535)throw Error('empty or oversized');
  const normals=new Float32Array(positions.length);
  for(let i=0;i<indices.length;i+=3){
    const tri=indices.slice(i,i+3).map(j=>3*j),[a,b,c]=tri;
    const [x,y,z]=[0,1,2].map(j=>positions[b+j]-positions[a+j]);
    const [u,v,w]=[0,1,2].map(j=>positions[c+j]-positions[a+j]);
    const n=[y*w-z*v,z*u-x*w,x*v-y*u];
    for(const k of tri)for(let j=0;j<3;j++)normals[k+j]+=n[j];
  }
  for(let i=0;i<normals.length;i+=3){
    const len=Math.hypot(...normals.subarray(i,i+3));
    if(!len)throw Error('degenerate normal');
    for(let j=0;j<3;j++)normals[i+j]/=len;
  }
  const views=[],accessors=[],parts=[];
  let offset=0;
  function add(bytes,target){
    views.push({buffer:0,byteOffset:offset,byteLength:bytes.length,target});
    const data=pad(bytes);parts.push(data);offset+=data.length;
  }
  function attr(data,n,type){
    const index=accessors.length;
    add(Buffer.from(data.buffer),n===1?34963:34962);
    accessors.push({bufferView:index,count:data.length/n,type,componentType:n===1?5123:5126});
  }
  const p=Float32Array.from(positions);
  attr(p,3,'VEC3');
  const min=[Infinity,Infinity,Infinity],max=min.map(x=>-x);
  p.forEach((v,i)=>{const j=i%3;min[j]=Math.min(min[j],v);max[j]=Math.max(max[j],v)});
  Object.assign(accessors[0],{min,max});
  attr(normals,3,'VEC3');
  attr(Float32Array.from(uvs),2,'VEC2');
  attr(Float32Array.from(colors,x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4),4,'VEC4');
  attr(Uint16Array.from(indices),1,'SCALAR');
  add(png(texture));
  const doc={asset:{version:'2.0',generator:'LAST CITY garden recipes'},scene:0,
    scenes:[{nodes:[0]}],nodes:[{mesh:0,name,extras:{accepted}}],
    meshes:[{primitives:[{attributes:{POSITION:0,NORMAL:1,TEXCOORD_0:2,COLOR_0:3},indices:4,material:0}]}],
    materials:[{pbrMetallicRoughness:{baseColorTexture:{index:0},metallicFactor:0,roughnessFactor:.89}}],
    textures:[{source:0}],images:[{bufferView:5,mimeType:'image/png'}],
    accessors,bufferViews:views,buffers:[{byteLength:offset}]};
  const json=pad(Buffer.from(JSON.stringify(doc)),32);
  const header=Buffer.alloc(20);
  header.write('glTF');header.writeUInt32LE(2,4);header.writeUInt32LE(28+json.length+offset,8);
  header.writeUInt32LE(json.length,12);header.write('JSON',16);
  const bin=Buffer.alloc(8);bin.writeUInt32LE(offset);bin.write('BIN',4);
  return Buffer.concat([header,json,bin,...parts]);
}

