const {test}=require('node:test'),a=require('node:assert/strict');
const replay=require('../arena/classic-smart-replay.js');
const map={size:1000,paths:[[[0,0],[1000,1000]]],river:[[0,500],[1000,500]],bush:[[300,400,30]]};
const frame=t=>({units:[['h1',0,'hero',t*10,100,80],['h2',1,'hero',500-t*10,100,50]],structures:[['t1',0,'tower',50,50,100]]});
test('Prioritized clips contain real pre/post-event frames, bounded and merged',()=>{
 const j=replay.create(map);
 for(let i=0;i<=150;i++){let t=i/5;j.capture(t,()=>frame(t));if(i===30)j.mark(t,'kill',120,100,0);if(i===31)j.mark(t,'kill',120,100,0);if(i===70)j.mark(t,'lord',500,500,0);if(i===110)j.mark(t,'bridge',500,500,1);if(i===149)j.mark(t,'base',900,900,0)}
 const r=j.finish(30);a.equal(r.clips.length,3);a.equal(r.clips[0].event.kind,'base');a.ok(r.clips.some(c=>c.event.kind==='lord'));a.ok(r.clips.every(c=>c.frames.length<=41));a.ok(r.clips.find(c=>c.event.kind==='lord').frames.some(f=>f.t<14));a.ok(r.clips.find(c=>c.event.kind==='lord').frames.some(f=>f.t>14));a.ok(JSON.stringify(r).length<replay.MAX_BYTES);
});
test('Playback interpolates only entities present in both frames, never invents hidden movement',()=>{
 const f1={t:1,units:[['h1',0,'hero',0,10,100],['h2',1,'hero',30,10,90]],structures:[]},f2={t:2,units:[['h1',0,'hero',10,20,90],['h3',1,'hero',80,20,100]],structures:[]};
 const q=replay.at({frames:[f1,f2]},1.5);a.equal(q.units.find(u=>u[0]==='h1')[3],5);a.equal(q.units.find(u=>u[0]==='h1')[4],15);a.ok(!q.units.some(u=>u[0]==='h3'));a.ok(q.units.some(u=>u[0]==='h2'));a.deepEqual(replay.at({frames:[f1,f2]},2).units,f2.units)
});
test('Samples are fixed cadence, immutable, and storage survives a valid reload',()=>{
 const j=replay.create(map),raw=frame(0);a.equal(j.capture(0,()=>raw),true);a.equal(j.capture(.01,()=>{throw Error('unnecessary sample')}),false);raw.units[0][3]=999;
 j.mark(0,'kill',1,1,0);for(let i=1;i<20;i++)j.capture(i/5,()=>frame(i/5));const r=j.finish(4);a.equal(r.clips[0].frames[0].units[0][3],0);
 let saved;const storage={setItem:(k,v)=>saved=v,getItem:()=>saved};a.ok(replay.save(storage,r));a.deepEqual(replay.load(storage),r);saved=JSON.stringify({...r,clips:[{...r.clips[0],frames:[{t:1,units:[['bad']],structures:[]},{t:2,units:[],structures:[]}]}]});a.equal(replay.load(storage),null);saved='{"v":666}';a.equal(replay.load(storage),null);a.equal(replay.load({getItem(){throw Error('blocked')}}),null);
});
