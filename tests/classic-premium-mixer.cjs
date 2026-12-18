const {test}=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const vm=require('node:vm');
const root=require('node:path').join(__dirname,'../arena');
const source=(p)=>readFileSync(root+'/'+p,'utf8');
function load(){
  const window={};
  vm.runInNewContext(source('classic-premium-mixer.js'),{window});
  return window.createClassicMixer;
}
function fixture(){
  const nodes=[];
  const param=()=>({value:1,setTargetAtTime(v){this.value=v;}});
  const node=(type)=>{const n={type,sinks:[],gain:param(),threshold:param(),knee:param(),ratio:param(),attack:param(),release:param(),connect(to){this.sinks.push(to);return to;}};nodes.push(n);return n;};
  return {nodes,destination:node('speaker'),currentTime:5,createGain:()=>node('gain'),createDynamicsCompressor:()=>node('compressor'),createWaveShaper:()=>node('limiter')};
}
test('all four Classic buses share exactly one compressor and peak ceiling',()=>{
  const c=fixture(), mix=load()(c,{fx:.2,music:.12,ambience:.32,ui:.25});
  const buses=['fx','music','ambience','ui'].map(k=>mix.input(k));
  assert.equal(new Set(buses).size,4);
  const [compressor]=buses[0].sinks;
  for(const bus of buses)assert.deepEqual(bus.sinks,[compressor]);
  assert.equal(compressor.type,'compressor');
  assert.equal(compressor.sinks[0].type,'limiter');
  const curve=compressor.sinks[0].curve;
  assert.ok(Math.max(...curve)<.95 && Math.min(...curve)>-.95);
  assert.deepEqual(compressor.sinks[0].sinks,[c.destination]);
});
test('settings are independent and master mute preserves levels',()=>{
  const c=fixture(), mix=load()(c,{fx:.2,music:.12,ambience:.32,ui:.25});
  mix.setLevel('fx',0);
  assert.equal(mix.input('fx').gain.value,0);
  assert.equal(mix.input('music').gain.value,.12);
  mix.setLevel('fx',.4); mix.setMuted(true);
  assert.equal(mix.input('fx').gain.value,0);
  assert.equal(mix.input('ambience').gain.value,0);
  mix.setMuted(false);
  assert.equal(mix.input('fx').gain.value,.4);
  assert.equal(mix.input('ambience').gain.value,.32);
});
test('Classic runtime uses the mixer without dialogue or alternate direct sound paths',()=>{
  const page=source('index.html'), mixTag=page.indexOf('src="classic-premium-mixer.js');
  assert.ok(mixTag>=0&&mixTag<page.indexOf('src="classic-quiet-audio.js'));
  assert.equal((page.match(/const classicVolume\s*=/g)||[]).length,1);
  for(const file of ['index.html','classic-combat.js','classic-quiet-audio.js','audio-studio.html']){
    assert.doesNotMatch(source(file),/SpeechSynthesisUtterance|speechSynthesis|(?:audioCtx|ctx|c)\.destination/);
  }
});
