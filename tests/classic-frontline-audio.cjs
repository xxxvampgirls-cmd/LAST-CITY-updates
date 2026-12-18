const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const arena=path.resolve(__dirname,'../arena');
function api(){
 const p=path.join(arena,'classic-frontline-audio.js');
 assert.ok(fs.existsSync(p),'frontline bank absent');
 const window={};vm.runInNewContext(fs.readFileSync(p,'utf8'),{window,document:{hidden:false}});
 return window.ClassicFrontlineAudio;
}
test('four non-identical synthesized sounds are replayable, bounded, and end silently',()=>{
 const x=api(),peaks=[];
 for(const kind of ['towerShot','towerDown','robotShot','robotDown']){
  const a=x.render(kind,0),b=x.render(kind,1);let peak=0;
  for(const v of a){assert.ok(Number.isFinite(v));peak=Math.max(peak,Math.abs(v));}
  assert.ok(peak>.34&&peak<=.76);
  assert.ok(Math.abs(a.at(-1))<.001);
  assert.notDeepEqual(Array.from(a.slice(0,300)),Array.from(b.slice(0,300)));
  peaks.push(a.length);
 }
 assert.equal(new Set(peaks).size,4);
});
test('attenuation and stereo direction are driven by listener position',()=>{
 const x=api();const a=x.spatial('towerShot',{x:30,y:0},{x:0,y:0},.4),b=x.spatial('towerShot',{x:350,y:0},{x:0,y:0},.8);
 assert.ok(a.gain>b.gain*3&&b.gain>0);assert.ok(b.pan>a.pan);
 assert.equal(x.spatial('robotShot',{x:500,y:0},{x:0,y:0},0).gain,0);
});
test('crowded lanes are capped without drowning a close tower collapse',()=>{
 const x=api(), l=x.makeLimiter();let notes=0;
 for(let i=0;i<20;i++)if(l('robotShot',{},1+i*.012,false))notes++;
 assert.ok(notes<=3&&notes>=1);
 const tower={};
 assert.equal(l('towerDown',tower,1.12,true),true);
 assert.equal(l('towerDown',tower,1.2,true),false);
 assert.equal(l('towerDown',tower,2.6,true),true);
});
