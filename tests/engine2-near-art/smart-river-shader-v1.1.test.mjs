import assert from 'node:assert/strict';
import {smartRiverReference,smartShorePoint,smartRiverCode,SMART_RIVER_VERSION} from './smart-river-shader-v1.1.mjs';
assert.equal(SMART_RIVER_VERSION,'1.1.0');
for(const variant of ['A','B']){
 const center=smartRiverReference(.5,1200,1200,0,variant),edge=smartRiverReference(.04,1200,1200,0,variant);
 assert.ok(center.depth>edge.depth);assert.ok(edge.alphaScale<=center.alphaScale&&center.alphaScale<=1);
 assert.ok(center.color.every(Number.isFinite));assert.ok(center.glint>=0&&center.glint<=.043);
 const edge2=smartRiverReference(.04,1200,1200,1.2,variant);assert.equal(edge.depth,edge2.depth);assert.equal(edge.alphaScale,edge2.alphaScale);
 const code=smartRiverCode(variant); assert.ok(code.CUSTOM_FRAGMENT_UPDATE_ALPHA.includes('vDiffuseUV'));assert.ok(!/texture2D|sampler2D|texture\s*\(/.test(Object.values(code).join(' ')));
}
const S=3000,v={stream:t=>({x:t,y:t})},w={size:S,river:{blocked:(x,y)=>Math.abs(x-y)<76},paths:[],cross:[],bridges:[]};
let moved=0;
for(const f of [.16,.23,.31,.36])for(const sign of [-1,1])for(let j=0;j<4;j++){
 const p=v.stream(S*f),old={x:p.x+sign*22+(j-1.5)*8,y:p.y-sign*22+(j-1.5)*8};
 const a=smartShorePoint(w,v,f,sign,j,old,j===0?8:5,()=>true);
 assert.ok(w.river.blocked(a.x,a.y));assert.deepEqual(a,smartShorePoint(w,v,f,sign,j,old,j===0?8:5,()=>true));if(a.moved)moved++;
}
assert.ok(moved>15);
const fallback=smartShorePoint(w,v,.16,1,2,{x:500,y:490},7,()=>false);assert.deepEqual(fallback,{x:500,y:490,moved:false});
console.log('PASS depth/alpha/time separation, zero new sampler, safe deterministic shoreline placement');

assert.ok(smartRiverCode('B').CUSTOM_FRAGMENT_UPDATE_ALPHA.includes('baseColor.rgb*='));
assert.ok(!smartRiverCode('B').CUSTOM_FRAGMENT_UPDATE_ALPHA.includes('sin('));
console.log('PASS v1.1 pigment detail preserved, trig-free glint');