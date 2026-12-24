const assert=require('node:assert/strict'),test=require('node:test'),C=require('../arena/classic-pet-emotions.js');
const clips={fox:'jump',cat:'call',panda:'wave',polar:'shy',smile:'offer',shustrik:'greet',tigritsa:'greet',polosatik:'greet',buran:'victory',oreshek:'greet',pushinka:'greet',volchok:'jump',hohotala:'greet',persik:'jump',rychka:'greet',saharok:'jump'};
test('individual actual celebration clips and bounded resting pose, never owl',()=>{
 for(const [id,clip] of Object.entries(clips)){
  assert.equal(C.emotionClip(id,{pose:'victory',age:.3,terminal:true}),clip);
  assert.equal(C.emotionClip(id,{pose:'victory',age:3,terminal:true}),id==='fox'?'idle_alt':'idle');
  assert.equal(C.emotionClip(id,{pose:'victory',age:.3,terminal:false}),null);
 }
 assert.equal(C.emotionClip('owl',{pose:'victory',age:0,terminal:true}),null);
});
test('subdued nonfox death/reunion only when stationary, no interference with combat, preview, greeting',()=>{
 assert.equal(C.emotionClip('panda',{pose:'whimper',speed:0}), 'sit');
 assert.equal(C.emotionClip('panda',{pose:'whimper',speed:20}),null);
 assert.equal(C.emotionClip('smile',{pose:'reunion',speed:0}), 'offer');
 for(const e of [{attacking:true},{preview:true},{social:true},{speed:12}])assert.equal(C.emotionClip('smile',{pose:'reunion',...e}),null);
 assert.equal(C.emotionClip('fox',{pose:'whimper'}),null);
});
