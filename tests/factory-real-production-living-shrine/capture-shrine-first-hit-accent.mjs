// Controlled actual game fixture, not a natural-match or FPS claim.
// Uses actual stock heroUltimate and resolveHits. Only camera, legal actor positions,
// simulation clock and existing cosmetics aging are test-controlled; no HP, cooldown,
// resistance, targets list, pending event or authority ledger injection.
import assert from 'node:assert/strict';
import {captureClassic} from './capture-shrine-accent-classic.mjs';
const SITE={x:724.1256185494964,y:551.4446459656789},ORIGIN={x:700,y:600},TARGET={x:800,y:500},MIRROR={x:2200,y:2500},M=[-8.346546743901408,0,2.8144140197440595,0,0,8.808278425587098,0,0,-2.8144140197440595,0,-8.346546743901408,0,724.7156192933631,28.4364851522496,553.1943774384025,1];
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const MIRROR_MATRIX=[8.346546743901408,0,-2.8144140197440586,0,0,8.808278425587098,0,0,2.8144140197440586,0,8.346546743901408,0,2275.284380706637,28.436485152249528,2446.805622561598,1];
const mirrorRoles=['slab','stair-1','stair-2','stair-3','post-left','post-right'];
const validMirror=w=>w?.ok===true&&w.siteId==='ordinary-shrine-east'&&w.vertices===13673&&w.triangles===6676&&w.matrix?.length===16&&w.matrix.every((a,i)=>Math.abs(a-MIRROR_MATRIX[i])<.003)&&w.roles?.length===6&&w.roles.every((q,i)=>q.name===mirrorRoles[i]&&q.samples>0&&q.maxGap<-.30&&q.topClearance>=.30)&&w.terrainMeshes?.length>0;
const validRenderedGround=(frame,cast)=>{
 const q=cast.after.authority.last,s=frame?.shrine,p=s?.premium,rows=s?.sourceFx;
 if(!frame?.native||frame.time!==cast.impactAt||s?.authority?.accepted!==cast.after.authority.accepted||s.authority.last?.id!==q.id||s.authority.serial!==cast.after.authority.serial||!Array.isArray(rows)||rows.length!==1||!Number.isInteger(p?.solarGroundInstances)||p.solarGroundInstances<1||p.solarGroundInstances>8||p.enabled!==true||p.solarGroundRequested!==true)return false;
 if(s.trace?.length!==p.solarGroundInstances||!s.trace.every(q=>q.match>=0&&q.min>=.08&&q.max<=.62)||!s.trace.some(q=>Math.abs(q.dyX)>.45||Math.abs(q.dyZ)>.45))return false;const f=rows[0];return f.a?.x===q.castOrigin?.x&&f.a?.y===q.castOrigin?.y&&f.mode==='surface-reaction'&&f.surfaceReaction==='tanuki-solar'&&f.contactKind==='cast-origin'&&f.style===4&&Number.isFinite(f.angle)&&Math.abs(f.angle-q.castOrigin.angle)<1e-7&&Number.isFinite(f.life)&&f.life>0&&f.life<=1.25&&f.max===1.25;
};
const countMatrix=(row,m)=>Array.from({length:Math.floor((row.matrices||[]).length/16)},(_,i)=>row.matrices.slice(i*16,i*16+16)).filter(a=>a.every((v,i)=>Math.abs(v-m[i])<.003)).length;
const matrixRows=frame=>({opaque:frame.shrine.meshes.filter(m=>m.name==='classic / shrine:ordinary-ground-pair'&&m.enabled).reduce((n,m)=>n+countMatrix(m,M),0),ghost:frame.shrine.meshes.filter(m=>m.name==='canopy fade shrine'&&m.enabled).reduce((n,m)=>n+countMatrix(m,M),0),windows:frame.shrine.meshes.filter(m=>m.name==='night panels / shrine'&&m.enabled).reduce((n,m)=>n+countMatrix(m,M),0),replacement:frame.shrine.meshes.filter(m=>m.name.startsWith('Living Shrine preview /')&&m.enabled)});
const strategy=()=>{const add=a=>a.map(z=>({x:z.x,y:z.y,team:z.team??null,kind:z.kind??null,hp:z.hp??null,max:z.max??null,r:z.r??null,phase:z.phase??null,progress:z.progress??null}));const nav=[];for(let x=100;x<=2900;x+=100)for(let y=100;y<=2900;y+=100)nav.push([free(x,y,heroRadius(player)),!!inCover({x,y})]);return {nav,heroRadius:heroRadius(player),footprints:window.classicFootprints,towers:add(towers),bases:add(bases),camps:add(camps),bosses:add(bosses),bridges:add(river.bridgeState.bridges),rocks:add(rocks),score:[...score],lineClear:lineClear({x:700,y:600},{x:800,y:500})}};
async function pose(page,{clock,third=true,origin=ORIGIN,aim=TARGET}){
 const r=await page.evaluate(({clock,third,origin,aim})=>{
  if(!inMatch||over||!alive(player)||!free(origin.x,origin.y,heroRadius(player)))throw Error('illegal controlled camera/player pose');
  if(clock>time){let j=0;for(const f of fx)if((f.life-=clock-time)>0)fx[j++]=f;fx.length=j;}
  time=clock;player.x=origin.x;player.y=origin.y;player.angle=Math.atan2(aim.y-origin.y,aim.x-origin.x);rememberPose(player);cam.x=origin.x;cam.y=origin.y;rememberPose(cam);
  cameraFree=false;overview=false;setThirdPerson(third);thirdYaw=thirdYawGoal=player.angle;thirdPitch=8;thirdPose=null;cameraZoom=cameraGoal=.78;
  // Same stock home overhead orientation, making east/west source occlusion
  // deterministic even after changing third-person camera. No scene cull override.
  yaw=orbit=homeYaw;ca=Math.cos(yaw);sa=Math.sin(yaw);tilt=tiltGoal=0;pitchChoice=0;
  return {time:clock,third,origin,aim};
 },{clock,third,origin,aim});
 const phase=clock>=390?'night':'day';
 await page.waitForFunction(({third,phase})=>modernRenderer.info().dayNight?.phase===phase&&modernRenderer.info().cameraMode===(third?0:1),{third,phase},{timeout:90000});
 // A phase/mode wait can pass from a previous pose. Require two actual
 // after-render receipts before reading compacted native instance matrices.
 await page.evaluate(({third,phase,origin,clock})=>{
  const B=window.BABYLON,canvas=document.getElementById('artScene'),scenes=(B.Engine.Instances||B.EngineStore.Instances).flatMap(e=>e.scenes).filter(s=>!s.isDisposed&&s.activeCamera&&s.getEngine().getRenderingCanvas()===canvas);
  if(scenes.length!==1)throw Error('actual pose scene not unique');const scene=scenes[0];
  return new Promise((resolve,reject)=>{let count=0,o;const timer=setTimeout(()=>{scene.onAfterRenderObservable.remove(o);reject(Error('fresh actual pose frame timeout'))},20000);
   o=scene.onAfterRenderObservable.add(()=>{if(++count<2)return;clearTimeout(timer);scene.onAfterRenderObservable.remove(o);const actual=modernRenderer.info();if(player.x!==origin.x||player.y!==origin.y||time!==clock||actual.dayNight?.phase!==phase||actual.cameraMode!==(third?0:1))return reject(Error('fresh actual pose drift'));resolve(true);});
  });
 },{third,phase,origin,clock});
 return r;
}
async function capture(page,dir,base,name,checkpoint){return captureClassic(page,dir,name,{scenario:'CONTROLLED_NATIVE_SHRINE',...checkpoint},base)}
async function cast(page,targetId,acceptedBefore,clock){
 return page.evaluate(({targetId,acceptedBefore,clock})=>{
  const auth=window.LAST_CITY_LIVING_SHRINE_PILOT,z=heroes.find(h=>h.team===1&&h.i===targetId);
  // Use authored absolute cooldown, never assign it or HP. Age only existing
  // cosmetic payloads by same stock life decrement when controlled clock jumps.
  if(time>clock||player.ult>clock||!z||!alive(z)||!free(z.x,z.y,heroRadius(z))||hidden(z)||!targetLegal(z)||lineClear(player,z)||auth.snapshot().accepted!==acceptedBefore||pendingHits.length!==0)throw Error('cast eligibility changed');
  let d=clock-time,j=0;for(const f of fx)if((f.life-=d)>0)fx[j++]=f;fx.length=j;time=clock;
  const before={hp:z.hp,authority:auth.snapshot(),preview:heroEvolutionPreview(player,tacticsEnabled()?player.heroEvolution:'normal'),cooldown:player.ult};
  if(before.preview.damage!==145||before.preview.reach!==190||!heroUltimate(player,[z]))throw Error('stock solar ability rejected or changed');
  const queued=pendingHits.filter(p=>p.livingShrinePilot===true);
  if(queued.length!==1||pendingHits.length!==1||Math.abs(queued[0].at-clock-.18)>1e-6||queued[0].amount!==145)throw Error('exact existing solar receipt not queued');
  time=queued[0].at-.001;resolveHits();const early={accepted:auth.snapshot().accepted,hp:z.hp};
  const impactAt=queued[0].at;time=impactAt; // stock due-hit authority consumes existing queue
  j=0;for(const f of fx)if((f.life-=.18)>0)fx[j++]=f;fx.length=j;
  resolveHits();
  const after={hp:z.hp,authority:auth.snapshot(),integration:window.livingShrineVisualIntegrationStatus?.(),visual:window.livingShrineVisualStatus?.(),premium:window.premiumEffectFactoryInspect?.(),cooldown:player.ult,pending:pendingHits.length};
  resolveHits();const duplicate={accepted:auth.snapshot().accepted,hp:z.hp,authority:auth.snapshot(),integration:window.livingShrineVisualIntegrationStatus?.()};
  return {before,early,after,duplicate,impactAt};
 },{targetId,acceptedBefore,clock});
}
export async function captureLivingShrineControlled(page,dir,base,report,save){
 report.shrine={scope:'Controlled actual Tanuki built-in ability; simulation held, normal resolveHits authority, no HP/capacity writes or natural game claim',frames:[],casts:[]};const r=report.shrine;
 try{
  const start=await page.evaluate(({ORIGIN,TARGET,SITE})=>{
   if(!inMatch||over||idx!==0||mode!=='classic'||player.i!==4||player.team!==0||side!==0||!valid||pendingHits.length||duelSession||!alive(player)||player.lv!==1)throw Error('exact live Tanuki initial game required');
   const s={paused,freezeUntil,accumulator};paused=true;freezeUntil=Number.MAX_SAFE_INTEGER;accumulator=0;
   if(!free(ORIGIN.x,ORIGIN.y,heroRadius(player))||inCover(ORIGIN))throw Error('origin illegal or hidden');
   const z=heroes.filter(h=>h.team===1&&alive(h)&&free(TARGET.x,TARGET.y,heroRadius(h))&&!inCover(TARGET)).sort((a,b)=>a.i-b.i)[0];if(!z)throw Error('no legal actual opponent');
   Object.assign(player,ORIGIN);rememberPose(player);Object.assign(z,TARGET);rememberPose(z);time=150;
   const matches=rocks.filter(a=>a.x===SITE.x&&a.y===SITE.y&&a.r===32&&a.zone==='ruins');if(matches.length!==1||lineClear(player,z)||rocks.filter(a=>segmentDist(a,player,z)<a.r*.82).length!==1||hidden(z)||!targetLegal(z))throw Error('exact sole actual obstacle/eligible target proof fails');
   return {saved:s,targetId:z.i,initial:window.LAST_CITY_LIVING_SHRINE_PILOT?.snapshot(),level:player.lv,hp:z.hp};
  },{ORIGIN,TARGET,SITE});r.start=start;
  assert.equal(start.initial?.accepted,0);assert.equal(start.initial?.remaining,240);
  // Exact original live opaque frame preflight; no substitute simulated proof.
  r.before=await page.evaluate(strategy);
  assert.ok(Array.isArray(r.before.footprints)&&r.before.footprints.length>0,'actual layout footprint witness missing; require worldAudit=1');
  for(const a of [SITE,{x:3000-SITE.x,y:3000-SITE.y}])assert.ok(r.before.footprints.some(p=>p.asset==='shrine'&&Math.hypot(p.x-a.x,p.y-a.y)<.003&&Number.isFinite(p.bound)&&p.bound>0),'actual shrine footprint missing');
  // Both original fitted sites proved in same actual game before any cast.
  await pose(page,{clock:150,third:false,origin:MIRROR,aim:{x:3000-SITE.x,y:3000-SITE.y}});
  r.mirrorBefore=await page.evaluate(()=>window.captureOrdinaryShrineGround?.('ordinary-shrine-east'));
  assert.ok(r.mirrorBefore?.ok,'native east mirror contact unavailable; require ordinaryShrineNativeAudit=1');
  await pose(page,{clock:150,third:false});const firstOpaque=await capture(page,dir,base,'SHRINE-01-intact-day-overhead',{stage:'intact'});r.frames.push(firstOpaque);
  assert.equal(matrixRows(firstOpaque).opaque,1);
  await page.waitForFunction(()=>window.livingShrineVisualIntegrationStatus?.()?.ready===true,null,{timeout:30000});const prep=await page.evaluate(()=>window.livingShrineVisualIntegrationStatus?.());r.preflight=prep;save();assert.ok(prep?.ready&&prep.calls===0,JSON.stringify(prep));
  const factory=await page.evaluate(()=>window.premiumEffectFactoryInspect?.());r.factoryBefore=factory;
  assert.ok(factory?.ready&&factory?.enabled&&factory?.solarGroundRequested);
  await pose(page,{clock:150,third:true});r.frames.push(await capture(page,dir,base,'SHRINE-02-intact-day-third',{stage:'intact'}));
  await pose(page,{clock:150,third:false});
  const a=await cast(page,start.targetId,0,150);r.casts.push(a);save();
  assert.equal(a.early.accepted,0);assert.equal(a.early.hp,a.before.hp);assert.equal(a.after.authority.accepted,1);assert.equal(a.after.authority.last.absorbed,145);assert.equal(a.after.authority.last.residual,0);assert.equal(a.after.authority.remaining,95);assert.equal(a.after.hp,a.before.hp);assert.equal(a.duplicate.accepted,1);assert.equal(a.duplicate.hp,a.after.hp);assert.equal(a.after.pending,0);assert.equal(a.after.visual?.active,true);
  // One exact accepted first hit only. Compare the same actual already-accepted
  // visual and authority at fixed age, removing/restoring only its cosmetic FX.
  const actual=await page.evaluate(({id,at})=>{
   const rows=fx.filter(f=>f.mode==='shrine-fracture-accent');const a=rows[0],result=window.livingShrineVisualIntegrationStatus()?.last?.result;
   if(rows.length!==1||!a||a.fracture?.id!==id||result?.accent?.id!==id||a.fracture.panel!==result.accent.panel||a.max!==.46||!(a.life>0)||a.life!==a.max||time!==at)throw Error('actual accepted first-hit accent unavailable');
   return {panel:a.fracture.panel,anchor:a.fracture,receipt:result,raw:{...a},count:rows.length};
  },{id:a.after.authority.last.id,at:a.impactAt});r.accent=actual;
  const age=.14,t=a.impactAt+age;
  for(const [third,name] of [[false,'overhead'],[true,'third']]){
   await pose(page,{clock:t,third});
   await page.evaluate(()=>{
    const rows=fx.filter(f=>f.mode==='shrine-fracture-accent');if(rows.length!==1)throw Error('actual accent event drift');
    const scene=BABYLON.Engine.Instances.flatMap(e=>e.scenes).find(s=>!s.isDisposed&&s.getEngine().getRenderingCanvas()===$('artScene'));
    const q=window.__shrineAccentQA={actual:rows[0],slot:fx.indexOf(rows[0]),scene,animations:scene.animationsEnabled,compiles:0};q.compileObserver=scene.getEngine().onBeforeShaderCompilationObservable?.add(()=>q.compiles++);scene.animationsEnabled=false;
   });
   async function mode(on){await page.evaluate(on=>{const q=window.__shrineAccentQA,i=fx.indexOf(q.actual);if(on&&i<0)fx.splice(Math.min(q.slot,fx.length),0,q.actual);else if(!on&&i>=0)fx.splice(i,1)},on)}
   const triple=[];
   try{for(const [label,on] of [['A',false],['B',true],['A2',false]]){await mode(on);const f=await capture(page,dir,base,'SHRINE-FRACTURE-'+name+'-'+label,{stage:'first-hit-same-authority',age,candidate:on});triple.push(f);r.frames.push(f);save()}}finally{await mode(true);await page.evaluate(()=>{const q=window.__shrineAccentQA;q.scene.animationsEnabled=q.animations;if(q.compileObserver)q.scene.getEngine().onBeforeShaderCompilationObservable.remove(q.compileObserver);delete window.__shrineAccentQA})}
   r.comparisons??=[];const [A,B,A2]=triple,context=f=>[f.time,f.phase,f.actor,f.camera,f.light,f.resolution,f.poseSemanticSha256],pool=f=>f.shrine.accentWitness.pools.map(q=>[q.name,q.id,q.count,q.matrices]);
   const b=B.shrine.accentWitness,matchPlan=b.plans.find(q=>q.rows.length>=3&&q.rows.length<=7&&q.rows.every(x=>x.match>=0)&&new Set(q.rows.map(x=>x.kind+':'+x.match)).size===q.rows.length);
   const absent=f=>f.shrine.accentWitness.liveCount===0&&f.shrine.accentWitness.plans.every(p=>p.rows.every(q=>q.match<0));
   const countDelta=matchPlan&&b.pools.every((q,i)=>q.count-A.shrine.accentWitness.pools[i].count===matchPlan.rows.filter(x=>x.kind===(q.name==='ash'?'smoke':'debris')).length);
   const resources=f=>f.shrine.resources,authority=f=>f.shrine.authority;
   r.comparisons.push({name,matched:!!matchPlan,density:matchPlan?.density??null,particles:matchPlan?.rows.length??null,gates:{exactContext:same(context(A),context(B))&&same(context(A),context(A2)),authority:same(authority(A),authority(B))&&same(authority(A),authority(A2))&&authority(B).last.id===a.after.authority.last.id,resources:same(resources(A),resources(B))&&same(resources(A),resources(A2)),actualExistingPools:!!countDelta&&b.liveCount===1&&absent(A)&&absent(A2)&&same(pool(A),pool(A2)),boundedDrawDelta:Number.isFinite(B.draws)&&B.draws>=A.draws&&B.draws-A.draws<=2&&A2.draws===A.draws,noNewCompile:Number.isInteger(b.compiles)&&b.compiles===A.shrine.accentWitness.compiles&&b.compiles===A2.shrine.accentWitness.compiles,visible:B.sha256!==A.sha256,restored:A2.sha256===A.sha256}});
  }
  r.after=await page.evaluate(strategy);
  await pose(page,{clock:a.impactAt+.47,third:true});r.expiredFrame=await capture(page,dir,base,'SHRINE-FRACTURE-expired',{stage:'expired'});
  r.gates={actualFirstReceipt:a.after.integration?.calls===1&&a.after.authority.accepted===1&&a.after.pending===0&&a.after.hp===a.before.hp&&a.after.authority.last.absorbed===145&&a.after.authority.last.residual===0,nav:same(r.before.nav,r.after.nav)&&r.before.nav.length===841&&same(r.before.footprints,r.after.footprints),strategy:['towers','bases','camps','bosses','bridges','rocks','score'].every(k=>same(r.before[k],r.after[k]))&&r.before.lineClear===false&&r.after.lineClear===false,nativeComparison:r.comparisons.length===2&&r.comparisons.every(c=>Object.values(c.gates).every(Boolean)),expired:await page.evaluate(()=>fx.every(f=>f.mode!=='shrine-fracture-accent'))};
  r.status=Object.values(r.gates).every(Boolean)?'CONTROLLED_NATIVE_TECH_PASS_ART_PENDING':'HOLD';
 }catch(e){r.status='HOLD';r.error=String(e.stack||e);}finally{save();}
 return r;
}
