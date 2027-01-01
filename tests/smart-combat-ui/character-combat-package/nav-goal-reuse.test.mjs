import test from 'node:test';import assert from 'node:assert/strict';import vm from 'node:vm';import {readFileSync} from 'node:fs';
const html=readFileSync(new URL('../../../arena/index.html',import.meta.url),'utf8');
const legacy="function navigate(a,p,s){if(!p)return;const pad=a.kind==='hero'?heroRadius(a):a.siegeLord?22:nightWolf(a)?a.bodyRadius:10;if(!free(p.x,p.y,pad))p=nearestFree(p,pad);if(direct(a,p,a.siegeLord?22:nightWolf(a)?a.bodyRadius:undefined)){a.navPath=null;move(a,p,s);return}if(!a.navGoal||!a.navPath||D(p,a.navGoal)>65||a.navUntil<time||(a.navPath.length===0&&a.navRetry<time)){a.navGoal={...p};a.navUntil=time+((river?.bridgeState&&(a.bridgeAlternate!=null||a.bridgePetRoute!=null||a.bridgeJob))?5:1.2)+(a.i||0)*.07;a.navPath=findRoute(a,p,a.siegeLord?22:nightWolf(a)?a.bodyRadius:null);a.navRetry=time+.35}if(a.navPath?.length){let q=a.navPath[0];move(a,q,s);if(D(a,q)<5)a.navPath.shift()}else move(a,p,s)}\n";
const a=html.indexOf('function navigate('),b=html.indexOf('function move(a,p,s)',a),current=html.slice(a,b);
const n=html.indexOf('function nearestFree('),m=html.indexOf('// Collision footprint',n),nearest=html.slice(n,m);
function setup(navigate,blocked,routed){
 let count=0,probes=[];const D=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
 const c=vm.createContext({S:3000,Math,clamp:(n,a,b)=>Math.max(a,Math.min(b,n)),time:25,river:null,nightWolf:()=>false,heroRadius:()=>14,D,
 free(x,y,pad){count++;probes.push([x,y,pad]);return blocked===2?false:blocked===1?Math.hypot(x-500,y-500)>35:true},
 direct:()=>!routed,move(a,p,s){a.x+=(p.x-a.x)*.01;a.y+=(p.y-a.y)*.01},findRoute:(a,p)=>[{x:p.x-10,y:p.y-10}]});
 vm.runInContext(nearest+navigate,c);
 return {run(reuse){count=0;probes=[];const unit={kind:'minion',x:480,y:470,i:0,navTime:0},ahead={x:500,y:500};const resolved=c.navigate(unit,ahead,2,reuse);const goal=reuse?resolved:c.nearestFree(ahead);return {goal:goal?[goal.x,goal.y]:null,unit:JSON.parse(JSON.stringify(unit)),count,probes:structuredClone(probes)}},defaultReturn(){const q={kind:'hero',x:480,y:470};return c.navigate(q,{x:500,y:500},2)}};
}
test('ordinary goal reuse returns precisely the old post-move nearestFree target on direct/routed paths',()=>{
 for(const blocked of [0,1,2])for(const routed of [false,true]){
  const old=setup(legacy,blocked,routed).run(false),next=setup(current,blocked,routed).run(true);
  assert.deepEqual(next.goal,old.goal,'same resolved target');assert.deepEqual(next.unit,old.unit,'same state');assert.ok(next.count<old.count,'no repeat free/probe search');assert.deepEqual(next.probes,old.probes.slice(0,next.count),'same prefix of free probes, only duplicate tail removed');
 }
});
test('other callers retain undefined return and only safe ordinary Sakura minion path opts in',()=>{
 assert.equal(setup(current,1,true).defaultReturn(),undefined);
 assert.match(html,/idx===0&&!duelSession&&!nightNavRadius&&!u\.siegeLord&&!nightWolf\(u\)/);
 assert.match(html,/resolved\?\?nearestFree\(ahead\)/);
});

