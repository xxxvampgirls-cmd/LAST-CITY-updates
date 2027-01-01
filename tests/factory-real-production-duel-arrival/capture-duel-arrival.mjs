// Actual controlled classic duel authority. No injected FX, HP, cooldown or
// policy state. Exact legal pair and time eligibility; held simulation allows
// matched A/B/A on the same accepted event. No natural-match or FPS claim.
import fs from 'node:fs';import path from 'node:path';import {createHash} from 'node:crypto';import assert from 'node:assert/strict';
const sha=b=>createHash('sha256').update(b).digest('hex'),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const state=()=>{const session=duelSession,party=session?.heroes??[],core=duelCore(),a=window.premiumEffectFactoryInspect?.();return{time,clock:time,hero:player.i,side,ready:!assetLoading&&active3D&&inMatch,duelsAccepted,session:session?{id:session.id,until:session.until,origins:session.origins,players:party.map(h=>({id:heroStyle(h),x:h.x,y:h.y,hp:h.hp,max:h.max,ult:h.ult,cd:h.cd}))}:null,active:core?.active(),pending:core?.pending(),fx:fx.filter(f=>f.mode==='rise'&&f.reach===38&&f.max===.7).map(f=>({x:f.a.x,y:f.a.y,angle:f.angle,style:f.style,life:f.life,max:f.max,reach:f.reach,mode:f.mode})),stock:fx.map(f=>({a:f.a,b:f.b,mode:f.mode,style:f.style,life:f.life,max:f.max,reach:f.reach,radius:f.radius})),player:{x:player.x,y:player.y,hp:player.hp,max:player.max},factory:a,score:score.slice(),bases:bases.map(x=>x.hp),pendingHits:pendingHits.length,duelNotice:!$('duelNotice').hidden};};
const actualScene=()=>{const B=window.BABYLON,canvas=$('artScene'),matches=(B.Engine.Instances||B.EngineStore.Instances).flatMap(e=>e.scenes).filter(s=>!s.isDisposed&&s.activeCamera&&s.getEngine().getRenderingCanvas()===canvas);if(matches.length!==1)throw Error('actual render scene not unique');return matches[0];};
async function waitFrames(p,on){return p.evaluate(({on,sceneSource})=>{
 const scene=Function('return ('+sceneSource+')')()(),toggle=window.setPremiumEffectFactory;
 if(typeof toggle!=='function')throw Error('existing premium factory unavailable');toggle(on);
 return new Promise((resolve,reject)=>{let n=0,o;const t=setTimeout(()=>{scene.onAfterRenderObservable.remove(o);reject(Error('native frame timeout'))},30000);
 o=scene.onAfterRenderObservable.add(()=>{if(++n<2)return;scene.onAfterRenderObservable.remove(o);clearTimeout(t);resolve({frame:scene.getFrameId(),enabled:window.premiumEffectFactoryInspect?.()?.enabled})})});
 },{on,sceneSource:actualScene.toString()});}
