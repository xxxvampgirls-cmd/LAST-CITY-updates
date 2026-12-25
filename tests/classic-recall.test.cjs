const {test}=require('node:test');
const assert=require('node:assert/strict');
const R=require('../arena/classic-recall.js');
test('teleport can resolve only once, at the end of six simulation seconds',()=>{
 const r=R.create();
 const hero={x:123,y:456};
 assert.equal(r.start(hero,1),true);
 assert.equal(r.start(hero,1),false);
 assert.equal(r.progress(hero,4),.5);
 assert.equal(r.finish(hero,6.999),false);
 assert.equal(r.finish(hero,7),true);
 assert.equal(r.finish(hero,7),false);
});
test('movement, damage and attack cancel independently and no progress carries over',()=>{
 for(const event of ['move','attack','damage']){
  const r=R.create(),hero={};
  r.start(hero,0);assert.equal(r.cancel(hero,event),true);
  assert.equal(r.finish(hero,6.2),false);assert.equal(r.progress(hero,4),null);
  assert.equal(r.start(hero,6.1),true);
  assert.equal(r.finish(hero,12.1),true);
 }
});
test('bot asks to recall only when badly hurt, safe and beyond a walking-distance threshold',()=>{
 const status={hpRatio:.20,homeDistance:820,nearestThreat:480,now:20,lastHit:15};
 assert.equal(R.botSafe(status),true);
 for(const patch of [{hpRatio:.50},{homeDistance:240},{nearestThreat:240},{lastHit:19.2}])
  assert.equal(R.botSafe({...status,...patch}),false);
});

test('first-match tutorial never replaces the player recall with walking, including after skip',()=>{
 const html=require('node:fs').readFileSync(require('node:path').resolve(__dirname,'../arena/index.html'),'utf8');
 const definition=html.match(/function recallEnabled\(\)\{[^}]+\}/)?.[0];assert.ok(definition);const vm=require('node:vm');
 for(const status of ['active','completed','dismissed']){const ctx={mode:'classic',idx:0,guide:{state:{status}}};assert.equal(vm.runInNewContext(definition+';recallEnabled()',ctx),true,status)}
 for(let idx=1;idx<5;idx++)assert.equal(vm.runInNewContext(definition+';recallEnabled()',{mode:'classic',idx,guide:null}),true);
 for(let idx=0;idx<5;idx++)assert.equal(vm.runInNewContext(definition+';recallEnabled()',{mode:'challenge',idx,guide:null}),false);
});
