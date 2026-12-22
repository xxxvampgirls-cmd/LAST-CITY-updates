const test=require('node:test'),assert=require('node:assert/strict'),P=require('../arena/classic-pet-battle-progression.js'),Party=require('../arena/classic-fox-party.js');
const owner={kind:'hero',team:0,i:1,hp:260,max:500,x:100,y:100,petBattleLevel:7};
test('Shustrik specializes actual safe coin pursuit, not unrelated fights or recall',()=>{
 const kit=P.profile('shustrik');
 assert.equal(P.botSupportIntent(kit,owner,{active:true,safe:true,fight:false,legalLoot:true}),true);
 for(const change of [{legalLoot:false},{fight:true},{active:false},{safe:false}])assert.equal(P.botSupportIntent(kit,owner,{active:true,safe:true,fight:false,legalLoot:true,...change}),false);
});
test('Smile can heal a wounded nearby owner without requiring an enemy, but not during recall or when healthy',()=>{
 const kit=P.profile('smile');
 assert.equal(P.botSupportIntent(kit,owner,{active:false,safe:true,fight:false}),true);
 assert.equal(P.botSupportIntent(kit,owner,{active:false,safe:false,fight:false}),false);
 assert.equal(P.botSupportIntent(kit,{...owner,hp:490},{active:true,safe:true,fight:false}),false);
 assert.equal(P.botSupportIntent(P.profile('panda'),owner,{active:true,safe:true,fight:false}),false);
 assert.equal(P.botSupportIntent(P.profile('cat'),owner,{active:true,safe:true,fight:true}),true);
});
test('same 1.32 rush and expiry for legal Shustrik follower or summoned pet, not others',()=>{
 const coin={claimed:false},p={ownerId:1,summoned:true,x:100,y:100,state:'follow',coinGoal:coin,lootRushUntil:5};
 assert.equal(P.lootPace(owner,p,1),1.32);assert.equal(P.lootPace(owner,{...p,ownerId:3},1),1);
 assert.equal(P.lootPace(owner,{...p,state:'loot'},1),1.32);assert.equal(P.lootPace(owner,p,5),1);
 assert.equal(P.lootPace(owner,{...p,coinGoal:{claimed:true}},1),1);
});
test('follower rush accelerates same legal coin route, not calm following',()=>{
 function setup(pace,coin){const party=Party.create({walkable:()=>true,seed:741});const h={id:1,team:0,x:100,y:100,angle:0,alive:true,role:'Боец',species:'shustrik',lootPace:pace};party.update(.04,[h]);const f=party.foxes[0],start={x:f.x,y:f.y};if(coin)h.coinGoal={x:f.x-75,y:f.y,claimed:false};
 for(let i=0;i<8;i++)party.update(.04,[h]);return Math.hypot(f.x-start.x,f.y-start.y)}
 const normal=setup(1,true),rush=setup(1.32,true);assert.ok(rush>normal+3,{normal,rush});assert.equal(setup(1,false),setup(1.32,false));
});
