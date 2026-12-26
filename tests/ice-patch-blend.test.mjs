import test from 'node:test';import assert from 'node:assert/strict';import * as M from '../arena/ice-surface.mjs';
const p={x:1000,y:1000,rx:64,ry:35,angle:.3,id:2},w={ice:{iceEdge:(p,a)=>1+.08*Math.sin(a*3)}};
test('frozen road core remains readable, ice edge feathers inside true collision with frost outside, no hard contour',()=>{
 const plan=M.icePatchVisualPlan(w,p);
 assert.ok(plan.sample(0,0)[0]>.9);
 for(let i=0;i<64;i++){
   const a=i*Math.PI/32,edge=w.ice.iceEdge(p,a),point=q=>[Math.cos(a)*p.rx*edge*q,Math.sin(a)*p.ry*edge*q];
   const a0=plan.sample(...point(.70)),a1=plan.sample(...point(.91)),a2=plan.sample(...point(1)),a3=plan.sample(...point(1.16));
   assert.ok(a0[0]>a1[0]&&a1[0]>a2[0]);
   assert.equal(a2[0],0);
   assert.ok(a1[1]>0);
   assert.deepEqual(a3,[0,0]);
 }
});
test('all ice and frost coverage weights stay bounded and change smoothly at the physical boundary',()=>{
 const p0=M.icePatchVisualPlan(w,p);let prev=p0.sample(64*.7,0);
 for(let i=1;i<=500;i++){const q=p0.sample(64*(.7+i*.001),0);
   assert.ok(q.every(x=>x>=0&&x<=1));assert.ok(q.every((x,j)=>Math.abs(x-prev[j])<.03));prev=q;
 }
});
