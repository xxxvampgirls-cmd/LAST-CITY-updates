import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {proposeShieldMetadata} from './shield-metadata.mjs';
import {planPremiumFrame} from './premium-effect-factory.mjs';
const source=proposeShieldMetadata(fs.readFileSync('../../preview/index.html'));
const meta={kind:'shield-status-start-or-extend',source:'heroUltimate',ownerId:7,team:1,born:100,previousEnd:99,end:103};
const f={a:{x:10,y:15},mode:'ultimate',style:7,angle:.8,cone:true,reach:70,windup:.18,life:.65,max:.75,visualMeta:{selfShield:meta}};
function gather({owner={},flag=true,map=0,screen=true,hiddenOwner=false,duel=true,visible=true,now=100.1,side=0,absent=false}={}){
 const h={i:2,team:1,x:25,y:33,shield:103,hp:100,...owner},fx=[f],heroes=absent?[]:[h],player={team:side},idx=map,time=now,artParams=new URLSearchParams(flag?'premiumEffectFactory=1':''),nearScreen=q=>q===f.a||screen,hidden=()=>hiddenOwner,duelSameSpace=()=>duel,visibleTarget=()=>visible,alive=q=>q.hp>0;
 const ctx={fx,heroes,player,idx,time,artParams,nearScreen,hidden,duelSameSpace,visibleTarget,alive,side};
 const a=source.indexOf(' const combatFx=[],effects=[],towerDust=[];'),b=source.indexOf(' modernRenderer.render(modernWorld',a);
 return new Function('ctx','const {'+Object.keys(ctx).join(',')+'}=ctx;'+source.slice(a,b)+'return combatFx;')(ctx);
}
const plan=(q,extra={})=>planPremiumFrame({player:{team:0},combatFx:q,...extra},{index:0},(x,z)=>x-z);
test('visible live same-space current timer verified in actual render gather; no new record or mutation',()=>{
 const before=JSON.stringify(f),q=gather(),p=plan(q);assert.equal(q.length,1);assert.equal(q[0].life,.65/.75);assert.equal(p.shields.size,1);assert.equal(p.expected,2);assert.deepEqual(p.effects[0].position,[25,-8,33]);assert.equal(p.effects[0].team,1);assert.equal(JSON.stringify(f),before);
 const {selfShieldView,...old}=q[0];assert.deepEqual(old,{...f,life:f.life/f.max});
 for(const opt of [{owner:{hp:0}},{owner:{shield:100}},{owner:{shield:104}},{owner:{shield:NaN}},{owner:{team:0}},{flag:false},{map:1},{screen:false},{hiddenOwner:true},{duel:false},{visible:false},{absent:true},{now:103}]){
  const r=gather(opt);assert.equal(r[0].selfShieldView,undefined,JSON.stringify(opt));assert.equal(plan(r).shields.size,0);
 }
});
test('onset only: active extension, stale age, metadata mismatch, untagged guard fail closed; no stock suppression',()=>{
 const q=gather()[0];for(const patch of [{mode:'guard'},{style:2},{life:0},{visualMeta:undefined},{selfShieldView:undefined},{selfShieldView:{...q.selfShieldView,now:100.31}},{selfShieldView:{...q.selfShieldView,now:99.9}},{selfShieldView:{...q.selfShieldView,end:104}},{visualMeta:{selfShield:{...meta,previousEnd:101}}}]){
  assert.equal(plan([{...q,...patch}]).shields.size,0);
 }
 assert.equal(plan([q,q]).shields.size,1);assert.equal(plan([q],{quietLight:true}).shields.size,0);
 const atmosphere=fs.readFileSync('./atmosphere-premium-factory.candidate.mjs','utf8');
 assert.ok(!atmosphere.includes('!premiumFrame.shields.has'));assert.ok(!atmosphere.includes('premiumFrame.shields.size||'));
});
