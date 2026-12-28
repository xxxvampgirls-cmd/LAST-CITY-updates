import {test} from 'node:test';
import assert from 'node:assert/strict';
import {bakeGroundPixels as base} from './nature-ground-kernel-world.mjs';
import {bakeGroundPixels as next} from './nature-ground-kernel-meadow.mjs';
const W=64,H=64,rgba=new Uint8ClampedArray(W*H*4);
for(let j=0;j<rgba.length;j+=4)rgba.set(j<rgba.length/2?[101,145,73,255]:[144,124,98,255],j);
const tiles=Array.from({length:6},(_,i)=>new Float32Array(i===0?[1.0,1.3,.9]:i===1?[.72,.75,.65]:[1,1,1]));
const args=()=>({rgba:rgba.slice(),W,H,S:3000,periods:Array(6).fill(1),tiles,chroma:.72});
test('disabled byte-identical; botanical blend changes only green soil and deterministic',()=>{
 const old=base(args());assert.deepEqual(next(args()),old);const c=next({...args(),botanical:true});assert.notDeepEqual(c.slice(0,c.length/2),old.slice(0,c.length/2));assert.deepEqual(c.slice(c.length/2),old.slice(c.length/2));assert.deepEqual(c,next({...args(),botanical:true}));
});
