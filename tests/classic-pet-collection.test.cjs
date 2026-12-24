const test=require('node:test'),assert=require('node:assert/strict');
let C;try{C=require('../arena/classic-pet-collection.js')}catch(e){if(e.code!=='MODULE_NOT_FOUND')throw e;C=null}
test('qualified completed rewards are earned once, old eggs and currencies are external',()=>{
 assert.ok(C,'collection module missing');let s=C.normalize(null);assert.equal(s.pending,0);
 const a=C.earn(s,{id:'match-1',eligible:true});assert.equal(a.gained,1);s=a.state;assert.equal(s.pending,1);
 for(const x of [{id:'match-1',eligible:true},{id:'training',eligible:false},{id:'',eligible:true}])assert.equal(C.earn(s,x).gained,0);
 assert.ok(!('coins'in s)&&!('eggs'in s)&&!('hp'in s)&&!('atk'in s));
});
test('rarity boundary exactly 65/28/7; deterministic draw distribution and sixteen known species',()=>{
 assert.ok(C);assert.equal(C.rarityFor(0),'common');assert.equal(C.rarityFor(.649999),'common');assert.equal(C.rarityFor(.65),'rare');assert.equal(C.rarityFor(.929999),'rare');assert.equal(C.rarityFor(.93),'legendary');assert.equal(C.rarityFor(.99999),'legendary');
 const count={common:0,rare:0,legendary:0},species=new Set();
 for(let i=0;i<10000;i++){const item=C.draw('test-seed',i);count[item.rarity]++;species.add(item.species)}
 assert.deepEqual([...species].sort(),['fox','cat','panda','polar','smile','shustrik','tigritsa','polosatik','buran','oreshek','pushinka','volchok','hohotala','persik','rychka','saharok'].sort());for(const [k,n] of Object.entries({common:6500,rare:2800,legendary:700}))assert.ok(Math.abs(count[k]-n)<150,JSON.stringify(count));
});
test('opening commits one collectible, cannot reroll on reload or equip unowned; per hero and species',()=>{
 assert.ok(C);let a=C.earn(null,{id:'x-first',eligible:true}).state;const first=C.open(a);assert.equal(first.ok,true);assert.equal(first.state.pending,0);assert.equal(first.state.opened,1);assert.equal(C.open(first.state).ok,false);
 const reload=C.normalize(JSON.parse(JSON.stringify(first.state)));assert.deepEqual(reload.last,first.item);assert.equal(reload.owned[first.item.species+':'+first.item.rarity],1);
 let e=C.equip(reload,1,first.item.species,first.item.rarity);assert.ok(e.ok);assert.equal(C.equipped(e.state,1,first.item.species),first.item.rarity);assert.equal(C.equipped(e.state,0,first.item.species),'');
 assert.ok(!C.equip(e.state,1,'owl','legendary').ok);assert.ok(!C.equip(e.state,1,first.item.species,'bogus').ok);assert.ok(C.equip(e.state,1,first.item.species,'').ok);
 const second=C.earn(reload,{id:'x-second',eligible:true}).state;assert.deepEqual(C.open(second),C.open(C.normalize(JSON.parse(JSON.stringify(second)))));
});
test('malformed storage and rarity/species are sanitized',()=>{
 assert.ok(C);const s=C.normalize({pending:-1,opened:2,seed:'seed',owned:{'fox:rare':2,'owl:legendary':1,'cat:bogus':5},equipped:{'1:fox':'rare','2:cat':'legendary','3:owl':'legendary'},last:{species:'owl',rarity:'legendary',count:1}});
 assert.equal(s.pending,0);assert.deepEqual(s.owned,{'fox:rare':2});assert.deepEqual(s.equipped,{'1:fox':'rare'});assert.equal(s.last,null);
});
