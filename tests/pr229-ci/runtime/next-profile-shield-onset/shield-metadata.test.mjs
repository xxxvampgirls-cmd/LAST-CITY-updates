import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {proposeShieldMetadata} from './shield-metadata.mjs';
const base=fs.readFileSync('../../preview/index.html','utf8'),candidate=proposeShieldMetadata(base);
function body(s){const i=s.indexOf('function heroUltimate(h,es){'),j=s.indexOf('\nconst waveCells=new Map();',i);assert.ok(i>=0&&j>i);return s.slice(i,j)}
function run(src,{flag=true,map=0,previous,shield=3,teamShield=2.5,useTeam=true,blocked=false,target=true}={}){
 const h={team:1,i:2,x:25,y:33,angle:0,ult:0,petStunUntil:blocked?101:0,cd:0,spec:{name:'test',color:'#abc'},heroEvolution:'normal',hp:100};if(previous!==undefined)h.shield=previous;
 const ally={team:1,i:0,x:27,y:35,hp:100,shield:101},enemy={team:0,i:0,x:37,y:33,hp:50},heroes=[h,ally,enemy],fx=[],pendingHits=[],calls=[];
 const time=100,ULTIMATES=Array.from({length:10},()=>({shield:shield?1:0,team:useTeam,cone:true})),player=h;
 const ctx={time,ULTIMATES,player,heroes,fx,pendingHits,idx:map,artParams:new URLSearchParams(flag?'premiumEffectFactory=1':''),window:{axeNinja:true,classicLead:'Mayk'},alive:q=>q.hp>0,heroEvolutionPreview:()=>({shield,teamShield,reach:70,cooldown:12,damage:33}),tacticsEnabled:()=>true,heroStyle:q=>q.team*5+q.i,ultimateAudio:{cast(...a){calls.push('audio');return true}},quietAudio:null,playTone:()=>calls.push('tone'),motion:(q,n,d)=>{calls.push(n);q.motion=n;q.motionDuration=d},duelSameSpace:()=>true,D:(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),sakuraReadability:()=>true,duelIn:()=>false,lineClear:()=>true,towerProtected:()=>false};
 const fn=new Function('ctx','const {'+Object.keys(ctx).join(',')+'}=ctx;'+body(src)+'\nreturn heroUltimate;')(ctx),result=fn(h,target?[enemy]:[]);
 const metadata=fx[0]?.visualMeta??null;const cleanFx=fx.map(({visualMeta,...f})=>f);
 return {metadata,game:{h,ally,enemy,cleanFx,pendingHits,calls,result},fxCount:fx.length};
}
test('actual original vs proposed heroUltimate: same authority, only exact self-shield extension metadata',()=>{
 const options={flag:true,previous:101,shield:3},a=run(base,options),b=run(candidate,options);
 assert.deepEqual(b.game,a.game);assert.equal(b.fxCount,a.fxCount);assert.equal(b.game.h.shield,103);assert.equal(b.game.ally.shield,102.5);
 assert.deepEqual(b.metadata,{selfShield:{kind:'shield-status-start-or-extend',source:'heroUltimate',ownerId:7,team:1,born:100,previousEnd:101,end:103}});
 assert.equal(b.game.cleanFx[0].life,b.game.cleanFx[0].max);assert.ok(b.game.cleanFx[0].max<3); // no lifetime extension
 assert.equal(b.game.pendingHits.length,1);assert.equal(b.game.pendingHits[0].at,100.18);assert.equal(b.game.pendingHits[0].amount,33);
});
test('new self-shield, unchanged longer shield, no self-shield, map/off, blocked and nonfinite fail closed',()=>{
 for(const [opt,yes] of [[{previous:undefined},true],[{previous:100},true],[{previous:110},false],[{previous:103},false],[{shield:0},false],[{map:3},false],[{flag:false},false],[{blocked:true},false],[{previous:NaN},false],[{shield:Infinity},false]]){
  const a=run(base,opt),b=run(candidate,opt);assert.deepEqual(b.game,a.game);assert.equal(b.fxCount,a.fxCount);
  if(yes)assert.ok(b.metadata);else assert.equal(b.metadata,null,JSON.stringify(opt));
 }
});
test('only two producer-line and one render-copy changes, no new event and exact source guard',()=>{
 assert.equal(base.split('\n').length,candidate.split('\n').length);
 const a=base.split('\n'),b=candidate.split('\n');assert.equal(a.filter((line,i)=>line!==b[i]).length,3);
 assert.throws(()=>proposeShieldMetadata(base+'\n'),/exact published/);
});
