import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {gunzipSync} from 'node:zlib';
import {decodeNaturePack} from './nature-pack.mjs';
const manifest=JSON.parse(fs.readFileSync('nature-hybrid-pack-manifest.json','utf8'));
const file=fs.readFileSync('classic-nature-hybrid-pack.bin.gz'),raw=gunzipSync(file);
const model=decodeNaturePack(raw);
assert.deepEqual(Object.keys(model).sort(),Object.keys(manifest.sources).sort());
for(const [kind,source] of Object.entries(manifest.sources)){
 const a=JSON.parse(fs.readFileSync(source,'utf8')),b=model[kind];assert.deepEqual(b.bounds,a.bounds);
 assert.equal(b.positions.length,a.positions.length);assert.equal(b.normals.length,a.normals.length);assert.equal(b.colors.length,a.colors.length);assert.equal(b.uvs.length,a.uvs.length);
 for(let k=0;k<a.positions.length;k++)assert.ok(Math.abs(b.positions[k]-a.positions[k])<.0001,kind+' position');
 for(let k=0;k<a.normals.length;k++)assert.ok(Math.abs(b.normals[k]-a.normals[k])<.00009,kind+' normal');
 for(let k=0;k<a.colors.length;k++)assert.ok(Math.abs(b.colors[k]-a.colors[k])<=1/510+.000002,kind+' color');
 const tile=manifest.rockTiles[kind];for(let k=0;k<a.uvs.length;k++){let uv=a.uvs[k];if(tile!==undefined)uv=((k%2?1-Math.floor(tile/4):tile%4)*256+8.5+Math.max(0,Math.min(1,uv))*239)/(k%2?512:1024);assert.ok(Math.abs(b.uvs[k]-uv)<.00001,kind+' uv');}
 for(let l=0;l<4;l++)assert.deepEqual(Array.from(b.levels[l]),a.levels[l],kind+' LOD'+l);
}
assert.throws(()=>decodeNaturePack(raw.subarray(0,28)),/nature pack/i);
const damaged=Buffer.from(raw);damaged[0]=0;assert.throws(()=>decodeNaturePack(damaged),/nature pack/i);
assert.ok(file.length<1_000_000,'compressed pack <1 MB');
console.log('PASS quantized native geometry exact LOD indices, bounded decode error, malformed data rejection, bytes',file.length,raw.length);
