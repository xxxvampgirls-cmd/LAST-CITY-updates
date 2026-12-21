const test=require('node:test'),a=require('node:assert/strict'),p=require('../arena/classic-pet-battle-progression.js');
const h=(o={})=>({kind:'hero',team:0,hp:100,petBattleLevel:7,x:0,y:0,...o});
const fox=(o={})=>({summoned:true,x:40,y:0,...o});
const enemy=(x,o={})=>({kind:'hero',team:1,hp:100,x,y:0,...o});
test('tier 7 opens on the 72 XP final threshold',()=>{
 const u=h({petBattleXP:71});a.equal(p.level(u),6);
 p.award(u,enemy(50,{hp:0}),u);a.equal(p.level(u),7);a.equal(u.petBattleXP,72);
});
test('fox flames select up to three nearest distinct visible enemy heroes',()=>{
 const owner=h(),pet=fox(),e1=enemy(50),e2=enemy(60),e3=enemy(70),e4=enemy(80),blocked=enemy(62),hidden=enemy(64);
 const all=[e3,e2,e1,e1,e4,blocked,hidden,enemy(150),enemy(65,{kind:'tower'}),enemy(65,{kind:'minion'}),enemy(65,{kind:'lord',team:2}),enemy(65,{team:0}),enemy(63,{hp:0})];
 a.deepEqual(p.flames(owner,pet,all,10,z=>z!==hidden,(_,z)=>z!==blocked),[e1,e2,e3]);
 a.equal(pet.flameReadyAt,40);
 a.deepEqual(p.flames(owner,pet,[e1],39.999,()=>true,()=>true),[]);
 a.deepEqual(p.flames(owner,pet,[e1],40,()=>true,()=>true),[e1]);
});
test('locked, absent, out-of-leash and empty attempts do not spend cooldown',()=>{
 const e=enemy(66),f=fox();
 for(const [owner,pet,targets] of [[h({petBattleLevel:6}),f,[e]],[h({hp:0}),f,[e]],[h(),fox({summoned:false}),[e]],[h(),fox({x:156}),[e]],[h(),f,[]]])
   a.deepEqual(p.flames(owner,pet,targets,11,()=>true,()=>true),[]);
 a.equal(f.flameReadyAt,undefined);
});
