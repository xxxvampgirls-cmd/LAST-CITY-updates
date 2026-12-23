const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const source=fs.readFileSync(path.join(__dirname,'../arena/classic-quiet-audio.js'),'utf8');
function harness(){
 let tick, now=0;const sources=[],gains=[],panners=[],document={hidden:false},out={name:'ambience'};
 function param(value=0){return {value,targets:[],setTargetAtTime(v,t,s){this.value=v;this.targets.push({v,t,s})},setValueAtTime(v){this.value=v},cancelScheduledValues(){},cancelAndHoldAtTime(){},linearRampToValueAtTime(v){this.value=v}}}
 function node(extra={}){return {...extra,connect(n){this.next=n;return n},disconnect(){this.disconnected=true}}}
 const ctx={state:'running',currentTime:0,sampleRate:16000,
  createBuffer(ch,n,rate){const arrays=Array.from({length:ch},()=>new Float32Array(n));return {duration:n/rate,length:n,sampleRate:rate,getChannelData:i=>arrays[i]}},
  createBufferSource(){const s=node({playbackRate:param(1),start(t=0){this.started=t},stop(t=0){this.stopped=t}});sources.push(s);return s},
  createBiquadFilter(){return node({frequency:param(),Q:param()})},
  createGain(){const n=node({gain:param()});gains.push(n);return n},
  createStereoPanner(){const n=node({pan:param()});panners.push(n);return n}};
 const state={on:true,ctx,match:true,paused:false,map:0,environment:true,river:{stream:t=>({x:t,y:300})},size:1600,bushes:[{x:600,y:650,r:48}],player:{x:600,y:800,hp:100,spec:{name:'Ниндзя'}},pan:s=>Math.max(-1,Math.min(1,(s.y-state.player.y)/150)),output:bus=>bus==='ambience'?out:null};
 const window={};vm.runInNewContext(source,{window,document,performance:{now:()=>now},setInterval(fn){tick=fn;return 1},clearInterval(){},setTimeout:()=>1,clearTimeout(){}});
 const sound=window.createClassicQuietAudio(()=>state),step=(x=state.player.x,y=state.player.y,ms=128)=>{state.player.x=x;state.player.y=y;now+=ms;ctx.currentTime=now/1000;tick()};
 const river=()=>sources.find(s=>s.loop&&s.buffer?.duration>6),rustles=()=>sources.filter(s=>!s.loop&&s.buffer?.duration>.25);
 function riverGain(){let n=river()?.next;while(n&&!n.gain)n=n.next;return n?.gain}
 function riverPan(){let n=river()?.next;while(n&&!n.pan)n=n.next;return n?.pan}
 return {state,ctx,sources,document,sound,step,river,rustles,riverGain,riverPan};
}
test('river fades from the actual stream, pans at the bank and stops when leaving match',()=>{
 const h=harness();h.step();h.step();assert.ok(!h.river()||h.riverGain().value<.001,'river is not globally audible');
 h.step(600,350);const voice=h.river();assert.ok(voice,'near river starts dedicated running-water source');const near=h.riverGain().value;assert.ok(near>.1);assert.ok(h.riverPan().value<-.1);
 h.step(600,490);const mid=h.riverGain().value;assert.ok(mid>0&&mid<near);h.step(600,900);assert.ok(h.riverGain().value<.001);assert.equal(h.river(),voice,'no loop churn as distance changes');
 assert.ok(h.riverGain().targets.every(t=>t.s>0),'changes use smoothed audio parameters');
 h.state.match=false;h.step();assert.ok(voice.stopped>0,'loop stops on exit');
});
test('only actual local hero movement in contact with bush produces occasional rustle',()=>{
 const h=harness();h.step(600,712);h.step(600,695);assert.equal(h.rustles().length,1,'entry into bush rustles');
 for(let i=0;i<5;i++)h.step(600,695,160);assert.equal(h.rustles().length,1,'standing still does not loop rustle');
 h.step(600,678,350);h.step(600,657,350);assert.ok(h.rustles().length===2,'movement while inside rustles at distance-limited cadence');
 h.state.enemies=[{x:600,y:650,hidden:true}];h.step(600,657,700);assert.equal(h.rustles().length,2,'hidden enemy never triggers this local sound');
 h.step(600,800);h.step(600,650);assert.equal(h.rustles().length,2,'teleport is not a movement contact');
 h.state.player.hp=0;h.step(600,640);assert.equal(h.rustles().length,2);
});
test('mute, pause, duel geometry and different maps reset environment audio',()=>{
 const h=harness();h.step(600,350);const voice=h.river();assert.ok(voice);h.state.paused=true;h.step();assert.ok(voice.stopped>0);h.state.paused=false;h.state.river=null;h.state.bushes=[];h.step(600,350);assert.equal(h.sources.filter(s=>s.loop&&s.buffer.duration>6).length,1);
 h.state.river={stream:t=>({x:t,y:300})};h.step();assert.equal(h.sources.filter(s=>s.loop&&s.buffer.duration>6).length,2);h.state.on=false;h.sound.stop();assert.ok(h.sources.filter(s=>s.loop&&s.buffer.duration>6).every(s=>s.stopped>0));
 h.state.on=true;h.state.map=2;h.step();assert.equal(h.sources.filter(s=>s.loop&&s.buffer.duration>6).length,2);
});
