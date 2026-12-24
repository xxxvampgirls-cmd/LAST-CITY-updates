/* Research-only conversion of original CC0 Mesh2Motion split assets.
   No retargeting between different species/rest poses. MIT meshoptimizer decoder. */
import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';
import {MeshoptDecoder} from './m2m-reference/meshopt_decoder_reference.mjs';
const require=createRequire(import.meta.url),lib=require('./animation-library.js');
const base='m2m-reference/static/assets', manifest=JSON.parse(fs.readFileSync(path.join(base,'manifest.json'),'utf8'));const out='open-rig-library';fs.mkdirSync(out,{recursive:true});
function bytes(p){return fs.readFileSync(p)}
function readCompressed(p){const b=bytes(p);if(b.readUInt32LE(0)!==0x46546c67||b.readUInt32LE(4)!==2||b.readUInt32LE(8)!==b.length)throw Error('invalid GLB');const l=b.readUInt32LE(12),j=JSON.parse(b.subarray(20,20+l).toString());if(b.readUInt32LE(24+l)!==0x004e4942||j.buffers.some((x,i)=>i!==0&&!x.extensions?.EXT_meshopt_compression?.fallback))throw Error('Unsupported external buffer');return {j,b:b.subarray(28+l)}}

function decoded(g,i){
 const v=g.j.bufferViews[i],e=v.extensions?.EXT_meshopt_compression;
 if(e){if(e.buffer!==0)throw Error('external source buffer');const b=new Uint8Array(e.count*e.byteStride),src=g.b.slice(e.byteOffset||0,(e.byteOffset||0)+e.byteLength);MeshoptDecoder.decodeGltfBuffer(b,e.count,e.byteStride,src,e.mode,e.filter||'NONE');if(b.length!==v.byteLength)throw Error('bad decoded length');return b}
 if(v.buffer!==0)throw Error('external buffer');return g.b.slice(v.byteOffset||0,(v.byteOffset||0)+v.byteLength)
}
const components={SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT4:16},side={5120:[1,'getInt8',127],5121:[1,'getUint8',255],5122:[2,'getInt16',32767],5123:[2,'getUint16',65535],5125:[4,'getUint32',4294967295],5126:[4,'getFloat32',1]};
function readAcc(g,i,cache){const a=g.j.accessors[i],v=g.j.bufferViews[a.bufferView];if(a.sparse)throw Error('sparse unsupported');if(!cache.has(a.bufferView))cache.set(a.bufferView,decoded(g,a.bufferView));const data=cache.get(a.bufferView),d=new DataView(data.buffer,data.byteOffset,data.byteLength),n=components[a.type],[size,get,max]=side[a.componentType],stride=v.byteStride||size*n,off=a.byteOffset||0,vals=new Float32Array(a.count*n);for(let k=0;k<a.count;k++)for(let j=0;j<n;j++){let val=d[get](off+k*stride+size*j,true);if(a.normalized&&a.componentType!==5126)val=Math.max(-1,val/max);if(!Number.isFinite(val))throw Error('invalid accessor value');vals[n*k+j]=val}return {vals,n,a}}
function add(g,v){const {vals,a}=v,off=(g.b.length+3)&~3,bytes=new Uint8Array(off+vals.byteLength);bytes.set(g.b);const d=new DataView(bytes.buffer);vals.forEach((x,i)=>d.setFloat32(off+4*i,x,true));g.b=bytes;let i=g.j.bufferViews.length;g.j.bufferViews.push({buffer:0,byteOffset:off,byteLength:vals.byteLength});let k=g.j.accessors.length;g.j.accessors.push({bufferView:i,componentType:5126,count:a.count,type:a.type,...(a.type==='SCALAR'&&a.min&&a.max?{min:[vals[0]],max:[vals.at(-1)]}:{})});g.j.buffers[0].byteLength=bytes.length;return k}
function named(g){const m=new Map;g.j.nodes.forEach((n,i)=>{if(m.has(n.name))throw Error('duplicate node '+n.name);m.set(n.name,i)});return m}
function near(a,b){if(a===undefined||b===undefined)return a===b;return a.length===b.length&&a.every((v,i)=>Math.abs(v-b[i])<1e-6)}
function parents(g){const p=new Map;g.j.nodes.forEach((n,i)=>{for(const c of n.children||[])p.set(c,i)});return p}
const results=[];
for(const kind of ['fox','horse','bird']){
 const rig=manifest.rigs[kind],dest=lib.read(bytes(path.join(base,rig.model.file))),map=named(dest),destPar=parents(dest);dest.j.animations=[];let keyCount=0;let sourceCount=0;
 for(const item of rig.animations){
  const src=readCompressed(path.join(base,item.file)),smap=named(src),srcPar=parents(src),cache=new Map;
  if(src.j.animations.length!==1)throw Error('source count '+item.file);
  for(const node of src.j.nodes){const id=map.get(node.name);if(id===undefined)throw Error('missing '+node.name);const d=dest.j.nodes[id];for(const k of ['translation','rotation','scale','matrix'])if(!near(node[k],d[k]))throw Error('rest transform differs '+kind+' '+node.name+' '+k);
   // Ignore only exporter-created mesh parent differences; all actual joints preserve their hierarchy.
   const p=srcPar.get(smap.get(node.name)),q=destPar.get(id);if(p!==undefined&&q!==undefined&&src.j.nodes[p].name!==dest.j.nodes[q].name)throw Error('hierarchy differs '+node.name)
  }
  const a=structuredClone(src.j.animations[0]);a.name=item.name;a.extras={...(a.extras||{}),referenceSource:'Mesh2Motion CC0',loop:item.loop,sourceFile:item.file};
  const ids=new Map;function convert(i){if(!ids.has(i)){const v=readAcc(src,i,cache);ids.set(i,add(dest,v))}return ids.get(i)}
  for(const s of a.samplers){const input=readAcc(src,s.input,cache);if(input.a.type!=='SCALAR'||!input.vals.every((v,i)=>i===0||v>input.vals[i-1]))throw Error('time keys non-increasing');keyCount+=input.vals.length;s.input=convert(s.input);s.output=convert(s.output)}
  for(const c of a.channels){c.target.node=map.get(src.j.nodes[c.target.node].name);if(c.target.node===undefined)throw Error('unknown animation node')}
  dest.j.animations.push(a);sourceCount++;
 }
 const file=path.join(out,kind+'-reference.glb');fs.writeFileSync(file,lib.write(dest));const round=lib.list(bytes(file));if(round.clips.length!==sourceCount)throw Error('clip count mismatch');
 results.push({rig:kind,file,joints:dest.j.skins[0].joints.length,motions:sourceCount,keyCount,clips:round.clips});
 console.log(kind,sourceCount,round.joints.length,fs.statSync(file).size);
}
fs.writeFileSync(path.join(out,'manifest-reconstructed.json'),JSON.stringify(results,null,2));
