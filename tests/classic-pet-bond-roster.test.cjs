const test=require('node:test'),assert=require('node:assert/strict'),B=require('../arena/classic-pet-bond.js');
const catalog={fox:['sit','idle_alt','jump'],cat:['sit','eat','call'],panda:['sit','eat','wave'],polar:['sit','sniff','shy'],smile:['sit','blossom','offer'],shustrik:['sit','lookout','greet'],tigritsa:['sit','stretch','greet'],polosatik:['sit','wash','greet'],buran:['sniff','eat','jump'],oreshek:['sniff','eat','greet'],pushinka:['sniff','eat','greet'],volchok:['sniff','eat','jump'],hohotala:['sniff','eat','greet'],persik:['sniff','eat','jump'],rychka:['sniff','eat','greet'],saharok:['sniff','eat','jump']};
test('all sixteen companions have independent cosmetic friendship and exact individual preview clips',()=>{
 let s=B.normalize(null);
 for(const [species,clips] of Object.entries(catalog)){
  assert.equal(B.supports(species),true);
  assert.deepEqual(B.emotes(s,1,species).map(x=>x.id),['',...clips]);
  const r=B.award(s,{id:'win-'+species,hero:1,species,win:true,eligible:true});assert.equal(r.gain,40);s=r.state;
  assert.equal(B.view(s,1,species).level,2);assert.equal(B.view(s,0,species).xp,0);
  assert.equal(B.equip(s,1,species,clips[0]).ok,true);assert.equal(B.equip(s,1,species,clips[1]).ok,false);
  s=B.equip(s,1,species,clips[0]).state;
 }
 for(const [species,clips] of Object.entries(catalog))assert.equal(B.view(B.normalize(JSON.parse(JSON.stringify(s))),1,species).emote,clips[0]);
 assert.equal(Object.keys(s.bonds).length,16);assert.equal(B.supports('owl'),false);assert.equal(B.supports('wolf'),false);assert.equal(B.award(s,{id:'bad',hero:1,species:'owl',win:true,eligible:true}).gain,0);
});
test('fox pilot saves migrate unchanged; no cross-species emote, duplicate reward, or sizes',()=>{
 let s=B.normalize({bonds:{'1:fox':{xp:820,emote:'jump'},'1:panda':{xp:820,emote:'wave'},'1:owl':{xp:820,emote:'fly'}},recent:['old']});
 assert.equal(B.view(s,1,'fox').emote,'jump');assert.equal(B.view(s,1,'panda').emote,'wave');assert.equal(s.bonds['1:owl'],undefined);
 assert.equal(B.equip(s,1,'panda','idle_alt').ok,false);assert.equal(B.equip(s,1,'fox','wave').ok,false);
 assert.equal(B.award(s,{id:'old',hero:1,species:'panda',win:true,eligible:true}).gain,0);
 assert.ok(!('hp'in s)&&!('atk'in s)&&!('coins'in s)&&!('scale'in s));
});
