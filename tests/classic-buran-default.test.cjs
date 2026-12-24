const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const S=require('../arena/classic-companion-species.js'),P=require('../arena/classic-pet-battle-progression.js'),B=require('../arena/classic-pet-bond.js');
test('Buran pilot defaults all ten empty slots but explicit choices and other maps stay intact',()=>{
 for(let i=0;i<10;i++){assert.equal(S.selected({},i,'buran').id,'buran');assert.equal(S.selected({},i).id,'fox')}
 let save=S.equip({},3,'fox','buran');assert.deepEqual(save,{3:'fox'});assert.equal(S.selected(save,3,'buran').id,'fox');assert.equal(S.selected(save,4,'buran').id,'buran');
 save=S.equip(save,7,'cat','buran');assert.deepEqual(save,{3:'fox',7:'cat'});assert.equal(S.selected(save,7,'buran').id,'cat');
 save=S.equip(save,3,'buran','buran');assert.deepEqual(save,{7:'cat'});assert.equal(S.selected({0:'owl'},0,'buran').id,'fox');
});
test('Buran seven-level profile, authored motion map and friendship',()=>{
 assert.equal(P.profile('buran').title,'Снежная буря');assert.equal(B.supports('buran'),true);
 assert.equal(S.clip('buran',{speed:16}),'walk');assert.equal(S.clip('buran',{speed:40}),'trot');assert.equal(S.clip('buran',{speed:100}),'run');assert.equal(S.clip('buran',{speed:0,state:'sleep'}),'sleep');
 assert.equal(S.clip('buran',{speed:0,state:'assist'}),'help_owner');assert.equal(S.clip('buran',{speed:0,state:'attack',attack:true}),'attack');
});
test('Buran GLB has all 35 authored clips with identical closed mouth at both LODs',()=>{
 const b=fs.readFileSync('arena/classic/companions/buran.glb'),n=b.readUInt32LE(12),j=JSON.parse(b.subarray(20,20+n)),bin=b.subarray(28+n);assert.equal(j.animations.length,35);assert.equal(j.skins[0].joints.length,38);assert.ok(b.length<25*1024*1024);
 const read=i=>{let a=j.accessors[i],v=j.bufferViews[a.bufferView],off=(v.byteOffset||0)+(a.byteOffset||0),n=a.count*({SCALAR:1,VEC3:3})[a.type];return Array.from({length:n},(_,k)=>bin.readFloatLE(off+k*4))};
 for(const m of j.meshes){assert.equal(m.extras.targetNames.length,8);for(const name of ['MouthOpen','MouthClearance'])assert.ok(read(m.primitives[0].targets[m.extras.targetNames.indexOf(name)].POSITION).every(x=>x===0))}
 for(const a of j.animations){const c=a.channels.filter(c=>c.target.path==='weights');assert.equal(c.length,2);for(const x of c){let y=read(a.samplers[x.sampler].output);for(let i=0;i<y.length;i+=8){assert.equal(y[i+4],0);assert.equal(y[i+7],0)}}}
});
