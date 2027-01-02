import {captureClassic} from '../../../scripts/capture-classic.mjs';
import {plan,issue,observe,sha} from '../../../scripts/player-spy.mjs';
import {writeFileSync} from 'node:fs';
import {join} from 'node:path';

async function hud(p,out,label){const b=await p.screenshot({path:join(out,label+'.png')});return {name:label+'.png',sha256:sha(b),resolution:[b.readUInt32BE(16),b.readUInt32BE(20)]};}
const sample=p=>p.evaluate(()=>({version:LAST_CITY_TEST.version,release:CLASSIC_RELEASE,lab:CLASSIC_LAB_BUILD,time,map:LAST_CITY_TEST.state().map,player:[player.x,player.y],cam:[cam.x,cam.y],focus:[cameraFocus.x,cameraFocus.y],zoom:cameraZoom,third:thirdPerson,phase:modernRenderer.info().dayNight?.phase,route:route.length,cameraFree,cameraGoal,alive:alive(player),hp:player.hp,score:score.slice(),backend:modernRenderer.info().api,rigs:modernRenderer.info().riggedHeroes}));
const phase=p=>p.evaluate(()=>window.ClassicDayNight?.sample(time,window.classicHUD?.dayNight||'dynamic')?.phase);
async function freeze(p){return p.evaluate(()=>{const old={freeze:freezeUntil,paused};freezeUntil=Number.MAX_SAFE_INTEGER;accumulator=0;return old;});}
async function draw(p){await p.evaluate(()=>{const old=paused;paused=true;try{drawFrame({});if(Math.abs(renderClock-time)>1e-6)throw Error('stock frame clock drift');}finally{paused=old;accumulator=0;}});}
async function tick(p,count){return p.evaluate(count=>{let steps=0;for(;steps<count&&!over;steps++){for(const a of heroes.concat(minions,camps,bosses,[cam]))rememberPose(a);if(pet.summoned)rememberPose(pet);update(tickDuration);freezeUntil=Number.MAX_SAFE_INTEGER;}accumulator=0;return {steps,time,over,phase:window.ClassicDayNight?.sample(time,window.classicHUD?.dayNight||'dynamic')?.phase};},count);}
export async function inspectLobby(p,out,r,save){
 const read=()=>p.evaluate(()=>({hero:selected,pet:companionFor(selected).id,sound:soundOn,page,version:LAST_CITY_TEST.version}));
 const tap=selector=>p.locator(selector+':visible').first().tap({timeout:8000});
 r.lobby={before:await read(),frames:[],checks:{}};
 const snap=async id=>r.lobby.frames.push(await hud(p,out,'lobby-'+id));
 await snap('home');
 async function check(id,fn){try{await fn();r.lobby.checks[id]='OBSERVED';}catch(e){r.lobby.checks[id]='HOLD '+e.message;}save();}
 await check('settings',async()=>{await tap('#lobby [data-page=settings]');await snap('settings');await tap('#lobbyAudio');const a=await read();if(a.sound===r.lobby.before.sound)throw Error('toggle did not update stock state');await tap('#lobbyAudio');if((await read()).sound!==r.lobby.before.sound)throw Error('sound state did not restore');await tap('#lobby [data-page=home]');});
 await check('hero',async()=>{const choice='#lobby [data-hero]';const cur=await p.locator(choice+'[aria-pressed=true]:visible').first().getAttribute('data-hero');await tap(choice+'[aria-pressed=false]');r.lobby.changedHero=await read();if(r.lobby.changedHero.hero===r.lobby.before.hero)throw Error('hero did not change');await snap('hero');await tap(choice+'[data-hero="'+cur+'"]');});
 await check('pet',async()=>{await tap('#lobby .lc-v2-companion');const choice='#lobby [data-companion]';const cur=await p.locator(choice+'[aria-pressed=true]:visible').first().getAttribute('data-companion');await tap(choice+'[aria-pressed=false]');r.lobby.changedPet=await read();if(r.lobby.changedPet.pet===r.lobby.before.pet)throw Error('pet did not change');await snap('pet');await tap(choice+'[data-companion="'+cur+'"]');await tap('#lobby [data-page=home]');});
 // Do not hide a failed interaction by resetting profile; attempt ordinary navigation.
 if(await p.locator('#lobby [data-page=home]:visible').count())await tap('#lobby [data-page=home]').catch(()=>{});
 r.lobby.after=await read();r.lobby.restored=r.lobby.after.hero===r.lobby.before.hero&&r.lobby.after.pet===r.lobby.before.pet&&r.lobby.after.sound===r.lobby.before.sound;
 save();
}
export async function inspectWorld(p,out,report,save){
 const r=report.spy={scope:'Native camera inspection, limited stock actor traversal, natural phase ticks; not full match, not art acceptance, not phone FPS',segments:[],shots:[],coverage:{},candidates:[],errors:[],remaining:['continuous all-map actor traversal','motion video','physical device ergonomics and FPS','artistic acceptance']};
 const ledger=new Map(),commit=report.integratedHead,run=report.run;
 const init=await freeze(p);r.initial=await sample(p);
 const candidate=(site,subject,rule,evidence)=>{const key=issue({map:r.initial.map,site,subject,rule});const row={run,commit,digest:sha(JSON.stringify(evidence))};if(observe(ledger,key,key,row,commit))r.candidates.push({key,observation:row,evidence,status:'PENDING_INDEPENDENT_REVIEW'});};
 async function frame(label,site,kind){await draw(p);const checkpoint={site,kind,actual:await sample(p),run,seed:report.seed};const f=await captureClassic(p,out,label,checkpoint,commit);f.hud=await hud(p,out,label+'-hud');r.shots.push(f);save();return f;}
 async function sector(site,zoom){await p.evaluate(({site,zoom})=>{setThirdPerson(false);cameraFree=true;cameraFocus={x:site.x,y:site.y};cameraZoom=cameraGoal=zoom;Object.assign(cam,{x:site.x,y:site.y});rememberPose(cam);updateCameraMode();}, {site,zoom});return frame('sector-'+site.id,site,'CONTROLLED_STOCK_CAMERA_NO_ACTOR_TELEPORT');}
 try{
  const sites=await p.evaluate(()=>{const z=[];for(let i=0;i<3;i++)for(let j=0;j<3;j++)z.push({id:'grid-'+i+'-'+j,x:S*(i+.5)/3,y:S*(j+.5)/3});return z;});
  // Retain PR225's genuine route validation, but only nine representative sectors
  // plus bridge/camp/base landmarks; avoid expensive all-grid A* in same task.
  const names=await p.evaluate(()=>[river.bridges,camps,bases].flatMap((rows,k)=>rows.map((a,i)=>({x:a.x,y:a.y,id:['bridge','camp','base'][k]+'-'+i}))));
  r.routePlan=await p.evaluate('('+plan.toString()+')({free,direct,route:findRoute},player,heroRadius(player),0,'+JSON.stringify([...sites,...names])+')');
  for(const x of r.routePlan)r.coverage[x.status]=(r.coverage[x.status]||0)+1;
  for(const site of sites){try{const f=await sector(site,.42);r.segments.push({id:site.id,status:'OBSERVED',kind:'camera-sector',actual:f.checkpoint.actual,frame:f.name});}catch(e){r.segments.push({id:site.id,status:'HOLD',error:e.message});}save();}
  // Stock return-to-hero and zoom controls are checked independently of movement.
  try{
   const before=await sample(p);await p.locator('#cameraFollow:visible').tap();await draw(p);const after=await sample(p);const f=await frame('return-to-hero',{id:'follow-player'},'STOCK_RETURN_BUTTON');r.segments.push({id:'return-to-hero',status:before.cameraFree&&!after.cameraFree?'OBSERVED':'HOLD',before,after,frame:f.name});
   const baseline=await sample(p);await p.locator('#zoomIn:visible').tap();await draw(p);const changed=await sample(p);const zoom=await frame('zoom-in',{id:'follow-player'},'STOCK_ZOOM_BUTTON');r.segments.push({id:'zoom-in',status:changed.cameraGoal>baseline.cameraGoal?'OBSERVED':'HOLD',before:baseline,after:changed,frame:zoom.name});
   await p.locator('#zoomOut:visible').tap();
  }catch(e){r.segments.push({id:'camera-and-zoom-controls',status:'HOLD',error:e.message});}
  save();
  // Real free-space route following, not camera teleport advertised as gameplay.
  await p.evaluate(()=>{returnCamera();route=[];target=null;});
  const walkSites=await p.evaluate(()=>{const legal=[];const start={x:player.x,y:player.y};for(const d of [180,320,480])for(let k=0;k<8;k++){const a=k*Math.PI/4,p={x:start.x+Math.cos(a)*d,y:start.y+Math.sin(a)*d};if(free(p.x,p.y,heroRadius(player))&&direct(start,p,heroRadius(player)))legal.push({id:'walk-'+d+'-'+k,...p,d});}return legal;});
  const unique=[...new Map(walkSites.map(x=>[x.d,x])).values()].slice(0,3);
  for(const goal of unique){
   const before=await sample(p);let path=null;
   try{
    path=await p.evaluate(goal=>{const p=findRoute(player,goal,heroRadius(player));if(!p?.length)return null;let prev=player;for(const w of p){if(!free(w.x,w.y,heroRadius(player))||!direct(prev,w,heroRadius(player)))return null;prev=w;}if(D(prev,goal)>1)return null;route=p;target=goal;return p.map(w=>({x:w.x,y:w.y}));},goal);
    if(!path)throw Error('valid stock route unavailable');
    for(let n=0;n<12;n++){await tick(p,60);const s=await sample(p);if(!s.alive||!s.route)break;}
    const after=await sample(p),distance=Math.hypot(after.player[0]-goal.x,after.player[1]-goal.y);const row={id:goal.id,before,after,path,goal,distance,status:distance<=28?'OBSERVED':after.alive?'HOLD':'NOT_OBSERVED_COMBAT_DEATH'};
    const f=await frame(goal.id,goal,'STOCK_PATH_FOLLOWING');row.frame=f.name;r.segments.push(row);
    if(row.status==='HOLD')candidate(goal.id,'player-route','goal-not-reached',{goal,before,after,distance,frame:f.name,sha256:f.sha256});
   }catch(e){r.segments.push({id:goal.id,status:'HOLD',before,path,error:e.message});}
   save();
  }
  await p.evaluate(()=>{route=[];target=null;returnCamera();});
  // Genuine in-game time progression; no changing time, lighting settings, HP or winner.
  // Short bounded chunking avoids PR225 monolithic full-match loop.
  const seen=new Set();for(let n=0;n<35;n++){
   const ph=await phase(p);
   if(ph&&!seen.has(ph)){seen.add(ph);const f=await frame('phase-'+ph,{id:'follow-player'},'NATURAL_PHASE_STOCK_TICKS');r.segments.push({id:'phase-'+ph,status:f.phase===ph?'OBSERVED':'HOLD',actual:f.checkpoint.actual,frame:f.name});save();}
   if(['dawn','day','sunset','night'].every(x=>seen.has(x)))break;
   const q=await tick(p,900);if(q.over)break;
  }
  r.phases=[...seen];
  // Actual existing control not covered by ultimate or shop tests: normal camera
  // follow ↔ third person via real button, and zoom input if present.
  const controlBefore=await sample(p);
  try{await p.locator('#thirdPersonCamera:visible').tap();await draw(p);const after=await sample(p);const f=await frame('third-person',{id:'follow-player'},'STOCK_CAMERA_BUTTON');r.segments.push({id:'third-person',status:after.third!==controlBefore.third?'OBSERVED':'HOLD',before:controlBefore,after,frame:f.name});await p.locator('#thirdPersonCamera:visible').tap();}catch(e){r.segments.push({id:'third-person',status:'HOLD',error:e.message});}
  try{await p.locator('#matchClose:visible').tap();const visible=await p.locator('#confirmExit:visible').isVisible();const screenshot=await hud(p,out,'leave-confirm');r.hudOnly=[screenshot];await p.locator('#cancelLeave:visible').tap();r.segments.push({id:'leave-cancel',status:visible&&!await p.locator('#confirmExit:visible').isVisible()?'OBSERVED':'HOLD',frame:screenshot.name});}catch(e){r.segments.push({id:'leave-cancel',status:'HOLD',error:e.message});}
  r.final=await sample(p);
 }catch(e){r.errors.push(e.stack||e.message);}
 finally{await p.evaluate(old=>{route=[];target=null;returnCamera();freezeUntil=old.freeze;paused=old.paused;accumulator=0;},init).catch(()=>{});save();}
 r.status=r.errors.length||r.segments.some(x=>x.status==='HOLD')||r.phases?.length!==4?'HOLD':'SEGMENTS_OBSERVED_PENDING_INDEPENDENT_ART';
 return r;
}
