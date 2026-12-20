'use strict';
const test=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs');
const api=require('../arena/classic-companion-species.js');
test('Shustrik is a saved cosmetic choice alongside fox and the other companions',()=>{
 const h=api.entries.find(e=>e.id==='shustrik');
 a.equal(h?.name,'Шустрик');
 let equipped=api.equip(null,2,'shustrik');equipped=api.equip(equipped,3,'fox');
 a.equal(api.selected(JSON.parse(JSON.stringify(equipped)),2).id,'shustrik');
 a.equal(api.selected(equipped,3).id,'fox');
 a.equal(api.entries.length,8);
});
test('Scout uses a native lookout and greeting without interrupting action',()=>{
 const clip=o=>api.clip('shustrik',o);
 a.equal(clip({state:'look'}),'lookout');a.equal(clip({state:'greet'}),'greet');
 a.equal(clip({state:'look',speed:19}),'walk');a.equal(clip({state:'greet',speed:85}),'run');
 a.equal(clip({state:'greet',attack:true}),'attack');a.equal(clip({state:'look',summon:true}),'jump');
 const b=fs.readFileSync(require.resolve('../arena/classic/companions/shustrik.glb'));
 const json=JSON.parse(b.subarray(20,20+b.readUInt32LE(12)).toString('utf8'));
 for(const name of ['idle','walk','run','lookout','greet','attack','jump'])a.ok(json.animations.some(x=>x.name===name),name);
 a.equal(json.skins[0].joints.length,12);
});
test('Shustrik greets a nearby allied companion and stops immediately for loot',()=>{
 const {create}=require('../arena/classic-companion-social.js');
 const heroes=[{id:0,x:0,y:0,team:0,alive:true,socialVisible:true},{id:1,x:36,y:0,team:0,alive:true,socialVisible:true}];
 const pets=heroes.map((h,i)=>({ownerId:h.id,x:h.x,y:22,visible:true,state:'follow',species:i?'fox':'shustrik'}));
 const social=create({clear:()=>true,seed:741});
 for(let i=0;i<150&&!pets[0].social;i++)social.update(.04,heroes,pets);
 a.equal(pets[0].social?.pose,'greet');
 pets[0].coinGoal={x:12,y:24};social.update(.04,heroes,pets);
 a.ok(pets.every(p=>!p.social));
 a.deepEqual(pets.map(p=>[p.x,p.y]),[[0,22],[36,22]]);
});
