const a=require('node:assert/strict'),t=require('node:test'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const window={},file=path.join(__dirname,'../arena/classic-footsteps.js');
if(fs.existsSync(file))vm.runInNewContext(fs.readFileSync(file,'utf8'),{window});
const legacy={stone:.018617,grass:.015929,sand:.022399,snow:.023671,wood:.015265,water:.021707};
const oldPeak={stone:.1324,grass:.1295,sand:.1865,snow:.1751,wood:.1192,water:.1998};
const rms=x=>Math.sqrt(x.reduce((s,n)=>s+n*n,0)/x.length);
t('every surface variant is 5–7 dB lower at the same FX setting, with lower transients',()=>{
 const b=window.ClassicFootsteps;a.ok(b);
 for(const [surface,ref] of Object.entries(legacy))for(let i=0;i<6;i++){
  const x=b.render(surface,'Ронин',i);
  const db=20*Math.log10(rms(x)*.47/ref),peak=.47*Math.max(...x.map(Math.abs));
  a.ok(db<=-5&&db>=-7,surface+' '+db);a.ok(peak<oldPeak[surface]*.78,surface+' peak '+peak);
  a.equal(Math.abs(x[0]),0);a.ok(Math.abs(x.at(-1))<.0001);a.ok(x.every(Number.isFinite));
 }
});
t('mass changes the onset and timbre, not merely the playback speed',()=>{
 const b=window.ClassicFootsteps;a.ok(b);
 const light=b.render('stone','Ниндзя',2),heavy=b.render('stone','Лесной голем',2),armored=b.render('stone','Кицунэ',2);
 const share=(x,ms)=>rms(x.subarray(0,ms*32))/rms(x),edge=x=>rms(x.map((n,i)=>i?n-x[i-1]:0))/rms(x);
 a.ok(Math.abs(share(light,24)-share(heavy,24))>.13);
 a.ok(Math.abs(edge(light)-edge(heavy))>.10);
 a.ok(Math.abs(share(light,24)-share(armored,24))>.08||Math.abs(edge(light)-edge(armored))>.10);
 const water=b.render('water','Ниндзя',2),wood=b.render('wood','Ниндзя',2);
 a.ok(Math.abs(share(water,24)-share(wood,24))>.15);
 a.notDeepEqual(light,b.render('stone','Ниндзя',3));
 a.equal(Object.keys(b.voices).length,11);
});
