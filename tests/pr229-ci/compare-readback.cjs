const fs=require('node:fs'),assert=require('node:assert/strict');
const [a,b]=process.argv.slice(2).map(p=>JSON.parse(fs.readFileSync(p)));
assert.ok(a&&b&&a.lane==='A'&&b.lane==='B');
assert.equal(a.status,'TERRAIN_CAPTURED_NOT_PARITY_CERTIFIED');assert.equal(b.status,a.status);
assert.equal(a.base,b.base);assert.equal(a.tree,b.tree);assert.equal(a.browser,b.browser);
const url=p=>{const u=new URL(p.url);u.searchParams.delete('terrainReadbackCPU');return u.search;};assert.equal(url(a),url(b));
for(const k of ['/classic-world.mjs','/classic-terrain.mjs','/nature-ground-loader.mjs'])assert.equal(a.routes[k].sha256,b.routes[k].sha256);
const x=a.terrain,y=b.terrain;
assert.deepEqual(x.dimensions,y.dimensions);assert.equal(x.worker.audit.sourceContext,false);assert.equal(y.worker.audit.sourceContext,true);
assert.deepEqual(x.worker.audit.tiles,Array(6).fill(false));assert.deepEqual(y.worker.audit.tiles,Array(6).fill(true));
const sha=/^[a-f0-9]{64}$/;
for(const [name,v,w] of [['source RGBA',x.worker.audit.sourceRGBA,y.worker.audit.sourceRGBA],['worker RGBA',x.worker.audit.workerRGBA,y.worker.audit.workerRGBA],['full final terrain RGBA',x.finalRGBA,y.finalRGBA],...x.worker.audit.tileFloat32.map((v,i)=>['tile '+i,v,y.worker.audit.tileFloat32[i]])]){
 assert.match(v,sha);assert.equal(v,w,'pixel parity failure: '+name);
}
const timing=t=>({firstTileReadMs:t.worker.detail.tiles[0].readMs,allTileReadMs:t.worker.detail.tiles.reduce((s,r)=>s+r.readMs,0),fullReadMs:t.worker.detail.fullReadMs,finalReadMs:t.finalReadMs,paintThroughFinalReadMs:t.paintToFinalReadMs,auditAdjustedMs:t.paintToFinalReadMs-t.worker.audit.hashMs});
const A=timing(x),B=timing(y),gain=A.auditAdjustedMs-B.auditAdjustedMs;
assert.ok(Object.values(A).concat(Object.values(B)).every(Number.isFinite));
console.log(JSON.stringify({status:'EXACT_TERRAIN_INPUT_AND_FINAL_PIXEL_PARITY',A,B,observedGainMs:gain,scope:'isolated real authored map prepare; no full boot, GPU or device performance claim; single paired CI trace only, HOLD until full readiness and art gates'},null,2));
