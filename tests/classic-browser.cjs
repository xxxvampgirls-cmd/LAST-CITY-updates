// Release gate: supplementary tests start from the public UI and exercise actual hits.
if(process.env.CI){
 const {spawnSync}=require('node:child_process');
 const cases=[
  ['--test','tests/classic-stall-trace.test.mjs','tests/classic-render-detail.test.mjs','tests/classic-stable-fog.test.mjs','tests/classic-reset-shader-reuse.test.mjs','tests/classic-third-world-distance.test.mjs','tests/classic-third-distant-landmarks.test.mjs','tests/classic-battleground.cjs','tests/classic-fortress.mjs','tests/classic-lord-sanctuary.mjs','tests/classic-scarab-ruins.mjs','tests/classic-cyberwolf-foundry.mjs','tests/classic-plasma-reactor.mjs','tests/classic-neo-tokyo.mjs','tests/classic-tutorial.cjs','tests/classic-living-camps.mjs','tests/classic-living-respawn.cjs','tests/classic-hunter-drone.cjs','tests/classic-sakura-asset.cjs'],
  ['tests/classic-living-browser-regression.cjs'],
  ['--test','tests/classic-timed-lord.test.cjs'],
  ['tests/classic-lord-battlefield-browser.cjs'],
  ['tests/classic-battlefield-match-browser.cjs'],
  ['tests/classic-tower-dust-browser.cjs'],
  ['--test','tests/classic-day-night.test.mjs'],
  ['tests/classic-day-night-browser.cjs'],
  ['--test','tests/classic-duel.test.mjs'],
  ['tests/classic-duel-browser.cjs'],
  ['tests/classic-graphics-presets-browser.cjs'],
  ['tests/classic-premium-terrain-browser.cjs'],
  ['tests/classic-recall-readability-browser.cjs'],
  ['--test','tests/classic-bridges.test.cjs','tests/classic-bridge-debris.test.cjs','tests/classic-bridge-water.test.cjs'],
  ['tests/classic-bridge-browser.cjs'],
  ['--test','tests/classic-energy-golem.mjs'],
  ['tests/classic-energy-golem-browser.cjs'],
  ['--test','tests/classic-guardian-view.mjs'],
  ['tests/classic-guardian-browser.cjs'],
  ['tests/classic-shop-respawn-browser.cjs'],
  ['--test','tests/classic-smile.cjs'],
  ['tests/classic-smile-browser.cjs'],
  ['--test','tests/classic-ore-beetle-view.mjs'],
  ['tests/classic-ore-beetle-browser.cjs'],
  ['tests/classic-ninja-carry-browser.cjs'],
  ['--test','tests/classic-lava-material.mjs','tests/classic-energy-incandescence.mjs'],
  ['tests/classic-melee-keep.cjs'],
  ['tests/classic-first-match.cjs']
 ];
 for(const args of cases){
  const r=spawnSync(process.execPath,args,{stdio:'inherit',cwd:require('node:path').resolve(__dirname,'..')});
  if(r.status!==0){if(r.error)console.error(r.error);process.exit(r.status||1);}
 }
}
const fs=require('fs'),{chromium}=require('playwright-core'),assert=require('node:assert/strict');
const path=require('path'),root=path.resolve(__dirname,'../arena');
const server=require('http').createServer((req,res)=>{
 const f=path.resolve(root,'.'+decodeURI(req.url.split('?')[0]||'/').replace(/^\/$/,'/index.html'));
 if(!f.startsWith(root+path.sep)||!fs.existsSync(f)){res.writeHead(404);return res.end()}
 res.setHeader('Content-Type',({js:'text/javascript',mjs:'text/javascript',html:'text/html',css:'text/css',glb:'model/gltf-binary',png:'image/png'})[f.split('.').pop()]||'application/octet-stream');
 fs.createReadStream(f).on('error',()=>res.destroy()).pipe(res)
}).listen(8721,'127.0.0.1');server.unref()

