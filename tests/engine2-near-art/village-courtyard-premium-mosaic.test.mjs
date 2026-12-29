import test from 'node:test';import assert from 'node:assert/strict';
import {mosaicCells,mosaicBounds,pointInPatch,mosaicPlan,polygonArea} from './village-courtyard-premium-mosaic.mjs';
const plan={groundPatches:[{x:1200,y:820,r:30,rx:27,ry:26,angle:0,kind:'court'},{x:1240,y:820,r:30,rx:27,ry:26,angle:0,kind:'walk'},{x:1180,y:790,r:12,kind:'bed'}]};
test('deterministic connected Voronoi tiling partitions exact bounding rectangle',()=>{
 const b=mosaicBounds(plan.groundPatches.slice(0,2)),cells=mosaicCells(b,19,123);assert.deepEqual(cells,mosaicCells(b,19,123));
 assert.notDeepEqual(cells,mosaicCells(b,19,124));
 assert.ok(cells.length>10&&cells.every(c=>c.points.length>=3));
 assert.ok(Math.abs(cells.reduce((a,c)=>a+polygonArea(c.points),0)-(b.maxX-b.minX)*(b.maxY-b.minY))<1e-5);
 assert.ok(cells.every(c=>c.points.every(([x,y])=>x>=b.minX-1e-8&&x<=b.maxX+1e-8&&y>=b.minY-1e-8&&y<=b.maxY+1e-8)));
});
test('plan excludes invalid footprints symmetrically and preserves bed type',()=>{
 const w={size:3000};let q=mosaicPlan(w,{},plan,()=>true);assert.equal(q.paving.length,2);assert.equal(q.beds.length,1);
 q=mosaicPlan(w,{},plan,(_w,_v,p)=>p.x<1700);assert.equal(q.paving.length,0);
 assert.ok(pointInPatch(plan.groundPatches[0],1200,820));assert.ok(!pointInPatch(plan.groundPatches[0],1231,820));
});
