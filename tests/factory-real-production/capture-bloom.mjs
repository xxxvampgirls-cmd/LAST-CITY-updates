// Native legal Sakura R, no source event fabrication, no clock or actor relocation.
// Caller uses an actual current match; if phase or authority cast never observed HOLD.
export function evaluateBloomTriplet(frames){
 if(frames.length!==3||!frames.every(f=>f.native&&f.bloomWitness?.sameIdentity&&f.bloomWitness?.warningIdentity))return {status:'HOLD',reason:'missing native R effect or warning proof'};
 const [a,b,a2]=frames,[A,B,A2]=frames.map(f=>f.bloomWitness);
 const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
 const gates={
  event:frames.every(f=>same(f.bloomWitness.event,A.event)&&same(f.bloomWitness.warning,A.warning)),
  authority:frames.every(f=>same(f.bloomWitness.authority,A.authority)),
  cameraPhase:frames.every(f=>f.time===a.time&&f.phase===a.phase&&same(f.camera,a.camera)&&same(f.actor,a.actor)&&same(f.light,a.light)&&same(f.resolution,a.resolution)),
  resources:same(A.resources,B.resources)&&same(A.resources,A2.resources),
  counter:frames.every(f=>Number.isFinite(f.draws)&&f.draws===a.draws&&Number.isFinite(f.indices)&&f.indices===a.indices),
  binding:A.factory?.blooms===0&&A2.factory?.blooms===0&&B.factory?.blooms===1&&A.factory?.legacy?.acceptedBloomRecords===0&&A2.factory?.legacy?.acceptedBloomRecords===0&&B.factory?.legacy?.acceptedBloomRecords===1,
  originalVisuals:['projectiles','respawns','impacts','dashes','recalls','guards','heavies','expectedInstances','visuals'].every(k=>same(A.factory?.[k],B.factory?.[k])&&same(A.factory?.[k],A2.factory?.[k])),
  restored:a.sha256===a2.sha256,changed:a.sha256!==b.sha256
 };
 return {status:Object.values(gates).every(Boolean)?'TECHNICAL_PASS_ART_PENDING':'HOLD',gates,limits:'Actual scene render, no art acceptance or physical FPS. Readability state verified separately; HUD overlay not part of artScene PNG.'};
}
export async function seekSakuraBloom(page,dir,commit,capture,{phase='day',label='sakura-R',maxChunks=200,maxSteps=30}={}){
 if(!['day','night'].includes(phase)||!Number.isInteger(maxChunks)||maxChunks<1||maxChunks>500||!Number.isInteger(maxSteps)||maxSteps<1||maxSteps>100)throw Error('search limits');
 let cast=null,steps=0;
 for(let i=0;i<maxChunks;i++){
  const row=await page.evaluate(({phase,maxSteps,hasCast})=>{
   const valid=f=>f?.mode==='ultimate'&&f.style===0&&f.cone===undefined&&f.reach===148&&f.windup===.18&&f.max===.75&&f.life>0;
   const actualPhase=()=>window.ClassicDayNight?.sample(time,window.classicHUD?.dayNight||'dynamic')?.phase;
   let count=0;
   for(let j=0;j<maxSteps&&!over;j++){
    if(alive(player)){
     bot(player,.05);
     // Real R input only for selected Sakura and legal target, never switch actor
     // identity, adjust HP/cooldown, or call a hit/FX constructor.
     if(!hasCast&&actualPhase()===phase&&player.team===0&&player.i===0&&player.ult<=time&&sakuraReadability()&&enemies(side).some(z=>alive(z)&&D(player,z)<148&&visibleTarget(z)&&duelSameSpace(player,z)&&lineClear(player,z)&&!towerProtected(z)))act('ult');
    }
    update(.05);count++;
    if(actualPhase()!==phase)continue;
    const matches=fx.filter(valid);if(matches.length!==1||D(matches[0].a,player)>225)continue;
    const f=matches[0],caster=heroes[0];
    if(!caster||caster.team!==0||caster.i!==0||caster.spec?.name!=='Сакура')continue;
    const warnings=fx.filter(x=>x.readability?.casterId===0&&x.readability.reach===148&&x.readability.x===f.a.x&&x.readability.y===f.a.y&&!x.readability.cone&&x.readability.duel===false);
    if(warnings.length!==1)continue;
    const warning=warnings[0].readability;
    if(Math.abs(warning.impact-warning.born-.18)>1e-8||Math.abs(warning.end-warning.born-.75)>1e-8)continue;
    const proof={born:warning.born,event:{x:f.a.x,y:f.a.y,style:f.style,windup:f.windup,max:f.max,reach:f.reach},warning:{x:warning.x,y:warning.y,reach:warning.reach,angle:warning.angle,cone:warning.cone,team:warning.team,casterId:warning.casterId,born:warning.born,impact:warning.impact,end:warning.end,duel:warning.duel}};
    if(!hasCast&&time<warning.impact){
     const hits=pendingHits.filter(p=>p.a===caster&&p.ultimateCast?.index===0&&Math.abs(p.at-warning.impact)<1e-8&&p.range===148).map(p=>({target:[p.b.kind,p.b.team,p.b.i??null,p.b.x,p.b.y],amount:p.amount,at:p.at,range:p.range,hp:p.b.hp}));
     if(hits.length) return {count,cast:{...proof,hits,level:caster.lv,cooldown:caster.ult,shield:caster.shield},over,time};
    }
    if(hasCast&&Math.abs(warning.born-hasCast.born)<1e-8&&time>=warning.impact&&time<=warning.impact+.22)return {count,post:true,over,time};
   }
   return {count,over,time}
  },{phase,maxSteps,hasCast:cast});
  steps+=row.count;if(row.cast){cast=row.cast;continue}
  if(row.post&&cast)return {...await captureBloomAtCurrent(page,dir,commit,capture,{cast,phase,label:label+'-'+i}),steps};
  if(row.over)return {status:'HOLD',reason:'UNOBSERVED complete source cast before natural terminal',steps,cast};
  if(cast&&row.time>cast.born+.75)cast=null;
 }
 return {status:'HOLD',reason:'UNOBSERVED within bounded natural match',steps,cast};
}
export async function captureBloomAtCurrent(page,dir,commit,capture,{cast,phase,label='sakura-R'}){
 if(!cast?.hits?.length)return {status:'HOLD',reason:'No actual scheduled hit witness'};
 const saved=await page.evaluate(cast=>{
  if(!inMatch||over||assetLoading||!alive(player)||window.__lcSakuraBloomWitness||typeof window.setPremiumSakuraBloomPreview!=='function')return null;
  const ready=window.premiumEffectFactoryInspect?.();if(!ready?.enabled||!ready.bloomRequested)return null;
  const valid=f=>f?.mode==='ultimate'&&f.style===0&&f.cone===undefined&&f.reach===148&&f.windup===.18&&f.max===.75&&f.life>0;
  const matches=fx.filter(valid);if(matches.length!==1||D(matches[0].a,player)>225)return null;
  const target=matches[0],warnings=fx.filter(f=>f.readability?.casterId===0&&f.readability.born===cast.born&&f.readability.reach===148&&f.readability.x===target.a.x&&f.readability.y===target.a.y);
  if(warnings.length!==1||time<warnings[0].readability.impact||time>warnings[0].readability.end)return null;
  const warning=warnings[0];
  const state={paused,freezeUntil,accumulator,preview:ready.bloomPreview,third:thirdPerson,thirdPose,thirdYaw,thirdYawGoal,thirdPitch,cameraFree,cam:{x:cam.x,y:cam.y},cameraZoom,cameraGoal,overview};
  paused=true;freezeUntil=Number.MAX_SAFE_INTEGER;accumulator=0;
  const event=()=>[target.mode,target.style,target.angle,target.reach,target.windup,target.max,target.life,target.a.x,target.a.y];
  const initial=event(),warningState=()=>{const q=warning.readability;return [q.x,q.y,q.reach,q.angle,q.cone,q.team,q.casterId,q.born,q.impact,q.end,q.duel,warning.life]};
  const initialWarning=warningState();
  window.__lcSakuraBloomWitness=scene=>{
   const actors=arr=>arr.map(z=>[z.kind,z.team,z.i??null,z.x,z.y,z.hp,z.shield??null,z.ult??null,z.cd??null]);
   return {sameIdentity:fx.includes(target)&&JSON.stringify(event())===JSON.stringify(initial)&&fx.filter(valid).length===1,warningIdentity:fx.includes(warning)&&JSON.stringify(warningState())===JSON.stringify(initialWarning),
    event:event(),warning:warningState(),factory:window.premiumEffectFactoryInspect?.(),authority:{time,heroes:actors(heroes),minions:actors(minions),towers:actors(towers),bases:actors(bases),neutral:actors(camps.concat(bosses)),score:[...score],pending:pendingHits.map(p=>[p.a.kind,p.a.team,p.a.i??null,p.b.kind,p.b.team,p.b.i??null,p.amount,p.at,p.range]),fx:fx.map(f=>[f.mode??null,f.style??null,f.reach??null,f.life,f.max,f.a?.x,f.a?.y,f.b?.x??null,f.b?.y??null])},
    resources:{meshes:scene.meshes.map(m=>[m.uniqueId,m.name,m.material?.name??null,m.isEnabled(),m.thinInstanceCount??0,m.getTotalIndices?.()??null]),materials:scene.materials.map(m=>[m.uniqueId,m.name]),textures:scene.textures.map(t=>[t.uniqueId,t.name]),lights:scene.lights.map(l=>[l.uniqueId,l.name]),activeIndices:scene.getActiveIndices()}};
  };return state;
 },cast);
 if(!saved)return {status:'HOLD',reason:'UNOBSERVED same live post-impact R'};
 const comparisons=[];
 try{
  for(const third of [false,true]){
   const frames=[];try{
    // Controlled camera only, actual same live event and unchanged clock.
    await page.evaluate(third=>{setThirdPerson(third);if(third){thirdYaw=thirdYawGoal=player.angle||0;thirdPitch=8;thirdPose=null}},third);
    await page.waitForFunction(({third,phase})=>modernRenderer.info().cameraMode===(third?0:1)&&modernRenderer.info().dayNight?.phase===phase,{third,phase},{timeout:15000});
    for(const [lane,on] of [['A',false],['B',true],['A2',false]]){
     await page.evaluate(on=>{if(window.setPremiumSakuraBloomPreview?.(on)!==on)throw Error('bloom toggle rejected')},on);
     await page.waitForFunction(on=>{const s=window.premiumEffectFactoryInspect?.();return s?.bloomPreview===on&&(on?s.blooms===1:s.blooms===0)},on,{timeout:10000});
     const f=await capture(page,dir,label+'-'+phase+'-'+(third?'third':'overhead')+'-'+lane,{scenario:'REAL_SAKURA_R_POST_IMPACT',phase,third,lane,cast},commit);
     if(f.phase!==phase||f.camera.mode!==(third?0:1))throw Error('wrong phase/camera');
     frames.push(f)
    }
    comparisons.push({third,frames,...evaluateBloomTriplet(frames)});
   }catch(e){comparisons.push({third,frames,status:'HOLD',reason:String(e.message||e)})}
  }
  return {status:comparisons.every(x=>x.status==='TECHNICAL_PASS_ART_PENDING')?'TECHNICAL_PASS_ART_PENDING':'HOLD',phase,cast,comparisons};
 }finally{await page.evaluate(s=>{delete window.__lcSakuraBloomWitness;window.setPremiumSakuraBloomPreview?.(s.preview);setThirdPerson(s.third);thirdPose=s.thirdPose;thirdYaw=s.thirdYaw;thirdYawGoal=s.thirdYawGoal;thirdPitch=s.thirdPitch;cameraFree=s.cameraFree;cam.x=s.cam.x;cam.y=s.cam.y;cameraZoom=s.cameraZoom;cameraGoal=s.cameraGoal;overview=s.overview;paused=s.paused;freezeUntil=s.freezeUntil;accumulator=s.accumulator},saved)}
}
