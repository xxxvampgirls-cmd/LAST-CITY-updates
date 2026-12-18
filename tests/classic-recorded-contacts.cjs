const {test}=require('node:test');
const assert=require('node:assert/strict');
const path=require('node:path');
const vm=require('node:vm');
const fs=require('node:fs');
const arena=path.join(__dirname,'../arena');
function api(fetch){
 const window={};
 const file=path.join(arena,'classic-recorded-contacts.js');
 assert.ok(fs.existsSync(file),'missing Classic recorded contacts bank');
 vm.runInNewContext(fs.readFileSync(file,'utf8'),{window,fetch});
 return window.ClassicRecordedContacts;
}
test('blocked, heavy and timber hits use appropriate recordings',()=>{
 const x=api();
 assert.equal(x.describe({style:0,blocked:true,target:'hero'}).clip,'shield-contact');
 assert.equal(x.describe({style:0,hard:true,target:'hero'}).clip,'steel-heavy');
 assert.equal(x.describe({style:2,target:'tower'}).clip,'wood-contact');
 assert.equal(x.describe({style:3,kind:'swing',target:'hero'}).clip,'swing-air');
});
test('roster profiles have distinct combinations, not one transposed sound',()=>{
 const x=api();
 const profiles=Array.from({length:11},(_,style)=>x.describe({style,target:'hero'}));
 assert.equal(new Set(profiles.map(p=>p.clip+':'+p.body+':'+p.filter)).size,11);
 for(const p of profiles)assert.ok(fs.statSync(path.join(arena,'audio/classic/contact',p.clip+'.ogg')).size>512);
});
test('repeated hits vary through a shuffle sequence and never repeat consecutively',()=>{
 const x=api(), seq=x.variations(()=>.548);
 let last=-1;
 for(let k=0;k<5;k++){
  const batch=Array.from({length:6},()=>seq());
  assert.equal(new Set(batch).size,6);
  for(const now of batch){assert.notEqual(now,last);last=now;}
 }
});

test('a missing or unsupported Opus file falls back to a same-origin MP3 once per context',async()=>{
 const requested=[];
 const x=api(async url=>{
  requested.push(url);
  return {ok:true,arrayBuffer:async()=>url};
 });
 const c={decodeAudioData:async url=>{if(url.endsWith('.ogg'))throw Error('unsupported codec');return {url};}};
 const reports=await x.preload(c);
 assert.equal(reports.filter(r=>r.status==='fulfilled').length,5);
 assert.equal(requested.filter(p=>p.endsWith('.ogg')).length,5);
 assert.equal(requested.filter(p=>p.endsWith('.mp3')).length,5);
 await x.preload(c);
 assert.equal(requested.length,10);
 for(const f of requested)assert.ok(fs.statSync(path.join(arena,f)).size>512);
});
