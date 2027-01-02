import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {fragmentLift,castAccent,waveFacet} from '../arena/classic-combat.mjs';
import {putCombatInstance,collapsePieces,riverImpact,swiftFrame,shoalFrame,groveWake,groveWings,createAtmosphere} from '../arena/atmosphere.mjs';
const B=createRequire(import.meta.url)('babylonjs'),engine=new B.NullEngine(),scene=new B.Scene(engine);
const a={x:20,z:0,y:0,seed:1,pink:true,height:30},f={mode:'ultimate',life:.5,max:1,windup:.25,a:{x:0,y:0},reach:100,angle:0,cone:true};
assert.equal(groveWake(a,{combatFx:[f]}),.8);
assert.equal(groveWake({...a,x:-20},{combatFx:[f]}),0);
assert.equal(groveWake(a,{combatFx:[{...f,life:.9}]}),0);
assert.equal(groveWake(a,{player:{x:20,y:0,hp:1}}),1);
assert.equal(groveWings(assert.fail,{n:17,max:18},a,0,1,1),false);
assert.equal(groveWings(assert.fail,{n:0,max:18},a,0,1,0),false);
globalThis.location={search:'?nextControls=1&phase3=1&phase4=1&productionPreview=1&phase5=1'};
const art=createAtmosphere(B,scene,true,false),w={index:0,groves:Array(16).fill(a)},v={cam:{x:0,y:0},player:{hp:1,x:0,y:0},time:1,cw:640,ch:320,scale:1,combatFx:[]};
const mesh=scene.getMeshByName('sakura flakes');
for(let i=0;i<240;i++){
 v.time=i/120;art.update(v,w,()=>0,{firefly:i<120?0:1});
 assert.equal(mesh.thinInstanceCount,18);
 assert(mesh.thinInstanceGetWorldMatrices().every(m=>m.m.every(Number.isFinite)));
}
v.time=3;v.battleScars=[{structure:true,kind:'rubble',x:50,y:90,born:0,r:29,seed:.5}];
art.update(v,w,()=>0);
for(const [key,count] of [['split cedar',4],['curved tile',7],['fragments',3]]){
 const m=scene.getMeshByName(key);assert.equal(m.thinInstanceCount,count,key);
 assert(m.thinInstanceGetWorldMatrices().every(mat=>mat.m.every(Number.isFinite)));
 if(key==='curved tile'){
  const ys=m.getVerticesData('position').filter((x,i)=>i%3===1);
  assert(Math.min(...ys)<-.49&&Math.max(...ys)>.49);
 }
}
const drops=[];
riverImpact(f,{stream:t=>({x:t,y:t}),blocked:()=>true},(b,x,y)=>{drops.push(y);b.n++},{n:0,max:10},true,true);
assert.equal(drops.length,10);assert.equal(drops.filter(y=>y>4).length,5);
console.log('jade: posts, tiles, masonry and splash PASS');
v.scale=.1;art.update(v,w,()=>0);assert(!mesh.isEnabled());
console.log('240 day/night frames, 18 mobile slots, overview off');art.dispose();engine.dispose();
const shapes=new Set();
for(let style=0;style<10;style++){
 const pts=[];
 for(let j=0;j<30;j+=3){
  const cone=[3,6,8].includes(style);
  assert(castAccent((b,x,y,z,...rest)=>{
   assert([x,y,z,...rest].every(Number.isFinite));
   assert(Math.hypot(x,z)<=100);
   if(cone)assert(x>=.2*Math.hypot(x,z)-1e-6);
   pts.push([x,y,z]);
  },{}, {...f,style,cone},j,30,.45,1,()=>0));
 }
 shapes.add(JSON.stringify(pts));
}
assert.equal(shapes.size,10);
const river={stream:t=>({x:t,y:t}),blocked:()=>true,bridges:[]},fish={n:0,max:10},spray={n:0,max:4};
const frame={...v,scale:1,cam:{x:90,y:90},player:{x:90,y:90,hp:1}};
shoalFrame(frame,{river,size:1000},0,(b,...args)=>{assert(args.every(Number.isFinite));b.n++},fish,spray,true);
assert(fish.n>0&&fish.n<=10&&spray.n===4);
river.blocked=()=>false;
shoalFrame(frame,{river,size:1000},0,assert.fail,{n:0,max:10},{n:0,max:4},true);
console.log('10 distinct casts, channel and dry ground PASS');