async function capture(p,o,label,on){
 const render=await waitFrames(p,on);
 const data=await p.evaluate(({sceneSource,stateSource})=>{
 const scene=Function('return ('+sceneSource+')')()(),state=Function('return ('+stateSource+')')()(),selected=new Set(state.fx.map(z=>z.style)),pool=scene.meshes.filter(m=>m.isEnabled()&&m.thinInstanceCount>0&&(m.name==='sparks'||m.name==='shard'&&selected.has(Number(m.material?.name?.replace('fx ',''))))).map(m=>{
 const n=m.thinInstanceCount,raw=m._thinInstanceDataStorage?.matrixData?.slice(0,n*16);return{mesh:m.name,material:m.material?.name,name:m.name+'/'+m.material?.name,count:n,indices:m.getTotalIndices(),matrices:raw?Array.from(raw):null};}).sort((a,b)=>a.name.localeCompare(b.name));
 return{state,pool,sceneFrame:scene.getFrameId(),resources:{materials:scene.materials.length,textures:scene.textures.length,meshes:scene.meshes.length,lights:scene.lights.length},camera:{mode:scene.activeCamera.mode,position:scene.activeCamera.position.asArray(),target:scene.activeCamera.target?.asArray()??null},canvas:[$('artScene').width,$('artScene').height],native:active3D&&!$('artScene').hidden&&modernRenderer?.info().api==='WebGL'&&modernRenderer.info().riggedHeroes===10};
 },{sceneSource:actualScene.toString(),stateSource:state.toString()});
 const name=label+'.png',b=await p.screenshot({path:path.join(o,name)});
 return{...data,render,name,sha256:sha(b),bytes:b.length,resolution:[b.readUInt32BE(16),b.readUInt32BE(20)]};
}
const poolSignature=f=>f.pool.map(({mesh,material,count,indices})=>({mesh,material,count,indices}));
const cameraSame=(a,b)=>a?.mode===b?.mode&&Array.isArray(a?.position)&&Array.isArray(b?.position)&&a.position.length===3&&b.position.length===3&&a.position.every((x,i)=>Number.isFinite(x)&&Number.isFinite(b.position[i])&&Math.abs(x-b.position[i])<=1)&&(a.target===null&&b.target===null||Array.isArray(a.target)&&Array.isArray(b.target)&&a.target.length===3&&b.target.length===3&&a.target.every((x,i)=>Number.isFinite(x)&&Number.isFinite(b.target[i])&&Math.abs(x-b.target[i])<=1));
const poolOK=f=>f.native&&f.pool.length>=1&&f.pool.every(p=>p.count>0&&p.matrices?.length===p.count*16&&p.matrices.every(Number.isFinite));
const discrete=f=>({time:f.state.time,fx:f.state.fx,stock:f.state.stock,player:f.state.player,session:f.state.session,active:f.state.active,pending:f.state.pending,duelsAccepted:f.state.duelsAccepted,score:f.state.score,bases:f.state.bases,pendingHits:f.state.pendingHits});
export function validateMatched(frames){
 if(frames.length!==3||!frames.every(poolOK))return false;
 const [a,b,c]=frames;
 return a.state.factory?.enabled===false&&b.state.factory?.enabled===true&&c.state.factory?.enabled===false&&
 b.state.factory.duelArrivalRequested===true&&a.state.factory.duelArrivals===0&&b.state.factory.duelArrivals>0&&b.state.factory.duelArrivals<=2&&c.state.factory.duelArrivals===0&&b.state.factory.expectedInstances===0&&
 same(discrete(a),discrete(b))&&same(discrete(a),discrete(c))&&cameraSame(a.camera,b.camera)&&cameraSame(a.camera,c.camera)&&same(a.resources,b.resources)&&same(a.resources,c.resources)&&same(poolSignature(a),poolSignature(b))&&same(poolSignature(a),poolSignature(c))&&same(a.pool,c.pool)&&!same(a.pool,b.pool);
}
export async function captureDuelArrival(p,o,report,save){
 const r=report.duel={scope:'controlled lawful duel entry and timeout return; original game authority, held render snapshots, no fake visual source',status:'HOLD',captures:[],gates:{},errors:[]};
 try{
  const start=await p.evaluate(()=>{
   if(!inMatch||over||assetLoading||kickoffActive()||idx!==0||!duelEnabled()||duelSession||duelRequestHeroes||duelCore().active()||duelCore().pending()||duelsAccepted!==0||!alive(player)||pendingHits.length)throw Error('fresh eligible actual Classic game required');
   const factory=window.premiumEffectFactoryInspect?.();if(!factory?.ready||!factory.duelArrivalRequested||factory.enabled)throw Error('existing disabled prepared factory required');
   const before={time,freezeUntil,accumulator,player:{x:player.x,y:player.y,hp:player.hp},score:score.slice(),bases:bases.map(x=>x.hp)};
   // Test-only legal staging: no world/actor HP/cooldown/pending/ledger writes.
   // A legal actual enemy and open site found by stock collision/cover checks.
   freezeUntil=Number.MAX_SAFE_INTEGER;accumulator=0;
   const age=180-time;let n=0;for(const f of fx)if((f.life-=age)>0)fx[n++]=f;fx.length=n;time=180;
   const candidates=heroes.filter(h=>h.team!==side&&alive(h)&&h.hp>=h.max*.55&&duelCore().cooldown(h,time)===0);
   let chosen=null;
   outer:for(const h of candidates)for(let x=650;x<=2350;x+=100)for(let y=650;y<=2350;y+=100)for(const [dx,dy] of [[112,0],[0,112],[-112,0],[0,-112]]){
    const a={x,y},b={x:x+dx,y:y+dy},pair=[player,h],other=heroes.filter(z=>!pair.includes(z)&&alive(z));
    if(!free(a.x,a.y,heroRadius(player))||!free(b.x,b.y,heroRadius(h))||inCover(a)||inCover(b)||!lineClear(a,b)||other.some(z=>D(z,a)<130||D(z,b)<130)||bases.some(z=>D(z,a)<350||D(z,b)<350)||bosses.some(z=>alive(z)&&D(z,a)<290||alive(z)&&D(z,b)<290))continue;
    chosen={h,a,b};break outer;
   }
   if(!chosen)throw Error('no lawful actual duel sites');const {h,a,b}=chosen;
   Object.assign(player,a);Object.assign(h,b);rememberPose(player);rememberPose(h);returnCamera();rememberPose(cam);
   const visible=alive(player)&&!hidden(player)&&lineClear(h,player),distance=D(h,player),strategic=duelStrategic(h,player);
   if(!visible||distance>240||strategic||!duelChallenge(h,player))throw Error('ordinary duel authority refused');
   return{before,legal:{visible,distance,strategic,from:heroStyle(h),to:heroStyle(player),positions:[{id:heroStyle(h),x:h.x,y:h.y,hp:h.hp,max:h.max,ult:h.ult,cd:h.cd},{id:heroStyle(player),x:player.x,y:player.y,hp:player.hp,max:player.max,ult:player.ult,cd:player.cd}]},pending:duelCore().pending()};
  });r.start=start;save();
  await p.locator('#duelNotice button').first().waitFor({state:'visible',timeout:30000});
  await p.evaluate(()=>{window.__lcDuelAcceptClicks=[];const b=$('duelNotice').querySelector('button');b.addEventListener('click',e=>window.__lcDuelAcceptClicks.push({trusted:e.isTrusted,pointerType:e.pointerType}),{once:true})});
  await p.locator('#duelNotice button').first().tap({timeout:30000});
  const entered=await p.evaluate(()=>({session:duelSession?{id:duelSession.id,until:duelSession.until,origins:duelSession.origins,heroes:duelSession.heroes.map(h=>({id:heroStyle(h),x:h.x,y:h.y,hp:h.hp,max:h.max,ult:h.ult,cd:h.cd}))}:null,active:duelCore().active(),fx:fx.filter(f=>f.mode==='rise'&&f.reach===38&&f.max===.7).map(f=>({...f})),accept:window.__lcDuelAcceptClicks,duelsAccepted,pocket:duelPocket(),clock:time}));
  r.entered=entered;save();
  assert.ok(entered.session&&entered.active&&entered.duelsAccepted===1&&entered.accept?.some(e=>e.trusted&&e.pointerType==='touch'),'actual accepted duel and trusted touch required');
  assert.equal(entered.active.until-entered.active.at,35);assert.equal(entered.fx.length,2);
  assert.deepEqual(entered.session.heroes.map(h=>({id:h.id,hp:h.hp,max:h.max,ult:h.ult,cd:h.cd})),start.legal.positions.map(h=>({id:h.id,hp:h.hp,max:h.max,ult:h.ult,cd:h.cd})));
  const age=async delta=>p.evaluate(delta=>{let j=0;for(const f of fx)if((f.life-=delta)>0)fx[j++]=f;fx.length=j;time+=delta},delta);
  await age(.18);await p.locator('.duel-portal-transition').waitFor({state:'detached',timeout:30000});
  for(const [name,on] of [['duel-entry-A',false],['duel-entry-B',true],['duel-entry-A2',false]]){r.captures.push(await capture(p,o,name,on));save();}
  const returned=await p.evaluate(()=>{
   if(!duelSession||!duelCore().active())throw Error('duel vanished before timeout');
   const session=duelSession,pair=session.heroes.slice(),before=pair.map(h=>({id:heroStyle(h),hp:h.hp,max:h.max,ult:h.ult,cd:h.cd})),until=session.until,dt=until-time;let j=0;for(const f of fx)if((f.life-=dt)>0)fx[j++]=f;fx.length=j;time=until;advanceDuel();
   return{time,before,after:pair.map(h=>({id:heroStyle(h),x:h.x,y:h.y,hp:h.hp,max:h.max,ult:h.ult,cd:h.cd,free:free(h.x,h.y,heroRadius(h)),inPocket:duelPocketContains(h),cooldown:duelCore().cooldown(h,time)})),origins:session.origins,session:duelSession,active:duelCore().active(),fx:fx.filter(f=>f.mode==='rise'&&f.reach===38&&f.max===.7).map(f=>({...f})),score:score.slice(),bases:bases.map(x=>x.hp)};
  });r.returned=returned;save();
  assert.equal(returned.session,null);assert.equal(returned.active,null);assert.equal(returned.fx.length,2);assert(returned.after.every(h=>h.free&&!h.inPocket&&h.cooldown===95));assert.deepEqual(returned.after.map(({id,hp,max,ult,cd})=>({id,hp,max,ult,cd})),returned.before);
  await age(.18);await p.locator('.duel-portal-transition').waitFor({state:'detached',timeout:30000});
  for(const [name,on] of [['duel-return-A',false],['duel-return-B',true],['duel-return-A2',false]]){r.captures.push(await capture(p,o,name,on));save();}
  r.gates={lawfulRequest:start.legal.visible&&!start.legal.strategic&&start.legal.distance<=240&&start.pending.at===180,realAccepted:entered.accept.some(e=>e.trusted&&e.pointerType==='touch')&&entered.active.until-entered.active.at===35&&entered.session.origins.every((p,i)=>p.x===start.legal.positions[i].x&&p.y===start.legal.positions[i].y),entryPositions:entered.session.heroes.every((h,i)=>h.x===entered.pocket.x+(i===0?-72:72)&&h.y===entered.pocket.y),actualEntryAba:validateMatched(r.captures.slice(0,3)),actualReturnAba:validateMatched(r.captures.slice(3,6)),returnLegal:returned.session===null&&returned.active===null&&returned.after.every(h=>h.free&&!h.inPocket&&h.cooldown===95),strategy:same(start.before.score,returned.score)&&same(start.before.bases,returned.bases)};
  r.status=Object.values(r.gates).every(Boolean)?'DUEL_ACTUAL_TECH_PASS_ART_PENDING':'HOLD';
 }catch(e){r.errors.push(String(e.stack||e));}
 finally{save();}
 return r;
}
