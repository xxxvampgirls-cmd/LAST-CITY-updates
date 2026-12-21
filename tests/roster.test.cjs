const test=require('node:test'),a=require('node:assert/strict'),p=require('../arena/classic-pet-battle-progression.js');
const h={kind:'hero',team:0,hp:100,max:100,petBattleLevel:7,x:0,y:0};
const f=()=>({summoned:true,x:35,y:0});
const z=(x)=>({kind:'hero',team:1,hp:100,x,y:0});
const cast=(id,pet,targets,t=10)=>p.special(id,h,pet,targets,t,()=>true,()=>true);
test('existing models take distinct abilities; unknown model is not enabled',()=>{
 for(const [id,count,damage,cooldown] of [['fox',3,36,30],['panda',1,28,34],['polar',2,20,32]]){
  const pet=f(),foes=[z(60),z(73),z(87)];
  const result=cast(id,pet,foes);
  a.equal(result.targets.length,count);a.equal(result.profile.damage,damage);a.equal(pet.flameReadyAt,10+cooldown);
 }
 a.equal(p.profile('missing'),null);a.equal(cast('missing',f(),[z(45)]),null);
});
test('stun and frost have separate bounded durations and do not multiply existing slows',()=>{
 const panda=z(42),polar={...z(48),petSlowUntil:18};
 p.status(p.profile('panda'),panda,10);p.status(p.profile('polar'),polar,10);
 a.equal(panda.petStunUntil,10.55);a.equal(polar.petFrostUntil,12);
 a.equal(p.speed(polar,11),.7);a.equal(p.speed(polar,12),.82);a.equal(p.speed(polar,11,true),1);
 const dead={...z(42),hp:0};p.status(p.profile('panda'),dead,10);a.equal(dead.petStunUntil,undefined);
});
test('Pelmeshek intercepts one hostile impact without stacking a hero shield',()=>{
 const pet=f(), foe=z(60);
 const result=cast('cat',pet,[foe]);
 a.equal(result.profile.title,'Перехват');a.deepEqual(result.targets,[]);
 a.equal(pet.interceptUntil,13);a.equal(pet.flameReadyAt,42);
 a.equal(p.guard(h,pet,{...foe,team:0},60,11,()=>true),0);
 a.equal(p.guard({...h,shield:12},pet,foe,60,11,()=>true),0);
 a.equal(p.guard(h,pet,foe,60,11,()=>false),0);
 a.equal(p.guard(h,pet,foe,60,11,()=>true),21);
 a.equal(p.guard(h,pet,foe,60,11,()=>true),0);
 const late=f();cast('cat',late,[foe]);
 a.equal(p.guard(h,late,foe,60,13,()=>true),0);
});
test('Shustrik speeds up a lawful coin approach, not combat nor regular movement',()=>{
 const pet={...f(),state:'loot',coinGoal:{}};
 a.equal(cast('shustrik',pet,[]).profile.title,'Золотой след');
 a.equal(pet.flameReadyAt,36);
 a.equal(p.lootPace(h,pet,10),1.32);
 a.equal(p.lootPace(h,{...pet,coinGoal:null},10),1);
 a.equal(p.lootPace(h,{...pet,state:'hunt'},10),1);
 a.equal(p.lootPace(h,pet,15),1);
 a.equal(p.lootPace({...h,hp:0},pet,11),1);
});
test('retired owl has no battle profile; raccoon uncovers only covered enemies in front and for its own team',()=>{
 const raccoon={...f(),angle:0},behind=z(-45),ahead=z(158),wide={...z(60),y:38},ally={...z(95),team:0};
 const all=[behind,ahead,wide,ally];
 a.equal(p.profile('owl'),null);
 a.equal(p.special('owl',h,f(),all,10,()=>false,()=>true,()=>true),null);
 const cast=p.special('polosatik',h,raccoon,all,10,()=>false,()=>true,()=>true);
 a.deepEqual(cast.targets,[ahead]);
 a.equal(p.sees(h,raccoon,ahead,11,0,()=>true),true);
 a.equal(p.sees(h,raccoon,ahead,11,1,()=>true),false);
 a.equal(p.sees(h,raccoon,ahead,11,0,()=>false),false);
 a.equal(p.sees(h,raccoon,ahead,12.2,0,()=>true),false);
});
test('Smile mends only missing owner health; does not revive, hit, or grant a shield',()=>{
 const owner={...h,hp:70};
 a.equal(cast('smile',f(),[]),null);
 const result=p.special('smile',owner,f(),[],10,()=>true,()=>true);
 a.deepEqual(result.targets,[]);a.equal(result.heal,30);a.equal(owner.hp,100);a.equal(owner.shield,undefined);
 a.equal(p.special('smile',{...owner,hp:0},f(),[],10,()=>true,()=>true),null);
});
test('Tigritsa has one delayed bite and misses if the target moves behind terrain or dodges',()=>{
 const pet=f(),foe=z(72);
 const leap=p.special('tigritsa',h,pet,[foe],10,()=>true,()=>true);
 a.equal(leap.profile.damage,44);a.equal(pet.pounceAt,10.30);
 a.equal(p.pounce(h,pet,10.29,()=>true,()=>true),null);
 a.equal(p.pounce(h,pet,10.31,()=>true,()=>true),foe);
 a.equal(p.pounce(h,pet,10.32,()=>true,()=>true),null);
 for(const breakCast of ['blocked','distance','death']){
  const p2=f(),e=z(72);p.special('tigritsa',h,p2,[e],10,()=>true,()=>true);
  if(breakCast==='distance')e.x+=80;if(breakCast==='death')e.hp=0;
  a.equal(p.pounce(h,p2,10.31,()=>true,()=>breakCast!=='blocked'),null);
 }
});
