// Controlled actual game fixture, not a natural-match or FPS claim.
// Uses actual stock heroUltimate and resolveHits. Only camera, legal actor positions,
// simulation clock and existing cosmetics aging are test-controlled; no HP, cooldown,
// resistance, targets list, pending event or authority ledger injection.
import assert from 'node:assert/strict';
import {captureClassic} from './capture-ground-classic.mjs';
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
  // Maintain actual same actor site/camera; phase and time verified in capture.
  await pose(page,{clock:a.impactAt,third:false});r.frames.push(await capture(page,dir,base,'SHRINE-03-first-damage-day-overhead',{stage:'first',impact:a.impactAt}));
  await pose(page,{clock:a.impactAt,third:true});r.frames.push(await capture(page,dir,base,'SHRINE-04-first-damage-day-third',{stage:'first',impact:a.impactAt}));
  const intact=await page.evaluate(()=>({t:time,ult:player.ult}));assert.ok(intact.ult<390);
  await pose(page,{clock:390,third:false});
  const b=await cast(page,start.targetId,1,390);r.casts.push(b);save();assert.equal(b.early.accepted,1);assert.equal(b.early.hp,b.before.hp);assert.equal(b.after.authority.accepted,2);assert.equal(b.after.authority.last.absorbed,95);assert.equal(b.after.authority.last.residual,50);assert.equal(b.after.authority.last.broke,true);assert.equal(b.after.authority.last.stockHit,true);assert.equal(b.after.authority.remaining,0);assert.ok(b.after.hp<b.before.hp);assert.equal(b.duplicate.accepted,2);assert.equal(b.duplicate.hp,b.after.hp);assert.equal(b.after.pending,0);
  await pose(page,{clock:b.impactAt,third:false});r.frames.push(await capture(page,dir,base,'SHRINE-05-collapse-night-overhead',{stage:'collapse',impact:b.impactAt}));
  await pose(page,{clock:b.impactAt,third:true});r.frames.push(await capture(page,dir,base,'SHRINE-06-collapse-night-third',{stage:'collapse',impact:b.impactAt}));
  r.after=await page.evaluate(strategy);
  await pose(page,{clock:b.impactAt,third:false,origin:MIRROR,aim:{x:3000-SITE.x,y:3000-SITE.y}});
  r.mirrorAfter=await page.evaluate(()=>window.captureOrdinaryShrineGround?.('ordinary-shrine-east'));
  r.mirrorFrame=await capture(page,dir,base,'SHRINE-07-east-mirror-unchanged-night-overhead',{stage:'mirror-original'});
  await pose(page,{clock:b.impactAt+1.26,third:true});r.expiredFrame=await capture(page,dir,base,'SHRINE-08-trace-expired',{stage:'expired'});
  const stages=r.frames.slice(2).map(matrixRows),receipts=r.casts.map(c=>c.after.authority.last);
  r.gates={nav: same(r.before.nav,r.after.nav)&&r.before.nav.length===841&&Array.isArray(r.after.footprints)&&r.after.footprints.length>0&&same(r.before.footprints,r.after.footprints),mirror:validMirror(r.mirrorBefore)&&validMirror(r.mirrorAfter)&&same(r.mirrorBefore.matrix,r.mirrorAfter.matrix)&&same(r.mirrorBefore.roles,r.mirrorAfter.roles)&&r.mirrorFrame.shrine.meshes.some(m=>m.name==='classic / shrine:ordinary-ground-pair'&&m.enabled&&m.visible&&m.triangles===6676&&countMatrix(m,MIRROR_MATRIX)===1),strategy:['towers','bases','camps','bosses','bridges','rocks','score'].every(k=>same(r.before[k],r.after[k]))&&r.before.lineClear===false&&r.after.lineClear===false,receipts:receipts.every((e,i)=>e.id>0&&e.castOrigin?.x===ORIGIN.x&&e.castOrigin?.y===ORIGIN.y&&e.castOrigin?.serial===r.casts[i].after.authority.serial&&e.castOrigin?.id===e.id),visual:stages.every(s=>s.opaque===0&&s.ghost===0&&s.windows===0&&s.replacement.length>0&&s.replacement.length<=3&&s.replacement.every(m=>!m.pickable&&!m.collision&&countMatrix(m,M)===1)),resource:r.frames.slice(2).every(f=>f.shrine.resources.materials===r.frames[1].shrine.resources.materials&&f.shrine.resources.textures===r.frames[1].shrine.resources.textures&&f.shrine.resources.lights===r.frames[1].shrine.resources.lights&&f.shrine.visual?.triangles===7084),ground:r.casts.every((c,i)=>validRenderedGround(r.frames[2+2*i],c)&&validRenderedGround(r.frames[3+2*i],c)),rubbleFloor:r.frames.slice(4,6).every(f=>{const q=f.shrine.visual?.rubbleContact;return q?.culled>0&&q.count>=q.culled&&Number.isFinite(q.min)&&q.min>=-.002}),expiry:r.expiredFrame.shrine.sourceFx.length===0&&r.expiredFrame.shrine.premium?.solarGroundInstances===0&&r.expiredFrame.shrine.trace.length===0};
  r.status=Object.values(r.gates).every(Boolean)?'CONTROLLED_NATIVE_TECH_PASS_ART_PENDING':'HOLD';
 }catch(e){r.status='HOLD';r.error=String(e.stack||e);}finally{save();}
 return r;
}
