const assert=require('node:assert/strict'), fs=require('node:fs');
const source=fs.readFileSync(process.argv[2]||'arena/babylon-engine.mjs','utf8');
const code=source.match(/const outside=\(c,e,i\)=>([\s\S]*?);/)?.[1];assert.ok(code);
const outside=new Function('c','e','i','m','return '+code);
let seed=22, rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
let proven=0,near=0;
for(let i=0;i<50000;i++){
 const m=Array.from({length:16},()=>rnd()*.005-.0025);
 m[12]=rnd()*5-2.5;m[13]=rnd()*5-2.5;
 const c={x:3000*(rnd()-.5),y:2000*(rnd()-.5),z:3000*(rnd()-.5)};
 const e={x:rnd()*300,y:rnd()*100,z:rnd()*300};
 for(let k=0;k<2;k++){
  const corners=[];
  for(const x of [-1,1])for(const y of [-1,1])for(const z of [-1,1]){
   corners.push((c.x+x*(e.x+24))*m[k]+(c.y+y*(e.y+24))*m[k+4]+(c.z+z*(e.z+24))*m[k+8]+m[k+12]);
  }
  if(outside(c,e,k,m)){
   assert.ok(corners.every(x=>x>1)||corners.every(x=>x< -1));proven++;
  }else near++;
 }
}
assert.ok(proven>20000&&near>20000);console.log('PASS exact shadow bound against all eight world-space corners',{proven,near});
