const test=require('node:test'),a=require('node:assert/strict'),p=require('../arena/classic-pet-battle-progression.js');
const owner=(o={})=>({kind:'hero',team:0,hp:210,max:600,petBattleLevel:5,x:0,y:0,...o});
const pet=(o={})=>({summoned:true,x:30,y:0,...o});
const threat=(o={})=>({kind:'hero',team:1,...o});
test('level 5 requires 38 match XP',()=>{
 const h=owner({petBattleXP:37});a.equal(p.level(h),4);
 p.award(h,{kind:'minion',team:1,hp:0},h);a.equal(p.level(h),5);
});
test('nearby summoned companion shields one hostile hit, not heals or double-shields',()=>{
 const h=owner(),f=pet(),e=threat();
 for(const [own,fox,attacker] of [[owner({petBattleLevel:4}),f,e],[owner({shield:19}),f,e],[owner({hp:600}),f,e],[h,pet({summoned:false}),e],[h,pet({x:130}),e],[h,f,threat({team:0})],[h,f,threat({kind:'tower'})]])a.equal(p.guard(own,fox,attacker,100,10,()=>true),0);
 a.equal(p.guard(h,f,e,100,10,()=>false),0);
 a.equal(p.guard(h,f,e,100,10,()=>true),25);a.equal(h.hp,210);a.equal(h.shield,undefined);
 a.equal(p.guard(h,f,e,100,21.99,()=>true),0);
 a.equal(p.guard(h,f,e,500,22,()=>true),40);
});
test('invalid damage/time and dead owners never consume a guard',()=>{
 const f=pet();
 for(const [h,n,t] of [[owner({hp:0}),100,1],[owner(),0,1],[owner(),NaN,1],[owner(),100,NaN]])a.equal(p.guard(h,f,threat(),n,t,()=>true),0);
 a.equal(f.guardReadyAt,undefined);
});
