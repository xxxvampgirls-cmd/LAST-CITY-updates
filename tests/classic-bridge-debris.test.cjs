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
 assert.ok(a&&a.falling&&a.y>=11);assert.ok(b.y<a.y);assert.ok(c&&!c.falling&&c.y<3&&c.y>=.5);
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
