import assert from 'node:assert/strict';
import {bakeGroundPixels} from './nature-ground-kernel.mjs';
const W=32,H=24,S=3000,periods=[12,12,12,12,12,12],tiles=periods.map((n,i)=>Float32Array.from({length:n*n*3},(_,k)=>.55+(i+1)*.07+((k%29)/100)));
const base=Uint8ClampedArray.from({length:W*H*4},(_,k)=>k%4===3?255:(k*37+61)%239);
const orig=base.slice(),a=bakeGroundPixels({rgba:base.slice(),W,H,S,periods,tiles,strength:.82});
assert.equal(a.length,orig.length);assert.ok(a.some((v,k)=>k%4!==3&&v!==orig[k]));assert.ok(a.every((v,k)=>k%4!==3||v===orig[k]));assert.deepEqual(a,bakeGroundPixels({rgba:base.slice(),W,H,S,periods,tiles,strength:.82}));assert.deepEqual(orig,bakeGroundPixels({rgba:base.slice(),W,H,S,periods,tiles,strength:0}));
assert.throws(()=>bakeGroundPixels({rgba:base.slice(0,5),W,H,S,periods,tiles}),/ground/i);
console.log('PASS worker kernel deterministic and alpha preserved; malformed buffer refused');
