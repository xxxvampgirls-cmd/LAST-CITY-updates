const test=require('node:test'),assert=require('node:assert/strict');
let api;
try{api=require('../arena/classic-pet-loot.js')}catch(e){if(e.code!=='MODULE_NOT_FOUND')throw e}
function setup(){
 const owner={kind:'hero',team:0,i:0,x:100,y:100,hp:300},other={kind:'hero',team:1,i:0,x:375,y:375,hp:300};
 const heroes=[];heroes[0]=owner;heroes[5]=other;
 const passive={x:155,y:100,ownerId:0,visible:true,state:'follow',ownerSpeed:0};
 const coin={x:155,y:100,tx:155,ty:100,born:0,value:8,owner};
 return {owner,other,heroes,passive,party:[passive],coin};
}
test('credit only the real roster hero, not an object posing as it',()=>{
 assert.ok(api,'pet loot rules are not implemented yet');
 const {owner,heroes}=setup();
 assert.equal(api.credit(owner,heroes),owner);
 assert.equal(api.credit({...owner},heroes),null);
 assert.equal(api.credit({kind:'minion',team:0,i:0},heroes),null);
});
test('owner pet only after landing, no expiry changes, no wall snatch or duplicate claim',()=>{
 assert.ok(api);
 const {owner,heroes,party,coin}=setup();
 const check=(time,clear=()=>true)=>api.claim(coin,time,{heroes,party,clear});
 assert.equal(check(.54),null);
 assert.equal(check(.55)?.hero,owner);
 assert.equal(check(2,()=>false),null);
 assert.equal(check(45),null);
 coin.claimed=true;assert.equal(check(1.5),null);
 coin.claimed=false;owner.hp=0;assert.equal(check(1.5),null);
});
test('summoned visual suppresses the hidden follower, allowing only an idle actual summoned pet',()=>{
 assert.ok(api);
 const {owner,heroes,party,coin}=setup();
 const summon={summoned:true,state:'look',x:500,y:100};
 const check=()=>api.claim(coin,2,{heroes,party,player:owner,summon,clear:()=>true});
 assert.equal(check(),null);
 summon.x=coin.x;assert.equal(check()?.pet,summon);
 summon.state='hunt';assert.equal(check(),null);
 summon.state='look';summon.commandUntil=3;assert.equal(check(),null);
});
test('fetch plans only a nearby own coin in clear reach and cancel when danger or movement arrives',()=>{
 assert.ok(api);
 const {owner,other,party,passive,coin}=setup();
 const close={...coin,x:165,tx:165},far={...coin,x:335,tx:335},stolen={...coin,owner:other};
 const goal=()=>api.target(owner,passive,[far,stolen,close],1.2,()=>true);
 assert.equal(goal(),close);
 assert.equal(api.target(owner,passive,[far],1.2,()=>true),null);
 assert.equal(api.target(owner,passive,[close],1.2,()=>false),null);
 owner.walk=3;assert.equal(goal(),null);
 delete owner.walk;owner.visualEnemy={hp:1,x:160,y:100};assert.equal(goal(),null);
 assert.equal(party[0],passive);
});
test('an unrelated allied or enemy pet touching the drop cannot collect it',()=>{
 assert.ok(api);
 const {owner,other,heroes,party,passive,coin}=setup();
 passive.x=128;
 party[5]={ownerId:5,x:coin.x,y:coin.y,visible:true,state:'follow'};
 assert.equal(api.claim(coin,2,{heroes,party,clear:()=>true}),null);
 assert.equal(api.target(other,party[5],[coin],2,()=>true),null);
 assert.equal(coin.owner,owner);
});
test('a summoned pet can actively fetch the current drop when combat AI finds nothing to fight',()=>{
 const {owner,heroes,party,coin}=setup();
 coin.x=255;
 const summon={summoned:true,state:'look',x:103,y:100,commandUntil:4};
 const ctx={heroes,party,player:owner,summon,clear:()=>true};
 assert.equal(api.summonedTarget(owner,summon,[coin],2,ctx.clear),coin);
 assert.equal(api.claim(coin,2,ctx),null,'must make physical contact');
 Object.assign(summon,{x:245,state:'loot',coinGoal:coin});
 assert.equal(api.claim(coin,2,ctx)?.pet,summon);
 summon.attackUntil=3;
 assert.equal(api.summonedTarget(owner,summon,[coin],2,ctx.clear),null);
 assert.equal(api.claim(coin,2,ctx),null);
});

// Existing behavior CI also exercises camp reward conservation and bounded boons.
require("./classic-camp-boons.test.cjs");
