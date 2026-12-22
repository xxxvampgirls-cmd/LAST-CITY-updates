const {test}=require('node:test'),assert=require('node:assert/strict');
const L=require('../arena/classic-mechanical-lord.js');
const at=(hp=1000)=>({kind:'lord',species:'lord',x:100,y:100,home:{x:100,y:100},hp,max:1000,angle:0});
const foe=()=>({kind:'hero',x:165,y:100,hp:400,max:400});
const api=(scoped=true)=>({walkable:()=>true,body:()=>true,clear:()=>true,stage:scoped?L.stageAt:undefined,hit:()=>{},event:()=>{}});
test('match-clock stages boundary and armor',()=>{assert.deepEqual([0,299.999,300,599.999,600].map(L.stageAt),[0,0,1,1,2]);assert.deepEqual([0,1,2].map(L.armorScale),[1,.92,.84]);});
test('full-hp Lord gets stage2 sweep and stage3 pulse using native telegraphs',()=>{
 for(const [t,kind,phase] of [[100,'slam',0],[301,'sweep',1],[601,'pulse',2]]){
  const z=at(),h=foe(),a=api();L.reset(z,t);
  // A timed awakening plays its warning state before the next native attack.
  for(let i=0;i<150&&!z.lordState.pattern;i++)L.step(z,t+i/60,1/60,[h],a);
  assert.equal(z.lordState.phase,phase);assert.equal(z.lordState.pattern?.kind,kind);
 }
});
test('legacy HP phases unchanged without opt-in',()=>{const z=at(),h=foe();L.reset(z,601);L.step(z,601,1/60,[h],api(false));assert.equal(z.lordState.pattern?.kind,'slam');assert.equal(z.lordState.phase,0);});
test('timed tier transition does not cancel committed attack',()=>{
 const z=at(),h=foe(),a=api();L.reset(z,299.6);L.step(z,299.6,1/60,[h],a);const pattern=z.lordState.pattern;
 L.step(z,300.1,1/60,[h],a);assert.equal(z.lordState.pattern,pattern);assert.equal(pattern.kind,'slam');
});
