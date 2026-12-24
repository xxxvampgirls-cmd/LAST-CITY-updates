const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const S=require('../arena/classic-companion-species.js'),P=require('../arena/classic-pet-battle-progression.js'),B=require('../arena/classic-pet-bond.js');
test('Oreshek selectable without changing default Buran or saved choices',()=>{
 const a=S.equip({2:'fox'},1,'oreshek','buran');assert.deepEqual(a,{1:'oreshek',2:'fox'});
 assert.equal(S.selected(a,1,'buran').id,'oreshek');assert.equal(S.selected(a,0,'buran').id,'buran');assert.equal(S.selected({},0).id,'fox');
 assert.equal(S.entries.length,10);
});
test('the original bounded ranged pet kit, friendship, and species-specific clip states',()=>{
 assert.deepEqual(P.profile('oreshek'),{name:'Орешек',title:'Дальняя атака',damage:34,size:158,cap:1,recharge:30,color:'#efbd69',tone:730});
 assert.ok(B.supports('oreshek'));
 for(const [speed,result] of [[18,'walk'],[42,'trot'],[112,'run']])assert.equal(S.clip('oreshek',{speed}),result);
 for(const [state,result] of [['groom','eat'],['assist','help_owner'],['curious','curious'],['whimper','sad'],['play-bow','play_bow']])assert.equal(S.clip('oreshek',{speed:0,state}),result);
});
test('exact 38-joint, 35-clip, closed mouth dual-LOD asset',()=>{
 const data=fs.readFileSync('arena/classic/companions/oreshek.glb'),n=data.readUInt32LE(12),j=JSON.parse(data.subarray(20,20+n));assert.equal(j.animations.length,35);assert.equal(j.skins[0].joints.length,38);
 const bin=data.subarray(28+n);for(const mesh of j.meshes){
  assert.ok(mesh.extras.targetNames.includes('Blink')&&mesh.extras.targetNames.includes('AlertBrow'));
  for(const name of ['MouthOpen','MouthClearance']){
   const index=mesh.extras.targetNames.indexOf(name),a=j.accessors[mesh.primitives[0].targets[index].POSITION],v=j.bufferViews[a.bufferView],b=bin.subarray((v.byteOffset||0)+(a.byteOffset||0),(v.byteOffset||0)+(a.byteOffset||0)+a.count*12);assert.ok(b.every(x=>x===0),'closed-mouth geometry');
  }
 }
 for(const a of j.animations)for(const c of a.channels)if(c.target.path==='translation')assert.equal(j.nodes[c.target.node].name,'Root');
});
