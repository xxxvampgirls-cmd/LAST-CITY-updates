// Offline pack of original tested assets. No source GLB redistribution.
// Positions/UV quantized u16, normals i16, vertex color u8 and raw u16 LOD indices.
import fs from 'node:fs';import {gzipSync} from 'node:zlib';
const sources={sakura:'sakura-airy-round-canopy.json','sakura-rich':'sakura-rich-spray-canopy.json',maple:'maple-airy-spray-canopy.json','maple-rich':'maple-rich-round-canopy.json',...Object.fromEntries(['pine','bamboo','bush','grass','flower'].map(k=>[k,k+'-soft-green-plant.json'])),...Object.fromEntries(['crag','limestone','basalt','peak'].map(k=>[k,k+'-hybrid-rock.json'])),'sakura-landmark':'landmark-tree-rounded.json'};
const rockTiles={crag:1,limestone:3,basalt:0,peak:4};
const chunks=[],entries=[];let offset=0;
function write(data,align=2){if(offset%align){const p=Buffer.alloc(align-offset%align);chunks.push(p);offset+=p.length;}const at=offset;const b=Buffer.from(data.buffer,data.byteOffset,data.byteLength);chunks.push(b);offset+=b.length;return at}
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
for(const [name,file] of Object.entries(sources)){
 const m=JSON.parse(fs.readFileSync(file,'utf8')),n=m.positions.length/3;
 const pos=Uint16Array.from(m.positions,(v,j)=>Math.round(clamp((v-m.bounds[0][j%3])/(m.bounds[1][j%3]-m.bounds[0][j%3]),0,1)*65535));
 const normal=Int16Array.from(m.normals,v=>Math.round(clamp(v,-1,1)*32767));
 const col=Uint8Array.from(m.colors,v=>Math.round(clamp(v,0,1)*255));
 const tile=rockTiles[name];
 const uv=Uint16Array.from(m.uvs,(v,k)=>{if(tile!==undefined)v=((k%2?1-Math.floor(tile/4):tile%4)*256+8.5+clamp(v,0,1)*239)/(k%2?512:1024);return Math.round(clamp(v,0,1)*65535)});
 const e={name,n,bounds:m.bounds,pos:write(pos),normal:write(normal),col:write(col,1),uv:write(uv),levels:[]};
 for(const l of m.levels){const arr=Uint16Array.from(l);e.levels.push([write(arr),arr.length])}
 entries.push(e);
}
const manifest=Buffer.from(JSON.stringify({entries,bodyBytes:offset}));const header=Buffer.alloc(12);header.write('LCN2');header.writeUInt16LE(1,4);header.writeUInt16LE(entries.length,6);header.writeUInt32LE(manifest.length,8);const pad=Buffer.alloc((4-manifest.length%4)%4);
const raw=Buffer.concat([header,manifest,pad,...chunks]);const gz=gzipSync(raw,{level:9});
fs.writeFileSync('classic-nature-hybrid-pack.bin.gz',gz);fs.writeFileSync('nature-hybrid-pack-manifest.json',JSON.stringify({sources,rockTiles,rawBytes:raw.length,gzipBytes:gz.length,assets:entries.map(e=>({name:e.name,bounds:e.bounds,n:e.n,triangles:e.levels.map(q=>q[1]/3)}))},null,2));console.log('packed',entries.length,'assets',raw.length,'raw',gz.length,'compressed');