;(async()=>{
 const browser=await chromium.launch({channel:process.platform==='win32'?'msedge':undefined,args:['--enable-unsafe-swiftshader','--no-first-run']});
 try{
 for(const touch of [false,true]){
  const id=touch?'phone':'desktop',errors=[];
  const p=await browser.newPage({viewport:touch?{width:844,height:390}:{width:1280,height:720},hasTouch:touch,isMobile:touch});
  p.on('pageerror',e=>{if(errors.length<4){errors.push(e.message);console.log(e.stack?.slice(0,400))}});
  p.on('console',m=>{const t=m.text();if(t.startsWith('[reset-audit]')||t.startsWith('[qa-readiness]'))console.log(t);else if(['warning','error'].includes(m.type()))console.log(t.slice(0,140))});
  await p.goto(new URL(touch?'?ronin=1':'?ronin=1&farview=1&farflora=1&farfloraAudit=1&resetCampLifecycle=1&stableFog=1',process.env.CLASSIC_URL||'http://127.0.0.1:8721/').href,{timeout:90000});
  if(process.env.CI)await p.evaluate(()=>{document.getElementById('classicQuality').value='Low'});
  // Commands below belong to Ronin. Fresh profiles may default to Mayk.
  await p.evaluate(()=>{selected=ROSTER.findIndex(h=>h.name==='Ронин');begin('classic',1)});
  await p.waitForFunction(()=>player?.spec?.name==='Ронин');
  await p.waitForFunction(()=>time>1&&modernRenderer?.info().roninMetrics?.clips===26,null,{timeout:90000});
  assert.equal(await p.evaluate(()=>modernRenderer.info().campArt.cyberwolfFoundries),2,'both Cyberwolf foundries must be submitted to Babylon');
  assert.equal(await p.evaluate(()=>modernRenderer.info().campArt.scarabRuins),2,'both Scarab ruins must be submitted to Babylon');
  assert.equal(await p.evaluate(()=>modernRenderer.info().campArt.plasmaReactors),2,'both plasma gardens must be submitted to Babylon');
  assert.equal(await p.evaluate(()=>modernRenderer.info().campArt.sanctuaries),1,'Sakura shrine not submitted to Babylon');
  console.log(id,await p.evaluate(()=>[player.name,player.lane,idx,modernRenderer.info()]));
  await p.screenshot({path:id+'.jpg'});
  const fps=await p.evaluate(async()=>{
   const frames=[],start=performance.now();let prev=start;
   while(prev-start<5000){await new Promise(requestAnimationFrame);let t=performance.now();frames.push(t-prev);prev=t}
   return [1000*frames.length/(prev-start),frames.sort((a,b)=>a-b)[Math.floor(frames.length*.95)]]
  });
  console.log(id,'fps/p95',fps);
  for(const [key,clip] of [['b','Block'],['v','DodgeBackward'],['q','Roll'],['r','SpinAttack']]){
   if(touch)await p.locator('[data-command="'+({b:'block',v:'dodge',q:'dash',r:'ult'})[key]+'"]').tap({timeout:15000});
   else await p.keyboard.press(key);
   await p.waitForFunction(expected=>modernRenderer.info().roninAction===expected,clip,{timeout:15000});
   console.log(key,await p.evaluate(()=>[player.motion,modernRenderer.info().roninAction]));
   await p.waitForFunction(()=>time>=player.motionUntil&&time>=player.cd&&!(player.dashMotion?.end>time),null,{timeout:30000})
  }
  await p.evaluate(()=>act('pet'));
  assert.ok(await p.evaluate(()=>pet.summoned));
  if(!touch){
   const pos=await p.evaluate(()=>[player.x,player.y]);
   await p.keyboard.down('w');await p.waitForFunction(([x,y])=>Math.hypot(player.x-x,player.y-y)>5,pos);await p.keyboard.up('w');
   assert.ok(await p.evaluate(([x,y])=>Math.hypot(player.x-x,player.y-y)>5&&free(player.x,player.y),pos));
   await p.mouse.wheel(0,-180);await p.waitForTimeout(450)
  }
  await p.locator('#lcRadar').click();
  await p.waitForFunction(()=>cameraFree);await p.screenshot({path:id+'-river.jpg'});
  assert.ok(await p.evaluate(()=>cameraFree));await p.evaluate(()=>{returnCamera();player.lv=12});
  await p.waitForFunction(()=>modernRenderer.info().roninMetrics.level===100);
  await p.screenshot({path:id+'100.jpg'});
  if(!touch){
   // LAB trial: compare the real distant static shell against normal gameplay range.
   const beforeFar=await p.evaluate(()=>({paused,zoom:cameraZoom,yaw:thirdYaw,goal:thirdYawGoal}));
   await p.evaluate(()=>{window.farSceneryPreviewEnabled=false;paused=true;cameraZoom=cameraGoal=.78;setThirdPerson(true);const enemy=bases.find(b=>b.team!==side);thirdYaw=thirdYawGoal=Math.atan2(enemy.y-player.y,enemy.x-player.x);thirdPose=null;});
   await p.waitForFunction(()=>modernRenderer?.info().farView?.enabled,null,{timeout:30000});
   await p.evaluate(async()=>{for(let i=0;i<4;i++)await new Promise(requestAnimationFrame)});
   // Capture actual rendered scene, suppress only the identical overlay canvas in both frames.
   await p.evaluate(()=>{document.getElementById('game').style.visibility='hidden'});
   const baseFlora=await p.evaluate(()=>({stats:modernRenderer.info().farScenery,draws:modernRenderer.info().drawCalls,indices:modernRenderer.info().activeIndices,camera:modernRenderer.info().cameraPosition}));
   await p.screenshot({path:'desktop-farflora-before.jpg'});
   await p.evaluate(()=>{window.farSceneryPreviewEnabled=true});
   await p.waitForFunction(()=>modernRenderer.info().farScenery?.some(x=>x.count>0),null,{timeout:30000});
   await p.evaluate(async()=>{for(let i=0;i<4;i++)await new Promise(requestAnimationFrame)});
   const flora=await p.evaluate(()=>({stats:modernRenderer.info().farScenery,draws:modernRenderer.info().drawCalls,indices:modernRenderer.info().activeIndices,camera:modernRenderer.info().cameraPosition}));
   console.log('farflora comparison',JSON.stringify({before:baseFlora,after:flora}));
   assert.ok(baseFlora.stats.every(x=>!x.active&&x.count===0));assert.ok(flora.stats.some(x=>x.active&&x.count>0));
   assert.ok(flora.stats.filter(x=>x.active).length<=3&&flora.stats.reduce((n,x)=>n+x.triangles,0)<=24000);
   await p.screenshot({path:'desktop-farflora-after.jpg'});
   await p.evaluate(()=>{document.getElementById('game').style.visibility=''});
   await p.screenshot({path:'desktop-farview-distant.jpg'});
   const far=await p.evaluate(()=>modernRenderer.info().farView);console.log('farview',far);
   assert.equal(far.combatFar,1350);assert.ok(far.renderFar>4200);assert.ok(far.shown.length>=1&&far.shown.length<=2,'expected real far citadel anchor');
   await p.evaluate(b=>{setThirdPerson(false);paused=b.paused;cameraZoom=cameraGoal=b.zoom;thirdYaw=b.yaw;thirdYawGoal=b.goal},beforeFar);
   await p.waitForFunction(()=>!modernRenderer.info().farView?.enabled&&modernRenderer.info().farView?.shown.length===0&&modernRenderer.info().farScenery.every(x=>!x.active&&x.count===0));
   // Actual native camera transition trace; no synthetic timing or hardware FPS assertion.
   const cameraDetails=await p.evaluate(async()=>{
    const {summarizeRenderDetail}=await import('./classic-render-detail.mjs?v=0467detail1'),prior={paused,zoom:cameraZoom,goal:cameraGoal,yaw:thirdYaw,yawGoal:thirdYawGoal},rows=[];
    try{paused=true;cameraZoom=cameraGoal=.78;
      for(const mode of [false,true,false,true,false]){
        setThirdPerson(mode);thirdPose=null;const phase={simEnd:performance.now(),renderDetail:{}};drawFrame(phase.renderDetail);phase.drawEnd=performance.now();
        const stat=modernRenderer.info(),s=BABYLON.EngineStore.LastCreatedScene;rows.push({mode:stat.cameraMode,resolution:stat.resolution,drawMs:phase.drawEnd-phase.simEnd,renderStages:summarizeRenderDetail(phase),fogMode:s.fogMode,fogStart:s.fogStart,fogEnd:s.fogEnd});
      }
    }finally{setThirdPerson(false);paused=prior.paused;cameraZoom=prior.zoom;cameraGoal=prior.goal;thirdYaw=prior.yaw;thirdYawGoal=prior.yawGoal;thirdPose=null;}
    return rows;
   });
   console.log('[camera-detail]',JSON.stringify(cameraDetails));
   assert.deepEqual(cameraDetails.map(q=>q.mode),[1,0,1,0,1]); // Babylon ortho=1, perspective=0.
   for(const row of cameraDetails){const q=row.renderStages;assert.ok(q,'native render detail present');assert.ok(q.sceneRenderMs>=0);const sum=['drawBeforeEngineMs','engineSetupMs','resizeMs','cameraMs','distanceHorizonMs','worldPrepMs','actorPrepMs','sceneRenderMs','engineTailMs','drawAfterEngineMs'].reduce((n,k)=>n+q[k],0);assert.ok(Math.abs(sum-row.drawMs)<.001,'exclusive native stages');}
   assert.equal(new Set(cameraDetails.map(q=>q.fogMode)).size,1,'fog shader mode stays constant across native camera switches');
   assert.ok(cameraDetails.every(q=>q.fogMode===3),'native LINEAR fog remains prepared');
   assert.ok(cameraDetails.filter(q=>q.mode===1).every(q=>q.fogStart>=100000),'overhead fog neutral beyond render extent');
   assert.ok(cameraDetails.filter(q=>q.mode===0).every(q=>q.fogStart<100000&&q.fogEnd<100000),'perspective fog range retained');
   // One actual full-scene visual parity probe. Temporarily bypass game draw loop,
   // not gameplay state; render the same frozen overhead scene with original NONE
   // and neutral LINEAR, then restore candidate (including authored fog bounds).
   const fogParity=await p.evaluate(async()=>{
    const prev={paused,rotateBlocked},s=BABYLON.EngineStore.LastCreatedScene,e=s.getEngine();
    let old;const ready=()=>Promise.race([s.whenReadyAsync(),new Promise((_,fail)=>setTimeout(()=>fail(Error('fog parity readiness timeout')),20000))]);
    const draw=async mode=>{s.fogMode=mode;s.render(true,true);await ready();s.render(true,true);return new Uint8Array(await e.readPixels(0,0,e.getRenderWidth(),e.getRenderHeight()));};
    let a,b,c;try{paused=true;setThirdPerson(false);drawFrame(null);rotateBlocked=true;old={mode:s.fogMode,start:s.fogStart,end:s.fogEnd};
      a=await draw(BABYLON.Scene.FOGMODE_LINEAR);b=await draw(BABYLON.Scene.FOGMODE_NONE);c=await draw(BABYLON.Scene.FOGMODE_LINEAR);
      let changed=0,control=0,max=0;for(let i=0;i<a.length;i+=4){let delta=0,drift=0;for(let j=0;j<3;j++){delta=Math.max(delta,Math.abs(a[i+j]-b[i+j]));drift=Math.max(drift,Math.abs(a[i+j]-c[i+j]));}changed+=delta>8;control+=drift>8;max=Math.max(max,delta);}
      return {pixels:a.length/4,changed,control,max,resolution:[e.getRenderWidth(),e.getRenderHeight()]};
    }finally{if(old){s.fogMode=old.mode;s.fogStart=old.start;s.fogEnd=old.end;}rotateBlocked=prev.rotateBlocked;paused=prev.paused;}
   });
   console.log('[stable-fog-parity]',JSON.stringify(fogParity));assert.ok(fogParity.pixels>1000);assert.ok(fogParity.control<=fogParity.pixels*.001,'same-scene control stable');assert.ok(fogParity.changed<=fogParity.pixels*.001,'neutral overhead fog full game pixel parity');
   const actions=await p.evaluate(()=>{
    player.cd=0;const enemy=heroes.find(h=>h.team!==side);
    enemy.x=player.x+24;enemy.y=player.y;
    const hp=enemy.hp,clips=[];
    for(let i=0;i<3;i++){
     attack(player,enemy,10);clips.push(player.motion);time+=.91;resolveHits()
    }
    lockedTarget=enemy;classicCommand('heavy');clips.push(player.motion);
    time+=1;resolveHits();hit(enemy,player,10000);clips.push(player.motion);
    time+=7.1;update(.05);clips.push(player.motion);return [clips,enemy.hp<hp]
   });
   console.log(actions);
   assert.deepEqual(actions,[['Attack01','Attack02','Attack03','JumpAttack','Death','Respawn'],true]);
   // Diagnose the actual reset failure without relaxing the readiness timeout.
   console.log('[reset-audit] pre-reset retention',JSON.stringify(await p.evaluate(()=>modernRenderer.info().shaderRetention)));
   await p.evaluate(require('./classic-reset-readiness-audit.cjs'));
   await p.evaluate(require('./classic-scene-readiness-observer.cjs'),{});
   await p.evaluate(()=>reset(0));
   await p.waitForFunction(()=>!assetLoading&&time>.25);
   console.log('[qa-readiness] complete',JSON.stringify(await p.evaluate(()=>window.__qaReadiness.stop())));
   assert.equal(await p.evaluate(()=>modernRenderer.info().riggedHeroes),10);
   assert.equal(await p.evaluate(()=>modernRenderer.info().campArt.sanctuaries),1);
   console.log('[reset-audit] complete',JSON.stringify(await p.evaluate(()=>({trace:window.__finishResetReadinessAudit?.(),retention:modernRenderer.info().shaderRetention}))));
   const result=await p.evaluate(()=>{player.lane??=1;
    for(let i=0;i<72000&&!over;i++){
     update(.05);if(alive(player)&&!over)bot(player,.05);
    }
    return {time,over,score,bases:bases.map(b=>b.hp),fx:fx.length,heroes:heroes.length}
   });console.log(result);assert.ok(result.over);
  }
  await p.close();assert.deepEqual(errors,[]);
 }
 // Run the new LAB path after both unmodified baseline gates.
 if(process.env.CI||process.env.NEXT_CONTROLS)for(const phase of [7,8]){
  const p=await browser.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true,recordVideo:{dir:'combat-video',size:{width:844,height:390}}});
  const video=p.video();
  const errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.goto(new URL(phase===8?'/' : '?phase8=0',process.env.CLASSIC_URL||'http://127.0.0.1:8721/').href,{timeout:90000});
  await p.evaluate(()=>{document.getElementById('classicQuality').value='Low';selected=3;begin('classic',1)});
  await p.waitForFunction(()=>time>1&&nextControls&&phase3&&ultimateAimReady(),null,{timeout:120000});
  const info=await p.evaluate(()=>({heroes:heroes.length,hero:player.spec.name,cone:ultimateAimDirectional(),time}));
  console.log('[next-controls] ready',info);assert.equal(info.heroes,10);
  const b=p.locator('[data-skill="ult"]').first();
  const shot=async label=>p.screenshot({path:'sakura-p'+phase+'-'+label+'.jpg',quality:91});
  assert.equal(await p.evaluate(()=>phase4),true);
  await shot('day');
  const riverView=await p.evaluate(()=>{
   const river=window.BABYLON?.EngineStore.LastCreatedScene?.getMeshByName('river of lanterns');
   if(!river)return null;
   const pos=river.getVerticesData('position'),i=Math.floor(pos.length/3*.42)*3;
   cameraFree=true;cameraFocus={x:pos[i],y:pos[i+2]};Object.assign(cam,cameraFocus);
   return {jade:!!river.metadata?.nextTide,x:cam.x,y:cam.y};
  });
  console.log('[river view]',phase,riverView);
  if(riverView){
   assert.equal(riverView.jade,true);
   await p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))));
   await shot('river');
   await p.evaluate(()=>{cameraFree=false;cam.x=player.x;cam.y=player.y});
  }
  const layout=await p.evaluate(()=>Array.from(document.querySelectorAll('button[data-skill]'),b=>{
   const r=b.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;
   return {skill:b.dataset.skill,x,y,width:r.width,height:r.height,enabled:!b.disabled,clear:b.contains(document.elementFromPoint(x,y))};
  }));
  console.log('[sakura controls]',phase,JSON.stringify(layout));
  const r=await b.boundingBox();assert(r&&r.width>0);
  if(phase===8){
   await p.mouse.move(r.x+r.width/2,r.y+r.height/2);await p.mouse.down();
   const cancel=await p.evaluate(()=>{const r=ultimateAimCancelTarget.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2,w:r.width}});
   assert.ok(cancel.w>0);
   await p.mouse.move(cancel.x,cancel.y,{steps:3});await shot('cancel');await p.mouse.up();
   assert.ok(await p.evaluate(()=>!ultimateAimGesture&&player.ult<=time));
  }
  await p.mouse.move(r.x+r.width/2,r.y+r.height/2);await p.mouse.down();
  await p.mouse.move(r.x-45,r.y+20,{steps:3});
  await p.waitForFunction(()=>ultimateAimGesture?.dragged,null,{timeout:5000});
  await shot('aim');await p.mouse.up();
  await p.waitForFunction(()=>player.ult>time&&castDurations.has(player),null,{timeout:5000});
  await shot('cast');
  await p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))));
  await shot('wave');
  await p.evaluate(()=>{const n=document.getElementById('classicDayNight');n.value='night';n.dispatchEvent(new Event('change'))});
  await p.waitForFunction(()=>window.classicHUD.dayNight==='night',null,{timeout:5000});
  await p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))));
  await shot('night');
  if(phase===7){await p.close();await video.saveAs('sakura-p7.webm');assert.deepEqual(errors,[]);continue}
  for(const item of layout.filter(x=>x.enabled&&x.clear&&x.skill!=='ult')){
   const button=p.locator('button[data-skill="'+item.skill+'"]').first();
   if(await button.isEnabled())await button.tap({timeout:5000});
  }
  await shot('actions');
  const result=await p.evaluate(()=>{
   const cast=player.ult;
   for(let i=0;i<72000&&!over;i++){update(.05);if(alive(player)&&!over)bot(player,.05)}
   return {time,over,score,cast,bases:bases.map(b=>b.hp),heroes:heroes.length}
  });
  console.log('[next-controls] match',result);assert.ok(result.over);assert.deepEqual(errors,[]);
  await p.close();await video.saveAs('sakura-p8.webm');
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})


