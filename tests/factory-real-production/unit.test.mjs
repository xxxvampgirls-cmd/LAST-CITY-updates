import assert from 'node:assert/strict';import test from 'node:test';import {compareHouse3Passes,HOUSE3_ANCHORS} from './capture-house3.mjs';
const make=pass=>{
 const source={ok:true,anchors:HOUSE3_ANCHORS,footprints:[1,2],nav:Array.from({length:841},()=>[true,false]),heroRadius:15},frame={native:true,commit:'x',time:150,phase:'day',quality:'Ultra',dpr:1.44,backend:'WebGL',zoom:.78,actor:{x:85,y:2670,team:0},camera:{view:[1],projection:[2]},light:{x:1},viewport:[832,384],resolution:[936,432],animationsEnabled:false,poseMeshCount:1,poseSha256:'fixed',animatables:[[1,false]],draws:70,indices:pass==='A'?1000:1480,sha256:pass+'-day',name:pass+'-day',nativeInn:{rows:['classic / inn','classic shadow clip / classic / inn'].map((name,i)=>({name,triangles:pass==='A'?3586:3746,vertices:pass==='A'?7391:7907,thin:i?2:3,active:true,material:'cedar and lacquer',matrices:[1,2],matrixCapacity:6,geometryKinds:['position','normal','color']}))}};
 const night={...frame,time:390,phase:'night',sha256:pass+'-night',name:pass+'-night'};return {pass,source,frames:[frame,structuredClone(frame),night,structuredClone(night)],noop:true,restored:true};
};
test('exact same-context two native pass gate allows art review only',()=>assert.equal(compareHouse3Passes(make('A'),make('B')).status,'NATIVE_MATCHED_PENDING_ART'));
for(const [name,change] of [
 ['different animation pose',b=>b.frames[0].poseSha256='drift'],
 ['matrix drift',b=>b.frames[0].nativeInn.rows[0].matrices=[8]],
 ['anchor drift',b=>b.source.anchors=[[1,2]]],
 ['navigation drift',b=>b.source.nav[0]=[false,false]],
 ['draw budget drift',b=>b.frames[0].draws++],
 ['missing native candidate',b=>b.frames[0].nativeInn.rows[0].triangles=3586],
 ['no-op drift',b=>b.noop=false]
])test('HOLD '+name,()=>{const a=make('A'),b=make('B');change(b);assert.equal(compareHouse3Passes(a,b).status,'HOLD')});
