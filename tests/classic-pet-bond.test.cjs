const test=require('node:test'),assert=require('node:assert/strict');
let B;try{B=require('../arena/classic-pet-bond.js')}catch(e){if(e.code!=='MODULE_NOT_FOUND')throw e;B=null}
const event=(id,hero=1,win=true,more={})=>({id,hero,win,species:'fox',eligible:true,...more});
test('ten cosmetic ranks, independent hero foxes, only qualified matches',()=>{
 assert.ok(B,'fox bond module missing');const s=B.normalize(null);assert.equal(B.view(s,1,'fox').level,1);assert.equal(B.view(s,1,'fox').next,40);
 const r=B.award(s,event('a'));assert.equal(r.gain,40);assert.equal(B.view(r.state,1,'fox').level,2);assert.equal(B.view(r.state,0,'fox').xp,0);
 for(const e of [event('b',1,true,{eligible:false}),event('c',1,true,{species:'panda'}),event('d',10),event('a')])assert.equal(B.award(r.state,e).gain,0);
 const loss=B.award(r.state,event('e',1,false));assert.equal(loss.gain,25);assert.equal(B.view(loss.state,1,'fox').xp,65);
});
test('only unlocked real preview clips can be selected, persist independently and cap rank',()=>{
 assert.ok(B);let s=B.award(null,event('a')).state;
 assert.equal(B.equip(s,1,'fox','jump').ok,false);assert.equal(B.equip(s,1,'fox','sit').ok,true);
 s=B.equip(s,1,'fox','sit').state;assert.equal(B.view(B.normalize(JSON.parse(JSON.stringify(s))),1,'fox').emote,'sit');assert.equal(B.view(s,0,'fox').emote,'');
 for(let i=0;i<100;i++)s=B.award(s,event('m'+i)).state;
 const v=B.view(s,1,'fox');assert.equal(v.level,10);assert.equal(v.xp,1800);assert.equal(v.title,'Неразлучные');assert.ok(B.emotes(s,1,'fox').every(x=>x.unlocked));assert.equal(B.equip(s,1,'fox','jump').ok,true);
 assert.ok(!('hp'in s)&&!('atk'in s)&&!('coins'in s)&&!('scale'in s));assert.ok(s.recent.length<=32);
});
test('sanitizes malformed or old save, rejects locked clips and unknown species',()=>{
 assert.ok(B);const s=B.normalize({bonds:{'1:fox':{xp:3,emote:'jump'},'2:fox':{xp:9000,emote:'<img>'},'8:owl':{xp:999}},recent:['id','id',123]});
 assert.equal(B.view(s,1,'fox').emote,'');assert.equal(B.view(s,2,'fox').xp,1800);assert.equal(B.view(s,2,'fox').emote,'');assert.deepEqual(Object.keys(s.bonds),['1:fox','2:fox']);assert.deepEqual(s.recent,['id']);
 assert.equal(B.equip(s,2,'fox','attack').ok,false);assert.equal(B.equip(s,2,'owl','sit').ok,false);
});
