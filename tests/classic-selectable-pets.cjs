'use strict';
const assert=require('node:assert/strict'),test=require('node:test');
let species;
try{species=require('../arena/classic-companion-species.js')}catch(error){if(error.code!=='MODULE_NOT_FOUND')throw error}
const {create}=require('../arena/classic-fox-party.js');
test('fox remains the default, with independent validated equipment per hero',()=>{
 assert.ok(species,'Classic does not yet support species selection');
 const a=species.equip(null,1,'cat'),b=species.equip(a,7,'polar'),stored=JSON.parse(JSON.stringify(b));
 assert.equal(species.selected(stored,1).id,'cat');
 assert.equal(species.selected(stored,7).id,'polar');
 assert.equal(species.selected(stored,0).id,'fox');
 assert.equal(species.selected({1:'__proto__'},1).id,'fox');
 assert.equal(species.equip(stored,12,'owl'),stored);
 assert.equal(species.equip(stored,7,'bad'),stored);
 assert.equal(a[7],undefined);
});
test('a springy cat sniffs more, while a watchful owl perches and scans',()=>{
 const p=create(),h={id:1,x:400,y:400,angle:0,team:0,role:'Боец',species:'cat'};
 const q=create(),k={...h,species:'owl'},cat=new Set(),owl=new Set();
 for(let s=0;s<1350;s++){
  cat.add(p.update(1/30,[h])[0].pose);
  owl.add(q.update(1/30,[k])[0].pose);
 }
 assert.equal(p.foxes[0].species,'cat');
 assert.equal(q.foxes[0].species,'owl');
 assert.ok(cat.has('sniff')&&cat.has('play-bow'),'cat must sniff and play');
 assert.ok(owl.has('scan')&&owl.has('sit')&&!owl.has('play-bow'),'owl must perch and survey');
 assert.equal(species.clip('owl',{speed:100}),'fly');
 assert.equal(species.clip('cat',{speed:100}),'run');
});

test('Classic retires the owl, preserving fallback and independent choices on old saves',()=>{
 const saved={0:'owl',1:'cat',2:'polosatik'};
 assert.deepEqual(species.entries.map(x=>x.id),['fox','cat','panda','polar','smile','shustrik','tigritsa','polosatik','buran','oreshek','pushinka','volchok','hohotala','persik','rychka','saharok']);
 assert.ok(!species.entries.some(x=>x.id==='owl'));
 assert.equal(species.selected(saved,0).id,'fox');
 assert.equal(species.selected(saved,1).id,'cat');
 assert.equal(species.equip(saved,0,'owl'),saved);
 assert.deepEqual(species.equip(saved,0,'polar'),{0:'polar',1:'cat',2:'polosatik'});
 assert.equal(saved[0],'owl');
});
