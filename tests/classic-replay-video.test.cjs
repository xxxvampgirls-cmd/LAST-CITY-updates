const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const file=path.join(__dirname,'../arena/classic-replay-video.js');
test('rolling 4s segments preserve only current history and ranked event windows',()=>{
 assert.ok(fs.existsSync(file),'video module missing');
 const {retain,mark,select}=require(file);
 const seg=Array.from({length:20},(_,i)=>({start:i*4,end:i*4+4,blob:{size:100}}));
 let events=[];for(const v of [[10,'kill'],[30,'bridge'],[45,'lord'],[64,'base']])events=mark(events,v[0],v[1]);
 assert.deepEqual(events.map(e=>e.kind),['base','lord','bridge']);
 const kept=retain(seg,events,80);
 assert.ok(kept.every(s=>s.end>=74||events.some(e=>s.end>=e.t-4&&s.start<=e.t+5)));
 assert.ok(kept.length<=12);
 const clips=select(kept,{clips:[{event:{t:45,kind:'lord'},frames:[{t:41},{t:48}]},{event:{t:64,kind:'base'},frames:[{t:60},{t:66}]}]});
 assert.deepEqual(clips.map(c=>c.event.kind),['lord','base']);
 assert.ok(clips[0].segments.every(s=>s.end>41&&s.start<48));
 assert.ok(clips[1].segments.length>0);
});
test('unsupported recorder and storage are harmless and do not capture',async()=>{
 assert.ok(fs.existsSync(file),'video module missing');
 const {create,load}=require(file);assert.equal(create(null),null);assert.equal(await load('invalid'),null);
});
