const assert=require('node:assert/strict'),test=require('node:test');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const win={};
vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../arena/classic-ranged-audio.js'),'utf8'),{window:win});
const bank=win.ClassicRangedAudio;
const kinds={arrowLaunch:.17,arrowImpact:.195,spellLaunch:.245,spellImpact:.315};
test('range voices are unique, deterministic, tapered and modest in level',()=>{
 for(const [kind,length] of Object.entries(kinds)){
  const samples=Array.from({length:5},(_,i)=>bank.render(kind,i));
  for(const [i,a] of samples.entries()){
   assert.equal(a.length,Math.ceil(24000*length));
   assert.ok(a.every(Number.isFinite));
   const peak=Math.max(...a.map(Math.abs));
   assert.ok(peak>.42&&peak<.75);
   assert.equal(Math.abs(a[0]),0);
   assert.ok(Math.abs(a.at(-1))<.002);
   assert.deepEqual(a,bank.render(kind,i));
   if(i)assert.notDeepEqual(a,samples[i-1]);
  }
 }
});
test('only basic ranged hero roles have a named bank; do not classify other sources',()=>{
 assert.equal(bank.role({kind:'hero',spec:{role:'Стрелок'}}),'arrow');
 assert.equal(bank.role({kind:'hero',spec:{role:'Маг'}}),'spell');
 assert.equal(bank.role({kind:'hero',spec:{role:'Танк'}}),null);
 assert.equal(bank.role({kind:'minion',spec:{role:'Маг'}}),null);
});
test('distant voices attenuate, critically close distinct impacts do not duplicate',()=>{
 assert.ok(bank.spatial('arrowLaunch',{x:100,y:0},{x:0,y:0}).gain<1);
 assert.equal(bank.spatial('arrowLaunch',{x:10000,y:0},{x:0,y:0}).gain,0);
 const a={},b={},admit=bank.makeLimiter();
 assert.equal(admit('arrowLaunch',a,1),true);
 assert.equal(admit('arrowLaunch',a,1.01),false);
 assert.equal(admit('arrowLaunch',b,1.02),false);
 assert.equal(admit('arrowImpact',a,1.03),true);
 assert.equal(admit('spellImpact',a,1.031),true);
 assert.equal(admit('arrowLaunch',a,2),true);
});
