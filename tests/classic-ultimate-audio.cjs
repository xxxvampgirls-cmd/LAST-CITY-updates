const assert=require('node:assert/strict'),test=require('node:test'),fs=require('node:fs'),vm=require('node:vm');
const browser={};
const file=require('node:path').join(__dirname,'../arena/classic-ultimate-audio.js');
if(fs.existsSync(file))vm.runInNewContext(fs.readFileSync(file,'utf8'),{window:browser});
test('each of ten abilities and legacy Ronin has a distinct attack and release',()=>{
 const bank=browser.ClassicUltimateAudio;
 assert.ok(bank,'ClassicUltimateAudio must be exposed');
 assert.equal(bank.profiles.length,11);
 const signatures=new Set();
 for(let i=0;i<11;i++)for(const phase of ['cast','contact']){
  const a=bank.render(i,phase);
  assert.ok(a.length>=4000&&a.length<16000);
  assert.equal(Math.abs(a[0]),0);
  assert.ok(Math.abs(a.at(-1))<.002);
  assert.ok(a.every(Number.isFinite));
  const peak=Math.max(...a.map(Math.abs));
  assert.ok(peak>.45&&peak<.8);
  signatures.add(Array.from(a.slice(100,300)).join(','));
 }
 assert.equal(signatures.size,22);
});
test('one contact per activation with a new contact allowed for a new cast',()=>{
 const start=[],ctx={state:'running',currentTime:1,createBuffer:(ch,n,rate)=>({wave:new Float32Array(n),getChannelData(){return this.wave;}}),
  createBufferSource:()=>({connect(){},disconnect(){},start(){start.push(this.buffer.getChannelData(0).length);this.onended();}}),
  createGain:()=>({gain:{},connect(){},disconnect(){}})};
 const bank=browser.ClassicUltimateAudio.create(()=>({on:true,ctx,output:{}}));
 const a={index:0},b={index:0};
 assert.equal(bank.cast(a,{x:0,y:0}),true);
 assert.equal(bank.contact(a,{x:0,y:0}),true);
 assert.equal(bank.contact(a,{x:0,y:0}),true);
 assert.equal(start.length,2);
 ctx.currentTime+=1;
 assert.equal(bank.contact(b,{x:0,y:0}),true);
 assert.equal(start.length,3);
});
