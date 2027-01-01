const test=require('node:test'),assert=require('node:assert/strict');
const kickoff=require('../arena/classic-kickoff.js');
test('foreground countdown lasts ten wall seconds even under low frame cadence, no accelerated match clock',()=>{
 const c=kickoff.createForegroundClock(),k=kickoff.create();let match=0;
 for(let n=0;n<=10;n++){const dt=c.sample(n*1000,true);if(k.active)k.advance(dt);else match+=dt;}
 assert.equal(k.active,false);assert.equal(k.elapsed,10);assert.equal(match,0);
});
test('loading, hidden, paused or blocked samples reset anchor; no hidden-time catchup',()=>{
 const c=kickoff.createForegroundClock(),k=kickoff.create();k.advance(c.sample(0,true));k.advance(c.sample(1000,true));assert.equal(k.elapsed,1);
 assert.equal(c.sample(2000,false),0);assert.equal(c.sample(120000,true),0);k.advance(c.sample(121000,true));assert.equal(k.elapsed,2);
 assert.equal(c.sample(90000,true),0);k.advance(c.sample(91000,true));assert.equal(k.elapsed,3);c.reset();assert.equal(c.sample(500000,true),0);
});
