import test from 'node:test';import assert from 'node:assert/strict';
import {planPremiumFrame,PREMIUM_CATALOG} from './premium-effect-factory.mjs';
const f={a:{x:75,y:50},mode:'rise',style:7,reach:38,max:.86,life:.5,angle:0},v={player:{team:1},combatFx:[f]},w={index:0};
test('exact authoritative current hero respawn record only, timing/terrain and team preserved',()=>{
 const q=planPremiumFrame(v,w,(x,z)=>x-z);assert.equal(q.respawns.size,1);assert.equal(q.expected,3);assert.deepEqual(q.effects[0].position,[75,25,50]);assert.equal(q.effects[0].team,0);assert.equal(q.effects[0].age,.43);assert.equal(q.effects[0].reach,38);
 for(const patch of [{max:.7},{reach:50},{style:10},{max:.72},{mode:'dash'},{radius:1},{life:0}])assert.equal(planPremiumFrame({...v,combatFx:[{...f,...patch}]},w,()=>0).expected,0);
 assert.equal(planPremiumFrame({...v,quietLight:true},w,()=>0).expected,0);
 assert.equal(planPremiumFrame({...v,combatFx:Array.from({length:8},()=>({...f}))},w,()=>0).respawns.size,4);
});
test('complete category catalog labels only source-ready/native pending or stock fallback',()=>{
 for(const k of ['meleeNormal','meleeCritical','bladeSakura','bladeRoninMayk','bladeOni','bladeZhnec','bladeNexia','weaponMayak','weaponVoron','weaponIskra','weaponSindikat','weaponKrayt','towerAttack','towerDestruction','bridgeDestructionRepair','jungleBoss','pet','slow','heal','teleport','respawn','ultimate','shield','dash','death','zone','wave','recall'])assert.ok(PREMIUM_CATALOG[k]);
 assert.ok(Object.values(PREMIUM_CATALOG).every(q=>['SOURCE_INTEGRATED_NATIVE_PENDING','LEGACY_FALLBACK_PENDING'].includes(q.status)&&['normal','critical'].includes(q.priority)));
});
test('normal hero contact exact signature, unique hero styles, no critical or weapon inference',()=>{
 const f={mode:'impact',reach:19,max:.26,style:4,life:.25,angle:Math.PI/3,a:{x:144,y:87}},v={player:{team:1},combatFx:[f]},height=(x,z)=>x*.02+z*.03;
 const before=JSON.stringify(v),q=planPremiumFrame(v,{index:0},height),e=q.effects[0];assert.equal(q.impacts.size,1);assert.equal(q.expected,3);
 assert.equal(e.kind,'impact');assert.equal(e.variant,'classic-normal-impact');assert.equal(e.team,1);
 assert.equal(e.age,(1-f.life)*f.max);assert.equal(e.duration,.26);assert.equal(e.reach,19);assert.equal(e.rotation,Math.PI/2-f.angle);assert.equal(e.particleBudget,0);
 assert.deepEqual(e.position,[144,height(144,87),87]);assert.equal(JSON.stringify(v),before);
 for(const style of [0,1,3,4,5,6,7,9])assert.equal(planPremiumFrame({...v,combatFx:[{...f,style}]},{index:0},height).impacts.size,1);
 for(const p of [{style:2},{style:8},{style:10},{style:NaN},{mode:'crush',reach:38,max:.48},{mode:'guard'},{reach:38},{max:.48},{radius:1},{projectile:true},{slash:true},{destruction:true},{readability:{}},{emberBorn:0},{angle:NaN},{life:0},{a:{x:NaN,y:1}}])assert.equal(planPremiumFrame({...v,combatFx:[{...f,...p}]},{index:0},height).impacts.size,0);
 assert.equal(planPremiumFrame(v,{index:1},height).impacts.size,0);assert.equal(planPremiumFrame({...v,quietLight:true},{index:0},height).impacts.size,0);assert.equal(planPremiumFrame(v,{index:0},()=>NaN).impacts.size,0);
 assert.equal(planPremiumFrame({...v,combatFx:Array.from({length:9},()=>({...f}))},{index:0},height).impacts.size,4);
 assert.equal(PREMIUM_CATALOG.normalHeroContact.status,'SOURCE_INTEGRATED_NATIVE_PENDING');assert.equal(PREMIUM_CATALOG.meleeCritical.status,'LEGACY_FALLBACK_PENDING');
});