const bird={n:0,max:3};
assert(swiftFrame(a,1,0,(b,...args)=>{assert(args.every(Number.isFinite));b.n++},bird));
assert.equal(bird.n,3);assert(!swiftFrame(a,1,0,assert.fail,bird));

river.blocked=()=>true;
const water={n:0,max:10};
riverImpact(f,river,(b,...args)=>{assert(args.every(Number.isFinite));b.n++},water);
assert.equal(water.n,10);
river.bridges=[{x:0,y:0}];
riverImpact(f,river,assert.fail,{n:0,max:10});
const {settleStance}=await import('../arena/classic-feet.mjs');
for(const hz of [30,60,120]){
 const pin={x:3,z:4};
 for(let i=0;i<hz;i++){
  const q=settleStance(pin,3+i/hz*4,4,12,0);
  assert.equal(q.x,3);assert.equal(q.z,4);
 }
 const lift=settleStance(pin,6,4,12,.075);
 assert(lift.lift>0&&lift.x>3&&lift.x<6);
 assert.equal(settleStance(pin,6,4,12,.15),null);
 assert.equal(settleStance(pin,30,40,12,0),null);
}

for(const t of [0,.56,.8,1])assert.equal(fragmentLift(t),0);
assert(fragmentLift(.28)>fragmentLift(.68)&&fragmentLift(.68)>0);
for(let i=0;i<=120;i++)assert(fragmentLift(i/120)>=0);

const site={x:150,y:120,r:29,seed:.5};
function collapse(t,blocked=false){
 const b={n:0,max:14},parts=[];
 const count=collapsePieces((b,...p)=>{b.n++;parts.push(p)},b,site,t,()=>18,{blocked:()=>blocked});
 assert.equal(count,parts.length);assert(parts.flat().every(Number.isFinite));return parts;
}
assert.equal(collapse(0).length,0);
assert(collapse(.21).length>0&&collapse(.21).length<14);
assert.equal(collapse(2).length,14);assert.equal(collapse(2,true).length,0);
assert.deepEqual(collapse(2),collapse(800));
for(const [,y,,,h] of collapse(2))assert(Math.abs(y-h*.5-18)<.001);
console.log('staged fragments: wet exclusion, ground contact and persistent rest PASS');

const fronts=new Set();
for(let style=0;style<10;style++){
 const cone=[3,6,8].includes(style),profile=[];
 for(let k=0;k<=60;k++)for(let j=1;j<32;j+=2){
  waveFacet((b,x,y,z,...args)=>{
   assert([x,y,z,...args].every(Number.isFinite));
   const d=Math.hypot(x,z);
   assert(k>0&&k<60&&d<100&&y>=10&&(!cone||x>=.2*d));
   if(k===26)profile.push([d,y]);
  },{}, {...f,style,cone},j,32,k/60,1,()=>10);
 }
 fronts.add(JSON.stringify(profile));
}
assert.equal(fronts.size,10);
console.log('ten distinct wave fronts, range, cone and fade PASS');

for(let i=0;i<1024;i++){
 const b={n:0,max:1,data:new Float32Array(16)},x=i%3?Math.cos(i):0,z=i%3?Math.sin(i*2):0,y=i*.19;
 putCombatInstance(b,9,-2,25,1.2,4,70,x,y,z);
 const expected=B.Matrix.Compose(new B.Vector3(1.2,4,70),B.Quaternion.RotationYawPitchRoll(y,x,z),new B.Vector3(9,-2,25));
 assert(b.data.every((v,j)=>Math.abs(v-expected.m[j])<.00002));
 putCombatInstance(b,0,0,0,0,0,0);assert.equal(b.n,1);
}
console.log('1024 direct instance transforms match Babylon YXZ');
