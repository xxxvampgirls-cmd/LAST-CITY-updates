const {test}=require('node:test');
const assert=require('node:assert/strict');
const {create,enabled,cameraAt}=require('../arena/classic-kickoff.js');
test('only normal Sakura Garden starts are gated',()=>{
 assert.ok(enabled({mode:'classic',map:0}));
 for(const x of [{mode:'challenge',map:0},{mode:'classic',map:1},{mode:'classic',map:0,guided:true}])assert.equal(enabled(x),false);
});
test('the last preparation tick does not run gameplay and the next tick can start',()=>{
 const opening=create(),ticks=[];let battle=0;
 for(let i=0;i<601;i++){const result=opening.advance(1/60);if(result.second!==null)ticks.push(result.second);if(!result.blocked)battle++;}
 assert.equal(battle,1);assert.equal(opening.active,false);
 assert.deepEqual(ticks,[9,8,7,6,5,4,3,2,1,0]);
});
test('grouping fixed steps changes neither boundary nor remaining time',()=>{
 for(const batch of [1,3,8,15,30]){
  const o=create();let started=0;
  for(let i=0;i<630;i+=batch)for(let j=0;j<batch&&i+j<630;j++)if(!o.advance(1/60).blocked)started++;
  assert.equal(started,30);assert.equal(o.elapsed,10);
 }
});
test('intro settles onto the player and honors reduced motion',()=>{
 const hero={x:80,y:65},base={x:17,y:22};
 assert.equal(cameraAt(0,base,hero).zoom,.43);
 assert.deepEqual(cameraAt(5,base,hero),{x:80,y:65,zoom:.78,orbit:0});
 assert.deepEqual(cameraAt(.5,base,hero,true),{x:80,y:65,zoom:.78,orbit:0});
});
