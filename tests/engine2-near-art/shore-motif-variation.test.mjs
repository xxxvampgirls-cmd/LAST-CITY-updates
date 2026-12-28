import assert from 'node:assert/strict';import {shoreMotifVariation,MOTIF_VERSION} from './shore-motif-variation.mjs';
assert.equal(MOTIF_VERSION,'1.0.0');
const signatures=new Set();
for(const f of [.09,.16,.23,.31,.36,.42,.45,.47])for(const sign of [-1,1]){
 const rows=Array.from({length:4},(_,j)=>shoreMotifVariation(f,sign,j));
 assert.deepEqual(rows,Array.from({length:4},(_,j)=>shoreMotifVariation(1-f,-sign,j)));
 for(let j=0;j<4;j++){const a=rows[j];assert.ok(a.r>0&&a.r<=(j?7:13));assert.ok(a.h>0&&a.h<=(j?18:9));assert.ok(Number.isFinite(a.angle));assert.equal(a.asset,j?'grass':'crag')}
 signatures.add(rows.map(a=>[a.r,a.h]).join('|'));
}
assert.ok(signatures.size>=5);console.log('PASS bounded visual-only shoreline variation, bilateral deterministic recipe');
