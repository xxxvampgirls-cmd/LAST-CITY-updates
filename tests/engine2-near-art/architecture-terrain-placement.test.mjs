import test from 'node:test';import assert from 'node:assert/strict';import {planTerrainFoundation,localToWorld,worldToLocal,auditTerrainFoundations} from './architecture-terrain-placement.mjs';
const x=1322.2254839696195,z=914.641624241664,angle=13,sx=17.472,sy=23.412,c=Math.cos(angle),s=Math.sin(angle);
const rect=(x,z,hx,hz)=>[[x-hx,z-hz],[x+hx,z-hz],[x+hx,z+hz],[x-hx,z+hz]];
const supports=[[-1.2,-1.02,.62,.54],[1.23,-1.06,.60,.55],[1.23,1.01,.66,.53],[-1.17,1.05,.58,.51]].map(([x,z,rx,rz],i)=>({id:'pier-'+i,points:Array.from({length:4},(_,j)=>{const a=.23+i*.83+j*Math.PI/2,w=1+.17*Math.sin(i*2.3+j*3.1);return [x+rx*w*Math.cos(a),z+rz*w*Math.sin(a)]}),topY:.34}));
const site={id:'ruin-2',kind:'ruin',x,y:z,matrix:[sx*c,0,-sx*s,0,0,sy,0,0,sx*s,0,sx*c,0,x,34.55,z,1],footprint:{points:rect(0,0,2.10,1.86)},floorY:.42,supports};
const valley={land:(u,v)=>35-Math.hypot(u-x,v-z)*.48};
test('whole actual-scale rotated footprint scans edges/interior, lowers only Y while preserving floor',()=>{
 const before=JSON.stringify(site),p=planTerrainFoundation(valley,site,{worldSize:3000,maxDatumDrop:10,maxExposedSupport:18});
 assert.equal(JSON.stringify(site),before);assert.ok(p.samples.length>200);assert.ok(p.datumDrop>=6&&p.datumDrop<=10);assert.ok(p.minFloorClearance>=.35-1e-8);assert.equal(p.matrix[13],site.matrix[13]-p.datumDrop);
 for(let i=0;i<16;i++)if(i!==13)assert.equal(p.matrix[i],site.matrix[i]);assert.equal(p.supports.length,4);assert.ok(p.supports.every(q=>q.samples.length>10&&q.worldPolygon.length===4));assert.ok(p.maxGapAfter<p.maxGapBefore);assert.equal(p.matrix.length,16);const point=localToWorld(p.matrix,.4,1,.65),local=worldToLocal(p.matrix,point.x,point.y,point.z);assert.ok(Math.hypot(local.x-.4,local.y-1,local.z-.65)<1e-8);
});
test('critical towers/citadels and exterior fail closed, no actor/nav writes',()=>{
 const tower={...site,id:'tower',kind:'tower'},t=planTerrainFoundation(valley,tower);assert.equal(t.datumDrop,0);assert.deepEqual(t.matrix,tower.matrix);
 const outside={...site,id:'exterior',x:-80,matrix:site.matrix.map((q,i)=>i===12?-80:q)},q=planTerrainFoundation(valley,outside);assert.equal(q.status,'exterior');assert.deepEqual(q.matrix,outside.matrix);assert.equal(q.samples.length,0);
 const audit=auditTerrainFoundations(valley,[site,tower,outside]);assert.equal(audit.count,3);assert.equal(audit.exterior.length,1);assert.equal(audit.critical.length,1);
});
test('interior summit cannot be missed by corner-only checks; no floor penetration allowed',()=>{
 const v={land:(u,v)=>Math.hypot(u-x,v-z)<8?45:5},p=planTerrainFoundation(v,site);assert.ok(p.terrainMax>=45);assert.equal(p.datumDrop,0);assert.equal(p.status,'floor-conflict');assert.deepEqual(p.matrix,site.matrix);
});
test('large residual support exposure is explicit rejected, no stretched skirt fallback',()=>{
 const v={land:(u,v)=>Math.hypot(u-x,v-z)<12?34:0},p=planTerrainFoundation(v,site,{maxExposedSupport:12});assert.ok(p.supports.some(q=>q.requiresRedesign));assert.equal(p.status,'support-redesign');
});
test('restored actual F snapshot, reconstructed authored 128-grid relief: bounded one-house plan',async()=>{
 const fs=await import('node:fs'),zlib=await import('node:zlib'),{buildBattleground}=await import('./classic-battleground-audit-original.mjs');
 const snap=JSON.parse(zlib.gunzipSync(fs.readFileSync(new URL('./premium-precinct-f-fixture.json.gz',import.meta.url)))),world={...snap.w,index:0},S=world.size,N=snap.bank.width,n=128;
 const bank=(x,z)=>snap.bank.values[Math.max(0,Math.min(N-1,Math.round(z*(N-1)/S)))*N+Math.max(0,Math.min(N-1,Math.round(x*(N-1)/S)))],b=buildBattleground(world,{bank},'full'),ease=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t)};
 const sample=(i,j)=>{const x=i*S/n,z=j*S/n,X=x-S*.5,Z=z-S*.5,d=Math.abs(bank(x,z));return -3+ease((d-30)/37)*(10.8+4.3*Math.cos((X+Z)/82)+3.8*Math.cos((X-Z)/57)+Math.cos(X/33)*Math.cos(Z/36))+b.relief(x,z)};
 const land=(x,z)=>{const p=x/S*n,q=z/S*n,i=Math.floor(p),j=Math.floor(q),u=p-i,v=q-j;return u+v<=1?sample(i,j)*(1-u-v)+sample(i+1,j)*u+sample(i,j+1)*v:sample(i+1,j+1)*(u+v-1)+sample(i,j+1)*(1-u)+sample(i+1,j)*(1-v)};
 const matrix=site.matrix.slice();matrix[13]=land(x,z)-.45;const q=planTerrainFoundation({land},{...site,matrix},{maxDatumDrop:10,maxExposedSupport:18});
 assert.ok(q.samples.length>700);assert.ok(q.datumDrop>=6&&q.datumDrop<=8);assert.ok(q.minFloorClearance>=.35-1e-8);assert.equal(q.supports.length,4);assert.ok(q.maxGapAfter<q.maxGapBefore);
 console.log('F terrain reconstruction', {status:q.status,base:q.baseY,adjusted:q.adjustedBaseY,drop:q.datumDrop,terrainMin:q.terrainMin,terrainMax:q.terrainMax,gapBefore:q.maxGapBefore,gapAfter:q.maxGapAfter,minFloorClearance:q.minFloorClearance,samples:q.samples.length,supports:q.supports.map(p=>({id:p.id,maxExposed:p.maxExposed,terrainMin:p.terrainMin,terrainMax:p.terrainMax,requiresRedesign:p.requiresRedesign}))});
});
