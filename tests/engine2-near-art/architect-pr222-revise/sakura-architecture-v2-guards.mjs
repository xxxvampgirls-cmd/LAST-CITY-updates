// Independent lightweight semantic/compatibility guard, no asset export or raster.
import assert from 'node:assert/strict';
import {architecture as old} from './sakura-architecture.mjs';
import {architecture} from './sakura-architecture-v2.mjs';
import {reviewGLB} from './sakura-review-glb.mjs';
import {valley,recipes} from './sakura-architecture-v2.test.mjs';
import {fitCompatibility} from './refine-044-architecture.mjs';
const terrain={height:valley.height,allow:(x,z,r)=>Math.abs(valley.bank(x,z))>r+65};
const bounds=m=>{const lo=[Infinity,Infinity,Infinity],hi=lo.map(x=>-x);m.mesh.positions.forEach((x,j)=>{const i=j%3;lo[i]=Math.min(lo[i],x);hi[i]=Math.max(hi[i],x)});return [lo,hi]};
for(const recipe of recipes){
 const spec={...recipe,...terrain},before=old(spec),after=architecture(spec),a=after.accepted[0],b=before.accepted[0],sem=a.semantic;
 for(const k of ['kind','seed','x','z','yaw','hero','bays','rows','bay','wall','floor','low','high','radius','age'])assert.equal(a[k],b[k],k);
 assert.equal(a.hero,48);assert.equal(a.doorHeight,52);assert.equal(a.doorWidth,a.bay-5);
 assert.equal(after.texture.length,512*512*4);assert.deepEqual(reviewGLB(after),reviewGLB(architecture(spec)));
 const ground=(x,z)=>terrain.height(a.x+x*Math.cos(a.yaw)-z*Math.sin(a.yaw),a.z+x*Math.sin(a.yaw)+z*Math.cos(a.yaw));
 for(const f of [...sem.footings,...sem.stairs])for(let i=0;i<f.base.length;i++){const p=f.base[i],q=f.base[(i+1)%f.base.length],n=Math.max(1,Math.ceil(Math.hypot(p[0]-q[0],p[2]-q[2])/4));for(let j=0;j<=n;j++){const t=j/n,x=p[0]+(q[0]-p[0])*t,y=p[1]+(q[1]-p[1])*t,z=p[2]+(q[2]-p[2])*t;assert.ok(y<=ground(x,z)-1.999)}}
 assert.ok(sem.stairs.every(s=>s.minClearance>=-.3));
 if(a.kind==='house'){assert.ok(sem.panels.some(p=>!p.front&&p.kind==='timber'));assert.ok(sem.panels.some(p=>!p.front&&p.kind==='shoji'))}
 if(a.kind==='temple'){assert.ok(sem.eaveBrackets.length>=2)}
 if(a.kind==='ruin'){
  assert.ok(sem.roofBreaks.length>8);assert.ok(sem.roofBreaks.every(e=>e.thickness>2&&e.edge.length===2));assert.ok(sem.rafters.length>=2&&sem.rafters.every(r=>['eave-wall','surviving-ridge'].includes(r.reason)));
  assert.ok(['tile','timber','masonry'].every(kind=>sem.debris.some(d=>d.kind===kind)));
  for(const d of sem.debris){if(d.kind==='timber')assert.ok(d.ends.every((p,i)=>Math.abs(p[1]-d.support[i]-d.thickness*.5)<.07));else assert.ok(d.base.every(p=>Math.abs(p[1]-(Math.abs(p[0])<a.bays*a.bay/2+7&&Math.abs(p[2])<a.rows*a.bay/2+7?a.floor:ground(p[0],p[2])))<.2))}
 }
 const oldB=bounds(before),newB=bounds(after),fit=fitCompatibility(after,{renderRadius:a.kind==='temple'?28.50303747:38.8752,renderHeight:a.kind==='temple'?79.8:57.2523});
 assert.equal(fit.ok,false);assert.ok(fit.doorIfScaled<48);assert.ok(Math.abs(newB[1][1]-oldB[1][1])<2);
 console.log('PASS_PR222_REVISED',a.kind,'tris',before.mesh.indices.length/3,'->',after.mesh.indices.length/3,'height',newB[1][1]-newB[0][1], 'roofBreaks',sem.roofBreaks.length,'rafters',sem.rafters.length,'debris',sem.debris.length,'fitBlocked',fit.doorIfScaled);
}
