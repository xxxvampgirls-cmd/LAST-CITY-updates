import test from 'node:test';
import assert from 'node:assert/strict';
import {combat} from '../../../arena/classic-combat.mjs';
const B={Engine:{ALPHA_ADD:1},Mesh:class{},VertexData:class{static ComputeNormals(){}applyToMesh(){}},MeshBuilder:{CreatePolyhedron:()=>({kind:'shard'}),CreateIcoSphere:()=>({kind:'smoke'})}};
function rows(query,fx,{recognized=true}={}){
 const prev=globalThis.location;globalThis.location={search:query};
 try{const calls=[],resources=[],pool=(name,mesh,hex,max,alpha)=>{const s={name,mesh,mat:{},hex,max,alpha};resources.push(s);return s};
  const update=combat(B,{getEngine:()=>({getFps:()=>60})},pool,(s,...m)=>calls.push({name:s.name,mesh:s.mesh.kind||'ribbon',m}),{name:'sparks',mesh:{}},{name:'debris',mesh:{}},true);
  update({combatFx:[fx],cam:{x:100,y:100},time:4,fxBudget:'Ultra',premiumOniWaves:new Set(recognized?[fx]:[])},()=>0);
  return {calls,resources:resources.map(s=>[s.name,s.hex,s.max,s.alpha,s.mat.alpha])};
 }finally{globalThis.location=prev}
}
const base='?nextControls=1&phase3=1',flag=base+'&oniPerimeterContrast=1',cast={a:{x:100,y:100},mode:'ultimate',style:3,reach:290,angle:0,cone:true,windup:.18,max:.75,life:1-.33333333333333/.75};
const same=(a,b)=>assert.deepEqual(a,b);
test('windup and unrecognized effects remain byte-equivalent',()=>{
 for(const [fx,recognized] of [[{...cast,life:.9},true],[cast,false],[{...cast,style:0,cone:undefined,reach:148},false],[{...cast,style:8,reach:300},true]])same(rows(base,fx,{recognized}),rows(flag,fx,{recognized}));
 same(rows('?nextControls=1',cast),rows('?nextControls=1&oniPerimeterContrast=1',cast));
});
test('only recognized Oni post-hit outer perimeter changes; same resources, radius, angles and interior strokes',()=>{
 const a=rows(base,cast),b=rows(flag,cast);same(a.resources,b.resources);assert.equal(a.calls.length,b.calls.length);
 const k=((1-cast.life)*cast.max-cast.windup)/.57,r=cast.reach*(1+.04*k);
 let count=0;
 for(let i=0;i<a.calls.length;i++){
  const x=a.calls[i],y=b.calls[i],outer=x.mesh==='shard'&&x.name==='fx 3'&&Math.abs(x.m[3]-1.1)<1e-9&&Math.abs(Math.hypot(x.m[0]-cast.a.x,x.m[2]-cast.a.y)-r)<1e-8;
  if(!outer){same(x,y);continue}
  count++;assert.equal(y.m[4],x.m[4]*.5);assert.equal(y.m[5],x.m[5]*.6);
  same({...x,m:x.m.map((v,j)=>j===4||j===5?y.m[j]:v)},y);
 }assert.ok(count>20);
});
