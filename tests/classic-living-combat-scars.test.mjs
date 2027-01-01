import test from 'node:test';import assert from 'node:assert/strict';import {buildBattleScars} from '../arena/living-combat-scars.mjs';
const w={index:0,size:3000,river:{blocked:()=>false}},q={x:100,y:100,r:18,seed:1,kind:'scorch'};
test('confirmed scar follows terrain and adds only a bounded 12-triangle fan per event',()=>{const d=buildBattleScars(Array.from({length:50},()=>q),w,(x,z)=>x*.01+z*.01);assert.equal(d.count,36);assert.equal(d.indices.length/3,432);assert.ok(d.positions.every(Number.isFinite));assert.ok(d.indices.every(i=>i<d.positions.length/3));assert.ok(d.colors.every(c=>c>=0&&c<=1));assert.equal(d.colors[7],0)});
test('rejects water, steep edges, invalid records and other maps',()=>{assert.equal(buildBattleScars([q],{...w,index:1},()=>0).count,0);assert.equal(buildBattleScars([q],{...w,river:{blocked:()=>true}},()=>0).count,0);assert.equal(buildBattleScars([q],w,x=>x).count,0);assert.equal(buildBattleScars([{...q,x:NaN},{...q,r:100},{...q,kind:'bad'}],w,()=>0).count,0)});
test('temporary impact and scorch records fade by match time, while rubble stays',()=>{
 const impact={...q,kind:'impact',fadeAt:45,endAt:75};
 const scorch={...q,x:150,kind:'scorch',fadeAt:120,endAt:180};
 const rubble={...q,x:200,kind:'rubble'};
 const at=t=>buildBattleScars([impact,scorch,rubble],w,()=>0,t);
 const fresh=at(0),half=at(60),late=at(150),done=at(180);
 assert.equal(fresh.count,3);
 assert.equal(half.positions.length,fresh.positions.length);
 assert.ok(Math.abs(half.colors[3]-.19)<1e-9,'impact center must fade gradually');
 assert.equal(half.colors[13*4+3],.62);
 assert.equal(late.count,2,'expired impact no longer occupies a mesh fan');
 assert.ok(Math.abs(late.colors[3]-.31)<1e-9,'scorch has its own longer lifetime');
 assert.equal(late.colors[13*4+3],.51);
 assert.equal(done.count,1);
 assert.equal(done.colors[3],.51,'structural history persists');
 assert.equal(done.indices.length/3,12);
});
test('live event bookkeeping refreshes a fading mark and removes expired temporary records without touching rubble',async()=>{
 const {readFileSync}=await import('node:fs'),{runInNewContext}=await import('node:vm');
 const html=readFileSync(new URL('../arena/index.html',import.meta.url),'utf8');
 const source=html.slice(html.indexOf('let battleScars='),html.indexOf('let ultimateAimGesture='));
 const sandbox={};runInNewContext('let time=0,idx=0,livingCombatScars=true,phase3=false;'+source+';globalThis.probe={at:t=>{time=t;pruneBattleScars(time)},hit:(x,y,kind)=>rememberBattleScar(x,y,18,kind),get:()=>({records:battleScars.map(q=>({...q})),revision:battleScarRevision,next:nextBattleScarExpiry})};',sandbox);
 const p=sandbox.probe;
 p.hit(100,100,'impact');p.hit(150,150,'scorch');p.hit(200,200,'rubble');
 assert.equal(p.get().records.length,3);const rev=p.get().revision;
 p.at(20);p.hit(100,100,'impact');assert.equal(p.get().revision,rev);
 p.at(60);p.hit(101,100,'impact');assert.equal(p.get().records.length,3);assert.equal(p.get().records[0].endAt,135);assert.equal(p.get().records[0].x,100);
 p.at(135);assert.equal(p.get().records.length,2);assert.equal(p.get().next,180);
 p.at(180);assert.equal(p.get().records.length,1);assert.equal(p.get().records[0].kind,'rubble');
 p.at(1000);assert.equal(p.get().records.length,1);
});

test('phase3 refreshes repeated impacts after ten seconds and prioritizes rubble within the same cap',async()=>{
 const {readFileSync}=await import('node:fs'),{runInNewContext}=await import('node:vm');
 const html=readFileSync(new URL('../arena/index.html',import.meta.url),'utf8');
 const source=html.slice(html.indexOf('let battleScars='),html.indexOf('let ultimateAimGesture='));
 const box={};runInNewContext('let time=0,idx=0,livingCombatScars=true,phase3=true;'+source+';globalThis.p={at:t=>{time=t;pruneBattleScars(time)},hit:(x,y,kind)=>rememberBattleScar(x,y,18,kind),get:()=>battleScars.map(q=>({...q}))};',box);
 const p=box.p;p.hit(100,100,'rubble');p.hit(150,150,'impact');p.at(11);p.hit(151,150,'impact');
 assert.equal(p.get().find(q=>q.kind==='impact').endAt,86);
 for(let i=0;i<36;i++)p.hit(300+i*40,300,'impact');
 assert.equal(p.get().length,36);assert.equal(p.get()[0].kind,'rubble');
 p.at(1000);assert.equal(p.get().length,1);assert.equal(p.get()[0].kind,'rubble');
});
