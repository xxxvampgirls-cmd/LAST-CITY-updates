'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
function api(){
 const source=path.join(__dirname,'../arena/classic-economy-audio.js');
 assert.ok(fs.existsSync(source),'economy sound bank is not installed');
 const window={};vm.runInNewContext(fs.readFileSync(source,'utf8'),{window,document:{hidden:false}});return window.ClassicEconomyAudio;
}
test('distinct soft cues and six reproducible metal coin variations, all without clipping',()=>{
 const x=api(),duration={coin:173,buy:231,crack:357,hatch:518,reward:683,level:421};
 for(const [name,ms] of Object.entries(duration)){
  const wave=x.render(name,0);
  assert.equal(wave.length,ms*24);assert.equal(wave[0],0);assert.ok(Math.abs(wave.at(-1))<.001);
  let peak=0;for(const value of wave){assert.ok(Number.isFinite(value));peak=Math.max(peak,Math.abs(value));}
  assert.ok(peak>=.32&&peak<.65);
 }
 const coins=Array.from({length:6},(_,i)=>x.render('coin',i).slice(0,800).join(','));
 assert.equal(new Set(coins).size,6);assert.equal(x.render('unknown').length,0);
});
test('coin spam cannot mask the interface or the companion reveal',()=>{
 const x=api(),permit=x.limiter(),ids=[];
 for(let j=0;j<10;j++)if(permit('coin',3+j*.016))ids.push(j);
 assert.ok(ids.length<=2&&ids.length>=1);
 assert.equal(permit('buy',3.03),true);
 assert.equal(permit('hatch',3.032),true);
 assert.equal(permit('hatch',3.11),false);
 assert.equal(permit('n/a',10),false);
});
test('mute and zero sliders do not schedule audio; coin goes to FX and purchases to UI',()=>{
 const x=api();const destinations=[],plays=[];const ctx={state:'running',currentTime:3,
  createBuffer(n,size,rate){return{getChannelData:()=>new Float32Array(size),duration:size/rate}},
  createBufferSource(){return{connect(){},disconnect(){},start(){plays.push(this);}}},
  createGain(){return{gain:{value:0},connect(bus){destinations.push(bus)},disconnect(){}}}
 };
 const level={fx:.2,ui:.2},view={on:false,ctx,level,output:x=>x};
 const a=x.create(()=>view);
 assert.equal(a.play('coin'),false);view.on=true;
 assert.equal(a.play('coin'),true);assert.equal(a.play('coin'),true);
 assert.equal(a.play('buy'),true);assert.deepEqual(destinations,['fx','ui']);
 level.ui=0;assert.equal(a.play('reward'),false);assert.equal(plays.length,2);
});
