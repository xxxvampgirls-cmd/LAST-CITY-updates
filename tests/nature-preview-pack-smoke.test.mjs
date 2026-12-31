import assert from 'node:assert/strict';import fs from 'node:fs';import {gunzipSync} from 'node:zlib';import {decodeNaturePack} from '../arena/nature-pack.mjs';import {bakeGroundPixels} from '../arena/nature-ground-kernel.mjs';
const gz=fs.readFileSync(new URL('../arena/classic-nature-pack.bin.gz',import.meta.url)),raw=gunzipSync(gz),p=decodeNaturePack(raw);
assert.equal(Object.keys(p).length,14);assert.ok(gz.length<1_000_000);
for(const [k,a] of Object.entries(p)){for(const l of a.levels){assert.ok(l.length%3===0);for(let x of l)assert.ok(x<a.positions.length/3);}for(let i=1;i<4;i++)assert.ok(a.levels[i].length<=a.levels[i-1].length);assert.ok(a.positions.every(Number.isFinite));}
assert.throws(()=>decodeNaturePack(raw.subarray(0,28)),/nature pack/i);
const rgba=new Uint8ClampedArray(32*32*4).fill(127),periods=[12,12,12,12,12,12],tiles=periods.map(n=>new Float32Array(n*n*3).fill(.8));
const out=bakeGroundPixels({rgba:rgba.slice(),W:32,H:32,S:3000,periods,tiles,strength:.82});assert.ok(out.some((v,i)=>i%4!==3&&v!==127));assert.ok(out.every((v,i)=>i%4!==3||v===127));
console.log('PASS optional native nature asset pack and worker kernel');
