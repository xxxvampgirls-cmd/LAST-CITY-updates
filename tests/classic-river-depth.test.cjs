const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),{pathToFileURL}=require('node:url');
const root=path.join(__dirname,'..','arena');
global.window=vm.runInNewContext(fs.readFileSync(path.join(root,'classic-river.js'),'utf8')+';({riverLayout})');
const layout=JSON.parse(fs.readFileSync(path.join(__dirname,'../docs/world-map-overhaul/final-layout-validation.json'))).map;
const w={...layout,index:0,size:3000,rocks:layout.obstacles.filter(z=>z.zone)};
const baseline=JSON.parse(fs.readFileSync(path.join(__dirname,'../docs/river-depth/baseline-samples.json')));
test('Sakura river is deeply recessed while bridge decks and dry land stay at original height',async()=>{
 const {makeValley,shorelineRiverGeometry}=await import(pathToFileURL(path.join(root,'classic-terrain.mjs')));
 for(const mobile of [true,false]){
  const v=makeValley(w,mobile,'full'),q=baseline[mobile?'mobile':'desktop'];
  const depths=q.center.map(p=>-.85-v.land(p.x,p.y));
  assert.ok(depths.every(d=>d>4.9),'all 39 center profiles must be at least 4.9 units below surface');
  assert.ok(depths.reduce((a,b)=>a+b,0)/depths.length>7,'mean bed depth >7');
  for(let p of [...q.dry,...q.decks])assert.ok(Math.abs(v.height(p.x,p.y)-p.h)<1e-4 || q.dry.includes(p)&&Math.abs(v.land(p.x,p.y)-p.h)<1e-4, 'dry land or deck shifted');
  const geo=shorelineRiverGeometry(v);assert.equal(geo.indices.length/3,7200);
  const pp=geo.positions,ix=geo.indices,seen=Array(12).fill(0);
  for(let i=0;i<ix.length;i+=3){const a=ix[i]*3,b=ix[i+1]*3,c=ix[i+2]*3;for(let j=1;j<=6;j++)for(let k=1;k<7-j;k++){
   const u=j/7,t=k/7,l=1-u-t,x=pp[a]*l+pp[b]*u+pp[c]*t,y=pp[a+1]*l+pp[b+1]*u+pp[c+1]*t,z=pp[a+2]*l+pp[b+2]*u+pp[c+2]*t;
   if(x<0||x>v.S||z<0||z>v.S||Math.abs(v.bank(x,z))>43)continue;
   seen[Math.min(11,Math.floor((x+z)*.5/250))]++;
   assert.ok(v.land(x,z)-y<=.08,'no visible triangular ground protrusion');
  }}
  assert.ok(seen.every(n=>n>1000));
 }
});
