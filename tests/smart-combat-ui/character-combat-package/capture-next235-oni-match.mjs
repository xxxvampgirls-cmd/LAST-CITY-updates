import {captureClassic} from './capture-classic.mjs';
import {createHash} from 'node:crypto';import {join} from 'node:path';
const observe=p=>p.evaluate(()=>{const scene=BABYLON.Engine.Instances.flatMap(e=>e.scenes).find(x=>!x.isDisposed&&x.getEngine().getRenderingCanvas()===$('artScene')),info=modernRenderer?.info(),scar=scene?.meshes.find(m=>m.name==='Living combat / terrain history'),blade=scene?.meshes.find(m=>m.name==='edge-sakura'),glow=window.mineralGlowInspect?.();const lit=info?.minionLighting,mode=info?.cameraMode===0?'third-person':'overhead',warm=lit?.rows?.find(r=>r.camera===mode&&r.ready),active=scene?.getActiveMeshes(),observed=[];for(let i=0;i<(active?.length??0);i++){const mesh=active.data[i];if(!/^cached-m[01]:/.test(mesh.name)||!(mesh.thinInstanceCount>0))continue;const material=mesh.material,effect=mesh.subMeshes?.[0]?.effect??mesh.subMeshes?.[0]?._drawWrapper?.effect;observed.push({name:mesh.name,actual:material?.name==='painted-battle-minion-lit'&&material.unlit===false&&material.albedoTexture?.name==='minion-lacquer-atlas'&&material.emissiveTexture?.name==='minion-eye-only-atlas'&&mesh.useVertexColors===false&&mesh.isVerticesDataPresent(BABYLON.VertexBuffer.UVKind),warm:!!warm&&effect?.defines===warm.defines});}const minionWitness={active:lit?.active===true&&lit?.count===110&&lit?.texture?.active===true,mode,observed};return {time,over,minionWitness,settled,heroes:heroes.length,teams:[0,1].map(t=>heroes.filter(h=>h.team===t).length),baseHp:bases.map(b=>b.hp),score:score.slice(),minions:minions.length,fx:window.premiumEffectFactoryInspect?.()??null,rigs:info?.riggedHeroes,phase:info?.dayNight?.phase,drawCalls:info?.drawCalls,triangles:info?.triangles,petSpecies:player.companionSpecies,petSummoned:pet.summoned,petRigs:scene?.meshes.filter(m=>/Buran_LOD|Kitsune|fox/i.test(m.name)&&m.skeleton&&m.isEnabled()).length??0,heroSkinned:scene?.meshes.filter(m=>m.skeleton&&m.isEnabled()&&m.getTotalVertices()>0).length??0,scarCount:battleScars.length,scarTriangles:scar?.isEnabled()?scar.getTotalIndices()/3:0,bladeIndices:blade?.getTotalIndices()??0,bladeActive:blade?.isEnabled()??false,glow:glow?{active:glow.active,level:glow.level,groups:glow.groups?.length}:null,bridge:(river.bridgeState?.bridges??[]).map(b=>[b.id,b.phase,b.hp]),lights:scene?.lights.map(l=>[l.name,l.intensity]),player:{gold:player.gold,level:player.lv,inventory:inventory.length,ult:player.ult},renderedFrames:modernRenderer?.renderedFrames};});
async function captureHUD(p,out,name){const raw=await p.screenshot({path:join(out,name+'.png'),animations:'disabled'});return {name:name+'.png',sha256:createHash('sha256').update(raw).digest('hex'),resolution:[raw.readUInt32BE(16),raw.readUInt32BE(20)]};}
const uiState=p=>p.evaluate(()=>({gold:player.gold,inventory:inventory.map(x=>ITEMS.indexOf(x)),hp:player.hp,max:player.max,atk:player.atk,ult:player.ult,angle:player.angle,profile:profile.coins,evolution:player.heroEvolution??null,offer:$('classicQuickOffer')?.dataset?.offer??null,upgrade:$('classicQuickEvolution')?.hidden===false,shop:$('shop').hidden,joy:{...joy},stick:stickPointer,aim:ultimateAimGesture?{directional:ultimateAimGesture.directional,cancelled:ultimateAimGesture.cancelled}:null}));
async function frozen(p,fn){const old=await p.evaluate(()=>{const f=freezeUntil;freezeUntil=Number.MAX_SAFE_INTEGER;return f});try{return await fn()}finally{await p.evaluate(f=>{freezeUntil=f},old);}}
async function checkUI(p,output,report,save,r){
 r.controls={gates:{},errors:[]};
 try{await frozen(p,async()=>{
  const state=await uiState(p);await p.locator('#quickShop').tap();
  const shop=await p.evaluate(()=>{const panel=$('shop'),rect=panel.getBoundingClientRect(),stage=$('stage').getBoundingClientRect();return {hidden:panel.hidden,height:rect.height,stage:stage.height,rows:[...panel.querySelectorAll('[data-buy]')].map(x=>({name:x.querySelector('.lc-shop-item-name')?.textContent,stats:x.querySelector('.lc-shop-item-stats')?.textContent,price:x.querySelector('.lc-shop-price')?.textContent,icon:!!x.querySelector('.lc-shop-item-icon')}))}});
  r.controls.shop=shop;r.controls.gates.shop=!shop.hidden&&shop.height<=shop.stage*.57&&shop.rows.length>=3&&shop.rows.every(x=>x.name&&x.stats&&x.price&&x.icon);
  r.controls.shopFrame=await captureHUD(p,output,'preview-shop');
  await p.locator('#shop [data-action="closeShop"]').tap();
  const after=await uiState(p);r.controls.gates.shopClose=after.shop&&after.gold===state.gold&&JSON.stringify(after.inventory)===JSON.stringify(state.inventory);
  const cam=await p.evaluate(()=>modernRenderer.info().cameraMode);const cb=p.locator('#thirdPersonCamera');
  if(await cb.isVisible()){
   await cb.tap();await p.waitForFunction(old=>modernRenderer.info().cameraMode!==old,cam,{timeout:10000});
   r.controls.cameraThird=await captureClassic(p,output,'preview-camera-third',{scenario:'actual camera switch'},report.integratedHead);
   await cb.tap();await p.waitForFunction(old=>modernRenderer.info().cameraMode===old,cam,{timeout:10000});r.controls.gates.camera=true;
  }else r.controls.gates.camera=false;
  if(await p.evaluate(()=>ultimateAimReady()&&ultimateAimDirectional())){
   const cdp=await p.context().newCDPSession(p),box=await p.locator('[data-skill="ult"]').boundingBox(),stick=await p.locator('#stick').boundingBox();
   const point=(x,y,id)=>({x,y,id,radiusX:3,radiusY:3,force:1});
   const a=point(stick.x+stick.width*.7,stick.y+stick.height*.5,11),b=point(box.x+box.width*.5,box.y+box.height*.5,12),before=await uiState(p);
   try{
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[a]});await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[a,b]});
    const armed=await uiState(p),cancel=await p.locator('#ultimateAimCancel').boundingBox();r.controls.aimArmed=armed;
    if(!cancel)throw Error('actual cancel button unavailable');
    const c=point(cancel.x+cancel.width/2,cancel.y+cancel.height/2,12);
    await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[a,c]});
    r.controls.aimFrame=await captureHUD(p,output,'preview-aim-cancel');
    await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[c]});const released=await uiState(p);r.controls.aimReleased=released;
    r.controls.gates.aimCancel=armed.aim?.directional===true&&armed.stick!==null&&released.ult===before.ult&&released.angle===before.angle&&released.stick===armed.stick&&released.aim===null&&Math.hypot(released.joy.x,released.joy.y)>.05;
   }finally{await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]}).catch(()=>{});await cdp.detach();}
  }else r.controls.gates.aimCancel=false;
 });}catch(e){r.controls.errors.push(String(e.stack||e));}
 save();
}
async function tryBuy(p,r,output,report){
 if(r.controls?.purchase||!await p.locator('#classicQuickOffer').isVisible())return;
 try{await frozen(p,async()=>{
   const before=await uiState(p);if(before.offer===null)return;const item=await p.evaluate(id=>{const q=ITEMS[Number(id)];return q?{id:Number(id),price:q.price,name:q.name}:null;},before.offer);if(!item||before.gold<item.price)return;
   await p.locator('#classicQuickOffer').tap();const after=await uiState(p);r.controls.purchase={before,after,item};
   r.controls.gates.purchase=after.gold===before.gold-item.price&&after.inventory.length===before.inventory.length+1&&after.inventory.at(-1)===item.id&&after.profile===before.profile;
   r.controls.buyFrame=await captureHUD(p,output,'preview-quick-buy');
 });}catch(e){r.controls.errors.push('purchase:'+String(e.message||e));}
}
async function tryUpgrade(p,r,output,report){
 if(r.controls?.upgradeResult||!await p.locator('#classicQuickEvolution').isVisible())return;
 try{await frozen(p,async()=>{
  const before=await uiState(p);await p.locator('#classicQuickEvolution').tap();
  const choice=p.locator('#quickBranches button:nth-of-type(4)');
  if(!await choice.isVisible())throw Error('actual signature choice unavailable');
  r.controls.compact=await p.evaluate(()=>{const p=$('quickBranches'),rect=p.getBoundingClientRect(),overlap=(a,b)=>Math.max(0,Math.min(a.right,b.right)-Math.max(a.left,b.left))*Math.max(0,Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top));return {compact:p.classList.contains('compact'),four:p.querySelectorAll('button').length===4,shopHidden:$('shop').hidden,overlap:['lcStatus','classicQuickOffer'].map(id=>{const el=$(id);return el&&!el.hidden?overlap(rect,el.getBoundingClientRect()):0})}});
  r.controls.compactFrame=await captureHUD(p,output,'phase3-compact-open');await choice.tap();const after=await uiState(p);r.controls.upgradeResult={before,after};
  r.controls.gates.upgrade=after.evolution==='signature'&&after.gold===before.gold&&after.profile===before.profile&&after.shop&&r.controls.compact.compact&&r.controls.compact.four&&r.controls.compact.shopHidden&&r.controls.compact.overlap.every(n=>n===0);
  r.controls.upgradeFrame=await captureHUD(p,output,'preview-skill-upgrade');
 });}catch(e){r.controls.errors.push('upgrade:'+String(e.message||e));if(await p.locator('#shop [data-action="closeShop"]').isVisible())await p.locator('#shop [data-action="closeShop"]').tap().catch(()=>{});}
}
export async function captureIntegrated(p,output,report,save){
 const r=report.integrated={scope:'One exact integrated native game, actual auto-enabled premium factory; stock fixed-tick natural match, AI controls local hero; sampled native render, NOT continuously rendered FPS test',captures:[],samples:[],errors:[],acceptedMax:{},naturalEvents:{},gates:{}};
 let previousPause;
 try{
  r.initial=await observe(p);
  if(!r.initial.fx?.ready||!r.initial.fx?.enabled||r.initial.fx.disposed)throw Error('opt-in shared premium factory did not auto-enable');
  if(r.initial.teams.join()!=='5,5')throw Error('actual 5v5 roster absent');
  await checkUI(p,output,report,save,r);
  await p.evaluate(()=>{window.__integratedProbe={hits:0,protectedHits:0,ticks:0,fxKinds:{},bridgeEvents:[],before:hit};hit=function(a,b,...args){const hp=b.hp, protectedBefore=(b.kind==='tower'||b.kind==='base')&&towerProtected(b);const result=window.__integratedProbe.before(a,b,...args);if(b.hp<hp){window.__integratedProbe.hits++;if(protectedBefore)window.__integratedProbe.protectedHits++}return result;};if(!pet.summoned)act('pet')});
  let eventCapture=new Set(),lastCapture=-90,lastPhase=null;
  for(let batch=0;batch<240&&!r.final?.over;batch++){
   const chunk=await p.evaluate(seen=>{
    const z=window.__integratedProbe,dt=tickDuration;let candidate=null;
    for(let i=0;i<900&&!over&&time<2400;i++){
     if(kickoffActive()){update(dt);continue}
     for(const h of heroes)rememberPose(h);for(const u of minions)rememberPose(u);for(const b of camps.concat(bosses))if(b.species){rememberPose(b);b.lastTravel=b.travel;}rememberPose(cam);
     if(pet.summoned)rememberPose(pet);
     if(alive(player)){bot(player,dt);if(z.ticks%15===0&&player.petCd<=time&&heroes.some(a=>a.team!==side&&alive(a)&&D(player,a)<200&&lineClear(player,a)))act('pet');if(z.ticks%15===0&&player.petBattleLevel===7&&!(pet.flameReadyAt>time))act('petUlt');}
     const previous=river.bridgeState?.bridges.map(b=>b.phase)??[];update(dt);z.ticks++;for(const b of river.bridgeState?.bridges??[])if(previous[b.id]!==b.phase)z.bridgeEvents.push({time,id:b.id,from:previous[b.id],to:b.phase,hp:b.hp});
     for(const f of fx){if(!(f.life>0))continue;
      if(f.mode==='ultimate'&&f.a&&Number.isInteger(f.style)&&f.style<10&&D(player,f.a)<380){
       const age=f.max-f.life-f.windup;
       if(age>.09&&age<.25){
        if(!seen.includes('phase3Pulse')&&!candidate)candidate='phase3Pulse';
        if(!seen.includes('phase3River')&&!candidate&&river?.stream){const p=river.stream((f.a.x+f.a.y)*.5),dx=p.x-f.a.x,dz=p.y-f.a.y,d=Math.hypot(dx,dz);if(d<f.reach&&(!f.cone||dx*Math.cos(f.angle)+dz*Math.sin(f.angle)>=.2*d)&&river.blocked(p.x,p.y)&&!river.bridges.some(b=>Math.hypot(b.x-p.x,b.y-p.y)<110))candidate='phase3River'}
       }
      }
      const kind=f.projectile?'projectile':f.slash?'slash':f.mode||null;if(kind)z.fxKinds[kind]=(z.fxKinds[kind]||0)+1;if(kind&&['projectile','slash','ultimate','guard','crush','dash','recall','respawn'].includes(kind)&&!seen.includes(kind)&&!candidate)candidate=kind}
     if(!candidate&&!seen.includes('oniCover')&&alive(player)&&hidden(player)&&window.ClassicDayNight?.sample(time,window.classicHUD?.dayNight||'dynamic')?.phase==='night')candidate='oniCover';
     if(candidate)break;
    }
    return {candidate,time,over,settled,ticks:z.ticks,protectedHits:z.protectedHits,hits:z.hits,naturalEvents:{...z.fxKinds},bridgeEvents:z.bridgeEvents.slice()};
   },[...eventCapture]);
   r.naturalEvents=chunk.naturalEvents;r.bridgeEvents=chunk.bridgeEvents;r.final=await observe(p);r.final.ticks=chunk.ticks;r.final.hits=chunk.hits;r.final.protectedHits=chunk.protectedHits;
   const stats=r.final.fx??{};for(const k of ['projectiles','respawns','impacts','dashes','recalls','guards','heavies','blooms','duelArrivals','oniWaves','heals','shields','solarGroundInstances','expectedInstances'])r.acceptedMax[k]=Math.max(r.acceptedMax[k]||0,stats[k]||0);
   r.samples.push(r.final);if(!chunk.over){await tryBuy(p,r,output,report);await tryUpgrade(p,r,output,report);}
   if(chunk.candidate)eventCapture.add(chunk.candidate);
   if(!chunk.over&&(r.captures.length<14||['phase3Pulse','phase3River','oniCover'].includes(chunk.candidate))&&(chunk.candidate||chunk.time-lastCapture>=90||(r.final.phase&&r.final.phase!==lastPhase))){
    previousPause=await p.evaluate(()=>{const old=paused;paused=true;return old});
    try{const frame=await captureClassic(p,output,'integrated-'+String(r.captures.length+1).padStart(2,'0'),{time:chunk.time,naturalEvent:chunk.candidate??'periodic'},report.integratedHead);frame.factory=await p.evaluate(()=>window.premiumEffectFactoryInspect?.()??null);
     frame.oniCover=await p.evaluate(()=>{const scene=BABYLON.Engine.Instances.flatMap(e=>e.scenes).find(x=>!x.isDisposed&&x.getEngine().getRenderingCanvas()===$('artScene')),info=modernRenderer?.info(),b=info?.oniCoverBinding,root=scene?.getTransformNodeByName('custom-hero-3'),mesh=root?.getChildMeshes()?.find(m=>m.name==='node0'&&m.getTotalVertices()>0),mat=mesh?.material,hiddenNow=hidden(player),mode=info?.cameraMode===0?'third-person':'overhead',expected=(hiddenNow?b?.coverAlpha?.rows:b?.rows)?.find(r=>r.camera===mode),effect=mesh?.subMeshes?.[0]?.effect??mesh?.subMeshes?.[0]?._drawWrapper?.effect;return {actual:!!mesh&&mesh.isEnabled()&&mat?.name==='material0',phase:info?.dayNight?.phase,hidden:hiddenNow,visibility:mesh?.visibility,alpha:mat?.alpha,needsBlend:mesh?mat?.needAlphaBlendingForMesh?.(mesh):null,ownerReady:b?.active===true&&b?.coverAlpha?.active===true,live:b?.coverAlpha?.live??false,exact:!!expected&&effect?.key===expected.key&&effect?.defines===expected.key.slice('pbr+pbr@'.length)&&effect?._isReady===true&&scene.getEngine()._compiledEffects?.[expected.key]===effect};});

     if(['phase3Pulse','phase3River'].includes(chunk.candidate))frame.phase3=await p.evaluate(()=>{const s=BABYLON.Engine.Instances.flatMap(e=>e.scenes).find(x=>!x.isDisposed&&x.getEngine().getRenderingCanvas()===$('artScene'));const light=s?.lights.find(l=>l.name==='ability-light'),m=s?.meshes.find(m=>m.material?.name==='blue-bolts'),n=m?.thinInstanceCount??0,d=m?Array.from(m._thinInstanceDataStorage.matrixData.slice(0,n*16)):[];const ripples=[];for(let i=0;i<n;i++){const q=d.slice(i*16,i*16+16),sx=Math.hypot(...q.slice(0,3)),sy=Math.hypot(...q.slice(4,7)),sz=Math.hypot(...q.slice(8,11));if(sx>0&&sx<.81&&Math.abs(sy-.4)<.001&&sz>.8&&sz<8&&q[13]>.5&&q[13]<2)ripples.push({at:q.slice(12,15),scale:[sx,sy,sz],wet:river.blocked(q[12],q[14]),bridge:river.bridges.some(b=>Math.hypot(b.x-q[12],b.y-q[14])<90)})}return {light:light?{intensity:light.intensity,color:light.diffuse.asArray(),position:light.position.asArray(),count:s.lights.filter(l=>l.name==='ability-light').length}:null,ripples};});
     r.captures.push(frame);for(const [k,v] of Object.entries(frame.factory||{}))if(k in r.acceptedMax&&typeof v==='number')r.acceptedMax[k]=Math.max(r.acceptedMax[k],v);lastCapture=chunk.time;lastPhase=r.final.phase;}
    catch(e){r.errors.push('capture:'+String(e.message||e))}
    finally{await p.evaluate(old=>{paused=old},previousPause);previousPause=undefined;}
   }
   save();if(chunk.over||chunk.time>=2400)break;
  }
  r.gates={autoEnabled:r.initial.fx?.ready===true&&r.initial.fx?.enabled===true,roster:r.initial.teams.join()==='5,5'&&r.final?.teams.join()==='5,5'&&r.final.rigs===10,naturalVictory:r.final?.over===true&&r.final.settled===true&&r.final.baseHp.filter(x=>x<=0).length===1,protectedStructures:r.final?.protectedHits===0,actualCombat:r.final?.hits>0,nativeSamples:r.captures.length>=3&&r.captures.every(f=>f.native&&f.backend==='WebGL'),factorySurvived:r.samples.every(s=>s.fx?.ready===true&&s.fx?.enabled===true&&!s.fx?.disposed),realAcceptedEffect:Object.entries(r.acceptedMax).some(([k,v])=>k!=='expectedInstances'&&v>0),noError:r.errors.length===0};
  r.phase3Gates={light:r.captures.some(f=>f.phase3?.light?.count===1&&f.phase3.light.intensity>0&&f.phase3.light.color.some((v,i)=>Math.abs(v-[.4,.7,1][i])>.01)),river:r.captures.some(f=>f.phase3?.ripples?.length>0&&f.phase3.ripples.every(q=>q.wet&&!q.bridge))};
  r.componentGates={shop:r.controls?.gates.shop===true&&r.controls.gates.shopClose===true,aim:r.controls?.gates.aimCancel===true,quickBuy:r.controls?.gates.purchase===true,upgrade:r.controls?.gates.upgrade===true,pet:r.samples.some(s=>s.petSummoned&&s.petRigs>0),scar:r.samples.some(s=>s.scarCount>0&&s.scarTriangles>0),phase:new Set(r.samples.map(s=>s.phase).filter(Boolean)).size>=2,glow:r.samples.some(s=>s.glow?.active&&s.glow.level>0),blade:r.samples.some(s=>s.bladeIndices>=60&&s.bladeActive),bridgeNatural:r.bridgeEvents?.length>0,minionTexture:r.samples.some(s=>s.minionWitness?.observed.length>0&&s.minionWitness.active&&s.minionWitness.observed.every(m=>m.actual&&m.warm))&&r.samples.every(s=>s.minionWitness?.active===true&&s.minionWitness.observed.every(m=>m.actual&&m.warm))};
 }catch(e){r.errors.push(String(e.stack||e))}
 finally{await p.evaluate(old=>{if(old!==null)paused=old;if(window.__integratedProbe){hit=window.__integratedProbe.before;delete window.__integratedProbe}},previousPause??null).catch(e=>r.errors.push(String(e.message||e)))}
 r.status=Object.values(r.gates).length===9&&Object.values(r.gates).every(Boolean)&&r.errors.length===0?'INTEGRATED_NATURAL_MATCH_PASS_ART_DEVICE_PENDING':'HOLD';save();return r;
}
