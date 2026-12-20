const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
function build(file){
 const src=fs.readFileSync(file,'utf8').replace(/^import [^\r\n]+\r?\n/,'').replace('export function','function');
 const batches=[],math=Object.create(Math),calls={sin:0,cos:0};
 for(const name of ['sin','cos'])math[name]=(...args)=>{calls[name]++;return Math[name](...args)};
 class Vec{set(...x){this.x=x}}
 class Mat{
  static Identity(){return new Mat()}
  static ComposeToRef(s,r,p,v){v.sample=[...s.x,...r.x,...p.x]}
  copyToArray(a,n){a.set(this.sample,n)}
 }
 class Material{constructor(n){this.name=n;this.isFrozen=false}forceCompilationAsync(){return Promise.resolve()}freeze(){this.isFrozen=true}dispose(){}}
 const mesh=()=>({setEnabled(e){this.enabled=e},thinInstanceSetBuffer(_kind,a){this.data=a},thinInstanceBufferUpdated(){this.uploads=(this.uploads||0)+1},dispose(){}});
 class Q{static RotationYawPitchRollToRef(y,p,r,out){out.x=[y,p,r]}}
 const B={Matrix:Mat,Quaternion:Q,Vector3:Vec,Color3:{FromHexString:x=>x,Black:()=>0},StandardMaterial:Material,MeshBuilder:{}};
 for(const k of ['CreatePolyhedron','CreateSphere','CreateBox','CreatePlane'])B.MeshBuilder[k]=()=>{const m=mesh();batches.push(m);return m};
 const env={B,Math:math,treasury:()=>()=>{},combat:()=>()=>{}};
 vm.runInNewContext(src+'\nthis.create=createAtmosphere;',env);
 return {fx:env.create(B,{},true,false),batches,calls};
}
(async()=>{
 const [base,cand]=process.argv.slice(2,4),a=build(base),b=build(cand);
 await a.fx.prepare();await b.fx.prepare();
 const world={groves:Array.from({length:48},(_,i)=>({x:i*30,y:0,z:i*24,seed:i*.31,pink:i%3===1,height:16+i}))};
 const height=(x,z)=>Math.sin(x*.01)+Math.cos(z*.03);
 for(let tick=0;tick<48;tick++){
  const combatFx=Array.from({length:tick%3===0?60:tick%3===1?3:0},(_,k)=>({a:{x:10+k*3,y:150-k*3},b:{x:48-k,y:69+k},life:(.2+k*.03+tick*.08)%1,max:1,windup:k%2?.4:0,projectile:k%5===0,radius:k%2?10+k*3:0,destruction:k%4===0,team:k%2}));
  const v={time:tick*.1,cw:1000,scale:1.7,cam:{x:100+tick*13,y:200+tick*3},combatFx};
  a.fx.update(v,world,height);b.fx.update(v,world,height);
  assert.equal(a.fx.count(),b.fx.count());
  for(const [i,m] of a.batches.entries()){let n=b.batches[i];assert.equal(n.enabled,m.enabled);assert.equal(n.thinInstanceCount,m.thinInstanceCount);assert.equal(n.uploads,m.uploads);assert.deepEqual(Buffer.from(n.data.buffer),Buffer.from(m.data.buffer));}
 }
 assert.ok(b.calls.sin<a.calls.sin,'particle loops recompute the same sine for every item');
 if(process.env.REQUIRE_FREEZE)assert.ok(b.batches.every(m=>m.material.isFrozen),'fixed effect material not frozen after preparation');
 console.log('PASS all five atmosphere batch byte streams for 48 mixed/saturated frames',a.calls,b.calls);
})().catch(e=>{console.error(e);process.exitCode=1});
