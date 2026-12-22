const assert=require('node:assert/strict'),test=require('node:test');
let api;
const load=async()=>api??=await import('../arena/classic-world.mjs');
const stream=t=>({x:t+Math.sin(t/100)*12,y:t-Math.sin(t/100)*12});
const bridge={id:1,x:1500,y:1500,closedAt:190};
const valley={S:3000,stream,height:()=>11.55};
test('authored collapse fragments begin on the real crossing and descend to the water',async()=>{
 const {makeBridgeDebrisPieces,sampleBridgeDebris}=await load();
 const pieces=makeBridgeDebrisPieces(bridge,valley);assert.equal(pieces.length,12);
 for(const p of pieces){
 const a=sampleBridgeDebris(p,bridge.closedAt,valley),b=sampleBridgeDebris(p,bridge.closedAt+.3,valley),c=sampleBridgeDebris(p,bridge.closedAt+1.2,valley);
 assert.ok(a&&a.falling&&a.y>=11);assert.ok(b.y<a.y);assert.ok(c&&!c.falling&&c.y<2&&c.y>=-.85&&c.y-.45*p.thickness<-.65);
 }
});
test('river transport follows actual positive stream parameter and remains in the existing strip',async()=>{
 const {makeBridgeDebrisPieces,sampleBridgeDebris}=await load();
 for(const p of makeBridgeDebrisPieces(bridge,valley)){
 const a=sampleBridgeDebris(p,bridge.closedAt+2,valley),b=sampleBridgeDebris(p,bridge.closedAt+4,valley);
 assert.ok(b.t>a.t+30&&b.t<a.t+60);
 for(const q of [a,b]){const s=stream(q.t);assert.ok(Math.abs(q.x-s.x)<26&&Math.abs(q.z-s.y)<26);assert.ok(Math.abs((q.x+q.z)*.5-q.t)<1e-8);}
 assert.equal(sampleBridgeDebris(p,bridge.closedAt+14,valley),null);
 }
});
test('pieces are deterministic, bounded, and not created by an intact or cancelled crossing',async()=>{
 const {makeBridgeDebrisPieces,sampleBridgeDebris}=await load();
 assert.deepEqual(makeBridgeDebrisPieces(bridge,valley),makeBridgeDebrisPieces(bridge,valley));
 assert.deepEqual(makeBridgeDebrisPieces({id:1,x:1500,y:1500},valley),[]);
 for(const p of makeBridgeDebrisPieces(bridge,valley)){
 assert.equal(sampleBridgeDebris(p,bridge.closedAt-1,valley),null);
 }
});

test('each observed damage burst chips immediately while the bridge stays open; repeated frames and camera movement do not spawn more',async()=>{
 const {advanceBridgeDebris,sampleBridgeDebris}=await load();
 const b={id:1,x:1500,y:1500,c:Math.SQRT1_2,s:-Math.SQRT1_2,max:520,hp:520,phase:'open'};
 const state={};assert.equal(advanceBridgeDebris(state,b,181,valley).length,0);
 b.hp=484;const first=advanceBridgeDebris(state,b,181.1,valley);assert.equal(first.length,1);
 assert.ok(first[0].height>18);assert.ok(sampleBridgeDebris(first[0],181.1,valley).y>sampleBridgeDebris(first[0],181.4,valley).y);
 assert.equal(advanceBridgeDebris(state,b,181.2,valley).length,1);
 b.hp=400;const second=advanceBridgeDebris(state,b,181.8,valley);assert.equal(second.length,3);
 assert.equal(advanceBridgeDebris(state,b,181.9,valley).length,3);
});
test('full collapse appends its own twelve falling shards exactly once, repair and cleanup never create fresh shards',async()=>{
 const {advanceBridgeDebris}=await load();
 const b={id:1,x:1500,y:1500,c:Math.SQRT1_2,s:-Math.SQRT1_2,max:520,hp:520,phase:'open'};
 const q={};advanceBridgeDebris(q,b,181,valley);
 b.hp=100;advanceBridgeDebris(q,b,181.2,valley);
 b.hp=0;b.phase='closing';advanceBridgeDebris(q,b,182,valley);
 b.phase='closed';b.closedAt=184;let pieces=advanceBridgeDebris(q,b,184,valley);
 assert.equal(pieces.filter(p=>p.start===184).length,12);
 assert.ok(pieces.length>12&&pieces.length<=24);const count=pieces.length;
 assert.equal(advanceBridgeDebris(q,b,184.1,valley).length,count);
 b.phase='repairing';assert.equal(advanceBridgeDebris(q,b,185,valley).length,count);
 b.phase='immune';b.hp=b.max;assert.equal(advanceBridgeDebris(q,b,210,valley).length,0);
 b.phase='open';assert.equal(advanceBridgeDebris(q,b,211,valley).length,0);
 b.hp-=20;assert.equal(advanceBridgeDebris(q,b,212,valley).length,1);
});
test('severe chip storms are bounded and wear monotonically removes rail beams, never deck triangles',async()=>{
 const {advanceBridgeDebris,bridgeWearLevel,bridgeWearRailGroups}=await load();
 const b={id:1,x:1500,y:1500,c:Math.SQRT1_2,s:-Math.SQRT1_2,max:520,hp:520,phase:'open'};
 const q={};advanceBridgeDebris(q,b,181,valley);
 let last=0,groups=[];
 for(let i=0;i<80;i++){b.hp-=6;const pieces=advanceBridgeDebris(q,b,181+i*.02,valley);assert.ok(pieces.length<=12);
 const wear=bridgeWearLevel(b);assert.ok(wear>=last);const next=bridgeWearRailGroups(wear);assert.ok(groups.every(g=>next.includes(g)));assert.ok(next.every(g=>g>=0&&g<66));groups=next;last=wear;}
 assert.ok(groups.length>=10);assert.equal(bridgeWearLevel({...b,hp:520,phase:'immune'}),0);
});
