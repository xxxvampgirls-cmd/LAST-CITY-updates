import test from 'node:test';import assert from 'node:assert/strict';
import {planDetachedPanelAccent,createAcceptedShrineVisual,AUTHORITY_SHA} from '../../arena/living-shrine-pilot/shrine-authority-visual.mjs';
import {SHRINE} from '../../arena/living-shrine-pilot/shrine-combat-pilot.mjs';
import {planShrineFractureAccent} from '../../arena/classic-combat.mjs';
const M=SHRINE.matrix.slice(),p={id:'tier-0-wall-panel-test-0-0',tier:0,subkind:'wall-panel',generatedFrom:'wall-0048',column:0,row:0,center:[0,1,0],bounds:[1,1,.16],positions:Array(108).fill(0),normals:[0,0,-1]};
const edge=[.5,-.4,0,.5,-.4,.16,.5,.4,.16,.5,-.4,0,.5,.4,.16,.5,.4,0];p.positions.splice(54,18,...edge);
const transform=v=>[M[0]*v[0]+M[8]*v[2]+M[12],M[5]*v[1]+M[13],M[2]*v[0]+M[10]*v[2]+M[14]];
test('actual selected panel fracture cap anchors outward local accent, never a generic center/ring',()=>{
 const q=planDetachedPanelAccent(p,M,new Set([p.id]),{absorbed:145,broke:false,remaining:95,id:1});assert.ok(q);const expected=transform([.5,1,.08]);assert.ok(Math.hypot(q.x-expected[0],q.height-expected[1],q.z-expected[2])<1e-8);assert.ok(Math.abs(Math.hypot(q.dx,q.dz)-1)<1e-9);assert.equal(q.panel,p.id);
 assert.equal(planDetachedPanelAccent(p,M,new Set(),{absorbed:145,broke:false,remaining:95,id:1}),null);assert.equal(planDetachedPanelAccent(p,M,new Set([p.id]),{absorbed:95,broke:true,remaining:0,id:2}),null);
});
test('accepted visual authority emits first-hit accent once without changing damage or selection',()=>{
 const st={...p,status:'fixed'},source={visualOnly:true,sourceSHA:SHRINE.sourceSHA,parts:[p],matrix:M,solver:{byId:new Map([[p.id,st]]),hit(id){st.status='dynamic';return {detached:[id]}},snapshot(){return {stats:{}}},reset(){st.status='fixed'}}};
 let visible=true;const v=createAcceptedShrineVisual(source,{authoritySHA:AUTHORITY_SHA,isSiteVisible:()=>visible,accentEnabled:true});
 const s={serial:1,accepted:0,capacity:240,remaining:240,site:{x:SHRINE.x,y:SHRINE.z,r:32,zone:'ruins'}};assert.ok(v.consume(s).ok);
 const next={...s,accepted:1,remaining:95,last:{id:1,time:1,incoming:145,absorbed:145,residual:0,remaining:95,stockHit:false,broke:false}};
 const o=v.consume(next,{x:SHRINE.x-25,y:SHRINE.z});assert.equal(o.absorbed,145);assert.equal(o.residual,0);assert.deepEqual(o.detached,[p.id]);assert.equal(o.accent.panel,p.id);
 assert.equal(v.consume(next,{x:SHRINE.x-25,y:SHRINE.z}).changed,false);
 v.reset();assert.ok(v.consume(s).ok);visible=false;assert.equal(v.consume(next,{x:SHRINE.x-25,y:SHRINE.z}).ok,false);
});
test('bounded first-hit dust and chips use actual anchor/normal and no extra ring',()=>{
 const a=planDetachedPanelAccent(p,M,new Set([p.id]),{absorbed:145,broke:false,remaining:95,id:1});
 const f={mode:'shrine-fracture-accent',a:{x:a.x,y:a.z},fracture:a,life:.65,max:.46};
 const q=planShrineFractureAccent(f,()=>27,1);assert.ok(q&&q.length<=7&&q.some(r=>r.kind==='smoke')&&q.some(r=>r.kind==='debris'));
 for(const r of q){assert.ok(r.values.every(Number.isFinite));assert.ok(Math.hypot(r.values[0]-a.x,r.values[2]-a.z)<=16);assert.ok(r.values[1]>=27);}
 assert.ok(planShrineFractureAccent(f,()=>27,.3).length<=q.length);
 assert.equal(planShrineFractureAccent({...f,a:null},()=>27,1),null);assert.equal(planShrineFractureAccent({...f,life:0},()=>27,1),null);assert.equal(planShrineFractureAccent({...f,fracture:{...a,dx:99}},()=>27,1),null);
});