test('sole local dash event exact old positions/lengths, no dashMotion inferred, held ambiguous statuses',()=>{
 const f={mode:'dash',reach:42,max:.26,style:8,life:.37,angle:.8,a:{x:120,y:80}},v={player:{team:1,i:3,dashMotion:{x:-1,y:0,end:7}},combatFx:[f]},w={index:0},height=(x,z)=>x*.03-z*.02;
 const before=JSON.stringify(v),q=planPremiumFrame(v,w,height),e=q.effects[0];assert.equal(q.dashes.size,1);assert.equal(q.expected,3);assert.equal(e.team,0);assert.equal(e.duration,.26);assert.equal(e.age,(1-f.life)*f.max);assert.equal(e.rotation,Math.PI/2-f.angle);
 const p=1-f.life,out=[];for(let j=-1;j<=1;j++)out.push([f.a.x+p*f.reach*Math.cos(f.angle)-j*8*Math.sin(f.angle),height(f.a.x,f.a.y)+7+j*3,f.a.y+p*f.reach*Math.sin(f.angle)+j*8*Math.cos(f.angle),f.reach*f.life]);
 assert.deepEqual(e.samples,out);assert.equal(JSON.stringify(v),before);
 for(const patch of [{style:7},{style:10},{reach:45},{max:.24},{mode:'guard'},{mode:'rise'},{mode:'slow'},{mode:'heal'},{radius:1},{projectile:true},{slash:true},{destruction:true},{readability:{}},{angle:NaN},{life:0},{a:{x:NaN,y:0}}])assert.equal(planPremiumFrame({...v,combatFx:[{...f,...patch}]},w,height).dashes.size,0);
 assert.equal(planPremiumFrame({...v,player:{team:1,i:4}},w,height).dashes.size,0);
 assert.equal(planPremiumFrame({...v,player:{team:1}},w,height).dashes.size,0);
 assert.equal(planPremiumFrame({...v,quietLight:true},w,height).dashes.size,0);assert.equal(planPremiumFrame(v,{index:1},height).dashes.size,0);assert.equal(planPremiumFrame(v,w,()=>NaN).dashes.size,0);
 assert.equal(planPremiumFrame({...v,combatFx:[f,{...f}]},w,height).dashes.size,1);
 assert.equal(PREMIUM_CATALOG.dash.status,'SOURCE_INTEGRATED_NATIVE_PENDING');for(const k of ['heal','slow'])assert.equal(PREMIUM_CATALOG[k].status,'LEGACY_FALLBACK_PENDING');
});
test('both profiles and shared capacity: critical dash reserved, omitted normal effect remains legacy',()=>{
 const projectile={projectile:true,style:8,w:3,team:1,a:{x:10,y:20},b:{x:110,y:40},life:.42,max:.29,windup:.2};
 const respawn={a:{x:75,y:50},mode:'rise',style:7,reach:38,max:.86,life:.5,angle:0};
 const impact={a:{x:65,y:45},mode:'impact',style:4,reach:19,max:.26,life:.5,angle:.8};
 const dash={a:{x:80,y:55},mode:'dash',style:8,reach:42,max:.26,life:.5,angle:.7};
 const shots=Array.from({length:8},(_,i)=>({...projectile,team:i%2})),rises=Array.from({length:4},()=>({...respawn})),hits=Array.from({length:4},()=>({...impact}));
 const v={player:{team:1,i:3},combatFx:[...shots,...rises,...hits,dash]},w={index:0},height=()=>0,before=JSON.stringify(v);
 const q=planPremiumFrame(v,w,height);assert.equal(q.projectiles.size,8);assert.equal(q.respawns.size,4);assert.equal(q.dashes.size,1);assert.equal(q.impacts.size,3);assert.equal(q.effects.length,16);assert.equal(q.expected,64);assert.equal(q.impacts.has(hits[3]),false);assert.ok(q.dashes.has(dash));assert.equal(JSON.stringify(v),before);
 const noDash=planPremiumFrame({...v,combatFx:[...shots,...rises,...hits]},w,height);assert.equal(noDash.impacts.size,4);assert.equal(noDash.effects.length,16);assert.equal(noDash.expected,64);
});
