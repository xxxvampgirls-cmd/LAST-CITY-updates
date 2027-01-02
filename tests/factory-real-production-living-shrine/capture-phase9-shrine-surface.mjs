// Controlled actual game fixture, not a natural-match or FPS claim.
// Uses actual stock heroUltimate and resolveHits. Only camera, legal actor positions,
// simulation clock and existing cosmetics aging are test-controlled; no HP, cooldown,
// resistance, targets list, pending event or authority ledger injection.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import {parseShrineSegments} from '../../arena/living-shrine-pilot/shrine-segment-loader.mjs';
import {splitShrineWalls} from '../../arena/living-shrine-pilot/shrine-wall-fracture.mjs';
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
  const impactStart=performance.now();resolveHits();const impactCPUms=performance.now()-impactStart;
  const after={hp:z.hp,authority:auth.snapshot(),integration:window.livingShrineVisualIntegrationStatus?.(),visual:window.livingShrineVisualStatus?.(),premium:window.premiumEffectFactoryInspect?.(),cooldown:player.ult,pending:pendingHits.length};
  resolveHits();const duplicate={accepted:auth.snapshot().accepted,hp:z.hp,authority:auth.snapshot(),integration:window.livingShrineVisualIntegrationStatus?.()};
  return {before,early,after,duplicate,impactAt,impactCPUms};
 },{targetId,acceptedBefore,clock});
}

