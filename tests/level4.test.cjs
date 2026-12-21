const test=require('node:test'),a=require('node:assert/strict'),p=require('../arena/classic-pet-battle-progression.js');
const hero=(team)=>({kind:'hero',team,hp:100});
test('tier 4 is awarded only after 24 match XP, independent of hero level',()=>{
 const h={...hero(0),lv:15};for(let i=0;i<23;i++)p.award(h,{kind:'minion',team:1,hp:0},h);
 a.equal(p.level(h),3);p.award(h,{kind:'minion',team:1,hp:0},h);a.equal(p.level(h),4);
});
test('slow requires staged enemy hero contact; limits and expiry use match time',()=>{
 const h={...hero(0),petBattleLevel:3},f={},enemy=hero(1);
 a.equal(p.slow(h,f,enemy,50),false);
 h.petBattleLevel=4;
 for(const invalid of [hero(0),{...hero(1),hp:0},{kind:'camp',team:2,hp:100}])a.equal(p.slow(h,f,invalid,50),false);
 a.equal(p.slow(h,f,enemy,50),true);a.equal(enemy.hp,100);
 a.equal(p.speed(enemy,51.24),.82);a.equal(p.speed(enemy,51,true),1);
 a.equal(p.speed(enemy,51.25),1);
 a.equal(p.slow(h,f,hero(1),57.99),false);a.equal(p.slow(h,f,hero(1),58),true);
 a.equal(p.slow(h,f,enemy,NaN),false);
});
test('overlapping slows do not multiply and cannot shorten existing effect',()=>{
 const enemy={...hero(1),petSlowUntil:71.6},h={...hero(0),petBattleLevel:4};
 a.equal(p.slow(h,{},enemy,70),true);a.equal(enemy.petSlowUntil,71.6);a.equal(p.speed(enemy,71),.82);
});
