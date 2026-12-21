const test=require('node:test'),a=require('node:assert/strict'),p=require('../arena/classic-pet-battle-progression.js');
const owner={kind:'hero',team:0,hp:100,petBattleLevel:6,x:0,y:0};
const foe=(o={})=>({kind:'hero',team:1,hp:100,x:105,y:0,covered:true,...o});
const fox=()=>({summoned:true,x:65,y:0});
const hide=z=>z.covered;
test('level 6 threshold 54 and no detection before unlock',()=>{
 const h={...owner,petBattleXP:53,petBattleLevel:5},pet=fox(),z=foe();
 a.equal(p.level(h),5);p.scan(h,pet,[z],20,hide,()=>true);a.equal(p.sees(h,pet,z,20,0),false);
 p.award(h,{kind:'minion',team:1,hp:0},h);a.equal(p.level(h),6);
});
test('scout admits only nearby covered opponents with line of sight, only for owner team',()=>{
 const f=fox(),enemy=foe(),blocked=foe(),nearAlly=foe({team:0}),far=foe({x:245}),clear=foe({covered:false}),dead=foe({hp:0});
 p.scan(owner,f,[enemy,blocked,nearAlly,far,clear,dead],10,hide,(_,z)=>z!==blocked);
 a.equal(p.sees(owner,f,enemy,10,0,()=>true),true);a.equal(p.sees(owner,f,enemy,10,1),false);
 for(const z of [blocked,nearAlly,far,clear,dead])a.equal(p.sees(owner,f,z,10,0),false);
 a.equal(enemy.revealUntil,undefined);
});
test('cache is bounded and cannot expose targets when pet or owner are unavailable',()=>{
 const f=fox(),z=foe(),h={...owner};
 p.scan(h,f,[z],10,hide,()=>true);
 a.equal(p.sees(h,f,z,10.251,0),false);
 h.hp=0;a.equal(p.sees(h,f,z,10.01,0),false);
 h.hp=100;f.summoned=false;a.equal(p.sees(h,f,z,10.01,0),false);
 f.summoned=true;f.x=170;a.equal(p.sees(h,f,z,10.01,0),false);
 p.scan(h,f,[z],11,hide,()=>true);a.equal(p.sees(h,f,z,11,0),false);
});
test('level six cannot keep an enemy targetable after terrain blocks the cached sightline',()=>{
 const f=fox(),z=foe();
 let clear=true;
 const trace=()=>clear;
 p.scan(owner,f,[z],10,hide,trace);
 a.equal(p.sees(owner,f,z,10.02,0,trace),true);
 clear=false;
 a.equal(p.sees(owner,f,z,10.04,0,trace),false);
 clear=true;
 a.equal(p.sees(owner,f,z,10.06,0,trace),true);
});
