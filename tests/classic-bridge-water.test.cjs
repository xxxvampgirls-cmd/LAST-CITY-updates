const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),{pathToFileURL}=require('node:url');
const root=path.resolve(__dirname,'../arena');
const {riverLayout}=vm.runInNewContext(fs.readFileSync(path.join(root,'classic-river.js'),'utf8')+'\n;({riverLayout})');
global.window={riverLayout};
const S=3000,point=(x,y)=>({x:x*S,y:y*S}),mirror=p=>({x:S-p.x,y:S-p.y});
const top=[[.055,.945],[.1,.9],[.1,.48],[.14,.18],[.24,.1],[.9,.1],[.945,.055]].map(p=>point(...p)),
 mid=[[.055,.945],[.1,.9],[.32,.68],[.5,.5],[.68,.32],[.9,.1],[.945,.055]].map(p=>point(...p));
const w={size:S,index:0,paths:[top,mid,top.map(mirror).reverse()],cross:[],bosses:[],camps:[],bases:[],towers:[],rocks:[]};
test('all three Sakura bridges have actual submerged riverbed beneath the separate walkable deck',async()=>{
 const p=process.env.BASELINE_TERRAIN||path.join(root,'classic-terrain.mjs');
 const {makeValley}=await import(pathToFileURL(p).href);
 for(const mobile of [true,false]){
  const v=makeValley(w,mobile,'full');assert.equal(v.bridges.length,3);
  let n=0;
  for(const b of v.bridges)for(const l of [-14,-7,0,7,14])for(const r of [-12,-6,0,6,12]){
   const x=b.x+l*b.c+r*b.s,y=b.y+l*b.s-r*b.c;
   if(Math.abs(v.bank(x,y))>=27)continue;
   assert.ok(v.land(x,y)<-.85,'riverbed should be below the actual continuous river mesh');
   assert.ok(v.height(x,y)>5,'separate original walkable deck stays elevated');n++;
  }
  assert.ok(n>=60);
 }
});
