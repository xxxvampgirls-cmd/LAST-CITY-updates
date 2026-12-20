const {readFileSync}=require('node:fs');
const vm=require('node:vm'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const baseline=process.argv[2],candidate=process.argv[3];
if(!baseline||!candidate)throw Error('usage: node classic-stride-equivalence.cjs baseline.mjs candidate.mjs');
function load(file){
 const text=readFileSync(file,'utf8');
 const body=(a,b)=>{const start=text.indexOf(a),end=text.indexOf(b,start);assert.ok(start>=0&&end>start);return text.slice(start,end).replaceAll('export function ','function ')};
 let calls=0;
 // Pure production classic-feet.mjs calculation; count calls without changing results.
 function strideMotion({dx,dz,angle}){
  calls++;
  const n=Math.hypot(dx,dz);
  if(!Number.isFinite(n)||n<.0001)return {fore:1,side:0};
  const sin=Math.sin(angle),cos=Math.cos(angle);
  return {fore:(dx*cos+dz*sin)/n,side:(dx*sin-dz*cos)/n};
 }
 const context=vm.createContext({strideMotion,strikeVariation:(_id,seq)=>seq%5,alignContact:(phase,actual,authored)=>!Number.isFinite(actual)||!Number.isFinite(authored)?phase:phase<actual?phase/actual*authored:authored+(phase-actual)/(1-actual)*(1-authored)});
 vm.runInContext(body('const silverClips=', '// Oni carries')+body('function motion(strikes,cast', ' function autoHeroSkin')+'\nthis.run=playCast;',context);
 return {run:context.run,count:()=>calls};
}
function track(name,log){return {name,from:2,to:42,stop(){log.push([name,'stop'])},pause(){log.push([name,'pause'])},start(...args){log.push([name,'start',...args])},restart(){log.push([name,'restart'])},goToFrame(f){log.push([name,'frame',f])},setWeightForAllAnimatables(f){log.push([name,'weight',f])}}}
const names=[...new Set((readFileSync(baseline,'utf8').match(/'[^'\r\n]+'/g)||[]).map(s=>s.slice(1,-1)).filter(s=>/^[\w]+$/.test(s)))];
for(const n of ['Attack01','Attack02','Attack03','Hit_Chest','Hit_Stomach','Idle_Loop','Victory','Walk_Fwd_Loop','Walk_Formal_Loop','Jog_Fwd_Loop','Sprint_Loop','Roll','Crouch_Exit'])if(!names.includes(n))names.push(n);
const frames=[
 {x:0,y:0,angle:0,walk:false,speedX:0,speedY:0}, // no direction
 {x:.03,y:0,angle:0,walk:false,speedX:3,speedY:0}, // both exact thresholds
 {x:.061,y:0,angle:.2,walk:false,speedX:3,speedY:0}, // fallback displacement
 {x:.061,y:0,angle:.2,walk:false,speedX:3+Number.EPSILON*4,speedY:0}, // velocity only
 {x:2,y:-1,angle:2,walk:true,speed:28,speedX:Number.NaN,speedY:2}, // fallback with invalid velocity
 {x:1,y:1,angle:2.1,walk:true,speed:48,speedX:-8,speedY:-34},
 {x:-2,y:2,angle:2.2,walk:true,speed:90,speedX:-20,speedY:5},
 {x:-4,y:3,angle:-2.2,walk:true,speed:180,speedX:-20,speedY:5},
 {x:-4,y:3,angle:-2.2,cast:true},
 {x:-4,y:3,angle:-2.2,strike:.3,period:.68,sequence:2,attack:1,motion:'Attack02',visualContact:.44},
 {x:-6,y:4,angle:-2.2,hit:true,personality:{hitStrength:1}},
 {x:-8,y:5,angle:-2.2,dash:true},
 {x:-8,y:5,angle:-2.2,dead:true,deathAge:.6},
 {x:-8,y:5,angle:-2.2,spawn:true,spawnAge:.25},
 {x:-8,y:5,angle:-2.2,devClip:'walk',devClipPhase:.42},
 {x:-8,y:5,angle:-2.2,victory:true},
 {x:-8,y:5,angle:-2.2,personality:{intent:'guard'}},
 {x:-6,y:5,angle:-2.2,walk:true,speed:90,speedX:Infinity,speedY:3},
];
function replay(m){
 const all=[],directions=[],countDeltas=[],norm=x=>x===undefined?null:JSON.parse(JSON.stringify(x));
 for(let id=0;id<10;id++){
  const log=[],rig={bones:Array.from({length:17},()=>({position:{length:()=>10}})),unit:2};
  const u={root:{rotation:{y:0},scaling:{x:1}},a:{animationGroups:names.map(n=>track(n,log))},rigs:id?[rig]:[]};
  for(const [i,f] of frames.entries()){
   const previous=m.count(),prevDirection=u.direction;
   const selected=m.run(u,{id,sequence:1,...f},1+i*.07,()=>0);
   countDeltas.push(m.count()-previous);
   directions.push(norm(u.direction));
   all.push({id,i,selected,log:log.splice(0),phase:u.phase,weight:u.runWeight,fade:u.fade,yaw:u.root.rotation.y,sampled:u.sampled?.name,previous:u.previous?.name,gait:norm(rig.gait),personal:norm(u.personalityLayer),groundedStrike:rig.groundedStrike,keptDirection:u.direction===prevDirection});
  }
 }
 return {all,directions,countDeltas,count:m.count()};
}
const original=replay(load(baseline)),next=replay(load(candidate));
assert.deepEqual(next.all,original.all,'selected clip/frame/weight, gait and layer changed');
assert.deepEqual(next.directions,original.directions,'local movement directions changed');
const hash=crypto.createHash('sha256').update(JSON.stringify(next.all)).digest('hex');
console.log('exact output',hash,'frames',next.all.length,'strideMotion calls',original.count,'→',next.count);
assert.equal(next.countDeltas[0],0,'idle must not call strideMotion');
assert.equal(next.countDeltas[1],0,'velocity = 3 and displacement = .03 must not call strideMotion');
assert.equal(next.countDeltas[2],1,'moving fallback needs one strideMotion');
assert.equal(next.countDeltas[3],1,'valid velocity needs one strideMotion without redundant fallback');
assert.ok(next.countDeltas.every(n=>n<=1),'strideMotion ran more than once in a frame');
console.log('PASS exact playback equivalence and strideMotion call reduction');
