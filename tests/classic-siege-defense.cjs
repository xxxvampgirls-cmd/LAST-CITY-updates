const assert=require('node:assert/strict'),{test}=require('node:test');
const {create}=require('../arena/classic-bot-siege-defense.js');
function scene(){
 const make=(i,x,lane=1,team=0)=>({i,x,y:0,lane,team,hp:400,max:400,spec:{range:120}});
 const a=make(1,92),b=make(4,100),player=make(0,430),flank=make(2,440,0),foe=make(1,420,1,1);
 const heroes=[player,a,flank,b,foe],towers=[{x:310,y:0,hp:500,team:0,lane:1}],bases=[{x:138,y:0,hp:1900,team:0,lane:1},{x:900,y:0,hp:1900,team:1,lane:1}];
 const siege={x:551,y:0,hp:800,team:1,lane:1,kind:'siege'},brain=create();
 const update=(time,busy)=>brain.update(time,siege,heroes,towers,bases,player,busy);
 return {a,b,player,foe,flank,heroes,towers,bases,siege,brain,update};
}
test('one mid bot only; a closer flank, player or enemy cannot get the duty',()=>{
 const s=scene();const r=s.update(1);
 assert.equal(r.hero,s.b);assert.equal(r.siege,s.siege);assert.equal(r.objective,s.towers[0]);
 assert.equal(s.brain.current,r);
 s.a.x=300;assert.equal(s.update(1.4).hero,s.b,'incumbent reservation is stable');
});
test('healthy allies hand off when incumbent heals or is engaged; reset clears',()=>{
 const s=scene();assert.equal(s.update(1).hero,s.b);
 s.b.aiHeal=true;assert.equal(s.update(1.01).hero,s.a);
 s.b.aiHeal=false;assert.equal(s.update(1.02,h=>h===s.a).hero,s.b);
 s.brain.reset();assert.equal(s.brain.current,null);
});
test('normal waves, out-of-range siege and destroyed siege do not draw defenders',()=>{
 const s=scene();s.siege.x=680;assert.equal(s.update(1),null);
 s.siege.x=551;s.siege.kind='minion';assert.equal(s.update(1.1),null);
 s.siege.kind='siege';assert.ok(s.update(1.2));
 s.siege.hp=0;assert.equal(s.update(1.21),null);
});
test('the base becomes the defended objective only once the central lane is breached',()=>{
 const s=scene();s.siege.x=150;
 assert.equal(s.update(1).objective,s.towers[0]);
 s.towers[0].hp=0;assert.equal(s.update(1.4).objective,s.bases[0]);
});
test('an allied siege past its home stretch draws one healthy nearby mid bot, not the player or a flank',()=>{
 const s=scene();s.foe.team=0;s.siege.team=0;s.siege.x=380;s.siege.f=.28;s.flank.x=376;
 s.a.x=172;s.b.x=100;s.foe.x=60;
 assert.equal(s.update(1),null);
 assert.equal(s.brain.escort?.hero,s.a);
 assert.equal(s.brain.escort?.siege,s.siege);
 s.a.hp=140;s.b.x=240;
 s.update(1.01);
 assert.equal(s.brain.escort?.hero,s.b);
 s.siege.hp=0;s.update(1.02);
 assert.equal(s.brain.escort,null);
});
test('no escort at spawn, critical siege HP, or a busy existing fighter; mirror progress for red',()=>{
 const s=scene();
 s.siege.x=550;s.foe.x=450;s.siege.f=.89;
 s.update(1);assert.equal(s.brain.escort,null);
 s.siege.f=.70;s.update(1.4,h=>h===s.foe);assert.equal(s.brain.escort,null);
 s.update(1.8);assert.equal(s.brain.escort?.hero,s.foe);
 s.siege.hp=90;s.update(1.81);assert.equal(s.brain.escort,null);
 s.brain.reset();assert.equal(s.brain.escort,null);
});
