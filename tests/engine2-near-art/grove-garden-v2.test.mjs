import test from 'node:test';import assert from 'node:assert/strict';
import fs from 'node:fs';import {gunzipSync} from 'node:zlib';import {buildGardenV2} from './grove-garden-v2.mjs';import {edgeBandClear} from './nature-edge-band.mjs';
const a=JSON.parse(gunzipSync(fs.readFileSync(new URL('./grove-garden-fixture.json.gz',import.meta.url))));
const w=a.w,N=a.bank.width,S=w.size;
const v={bank(x,y){const i=Math.min(N-1,Math.max(0,Math.round(x*(N-1)/S))),j=Math.min(N-1,Math.max(0,Math.round(y*(N-1)/S)));return a.bank.values[j*N+i]},land(){return 0}};
function datum(i){return {...i,asset:['limestone','basalt'].includes(i.key)?'crag':i.key.replace('-rich',''),r:i.authoredRadius,height:i.h,angle:i.angle}}
const source=a.items.filter(i=>!i.decorative).map(datum),left=a.items.filter(i=>i.decorative).map(datum),old=[];
while(left.length){let x=left.shift(),j=left.findIndex(y=>y.asset===x.asset&&Math.abs(x.x+y.x-S)<1e-5&&Math.abs(x.y+y.y-S)<1e-5);assert.ok(j>=0);old.push(x,left.splice(j,1)[0])}
test('actual baseline: deterministic paired plants, 12 beds, same species budgets',()=>{
 const snap=JSON.stringify({w,source,old});const p=buildGardenV2(w,v,source,old),q=buildGardenV2(w,v,source,old);
 assert.deepEqual(p,q);assert.equal(JSON.stringify({w,source,old}),snap);assert.equal(p.groups.length,12);assert.ok(p.moved>=100);
 assert.deepEqual(p.decor.map(x=>x.asset).sort(),old.map(x=>x.asset).sort());
 for(let i=0;i<p.decor.length;i+=2){const [a,b]=p.decor.slice(i,i+2);assert.equal(a.asset,b.asset);assert.ok(Math.abs(a.x+b.x-S)<1e-6&&Math.abs(a.y+b.y-S)<1e-6);if(a.gardenRole)assert.ok(edgeBandClear(w,v,{...a,r:a.r+2})&&edgeBandClear(w,v,{...b,r:b.r+2}))}
 console.log('actual calibration',p.groups.map(g=>[g.id,g.complex,g.points.length]),p.moved,p.changes)
});
test('main and original extent remain; ledges contract within obstacle',()=>{
 const p=buildGardenV2(w,v,source,old);assert.equal(p.layout.length,source.length);
 p.layout.forEach((x,i)=>{const y=source[i];assert.equal(x.asset,y.asset);assert.equal(x.r,y.r);assert.equal(x.height,y.height);if(x.gardenRole==='connected-ledge'){const a=x.gardenAnchor;const prior=Math.hypot(y.x-a.x,y.y-a.y)+y.r,now=Math.hypot(x.x-a.x,x.y-a.y)+x.r;assert.ok(now<=prior+1e-8&&now<=a.r+1e-8)}else{assert.equal(x.x,y.x);assert.equal(x.y,y.y)}});assert.ok(p.layout.some(x=>x.gardenRole==='connected-ledge'));
});
test('F retains E vegetation and bounded support envelope, one axis full and ground contact markers',()=>{
 const e=buildGardenV2(w,v,source,old),f=buildGardenV2(w,v,source,old,{refine:true});
 assert.deepEqual(f.decor,e.decor);assert.equal(f.groups.length,12);
 let ledges=0,mains=0;
 for(let i=0;i<f.layout.length;i++){
  const q=f.layout[i],a=e.layout[i],o=source[i];if(!q.gardenRole)continue;
  assert.equal(q.r,o.r);assert.ok(q.gardenSink>=0&&q.gardenSink<=8);assert.equal(Math.max(q.gardenNarrowX,q.gardenNarrowZ),1);
  if(q.gardenRole==='connected-ledge'){ledges++;const z=q.gardenAnchor;const d=Math.hypot(q.x-z.x,q.y-z.y),prior=Math.hypot(a.x-z.x,a.y-z.y),src=Math.hypot(o.x-z.x,o.y-z.y);assert.ok(d>=prior-1e-7&&d<=src+1e-7);assert.ok(d+q.r*1.04<=z.r+1e-7)}
  else if(q.gardenRole.endsWith('anchor-stone')){mains++;assert.equal(q.x,o.x);assert.equal(q.y,o.y);assert.ok(Math.min(q.gardenNarrowX,q.gardenNarrowZ)<1)}
 }
 assert.equal(ledges,90);assert.equal(mains,20);
});
