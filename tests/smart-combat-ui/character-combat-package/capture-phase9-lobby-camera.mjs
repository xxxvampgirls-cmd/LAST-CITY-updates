// Focused retry from Player Spy 53281859993: only previously missing controls.
// Actual landscape 190.0 ordinary UI; no scene reload after ready, no media/audio
// workaround, no forced state changes to camera/hero/pet, no prior sector replay.
import {join} from 'node:path';
import {createHash} from 'node:crypto';
const sha=b=>createHash('sha256').update(b).digest('hex');
async function shot(p,out,name){const b=await p.screenshot({path:join(out,name+'.png'),animations:'allow'});return {name:name+'.png',sha256:sha(b),resolution:[b.readUInt32BE(16),b.readUInt32BE(20)]};}
const lobbyState=p=>p.evaluate(()=>({hero:selected,persistedHero:profile.hero,pet:companionFor(selected).id,sound:soundOn,audioPending:$('soundToggle').dataset.audioPending,audioReady:classicAudioReady(),soundPressed:$('soundToggle').getAttribute('aria-pressed'),page,dayNight:classicHUD.dayNight,fps:classicHUD.limit,quality:classicHUD.quality,daySaved:localStorage.getItem('classic.dayNight'),fpsSaved:localStorage.getItem('classic.fps'),version:LAST_CITY_TEST.version}));
const tap=async(p,selector,opts={})=>p.locator(selector+':visible').first().tap({timeout:8000,...opts});
async function home(p){const s=await lobbyState(p);if(s.page==='home')return;await tap(p,'#lobby [data-page=home]');await p.waitForFunction(()=>page==='home',null,{timeout:8000});}
const waitPage=(p,name)=>p.waitForFunction(v=>page===v,name,{timeout:8000});
export async function inspectMissingLobby(p,out,report,save){
 const r=report.lobby={scope:'Stock settings day/night and frame cap; lobby portrait and pet selection/restoration. Audio playback explicitly unobserved because media blocked.',frames:[],errors:[],gates:{}};
 r.initial=await lobbyState(p);
 async function capture(name){const f=await shot(p,out,name);r.frames.push(f);save();return f;}
 async function attempt(id,fn,cleanup){try{await home(p);await fn();}catch(e){r.errors.push({id,error:e.stack||e.message});r.gates[id]=false;}finally{try{if(cleanup)await cleanup();await home(p);}catch(e){r.errors.push({id:id+'-cleanup',error:e.message});r.gates[id]=false;}save();}}
 // The old fixture first tap expected mute immediately. This is intentionally
 // not the stock behavior while enabled menu audio waits for unlock.
 r.audio={status:'NOT_OBSERVED_BLOCKED_MEDIA',reason:'classicAudioReady() requires running AudioContext AND menuPlaying() outside match. Runner blocks all music/media; first enabled pending tap intentionally attempts unlock rather than toggling.',initial:{sound:r.initial.sound,pending:r.initial.audioPending,ready:r.initial.audioReady,pressed:r.initial.soundPressed},physicalAudioNotClaimed:true};
 await attempt('settings',async()=>{
  await tap(p,'#lobby [data-page=settings]');await waitPage(p,'settings');
  r.settings={before:await lobbyState(p)};
  const mode=r.settings.before.dayNight==='night'?'day':'night',limit=r.settings.before.fps===60?'90':'60';
  await p.locator('#lobbyDayNight:visible').selectOption(mode,{timeout:8000});await p.locator('#lobbyFPS:visible').selectOption(limit,{timeout:8000});
  await p.waitForFunction(({mode,limit})=>classicHUD.dayNight===mode&&classicHUD.limit===Number(limit),{mode,limit},{timeout:8000});
  r.settings.changed=await lobbyState(p);r.settings.changedFrame=await capture('retry-settings-changed');
  await p.locator('#lobbyDayNight:visible').selectOption(r.settings.before.dayNight,{timeout:8000});
  await p.locator('#lobbyFPS:visible').selectOption(String(r.settings.before.fps),{timeout:8000});
  r.settings.restored=await lobbyState(p);r.settings.restoredFrame=await capture('retry-settings-restored');
  r.gates.settings=r.settings.changed.dayNight===mode&&r.settings.changed.daySaved===mode&&r.settings.changed.fps===Number(limit)&&r.settings.changed.fpsSaved===limit&&r.settings.restored.dayNight===r.settings.before.dayNight&&r.settings.restored.fps===r.settings.before.fps&&r.settings.restored.quality===r.settings.before.quality;
 },async()=>{if((await lobbyState(p)).page==='settings'){await p.locator('#lobbyDayNight:visible').selectOption(r.initial.dayNight,{timeout:8000});await p.locator('#lobbyFPS:visible').selectOption(String(r.initial.fps),{timeout:8000});}});
 await attempt('hero',async()=>{
  const sel='#lobby .lc-roster-strip button[data-hero]',current=await p.locator(sel+'[aria-pressed=true]:visible').first().getAttribute('data-hero',{timeout:8000}),other=await p.locator(sel+'[aria-pressed=false]:visible').first().getAttribute('data-hero',{timeout:8000});
  if(current===null||other===null||!/^[0-9]+$/.test(current+other))throw Error('actual portrait selectors unavailable');
  r.hero={before:await lobbyState(p),current:Number(current),other:Number(other)};
  await tap(p,sel+'[data-hero="'+other+'"]');await p.waitForFunction(v=>selected===v&&profile.hero===v,Number(other),{timeout:8000});
  r.hero.changed=await lobbyState(p);r.hero.pressedChanged=await p.locator(sel+'[data-hero="'+other+'"]').getAttribute('aria-pressed');r.hero.changedFrame=await capture('retry-hero-changed');
  await tap(p,sel+'[data-hero="'+current+'"]');await p.waitForFunction(v=>selected===v&&profile.hero===v,Number(current),{timeout:8000});
  r.hero.restored=await lobbyState(p);r.hero.pressedRestored=await p.locator(sel+'[data-hero="'+current+'"]').getAttribute('aria-pressed');r.hero.restoredFrame=await capture('retry-hero-restored');
  r.gates.hero=r.hero.changed.hero===r.hero.other&&r.hero.changed.persistedHero===r.hero.other&&r.hero.changed.page==='home'&&r.hero.pressedChanged==='true'&&r.hero.restored.hero===r.hero.current&&r.hero.restored.persistedHero===r.hero.current&&r.hero.pressedRestored==='true';
 },async()=>{await home(p);if((await lobbyState(p)).hero!==r.initial.hero)await tap(p,'#lobby .lc-roster-strip button[data-hero="'+r.initial.hero+'"]');});
 await attempt('pet',async()=>{
  await tap(p,'#lobby .lc-v2-companion');await waitPage(p,'pets');
  const sel='#lobby .lc-companion-picker button[data-companion]',current=await p.locator(sel+'[aria-pressed=true]:visible').first().getAttribute('data-companion',{timeout:8000}),other=await p.locator(sel+'[aria-pressed=false]:visible').first().getAttribute('data-companion',{timeout:8000});
  if(!current||!other||!/^[-a-z0-9_]+$/i.test(current+other))throw Error('actual companion selectors unavailable');
  r.pet={before:await lobbyState(p),current,other};
  await tap(p,sel+'[data-companion="'+other+'"]');await p.waitForFunction(v=>companionFor(selected).id===v,other,{timeout:8000});
  r.pet.changed=await lobbyState(p);r.pet.pressedChanged=await p.locator(sel+'[data-companion="'+other+'"]').getAttribute('aria-pressed');r.pet.changedFrame=await capture('retry-pet-changed');
  await tap(p,sel+'[data-companion="'+current+'"]');await p.waitForFunction(v=>companionFor(selected).id===v,current,{timeout:8000});
  r.pet.restored=await lobbyState(p);r.pet.pressedRestored=await p.locator(sel+'[data-companion="'+current+'"]').getAttribute('aria-pressed');r.pet.restoredFrame=await capture('retry-pet-restored');
  r.gates.pet=r.pet.changed.pet===other&&r.pet.changed.hero===r.initial.hero&&r.pet.pressedChanged==='true'&&r.pet.restored.pet===current&&r.pet.pressedRestored==='true';
 },async()=>{if((await lobbyState(p)).page==='pets'&&(await lobbyState(p)).pet!==r.initial.pet)await tap(p,'#lobby .lc-companion-picker button[data-companion="'+r.initial.pet+'"]');});
 r.final=await lobbyState(p);r.restored=r.final.page==='home'&&r.final.hero===r.initial.hero&&r.final.pet===r.initial.pet&&r.final.dayNight===r.initial.dayNight&&r.final.fps===r.initial.fps&&r.final.quality===r.initial.quality&&r.final.sound===r.initial.sound;
 r.status=Object.values(r.gates).length===3&&Object.values(r.gates).every(Boolean)&&r.restored&&!r.errors.length?'OBSERVED_SETTINGS_HERO_PET_AUDIO_NOT_OBSERVED':'HOLD';
 save();
}
// Independent art rejection was specifically for the stock free-swing notice
// overlapping Lord. This captures the *same actual event*, not DOM injection.
async function inspectActualNotice(p,out,report,save){
 const r=report.noticeArt={scope:'Actual stock short attack touch from legal initial spawn, current Lord HUD. No manual notice, text assignment, forced event, target relocation or damage mutation.',status:'HOLD',errors:[]};
 const state=()=>p.evaluate(()=>{
  const n=$('battleNotice'),l=$('lcLordObjective'),rect=e=>{const r=e.getBoundingClientRect();return {left:r.left,right:r.right,top:r.top,bottom:r.bottom,width:r.width,height:r.height};},visible=e=>{const s=getComputedStyle(e),r=e.getBoundingClientRect();return !e.hidden&&s.display!=='none'&&s.visibility!=='hidden'&&r.width>0&&r.height>0;},z=chooseTarget(),b=bases[player.team];
  const nr=rect(n),lr=rect(l);
  return {time,version:CLASSIC_RELEASE,lab:CLASSIC_LAB_BUILD,viewport:[innerWidth,innerHeight],dpr:devicePixelRatio,inMatch,backend:modernRenderer.info().api,rigs:modernRenderer.info().riggedHeroes,spawn:{x:player.x,y:player.y,team:player.team,hp:player.hp,legal:free(player.x,player.y,heroRadius(player)),distanceToOwnBase:D(player,b),ready:player.cd<=time,alive:alive(player),locked:targetLegal(lockedTarget)?lockedTarget.kind:null,stockTarget:z?{kind:z.kind,x:z.x,y:z.y,distance:D(player,z)}:null},cooldown:player.cd,swing:player.swing,attackHeld,noticeUntil,notice:{text:n.textContent,visible:visible(n)&&n.classList.contains('visible'),opacity:Number(getComputedStyle(n).opacity),battlefield:n.classList.contains('lc-battlefield-notice'),rect:nr},lord:{text:l.textContent.trim(),visible:visible(l),state:l.dataset.state,rect:lr},guideHidden:$('lcGuide').hidden,gap:lr.left-nr.right,overlap:Math.max(0,Math.min(nr.right,lr.right)-Math.max(nr.left,lr.left))*Math.max(0,Math.min(nr.bottom,lr.bottom)-Math.max(nr.top,lr.top))};
 });
 try{
  r.before=await state();const b=r.before;
  if(!b.inMatch||b.backend!=='WebGL'||b.rigs!==10||!b.spawn.legal||!b.spawn.alive||!b.spawn.ready||b.spawn.locked||b.spawn.stockTarget||!b.guideHidden||!b.lord.visible||b.spawn.distanceToOwnBase>300)throw Error('genuine initial no-nearby-target spawn witness unavailable; no forced attack or notice');
  await tap(p,'#stage [data-skill="hit"]');
  await p.waitForFunction(()=>{const n=$('battleNotice');return n.classList.contains('visible')&&n.textContent==='Нет цели рядом · подойди к врагу'&&Number(getComputedStyle(n).opacity)>=.95;},null,{timeout:8000});
  r.after=await state();const a=r.after;
  r.frame=await shot(p,out,'art-actual-no-target-notice-lord');
  r.afterFrame=await state();
  r.gates={actualAttack:a.time===b.time&&a.cooldown>b.cooldown&&a.swing>a.time&&a.noticeUntil>a.time&&a.noticeUntil>b.noticeUntil&&!a.attackHeld,actualNotice:a.notice.text==='Нет цели рядом · подойди к врагу'&&a.notice.visible&&a.notice.opacity>=.95&&!a.notice.battlefield,actualLord:a.lord.visible&&a.lord.text.length>0&&!!a.lord.state,unchangedActor:a.spawn.legal&&a.spawn.x===b.spawn.x&&a.spawn.y===b.spawn.y&&a.spawn.hp===b.spawn.hp,layoutGap:a.gap>=8&&a.overlap===0,frameParity:r.afterFrame.time===a.time&&r.afterFrame.notice.text===a.notice.text&&r.afterFrame.lord.visible&&r.afterFrame.gap>=8&&r.afterFrame.overlap===0&&r.frame.resolution[0]===Math.round(a.viewport[0]*a.dpr)&&r.frame.resolution[1]===Math.round(a.viewport[1]*a.dpr)};
  r.status=Object.values(r.gates).every(Boolean)?'ACTUAL_NOTICE_LAYOUT_PASS_PENDING_ART_REVIEW':'HOLD';
 }catch(e){r.errors.push(e.stack||e.message);}
 save();
}
export async function inspectMissingCamera(p,out,report,save){
 const q=report.camera={scope:'Actual landscape radar pan, expand collapsed camera panel, follow return, zoom in/out, collapse; no direct camera edits',frames:[],errors:[],gates:{}};
 const state=()=>p.evaluate(()=>({time,player:{x:player.x,y:player.y},world:S,free:cameraFree,focus:{...cameraFocus},cam:{x:cam.x,y:cam.y},goal:cameraGoal,zoom:cameraZoom,expanded:$('cameraControls').classList.contains('expanded'),aria:$('cameraToggle').getAttribute('aria-expanded'),text:$('cameraFollow').textContent,third:thirdPerson,ready:cameraInputAllowed(),rigs:modernRenderer.info().riggedHeroes,backend:modernRenderer.info().api}));
 async function capture(name){const f=await shot(p,out,name);q.frames.push(f);save();return f;}
 let oldFreeze=null;
 try{
  oldFreeze=await p.evaluate(()=>{const f=freezeUntil;freezeUntil=Number.MAX_SAFE_INTEGER;accumulator=0;return f;});
  await inspectActualNotice(p,out,report,save);
  q.before=await state();q.gates.initialCollapsed=q.before.ready&&!q.before.expanded&&q.before.aria==='false'&&await p.locator('#cameraToggle').isVisible()&&!await p.locator('#cameraFollow').isVisible()&&!await p.locator('#zoomIn').isVisible();
  if(!q.gates.initialCollapsed)throw Error('actual collapsed landscape controls not available');
  q.collapsedFrame=await capture('retry-camera-collapsed');
  // Actual pointer/touch via existing radar; choose a far region from hero.
  const radar=await p.locator('#lcRadar').boundingBox();if(!radar)throw Error('visible radar missing');
  const normalized={x:q.before.player.x>q.before.world/2?.20:.80,y:q.before.player.y>q.before.world/2?.20:.80};
  q.radarTarget={x:q.before.world*normalized.x,y:q.before.world*normalized.y,box:radar};
  await p.locator('#lcRadar').tap({position:{x:radar.width*normalized.x,y:radar.height*normalized.y},timeout:8000});
  await p.waitForFunction(()=>cameraFree,null,{timeout:8000});q.panned=await state();q.gates.radarPan=q.panned.free&&Math.hypot(q.panned.focus.x-q.radarTarget.x,q.panned.focus.y-q.radarTarget.y)<q.before.world*.035&&Math.hypot(q.panned.focus.x-q.before.player.x,q.panned.focus.y-q.before.player.y)>q.before.world*.20&&q.panned.time===q.before.time;
  q.panFrame=await capture('retry-camera-radar-pan');
  await tap(p,'#cameraToggle');await p.waitForFunction(()=>$('cameraControls').classList.contains('expanded'),null,{timeout:8000});q.open=await state();q.gates.expand=q.open.expanded&&q.open.aria==='true'&&await p.locator('#cameraFollow').isVisible()&&await p.locator('#zoomIn').isVisible()&&await p.locator('#zoomOut').isVisible();q.openFrame=await capture('retry-camera-expanded');
  await tap(p,'#cameraFollow');await p.waitForFunction(()=>!cameraFree,null,{timeout:8000});q.follow=await state();q.gates.follow=q.panned.free&&!q.follow.free&&Math.hypot(q.follow.cam.x-q.follow.player.x,q.follow.cam.y-q.follow.player.y)<1&&q.follow.time===q.before.time;q.followFrame=await capture('retry-camera-follow');
  // With hero-follow restored, verify zoom actual stock +.20/-.20 and state
  // conservation. The button is expanded; no forced DOM reveal.
  const z0=q.follow.goal;await tap(p,'#zoomIn');q.plus=await state();q.plusFrame=await capture('retry-camera-zoom-in');await tap(p,'#zoomOut');q.minus=await state();q.minusFrame=await capture('retry-camera-zoom-out');
  q.gates.zoom=Math.abs(q.plus.goal-Math.min(1,z0+.20))<1e-6&&Math.abs(q.minus.goal-Math.max(0,q.plus.goal-.20))<1e-6&&Math.abs(q.minus.goal-z0)<1e-6&&q.plus.goal>z0&&!q.plus.free&&!q.minus.free&&q.minus.time===q.before.time;
  await tap(p,'#cameraToggle');q.after=await state();q.gates.collapse=!q.after.expanded&&q.after.aria==='false'&&!await p.locator('#cameraFollow').isVisible()&&!await p.locator('#zoomIn').isVisible();q.afterFrame=await capture('retry-camera-final-collapsed');
  q.gates.nativeMatch=[q.before,q.panned,q.open,q.follow,q.plus,q.minus,q.after].every(s=>s.rigs===10&&s.backend==='WebGL'&&s.time===q.before.time&&Math.hypot(s.player.x-q.before.player.x,s.player.y-q.before.player.y)<1);
 }catch(e){q.errors.push(e.stack||e.message);}
 finally{if(oldFreeze!==null)await p.evaluate(v=>{freezeUntil=v;accumulator=0;},oldFreeze).catch(()=>{});save();}
 q.status=Object.values(q.gates).length===7&&Object.values(q.gates).every(Boolean)&&!q.errors.length?'OBSERVED_LANDSCAPE_CAMERA_CONTROLS':'HOLD';save();
}
