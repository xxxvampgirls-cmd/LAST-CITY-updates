const a=require('node:assert/strict'),test=require('node:test'),fs=require('node:fs'),path=require('node:path');
const root=path.join(__dirname,'../arena'),roster=require(root+'/classic-companion-species.js'),battle=require(root+'/classic-pet-battle-progression.js'),bond=require(root+'/classic-pet-bond.js'),collection=require(root+'/classic-pet-collection.js'),emotion=require(root+'/classic-pet-emotions.js'),life=require(root+'/classic-bush-life.js');
test('Persik preserves selectable pets, actual model clips, and existing talismans',()=>{
 const b=fs.readFileSync(root+'/classic/companions/persik.glb'),g=JSON.parse(b.subarray(20,20+b.readUInt32LE(12))),names=new Set(g.animations.map(x=>x.name));
 a.equal(g.skins[0].joints.length,38);a.equal(names.size,16);a.equal(roster.entries.length,14);
 a.equal(roster.selected(roster.equip({0:'panda'},1,'persik'),1).id,'persik');
 for(const p of [{state:'sniff'},{state:'eat'},{state:'greet'},{state:'sleep'},{state:'combat'},{state:'look'},{state:'sit'},{attack:true},{summon:true},{speed:10},{speed:42},{speed:100}])a.ok(names.has(roster.clip('persik',p)));
 for(const e of bond.emotes(bond.normalize({}),0,'persik').slice(1))a.ok(names.has(e.id));
 for(const age of [0,1.6])a.ok(names.has(life.lobbyGreeting('persik',age).clip));
 a.ok(names.has(emotion.emotionClip('persik',{pose:'victory',terminal:true,age:0})));
 a.ok(names.has(emotion.emotionClip('persik',{pose:'whimper'})));
 a.equal(collection.equip({owned:{'persik:rare':1}},1,'persik','rare').ok,false);
});
const hero=(team,x,hp=100)=>({kind:'hero',team,x,y:0,hp,max:100,petBattleLevel:7});
test('Flame Vortex caps at 3 closest visible hostile heroes, 24 fixed damage, 30 seconds cooldown and no premature unlock',()=>{
 const owner=hero(0,0),pet={summoned:true,x:0,y:0};
 const ally=hero(0,8),blocked=hero(1,5),hidden=hero(1,6),dead=hero(1,7,0),enemies=[hero(1,11),hero(1,33),hero(1,60),hero(1,90),hero(1,105)];
 const units=[...enemies,ally,blocked,hidden,dead, enemies[0]];
 const cast=t=>battle.special('persik',owner,pet,units,t,z=>z!==hidden,(_,z)=>z!==blocked);
 owner.petBattleLevel=6;a.equal(cast(10),null);
 owner.petBattleLevel=7;const r=cast(10);a.deepEqual(r.targets,enemies.slice(0,3));a.equal(r.profile.damage,24);a.equal(pet.flameReadyAt,40);a.equal(cast(39.999),null);
 a.equal(cast(40).targets.length,3);pet.x=160;a.equal(cast(70),null);
});
