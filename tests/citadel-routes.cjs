// Run with the JSON snapshot from a Classic ?worldAudit match.
const fs=require('node:fs'),assert=require('node:assert/strict'),vm=require('node:vm');
const read=path=>JSON.parse(fs.readFileSync(path,'utf8'));
const id=process.argv[2],w=read(id+'-layout.json'),models=read(id+'-bounds.json');
const river=vm.runInNewContext(fs.readFileSync(__dirname+'/../arena/classic-river.js','utf8')+';riverLayout(w)',{w});
function distance(p,path){
 return Math.min(...path.slice(1).map((b,i)=>{
  const a=path[i],x=b.x-a.x,y=b.y-a.y;
  const t=Math.max(0,Math.min(1,((p.x-a.x)*x+(p.y-a.y)*y)/(x*x+y*y||1)));
  return Math.hypot(a.x+t*x-p.x,a.y+t*y-p.y);
 }));
}
assert(models.length>50,'No measured GLB footprints');
for(const o of models){
 assert(w.paths.every(p=>distance(o,p)>=68+o.bound),o.asset);
 assert(w.cross.every(p=>distance(o,p)>=27+o.bound),o.asset);
}
assert.equal(w.towers.length,18);
assert.equal(river.bridges.length,3);
for(const tower of w.towers)assert(distance(tower,w.paths[tower.lane])<1);
const solids=[...w.rocks,...w.lamps,...w.towers.map(o=>({...o,r:34})),...w.bases.map(o=>({...o,r:96}))];
const step=12,N=Math.floor(w.size/step);
for(const radius of [10,16,22]){
 const seen=new Uint8Array(N*N);
 for(let i=0;i<N*N;i++){
  const x=i%N*step,y=Math.floor(i/N)*step;
  if(Math.min(x,y,w.size-x,w.size-y)<radius||river.blocked(x,y)||solids.some(o=>(x-o.x)**2+(y-o.y)**2<(o.r+radius)**2))seen[i]=1;
 }
 const index=p=>Math.round(p.x/step)+N*Math.round(p.y/step);
 const seed=index(w.paths[1][1]);
 assert.equal(seen[seed],0);
 const q=[seed];seen[seed]=2;
 for(let i=0;i<q.length;i++)for(const d of [-1,1,-N,N]){
  const k=q[i]+d;if(seen[k]===0){seen[k]=2;q.push(k)}
 }
 for(const o of [...w.camps,...w.bosses,...river.bridges,...w.paths.flatMap(p=>[p[1],p.at(-2)])])
  assert.equal(seen[index(o.home||o)],2,o.name||JSON.stringify(o));
 console.log({radius,reachable:q.length,models:models.length});
}