// Exact stock fixed ticks: no assignments to game clock, HP, cooldown,
// navigation, actor position, receipt queues or fragment state. The fixture
// holds the automatic loop and temporarily unpauses only the genuine update
// call. Stock drawFrame owns renderClock and therefore the visual solver.
async function advanceStock(page,total,stride){
 if(!Number.isSafeInteger(total)||total<0||!Number.isSafeInteger(stride)||stride<1)throw Error('invalid stock tick request');
 const chunks=[];let done=0;
 while(done<total){
  const ticks=Math.min(stride,total-done);
  const r=await page.evaluate(({ticks})=>{
   if(!paused||!inMatch||over||document.hidden||menuOpen||exitOpen||rotateBlocked||kickoffActive())throw Error('strict stock settle preconditions unavailable');
   const before=time,authority=window.LAST_CITY_LIVING_SHRINE_PILOT?.snapshot(),wall=performance.now();
   if(!authority||authority.accepted!==2)throw Error('actual accepted collapse unavailable');
   const expected=JSON.stringify(authority);let updates=0;
   for(let i=0;i<ticks;i++){
    if(over||!inMatch||menuOpen||exitOpen||rotateBlocked)break;
    // Same interpolation state preparation as the standard RAF tick loop.
    for(const h of heroes)rememberPose(h);
    for(const u of minions)rememberPose(u);
    for(const z of camps.concat(bosses))if(z.species){rememberPose(z);z.lastTravel=z.travel;}
    if(pet.summoned)rememberPose(pet);rememberPose(cam);
    paused=false;try{update(tickDuration);updates++;}finally{paused=true;}
   }
   const simCPUms=performance.now()-wall;
   // Exact stock renderer, paused only to avoid interpolating captured pose.
   const renderStart=performance.now();drawFrame();const renderCPUms=performance.now()-renderStart;
   const after=time,now=window.LAST_CITY_LIVING_SHRINE_PILOT?.snapshot();
   return {ticks:updates,before,after,renderClock,simCPUms,renderCPUms,stockTicksExact:updates===ticks&&Math.abs(after-before-updates*tickDuration)<1e-6,renderClockEqual:Math.abs(renderClock-after)<1e-8,stockAuthorityStable:JSON.stringify(now)===expected,over};
  },{ticks});
  chunks.push(r);if(!r.stockTicksExact||!r.renderClockEqual||!r.stockAuthorityStable||r.over)throw Error('stock progression stopped: '+JSON.stringify(r));done+=r.ticks;
 }
 return {ticks:done,chunks,stockTicksExact:done===total&&chunks.every(q=>q.stockTicksExact),renderClockEqual:chunks.every(q=>q.renderClockEqual),stockAuthorityStable:chunks.every(q=>q.stockAuthorityStable),simCPUms:chunks.reduce((n,q)=>n+q.simCPUms,0),renderCPUms:chunks.reduce((n,q)=>n+q.renderCPUms,0)};
}
async function focusCamera(page,target,zoom){
 await page.evaluate(({target,zoom})=>{
  if(!paused||!inMatch||over||!Number.isFinite(target.x)||!Number.isFinite(target.y))throw Error('invalid held diagnostic camera');
  setThirdPerson(false);cameraFree=true;overview=false;cameraFocus={x:target.x,y:target.y};cam.x=target.x;cam.y=target.y;rememberPose(cam);cameraZoom=cameraGoal=zoom;thirdPose=null;updateCameraMode();updateZoomLabel();yaw=orbit=homeYaw;ca=Math.cos(yaw);sa=Math.sin(yaw);tilt=tiltGoal=0;pitchChoice=0;drawFrame();
 },{target,zoom});
 await page.waitForFunction(({target,zoom})=>paused&&cameraFree&&cameraFocus.x===target.x&&cameraFocus.y===target.y&&Math.abs(cameraZoom-zoom)<1e-8&&modernRenderer.info().cameraMode===1,{target,zoom},{timeout:30000});
}
const hash=v=>createHash('sha256').update(JSON.stringify(v)).digest('hex');
async function nativeRead(page,{terrain=false,frame=null}={}){
 return page.evaluate(async({terrain,frame})=>{
  const B=window.BABYLON,stats=modernRenderer.info(),canvas=$('artScene'),scenes=(B.Engine.Instances||B.EngineStore.Instances).flatMap(e=>e.scenes).filter(s=>!s.isDisposed&&s.activeCamera&&s.getEngine().getRenderingCanvas()===canvas&&s.activeCamera.mode===stats.cameraMode);
  if(scenes.length!==1)throw Error('native shrine scene not unique');const scene=scenes[0];
  return new Promise((resolve,reject)=>{
   const timer=setTimeout(()=>{scene.onAfterRenderObservable.remove(obs);reject(Error('native packed mesh witness timeout'))},20000);
   const obs=scene.onAfterRenderObservable.addOnce(()=>{clearTimeout(timer);try{
    if(!paused||!scene.isReady()||canvas.hidden||Math.abs(renderClock-time)>1e-8)throw Error('held stock render clock unavailable');
    const camera=scene.activeCamera;
    if(frame&&Math.abs(time-frame.time)>1e-8)throw Error('packed mesh frame time drift');
    if(frame&&(!frame.camera.view.every((v,i)=>Math.abs(v-camera.getViewMatrix().m[i])<1e-6)||!frame.camera.projection.every((v,i)=>Math.abs(v-camera.getProjectionMatrix().m[i])<1e-6)))throw Error('packed mesh camera drift');
    if(terrain){
     const rows=scene.meshes.filter(m=>/^(garden paths|garden sector )/.test(m.name)&&m.getTotalIndices()>0).map(m=>({name:m.name,positions:Array.from(m.getVerticesData(B.VertexBuffer.PositionKind)),indices:Array.from(m.getIndices()),matrix:Array.from(m.getWorldMatrix().m)})).sort((a,b)=>a.name.localeCompare(b.name));
     if(!rows.length)throw Error('actual terrain data unavailable');return resolve({terrain:rows,time});
    }
    const q=window.livingShrineVisualStatus?.()?.rubbleContact,m=scene.meshes.filter(m=>m.name==='Living Shrine preview / rubble'&&m.isEnabled()&&m.isVisible&&m.getTotalIndices()>0);
    if(!q?.rows?.length||m.length!==1||m[0].thinInstanceCount!==1)throw Error('unique actual rubble mesh missing');
    const mesh=m[0],active=scene.getActiveMeshes();if(!Array.from({length:active.length},(_,i)=>active.data[i]).includes(mesh))throw Error('actual rubble is not rendered');
    resolve({time,rows:q.rows.map(q=>({id:q.id,status:q.status})),positions:Array.from(mesh.getVerticesData(B.VertexBuffer.PositionKind)),indices:Array.from(mesh.getIndices()),matrix:Array.from(mesh._thinInstanceDataStorage.matrixData).slice(0,16),world:Array.from(mesh.getWorldMatrix().m),movingGeometry:scene.meshes.filter(m=>m.name==='Living Shrine preview / moving'&&m.isEnabled()&&m.getTotalIndices()>0).map(m=>({positions:Array.from(m.getVerticesData(B.VertexBuffer.PositionKind)),indices:Array.from(m.getIndices())}))});
   }catch(e){reject(e)}});
  });
 },{terrain,frame:frame?{time:frame.time,camera:frame.camera}:null});
}
async function nativeOracle(page,repo,detachedTotal,oracleFactory){
 if(typeof oracleFactory!=='function')throw Error('exact pinned native terrain oracle required');
 const bytes=readFileSync(join(repo,'arena/assets/world/Buildings/Temple1.glb')),manifest=JSON.parse(readFileSync(join(repo,'arena/living-shrine-pilot/shrine-segment-manifest.json')));
 assert.equal(createHash('sha256').update(bytes).digest('hex'),'24f8bf8db690b266922bdc0763abe562458e946f029300fc961089e7c741e75b');
 const p=splitShrineWalls(await parseShrineSegments(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),manifest)).parts,parts=new Map(p.map(q=>[q.id,q]));assert.equal(parts.size,293);
 const t=await nativeRead(page,{terrain:true}),terrainSHA=hash(t.terrain),B={VertexBuffer:{PositionKind:'position'}};
 const scene={meshes:t.terrain.map(q=>({name:q.name,getTotalIndices:()=>q.indices.length,getVerticesData:()=>q.positions,getIndices:()=>q.indices,computeWorldMatrix(){},getWorldMatrix(){return {m:q.matrix}}}))};
 const terrain=oracleFactory(B,scene,{x:SITE.x,z:SITE.y,radius:130});
 if(typeof terrain.support!=='function')throw Error('pinned native terrain oracle missing triangle support capability');
 const I=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],matrixPoint=(M,x,y,z)=>[M[0]*x+M[4]*y+M[8]*z+M[12],M[1]*x+M[5]*y+M[9]*z+M[13],M[2]*x+M[6]*y+M[10]*z+M[14]];
 function summarize(row,V,ix,frame){
  const support=terrain.support(V,ix);let minSample=Infinity,sampleCount=0,missing=0;
  function inspect(x,y,z){const ground=terrain.height(x,z);if(!Number.isFinite(ground)){missing++;return;}sampleCount++;minSample=Math.min(minSample,y-ground);}
  let xmin=Infinity,xmax=-Infinity,ymin=Infinity,ymax=-Infinity,zmin=Infinity,zmax=-Infinity;const xz=[];
  for(let i=0;i<V.length;i+=3){const x=V[i],y=V[i+1],z=V[i+2];xmin=Math.min(xmin,x);xmax=Math.max(xmax,x);ymin=Math.min(ymin,y);ymax=Math.max(ymax,y);zmin=Math.min(zmin,z);zmax=Math.max(zmax,z);xz.push(x,z);inspect(x,y,z);}
  for(let j=0;j<ix.length;j+=3){const a=ix[j]*3,b=ix[j+1]*3,c=ix[j+2]*3;for(const [u,v,w] of [[.5,.5,0],[.5,0,.5],[0,.5,.5],[1/3,1/3,1/3]])inspect(V[a]*u+V[b]*v+V[c]*w,V[a+1]*u+V[b+1]*v+V[c+1]*w,V[a+2]*u+V[b+2]*v+V[c+2]*w);}
  const center=[(xmin+xmax)/2,(zmin+zmax)/2],worldCenter=[center[0],(ymin+ymax)/2,center[1]];
  const mul=(m,v)=>[m[0]*v[0]+m[4]*v[1]+m[8]*v[2]+m[12]*v[3],m[1]*v[0]+m[5]*v[1]+m[9]*v[2]+m[13]*v[3],m[2]*v[0]+m[6]*v[1]+m[10]*v[2]+m[14]*v[3],m[3]*v[0]+m[7]*v[1]+m[11]*v[2]+m[15]*v[3]],clip=mul(frame.camera.projection,mul(frame.camera.view,[...worldCenter,1])),projected=clip[3]?clip.slice(0,3).map(q=>q/clip[3]):null;
  return {id:row.id,kind:parts.get(row.id).kind,status:row.status,gap:support?-support.height:null,coverage:!!support,sampleCount,expectedSamples:V.length/3+ix.length/3*4,missing,minSample,center,worldCenter,projected,distance:Math.hypot(center[0]-SITE.x,center[1]-SITE.y),xzSHA:hash(xz),poseSHA:hash(V),indexSHA:hash(ix)};
 }
 return {parts,terrainSHA,async sample(page,frame){
  const raw=await nativeRead(page,{frame});
  assert.equal(raw.rows.length,new Set(raw.rows.map(q=>q.id)).size);
  assert.ok(raw.world.length===16&&raw.world.every((a,i)=>Math.abs(a-I[i])<.001),'native rubble world transform changed');
  assert.ok(raw.matrix.length===16&&raw.matrix.every((a,i)=>Math.abs(a-M[i])<.003),'native rubble instance moved');
  assert.equal(raw.rows.length,frame.shrine.visual.rubbleContact.count);
  let v=0,j=0;const rows=[];
  for(const row of raw.rows){const q=parts.get(row.id);assert.ok(q,'native rubble ID does not belong to source');
   const nv=q.positions.length/3,ni=q.indices.length,local=raw.positions.slice(v*3,(v+nv)*3),ix=raw.indices.slice(j,j+ni).map(i=>i-v);
   assert.deepEqual(ix,Array.from(q.indices),'renderer source topology changed '+row.id);
   assert.equal(local.length,nv*3);const V=[];for(let i=0;i<local.length;i+=3)V.push(...matrixPoint(raw.matrix,local[i],local[i+1],local[i+2]));
   rows.push(summarize(row,V,ix,frame));v+=nv;j+=ni;
  }
  assert.equal(v*3,raw.positions.length);assert.equal(j,raw.indices.length);
  const complete=rows.length>0&&rows.every(q=>q.coverage&&q.missing===0&&q.expectedSamples===q.sampleCount&&Number.isFinite(q.gap));
  const gaps=rows.filter(q=>q.coverage).map(q=>q.gap),moving=detachedTotal-rows.length;
  assert.ok(moving>=0&&moving<=48&&(raw.movingGeometry.length===1)===(moving>0),'renderer moving batch disagrees with stock detach receipts');
  return {count:rows.length,culled:rows.filter(q=>q.status==='culled').length,settled:rows.filter(q=>q.status==='settled').length,moving,complete,penetrating:gaps.filter(v=>v<-.3).length,floating:gaps.filter(v=>v>.3).length,maxAbs:gaps.length?Math.max(...gaps.map(Math.abs)):null,sampleMin:Math.min(...rows.map(q=>q.minSample)),poseSHA:hash([raw.positions,raw.indices,raw.matrix]),movingPoseSHA:raw.movingGeometry.length?hash(raw.movingGeometry):null,rows};
 }};
}
export async function capturePhase9ShrineSurface(page,dir,base,report,save,{arm,repo,oracleFactory}){
 report.shrine={scope:'Controlled actual Tanuki built-in ability; simulation held, normal resolveHits authority, no HP/capacity writes or natural game claim',frames:[],casts:[],arm,stockSteps:[],settleFrames:[]};const r=report.shrine;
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
  await page.waitForFunction(()=>window.livingShrineVisualIntegrationStatus?.()?.ready===true,null,{timeout:30000});const prep=await page.evaluate(()=>window.livingShrineVisualIntegrationStatus?.());r.preflight=prep;r.prepVisual=await page.evaluate(()=>window.livingShrineVisualStatus?.());r.prepObservation=await page.evaluate(()=>window.__qaShrinePrep?.snapshot?.()??null);save();assert.ok(prep?.ready&&prep.calls===0,JSON.stringify(prep));
  const factory=await page.evaluate(()=>window.premiumEffectFactoryInspect?.());r.factoryBefore=factory;
  assert.ok(factory?.ready&&factory?.enabled&&factory?.solarGroundRequested);
  await pose(page,{clock:150,third:true});r.frames.push(await capture(page,dir,base,'SHRINE-02-intact-day-third',{stage:'intact'}));
  await pose(page,{clock:150,third:false});
  const a=await cast(page,start.targetId,0,150);r.casts.push(a);save();
  assert.equal(a.early.accepted,0);assert.equal(a.early.hp,a.before.hp);assert.equal(a.after.authority.accepted,1);assert.equal(a.after.authority.last.absorbed,145);assert.equal(a.after.authority.last.residual,0);assert.equal(a.after.authority.remaining,95);assert.equal(a.after.hp,a.before.hp);assert.equal(a.duplicate.accepted,1);assert.equal(a.duplicate.hp,a.after.hp);assert.equal(a.after.pending,0);assert.equal(a.after.visual?.active,true);
  // Maintain actual same actor site/camera; phase and time verified in capture.
  await pose(page,{clock:a.impactAt,third:false});r.frames.push(await capture(page,dir,base,'SHRINE-03-first-damage-day-overhead',{stage:'first',impact:a.impactAt}));
  await pose(page,{clock:a.impactAt,third:true});r.frames.push(await capture(page,dir,base,'SHRINE-04-first-damage-day-third',{stage:'first',impact:a.impactAt}));
  const intact=await page.evaluate(()=>({t:time,ult:player.ult})),collapseClock=Math.max(180,Math.ceil(intact.ult+1));assert.ok(collapseClock<300);
  await pose(page,{clock:collapseClock,third:false});
  const b=await cast(page,start.targetId,1,collapseClock);r.casts.push(b);save();assert.equal(b.early.accepted,1);assert.equal(b.early.hp,b.before.hp);assert.equal(b.after.authority.accepted,2);assert.equal(b.after.authority.last.absorbed,95);assert.equal(b.after.authority.last.residual,50);assert.equal(b.after.authority.last.broke,true);assert.equal(b.after.authority.last.stockHit,true);assert.equal(b.after.authority.remaining,0);assert.ok(b.after.hp<b.before.hp);assert.equal(b.duplicate.accepted,2);assert.equal(b.duplicate.hp,b.after.hp);assert.equal(b.after.pending,0);
  await pose(page,{clock:b.impactAt,third:false});r.frames.push(await capture(page,dir,base,'SHRINE-05-collapse-day-overhead',{stage:'collapse',impact:b.impactAt}));
  await pose(page,{clock:b.impactAt,third:true});r.frames.push(await capture(page,dir,base,'SHRINE-06-collapse-day-third',{stage:'collapse',impact:b.impactAt}));
  r.after=await page.evaluate(strategy);
  await pose(page,{clock:b.impactAt,third:false,origin:MIRROR,aim:{x:3000-SITE.x,y:3000-SITE.y}});
  r.mirrorAfter=await page.evaluate(()=>window.captureOrdinaryShrineGround?.('ordinary-shrine-east'));
  r.mirrorFrame=await capture(page,dir,base,'SHRINE-07-east-mirror-unchanged-day-overhead',{stage:'mirror-original'});
  // Last controlled actor/camera pose. From here on, only stock update(dt)
  // and the stock drawFrame path advance the game and visual solver.
  await pose(page,{clock:b.impactAt,third:false});
  const oracle=await nativeOracle(page,repo,r.casts.reduce((n,c)=>n+(c.after.integration?.last?.result?.detached?.length||0),0),oracleFactory);
  r.terrainNativeSHA=oracle.terrainSHA;r.sourcePartCount=oracle.parts.size;
  const collapseFrame=await capture(page,dir,base,'SHRINE-SURFACE-00-collapse-day',{stage:'collapse-mesh'});
  collapseFrame.surface=await oracle.sample(page,collapseFrame);r.settleFrames.push(collapseFrame);save();
  let done=0;for(const ticks of [6,30,78,180,360,600]){
   r.stockSteps.push(await advanceStock(page,ticks-done,6));done=ticks;
   await focusCamera(page,SITE,.78);
   const f=await capture(page,dir,base,'SHRINE-SURFACE-'+String(ticks).padStart(3,'0')+'-day',{stage:'stock-settle',ticks});
   f.surface=await oracle.sample(page,f);r.settleFrames.push(f);if(ticks===78)r.expiredFrame=f;save();
  }
  const settled=r.settleFrames.at(-1),chosen=settled.surface.rows.filter(q=>q.kind==='roof'||q.kind==='beam').sort((a,b)=>a.distance-b.distance||a.id.localeCompare(b.id))[0];assert.ok(chosen,'actual roof/beam settled fragment missing');
  r.selected={id:chosen.id,x:chosen.center[0],z:chosen.center[1]};await focusCamera(page,{x:r.selected.x,y:r.selected.z},1);
  r.dayClose=await capture(page,dir,base,'SHRINE-SURFACE-nearest-day',{stage:'settled-nearest',fragment:r.selected.id});r.dayClose.surface=await oracle.sample(page,r.dayClose);
  // Advance legitimate stock ticks to actual night; no lighting toggle or
  // time assignment. Settled rubble must retain its exact mesh/pose.
  const remaining=await page.evaluate(()=>Math.max(0,Math.ceil((390.2-time)/tickDuration)));
  r.stockNight=await advanceStock(page,remaining,600);
  await focusCamera(page,{x:r.selected.x,y:r.selected.z},1);
  r.nightClose=await capture(page,dir,base,'SHRINE-SURFACE-nearest-night',{stage:'settled-nearest',fragment:r.selected.id});r.nightClose.surface=await oracle.sample(page,r.nightClose);
  r.postStock=await page.evaluate(strategy);save();

  const stages=r.frames.slice(2).map(matrixRows),receipts=r.casts.map(c=>c.after.authority.last);
  r.gates={nav: same(r.before.nav,r.after.nav)&&r.before.nav.length===841&&Array.isArray(r.after.footprints)&&r.after.footprints.length>0&&same(r.before.footprints,r.after.footprints),mirror:validMirror(r.mirrorBefore)&&validMirror(r.mirrorAfter)&&same(r.mirrorBefore.matrix,r.mirrorAfter.matrix)&&same(r.mirrorBefore.roles,r.mirrorAfter.roles)&&r.mirrorFrame.shrine.meshes.some(m=>m.name==='classic / shrine:ordinary-ground-pair'&&m.enabled&&m.visible&&m.triangles===6676&&countMatrix(m,MIRROR_MATRIX)===1),strategy:['towers','bases','camps','bosses','bridges','rocks','score'].every(k=>same(r.before[k],r.after[k]))&&r.before.lineClear===false&&r.after.lineClear===false,receipts:receipts.every((e,i)=>e.id>0&&e.castOrigin?.x===ORIGIN.x&&e.castOrigin?.y===ORIGIN.y&&e.castOrigin?.serial===r.casts[i].after.authority.serial&&e.castOrigin?.id===e.id),visual:stages.every(s=>s.opaque===0&&s.ghost===0&&s.windows===0&&s.replacement.length>0&&s.replacement.length<=3&&s.replacement.every(m=>!m.pickable&&!m.collision&&countMatrix(m,M)===1)),resource:r.frames.slice(2).every(f=>f.shrine.resources.materials===r.frames[1].shrine.resources.materials&&f.shrine.resources.textures===r.frames[1].shrine.resources.textures&&f.shrine.resources.lights===r.frames[1].shrine.resources.lights&&f.shrine.visual?.triangles===7084),ground:r.casts.every((c,i)=>validRenderedGround(r.frames[2+2*i],c)&&validRenderedGround(r.frames[3+2*i],c)),rubbleFloor:r.frames.slice(4,6).every(f=>{const q=f.shrine.visual?.rubbleContact,w=f.shrine.visual?.rubbleSupportWarm;if(arm==='baseline')return q?.culled>0&&q.count>=q.culled&&Number.isFinite(q.min)&&q.min>=-.002;return q?.culled>0&&q.count>=q.culled&&q.method==='terrain-triangle-intersections'&&q.complete===true&&w?.requested>0&&w.warmed===w.requested&&w.missing===0&&Number.isFinite(w.maxSliceMs)&&Number.isFinite(w.terrainIndexMs)&&q.rows.length===q.count&&q.rows.every(p=>p.coverage&&p.vertexSamples>0&&p.samples===p.expectedSamples&&!p.missing&&Number.isFinite(p.boxGap)&&Number.isFinite(p.minSampledGap)&&p.minSampledGap>=-.002)&&Number.isFinite(q.min)&&Number.isFinite(q.max)&&q.min>=-.002&&q.max<=.002}),expiry:r.expiredFrame.shrine.sourceFx.length===0&&r.expiredFrame.shrine.premium?.solarGroundInstances===0&&r.expiredFrame.shrine.trace.length===0};
  const last=r.settleFrames.at(-1),first=r.settleFrames[0],selectedDay=r.dayClose.surface.rows.find(q=>q.id===r.selected.id),selectedNight=r.nightClose.surface.rows.find(q=>q.id===r.selected.id),all=[...r.settleFrames,r.dayClose,r.nightClose];
  r.gates.stockClock=r.stockSteps.every(q=>q.ticks>0&&q.renderClockEqual&&q.stockTicksExact&&q.stockAuthorityStable)&&r.stockNight.ticks>0&&r.stockNight.stockTicksExact&&r.stockNight.renderClockEqual&&r.stockNight.stockAuthorityStable;
  r.gates.actualSettle=first.surface.culled>0&&first.surface.moving>0&&last.surface.settled>0&&last.surface.moving===0&&last.surface.count===r.casts.reduce((n,c)=>n+(c.after.integration?.last?.result?.detached?.length||0),0)&&all.every(f=>f.native&&f.surface.complete&&f.surface.count>0);
  r.gates.stockMotion=new Set(r.settleFrames.map(f=>f.surface.movingPoseSHA).filter(Boolean)).size>=2&&last.surface.movingPoseSHA===null;
  r.gates.surfaceCoverage=all.every(f=>f.surface.rows.every(q=>q.coverage&&q.sampleCount===q.expectedSamples&&!q.missing&&Number.isFinite(q.gap)))&&(arm==='baseline'?first.surface.penetrating+first.surface.floating>0:all.every(f=>f.surface.penetrating===0&&f.surface.floating===0&&f.surface.maxAbs<=.02&&f.surface.sampleMin>=-.02));
  const projected=q=>q?.projected?.length===3&&q.projected.every(Number.isFinite)&&Math.abs(q.projected[0])<.85&&Math.abs(q.projected[1])<.85;
  r.gates.nightActual=projected(selectedDay)&&projected(selectedNight)&&r.dayClose.phase==='day'&&r.nightClose.phase==='night'&&r.nightClose.time>r.dayClose.time&&selectedDay&&selectedNight&&selectedDay.xzSHA===selectedNight.xzSHA&&selectedDay.poseSHA===selectedNight.poseSHA&&selectedDay.indexSHA===selectedNight.indexSHA&&r.dayClose.surface.poseSHA===r.nightClose.surface.poseSHA;
  r.gates.postStockNav=r.postStock.nav?.length===841&&same(r.before.footprints,r.postStock.footprints);
  r.gates.stockBudget=all.every(f=>f.shrine.visual?.triangles===7084&&f.shrine.visual?.batches<=3&&f.shrine.visual?.newMaterials===0&&f.shrine.visual?.newTextures===0&&f.shrine.meshes.filter(m=>m.name.startsWith('Living Shrine preview /')&&m.enabled).every(m=>!m.pickable&&!m.collision&&countMatrix(m,M)===1));
  r.gates.autoPrep=prep.ready&&prep.calls===0&&Number.isFinite(r.prepObservation?.firstVisible)&&Number.isFinite(r.prepObservation?.ready)&&r.prepObservation.ready>=r.prepObservation.firstVisible&&(arm==='baseline'||(r.prepVisual?.rubbleSupportWarm?.warmed===r.prepVisual?.rubbleSupportWarm?.requested&&r.prepVisual?.rubbleSupportWarm?.missing===0&&Number.isFinite(r.prepVisual?.rubbleSupportWarm?.terrainIndexMs)&&Number.isFinite(r.prepVisual?.rubbleSupportWarm?.maxSliceMs)));
  r.status=Object.values(r.gates).every(Boolean)?'CONTROLLED_NATIVE_TECH_PASS_ART_PENDING':'HOLD';
 }catch(e){r.status='HOLD';r.error=String(e.stack||e);}finally{save();}
 return r;
}
