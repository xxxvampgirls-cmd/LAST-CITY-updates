const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const g={},f=require('node:path').join(__dirname,'../arena/classic-fox-audio.js');
if(fs.existsSync(f))vm.runInNewContext(fs.readFileSync(f,'utf8'),{window:g});
test('rare changes only: no repeated pose, initial spawn, or hostile information',()=>{
 const bank=g.ClassicFoxAudio;assert.ok(bank);
 const seen=bank.watch(), fox={state:'follow',pose:'idle',visible:true};
 assert.equal(seen(fox,{local:true}),null);
 fox.state='caution';fox.pose='alert';
 assert.equal(seen(fox,{local:true}),'alert');
 assert.equal(seen(fox,{local:true}),null);
 fox.state='follow';fox.pose='reunion';
 assert.equal(seen(fox,{local:true}),'reunion');
 fox.state='victory';fox.pose='victory';
 assert.equal(seen(fox,{local:false}),null);
 const hostile={state:'caution',pose:'alert',visible:true};
 assert.equal(seen(hostile,{local:false}),null);
 hostile.state='follow';hostile.pose='play-bow';
 assert.equal(seen(hostile,{local:false}),'play');
});
test('variants stay finite and smoothly fade to silence',()=>{
 const bank=g.ClassicFoxAudio;assert.ok(bank);
 const kinds={summon:287,alert:193,play:212,reunion:324,victory:466};
 for(const [kind,ms] of Object.entries(kinds)){
  const a=bank.render(kind,0),b=bank.render(kind,1);
  assert.equal(a.length,24*ms);assert.ok(a.every(Number.isFinite));
  assert.ok(Math.max(...a.map(Math.abs))<=.66);
  assert.ok(Math.abs(a[0])<.0001&&Math.abs(a.at(-1))<.001);
  assert.notDeepEqual(a,b);
 }
});
test('the FX switch is authoritative, distant cues and dense ambient repeats are silent',()=>{
 const started=[],ctx={state:'running',currentTime:4,createBuffer:(_,n)=>({pcm:new Float32Array(n),getChannelData(){return this.pcm}}),
  createBufferSource:()=>({connect(){},disconnect(){},start(){started.push(this.buffer.pcm.length);this.onended();}}),
  createGain:()=>({gain:{},connect(){},disconnect(){}})};
 const state={ctx,on:false,output:{},player:{x:0,y:0}}, bank=g.ClassicFoxAudio.create(()=>state), a={x:22,y:0},b={x:48,y:0};
 assert.equal(bank.play('summon',a,{local:true}),false);
 state.on=true;
 assert.equal(bank.play('play',{x:650,y:0}),true);
 bank.play('play',a);bank.play('play',b);assert.deepEqual(started,[212*24]);
 ctx.currentTime+=1;bank.play('play',a);assert.deepEqual(started,[212*24]);
 bank.play('victory',a,{local:true});assert.deepEqual(started,[212*24,466*24]);
});
test('equipped species have distinct Foley; old fox bytes retain their behavior',()=>{
 const api=g.ClassicFoxAudio;
 const fox=api.render('summon',2),cat=api.render('summon',2,'cat'),owl=api.render('summon',2,'owl'),panda=api.render('summon',2,'panda');
 assert.equal(fox.length,287*24);
 assert.deepEqual([cat.length,owl.length,panda.length],[218*24,294*24,252*24]);
 assert.deepEqual(api.render('summon',2,'unknown'),fox);
 for(const [kind,ms] of [['nibble',244],['greet',262]]){
  const a=api.render(kind,0,'panda'),b=api.render(kind,4,'panda');
  assert.equal(a.length,ms*24);
  assert.notDeepEqual(a,b);
  assert.ok(a.every(Number.isFinite)&&Math.abs(a[0])<.001&&Math.abs(a.at(-1))<.001);
  assert.equal(api.render(kind,0,'owl').length,0);
 }
});
test('panda nibbling and greeting stay local and fire once per visible state edge',()=>{
 const observe=g.ClassicFoxAudio.watch();
 const panda={species:'panda',state:'follow',pose:'idle',visible:true,speed:0};
 assert.equal(observe(panda,{local:true}),null);
 panda.pose='groom';
 assert.equal(observe(panda,{local:true}),'nibble');
 assert.equal(observe(panda,{local:true}),null);
 panda.social={pose:'greet'};
 assert.equal(observe(panda,{local:true}),'greet');
 panda.social.weight=.8;
 assert.equal(observe(panda,{local:true}),null);
 panda.social=null;panda.state='caution';panda.speed=120;
 assert.equal(observe(panda,{local:true}),'alert');
 panda.state='follow';
 assert.equal(observe(panda,{local:true}),null);
 panda.pose='idle';observe(panda,{local:false});panda.pose='groom';
 assert.equal(observe(panda,{local:false}),null);
});

test('polar has a restrained snow and cloth bank independent of whether Umka is equipped',()=>{
 const bank=g.ClassicFoxAudio,a=bank.render('summon',2,'polar'),b=bank.render('summon',2,'panda');
 assert.equal(a.length,278*24);
 assert.notDeepEqual(a,b);
 assert.ok(a.every(Number.isFinite)&&Math.max(...a)<.58&&Math.abs(a.at(-1))<.001);
 assert.equal(bank.render('nibble',2,'polar').length,0);
});
