import assert from 'node:assert/strict';
import {riverPigmentPixels,riverPalette,riverbedPlan,RIVER_VERSION} from './river-surface-art.mjs';
const v={S:3000,stream:t=>({x:t,y:t})};
assert.equal(RIVER_VERSION,'1.0.0');
for(const id of ['A','B','C']){
 const p=riverPigmentPixels(256,512,id);assert.equal(p.length,256*512*4);assert.deepEqual(p,riverPigmentPixels(256,512,id));
 const mean=(u,c)=>{let s=0;for(let y=0;y<512;y++)s+=p[(y*256+u)*4+c];return s/512};
 assert.ok(mean(128,1)>105&&mean(128,1)<mean(224,1));assert.ok(mean(128,1)>mean(224,1)-55);
 assert.ok(p.every((q,i)=>i%4!==3||q===255));
 const bed=riverbedPlan(v,id);assert.equal(bed.length,10);assert.ok(bed.every(a=>a.points.length===1002));
}
assert.throws(()=>riverPigmentPixels(1,1,'unknown'));assert.ok(riverPalette.A.length>4);
console.log('PASS shallow-water art variants, deterministic pigment, same bed outline width');
