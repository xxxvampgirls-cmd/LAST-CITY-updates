import test from 'node:test';
import assert from 'node:assert/strict';
import {battlegroundBridge} from '../../../arena/classic-battleground.mjs';
import {prepareBridgeAssembly,bridgeAssemblyFrame} from '../../../arena/bridge-assembly.mjs';
const s=Math.SQRT1_2,v={height:(x,z)=>2+.001*x-.001*z};
const state=(phase,repair,hp=0)=>({phase,repair,hp,max:520});
for(const [name,c,sin,premium] of [['central',s,-s,false],['mirrored',-s,s,true],['side',.6,.8,true]]){
 test(name+' authored bridge assembles throughout actual repair, keeping a >=24-unit central channel until opened',()=>{
  const bridge={x:1500,y:1500,c,s:sin},data=battlegroundBridge(v,bridge,{premiumRails:premium}),plan=prepareBridgeAssembly(data,bridge);
  assert.ok(plan);assert.equal(plan.groups.length,162);
  const rows=[0,.25,.55,.85,.99].map(repair=>bridgeAssemblyFrame(plan,state(repair?'repairing':'closed',repair)));
  assert.ok(rows.every((r,i)=>i===0||r.shownPieces>rows[i-1].shownPieces),JSON.stringify(rows.map(r=>r.shownPieces)));
  const samples=Array.from({length:101},(_,i)=>bridgeAssemblyFrame(plan,state('repairing',i/100)));
  const maxJump=Math.max(...samples.slice(1).map((r,i)=>r.shownPieces-samples[i].shownPieces));
  assert.ok(maxJump<=6,'pieces should emerge gradually during repair');
  assert.ok(new Set(samples.map(r=>r.shownPieces)).size>=22);
  const before=samples.at(-1);assert.ok(before.shownPieces>=110,'avoid majority of construction at final tick');
  // All deck/edge/rail triangles must avoid an uninterrupted central interval
  // of at least 24 world units, not only the slab center line.
  const longs=i=>(data.positions[i*3]-bridge.x)*c+(data.positions[i*3+2]-bridge.y)*sin;
  let left=-Infinity,right=Infinity;
  for(let i=0;i<before.indices.length;i+=3){const ls=before.indices.slice(i,i+3).map(longs);const lo=Math.min(...ls),hi=Math.max(...ls);
   assert.ok(hi<=1e-6||lo>=-1e-6,'no triangle spans the central river channel');
   if(hi<=1e-6)left=Math.max(left,hi);else right=Math.min(right,lo);
  }
  assert.ok(right-left>=24-1e-6,'physical-looking gap until passable: '+(right-left));
  const restored=bridgeAssemblyFrame(plan,state('immune',1,520));
  assert.deepEqual(restored.indices,data.indices);assert.equal(restored.shownPieces,162);
  // Damaged still-open bridge loses only rail groups; authoritative deck unchanged.
  const worn=bridgeAssemblyFrame(plan,state('open',0,234));assert.equal(worn.shownPieces,151);
  assert.deepEqual(worn.indices.slice(0,704*3),data.indices.slice(0,704*3));
  assert.equal(bridgeAssemblyFrame(plan,state('open',0,234)),worn);
 });
}
