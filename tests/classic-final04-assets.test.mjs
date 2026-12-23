import {test} from 'node:test';
import assert from 'node:assert/strict';
let A;
try{A=await import('../arena/classic-final04-assets.mjs')}catch{}
test('Sakura-only candidate defaults on and selects one LOD per resource with native precedence',()=>{
 assert.ok(A,'missing candidate loader');
 assert.equal(A.final04Enabled(0,'1'),true);
 for(const map of [1,2,3,4]){assert.equal(A.final04Enabled(map,'1'),false);assert.equal(A.final04Enabled(map,null),false);}assert.equal(A.final04Enabled(0,null),true);assert.equal(A.final04Enabled(0,'0'),false);
 assert.equal(A.final04LOD(false,'Low'),'LOD1');assert.equal(A.final04LOD(true,'Ultra'),'LOD0');assert.equal(A.final04LOD(true,'Medium'),'LOD1');assert.equal(A.final04LOD(false,'High'),'LOD0');
 const files=A.final04Files('LOD1',true);
 assert.deepEqual(files.map(x=>x.type),['juk','lord2','cherepaha']);
 assert.ok(files.every(x=>x.url.endsWith('_LOD1.glb?v=1')));
 assert.ok(A.final04Files('LOD0',false).some(x=>x.type==='lord'));
 assert.throws(()=>A.final04Files('bogus',true));
});
test('successful models stay loaded, failed types alone fall back; abort does not start fallback',async()=>{
 assert.ok(A,'missing candidate loader');
 const loaded=new Map(),seen=[],fallback=[];
 const ctl=new AbortController();
 await A.prepareFinal04({lod:'LOD0',nativeLord:true,signal:ctl.signal,loaded,
  load:async (t,u)=>{seen.push(t);if(t==='juk')throw Error('decode');loaded.set(t,u)},
  loadFallback:async(types)=>fallback.push(...types)});
 assert.deepEqual(seen,['juk','lord2','cherepaha']);assert.deepEqual(fallback,['juk']);
 assert.equal(loaded.size,2);
 await A.prepareFinal04({lod:'LOD0',nativeLord:true,signal:ctl.signal,loaded,load:async(t,u)=>loaded.set(t,u),loadFallback:async()=>assert.fail()});
 assert.equal(loaded.size,3);
 ctl.abort();
 await A.prepareFinal04({lod:'LOD0',nativeLord:false,signal:ctl.signal,loaded,load:async()=>assert.fail(),loadFallback:async()=>assert.fail()});
});
test('revive is a one-time visual transition and is interrupted by movement or attack',()=>{
 assert.ok(A,'missing candidate loader');
 const u={alive:true};assert.equal(A.reviveAction(u,'Idle',false,true,20),'Idle');
 A.beginRevive(u,20);assert.equal(A.reviveAction(u,'Idle',false,true,20.5),'Revive');
 assert.equal(A.reviveAction(u,'Walk',true,true,20.6),'Walk');assert.equal(A.reviveAction(u,'Idle',false,true,20.7),'Idle');
 A.beginRevive(u,30);assert.equal(A.reviveAction(u,'Idle',false,false,30.1),'Idle');
 A.beginRevive(u,40);assert.equal(A.reviveAction(u,'Idle',false,true,41.5),'Idle');
 A.beginRevive(u,50);assert.equal(A.reviveAction(u,'Attack',false,true,50.1),'Attack');
 assert.equal(A.reviveAction(u,'Idle',false,true,50.2),'Idle');
});
test('respawn relocation to the camp home is not locomotion that cancels Revive',()=>{
 const u={x:120,y:130,alive:false},home={x:150,y:120};
 A.beginRevive(u,60,home);
 assert.equal(Math.hypot(home.x-u.x,home.y-u.y),0);
 assert.equal(A.reviveAction(u,'Idle',false,true,60.1),'Revive');
});
test('one FX per monster, replacement/interrupt releases old meshes without destroying the new effect',()=>{
 const u={root:{}},closed=[];let latest;
 const container={instantiateModelsToScene(){const group={name:'Break',stop(){closed.push('stop')},dispose(){closed.push('group')},onAnimationGroupEndObservable:{addOnce(fn){group.end=fn}},start(loop,speed){assert.equal(loop,false);assert.equal(speed,1)}};const mesh={position:{addInPlace(offset){assert.ok(offset)}},dispose(){closed.push('mesh')}};latest={rootNodes:[mesh],animationGroups:[group],skeletons:[]};return latest}};
 assert.equal(A.playMonsterFX(u,container,{},'Break',1.5),true);
 const first=latest;assert.equal(A.playMonsterFX(u,container,{},'Break',1.5),true);
 assert.ok(closed.includes('mesh'));first.animationGroups[0].end();assert.equal(u.monsterFX,latest);
 A.stopMonsterFX(u);assert.equal(u.monsterFX,null);
 assert.equal(A.playMonsterFX(u,null,{},'Break',1.5),false);
});
