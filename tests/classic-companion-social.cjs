const assert=require('node:assert/strict');
const {test}=require('node:test');
const {create}=require('../arena/classic-companion-social.js');
function scene(clear=()=>true) {
 const owners=[0,1,2].map(id=>({id,team:0,x:id*18,y:40,alive:true,socialVisible:true}));
 const pets=owners.map((h,i)=>({ownerId:h.id,team:h.team,species:['fox','cat','owl'][i],state:'follow',visible:true,x:h.x,y:0,angle:.15,speed:0,ownerSpeed:0}));
 const social=create({clear,seed:741});
 const tick=(until=1,outcome=null)=>{for(let n=0;n<Math.ceil(until*25);n++)social.update(.04,owners,pets,outcome);};
 const seek=()=>{for(let n=0;n<200;n++){tick(.04);if(pets.some(p=>p.social))return n;}return -1;};
 return {owners,pets,social,tick,seek};
}
test('one quiet visible ally pair at most; only visual fields vary',()=>{
 const {pets,seek}=scene();
 const before=pets.map(({x,y,angle,state})=>({x,y,angle,state}));
 const random=Math.random;
 try{Math.random=()=>{throw Error('do not read global RNG');};assert.notEqual(seek(),-1);}finally{Math.random=random;}
 const participants=pets.filter(p=>p.social);
 assert.equal(participants.length,2);
 const [a,b]=participants;
 assert.equal(a.social.partner,b.ownerId);assert.equal(b.social.partner,a.ownerId);
 assert.ok(['play-bow','sniff','scan','ear-twitch'].includes(a.social.pose));
 assert.ok(Number.isFinite(a.social.angle));
 assert.deepEqual(pets.map(({x,y,angle,state})=>({x,y,angle,state})),before);
});
test('different teams, unseen owners and obstacle crossings never start',()=>{
 for(const setup of [
  s=>{s.owners[1].team=s.pets[1].team=1;s.owners[2].socialVisible=false;},
  s=>{s.owners[1].socialVisible=s.owners[2].socialVisible=false;},
 ]){
  const s=scene();
  setup(s);s.tick(12);assert.ok(s.pets.every(p=>!p.social));
 }
 const s=scene(()=>false);s.tick(12);assert.ok(s.pets.every(p=>!p.social));
});
test('moving, attacking, summon/busy, death, threat, quest pickup or lost visibility breaks both immediately',()=>{
 for(const stop of [
  (a,p)=>{p.moving=true;},(a,p)=>{a.x+=.2;},a=>{a.attacking=true;},a=>{a.socialBusy=true;},
  a=>{a.alive=false;},a=>{a.danger={x:0,y:30};},(a,p)=>{p.coinGoal={x:12,y:34};},a=>{a.socialVisible=false;}
 ]){
  const s=scene();assert.notEqual(s.seek(),-1);
  const p=s.pets.find(f=>f.social);stop(s.owners[p.ownerId],p);
  s.tick(.04);assert.ok(s.pets.every(f=>!f.social));
 }
});
test('finished outcome clears; reset permits same deterministic pairing, no repeat during cooldown',()=>{
 const a=scene(),b=scene();assert.equal(a.seek(),b.seek());
 const first=a.pets.filter(f=>f.social).map(f=>[f.ownerId,f.social.pose]);assert.deepEqual(first,b.pets.filter(f=>f.social).map(f=>[f.ownerId,f.social.pose]));
 a.tick(.04,{winnerTeam:0});assert.ok(a.pets.every(f=>!f.social));
 a.tick(22);assert.ok(a.pets.every(f=>!f.social));
 a.social.reset();assert.notEqual(a.seek(),-1);assert.deepEqual(a.pets.filter(f=>f.social).map(f=>[f.ownerId,f.social.pose]),first);
});

test('real party with autonomous idle habits can complete a visible greeting window',()=>{
 const {create}=require('../arena/classic-fox-party.js');
 const party=create();
 const owners=[{id:1,role:'Убийца',x:0,y:-27,angle:0,alive:true,team:0,species:'fox',socialVisible:true},
  {id:0,role:'Танк',x:0,y:27,angle:0,alive:true,team:0,species:'cat',socialVisible:true}];
 let completed=false;
 for(let i=0;i<450;i++){
  party.update(.04,owners);
  if(party.foxes.every(f=>f.social?.weight>.95)){completed=true;break;}
 }
 assert.ok(completed,'idle habit transitions must allow sustained contact');
 owners[0].socialBusy=true;party.update(.04,owners);
 assert.ok(party.foxes.every(f=>!f.social));
});
