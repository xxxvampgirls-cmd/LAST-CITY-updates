'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const pets=require('../arena/classic-companion-species.js');
const {create}=require('../arena/classic-fox-party.js');
test('Пончик is a distinct cosmetic per-hero choice, not a replacement',()=>{
 assert.equal(pets.entries.find(x=>x.id==='panda')?.name,'Пончик');
 let a=pets.equip(null,1,'panda');a=pets.equip(a,2,'cat');
 assert.equal(pets.selected(JSON.parse(JSON.stringify(a)),1).id,'panda');
 assert.equal(pets.selected(a,2).id,'cat');assert.equal(pets.selected(a,0).id,'fox');
});
test('Пончик has a bamboo break and unique greeting, plus proper gait/attack',()=>{
 assert.equal(pets.clip('panda',{state:'bamboo'}),'eat');
 assert.equal(pets.clip('panda',{state:'greet'}),'wave');
 assert.equal(pets.clip('panda',{speed:40}),'walk');
 assert.equal(pets.clip('panda',{speed:95}),'run');
 assert.equal(pets.clip('panda',{attack:true,state:'bamboo'}),'attack');
 const party=create(),owner={id:1,x:400,y:400,angle:0,team:0,role:'Боец',species:'panda'},poses=new Set();
 for(let i=0;i<2550;i++)poses.add(party.update(1/30,[owner])[0].pose);
 assert.equal(party.foxes[0].species,'panda');
 assert.ok(poses.has('groom')&&poses.has('sit')&&poses.has('sleep'),[...poses].join(','));
});
