const {chromium}=require('playwright-core'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
(async()=>{const browser=await chromium.launch({executablePath:path.resolve('.local-browsers/chrome-linux/headless_shell'),headless:true,args:['--no-sandbox','--enable-unsafe-swiftshader','--disable-dev-shm-usage'],proxy:process.env.HTTPS_PROXY?{server:process.env.HTTPS_PROXY}:undefined});try{
 const page=await browser.newPage({viewport:{width:832,height:384},deviceScaleFactor:1,isMobile:true,hasTouch:true,ignoreHTTPSErrors:true});const errors=[];page.on('pageerror',e=>{errors.push(e.message);console.log('PAGEERROR',e.message)});
 await page.addInitScript(()=>{Element.prototype.requestFullscreen=async()=>{};localStorage.setItem('last-city-profile-v03',JSON.stringify({hero:1,map:0,tutorial:'complete'}));localStorage.setItem('last-city.classic.quality','Medium');localStorage.setItem('classic.fps','60');
 const st=window.shaderTrace={programs:[],effects:[],releases:[],timing:[],mode:'loading',currentEffect:null};const shaders=new WeakMap(),attached=new WeakMap();
 const hash=s=>{let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return (h>>>0).toString(16)};
 const game=()=>{try{return {t:time,loaded:!assetLoading,mode:inMatch?'match':'lobby'}}catch{return{t:null,loaded:false,mode:'loading'}}};
 for(const proto of [WebGLRenderingContext.prototype,WebGL2RenderingContext.prototype])for(const nm of ['shaderSource','compileShader','attachShader','linkProgram','deleteProgram']){const desc=Object.getOwnPropertyDescriptor(proto,nm);if(typeof desc?.value!=='function')continue;const orig=desc.value;Object.defineProperty(proto,nm,{...desc,value:function(...args){
  if(nm==='shaderSource'){const src=args[1];let defs=src.split('\n').filter(l=>/^\s*#define\s+/.test(l)).map(l=>l.trim()).slice(0,150);shaders.set(args[0],{hash:hash(src),size:src.length,defs});}
  if(nm==='attachShader'){const list=attached.get(args[0])||[];list.push(shaders.get(args[1]));attached.set(args[0],list);}
  if(nm==='linkProgram'){st.programs.push({...game(),phase:st.mode,at:performance.now(),src:attached.get(args[0]),effect:st.currentEffect,stack:new Error().stack?.split('\n').slice(2,9).map(x=>x.trim())});}
  return orig.apply(this,args);
 }})}
 });
 await page.route('https://619367e7.last-city-classic.pages.dev/**',r=>{const u=new URL(r.request().url());const f=u.pathname==='/'?'index.html':u.pathname.split('/').pop();if((process.env.QA_RELEASE==='1'&&f==='index.html')||['classic-shader-retention.mjs','classic-combat.mjs','atmosphere.mjs','classic-night-hunt-view.mjs','babylon-engine.mjs','classic-world.mjs'].includes(f))return r.fulfill({path:path.resolve((process.env.QA_RELEASE==='1'?'engine2-lab/release/':'engine2-lab/preflight/')+f),contentType:f.endsWith('.html')?'text/html':'text/javascript'});return r.continue()});
 await page.goto('https://619367e7.last-city-classic.pages.dev/?framebench=1&gpu=0',{waitUntil:'domcontentloaded',timeout:90000});
 await page.waitForFunction(()=>window.BABYLON&&!!document.querySelector('#lobby [data-action=play]'));
 await page.evaluate(()=>{
 const st=shaderTrace,game=()=>({t:typeof time==='number'?time:0,inMatch,loading:assetLoading});
 for(let p of [BABYLON.ThinEngine?.prototype,BABYLON.Engine?.prototype])if(p){
  const own=Object.getOwnPropertyDescriptor(p,'createEffect');if(typeof own?.value==='function'){
   const f=own.value;
   Object.defineProperty(p,'createEffect',{...own,value:function(...a){
    const prev=st.currentEffect,base=a[0],opt=a[1],name=typeof base==='string'?base:base?.vertex||base?.vertexElement||base?.fragment||'unknown';st.currentEffect={name,defines:typeof opt==='object'&&!Array.isArray(opt)?opt.defines:typeof a[4]==='string'?a[4]:null};let n=st.programs.length;try{const x=f.apply(this,a);if(st.programs.length>n)st.effects.push({...game(),name,key:x.key||x._key,defines:st.currentEffect.defines,stack:new Error().stack?.split('\n').slice(2,8).map(x=>x.trim())});return x}finally{st.currentEffect=prev}
   }});
  }
  for(const method of ['_releaseEffect','releaseEffects']){let d=Object.getOwnPropertyDescriptor(p,method);if(typeof d?.value!=='function')continue;let orig=d.value;Object.defineProperty(p,method,{...d,value:function(...a){st.releases.push({...game(),method,key:a[0]?.key||a[0]?._key||null,stack:new Error().stack?.split('\n').slice(2,7)});return orig.apply(this,a)}})}
 }
 });
 await page.locator('#lobby [data-action="play"]:visible').first().tap();
 await page.waitForFunction(()=>inMatch&&!assetLoading&&active3D&&modernRenderer?.info().customHeroAssets===10&&time>3,null,{timeout:180000});
 console.log('boot',await page.evaluate(()=>({t:time,quality:classicHUD.quality,cap:classicHUD.limit,programs:shaderTrace.programs.length,rigs:modernRenderer.info().customHeroAssets,night:modernRenderer.info().nightHunt})));
 await page.evaluate(()=>{shaderTrace.mode='match';$('speed').value='4';const eng=BABYLON.EngineStore.LastCreatedScene.getEngine();let compileStart=null;eng.onBeforeShaderCompilationObservable.add(()=>{compileStart=performance.now()});eng.onAfterShaderCompilationObservable.add(()=>{if(compileStart!==null)shaderTrace.timing.push({t:time,dt:performance.now()-compileStart});compileStart=null});});
 // A camera traversal is a visual-only diagnostic. It exposes all actual scene sites,
 // then samples multiple natural simulation stages in the real game.
 if(process.env.BOOT_ONLY==='1'){console.log('release',await page.evaluate(()=>window.LAST_CITY_TEST.version));await page.waitForTimeout(600);}
 else if(process.env.FULL_FIXTURE==='1'){
  await page.evaluate(()=>{let seed=813;Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);soundOn=false;freezeUntil=Number.MAX_SAFE_INTEGER;accumulator=0;cameraFree=false;act('pet');window.fullAudit={steps:0,checks:[],violations:[]};});
  const started=Date.now();let final;
  for(let step=0;step<180;step++){
   final=await page.evaluate(()=>{
    const dt=tickDuration;freezeUntil=Number.MAX_SAFE_INTEGER;
    for(let k=0;k<360&&!over;k++){if(alive(player)){bot(player,dt);if(fullAudit.steps%15===0&&player.petCd<=time&&heroes.some(z=>z.team!==side&&alive(z)&&D(player,z)<200&&lineClear(player,z)))act('pet');if(fullAudit.steps%15===0&&player.petBattleLevel===7&&!(pet.flameReadyAt>time))act('petUlt');}update(dt);fullAudit.steps++;}
    freezeUntil=Number.MAX_SAFE_INTEGER;accumulator=0;
    const current={time,over,settled,heroes:heroes.length,score:[...score],base:bases.map(b=>b.hp),towersDown:towers.filter(t=>!alive(t)).length,rigs:modernRenderer.info().customHeroAssets,night:nightHunt.wolves.filter(w=>w.exposed&&alive(w)).length,passable:river?.bridgeState?.bridges.filter(river.bridgeState.isPassable).length??3};
    if(current.heroes!==10||current.rigs!==10||current.night>10||current.passable<1||!current.base.every(Number.isFinite))fullAudit.violations.push(current);
    fullAudit.checks.push(current);return current;
   });
   if(step%10===0)console.log('full',JSON.stringify(final));
   if(final.over)break;
   await page.waitForTimeout(170);
  }
  const audit=await page.evaluate(()=>fullAudit);console.log('full final',JSON.stringify({final,wallMs:Date.now()-started,steps:audit.steps,checks:audit.checks.length,violations:audit.violations}));
  fs.writeFileSync(process.env.FULL_REPORT||'engine2-lab/preflight/full-report.json',JSON.stringify({final,audit,wallMs:Date.now()-started},null,2));
  assert.ok(final.over&&final.settled,'real 5x5 match must end naturally');assert.deepEqual(audit.violations,[]);
 }else if(process.env.DEBRIS_FIXTURE==='1'){
  const t=await page.evaluate(()=>{freezeUntil=Number.MAX_SAFE_INTEGER;accumulator=0;time=190;
   const z=towers.find(q=>q.team!==player.team&&alive(q)&&!towerProtected(q));if(!z)throw Error('no legal tower');
   window.fixtureTower=z;cameraFree=true;cameraFocus={x:z.x,y:z.y};cam.x=z.x;cam.y=z.y;cameraZoom=cameraGoal=.78;return {x:z.x,y:z.y,hp:z.hp,team:z.team};
  });console.log('tower before',t);
  await page.waitForFunction(()=>{const q=window.fixtureTower;return BABYLON.EngineStore.LastCreatedScene.getTransformNodeByName('tower:'+q.team+':'+q.x+':'+q.y)?.isEnabled()},null,{timeout:30000});
  await page.evaluate(()=>{const q=window.fixtureTower;hit(player,q,q.max*5);if(alive(q))throw Error('tower survived legal hit');window.fixtureShards=[];const s=BABYLON.EngineStore.LastCreatedScene;window.fixtureObs=s.onAfterRenderObservable.add(()=>{let a=s.meshes.filter(m=>m.name.endsWith(' shard')&&m.isEnabled());if(a.length)fixtureShards.push({count:a.length,fade:a.filter(m=>m.visibility<1).length})});});
  await page.waitForTimeout(1600);
  const tower=await page.evaluate(()=>{BABYLON.EngineStore.LastCreatedScene.onAfterRenderObservable.remove(window.fixtureObs);return {hp:fixtureTower.hp,shards:fixtureShards}});
  console.log('tower after',JSON.stringify(tower));assert.ok(tower.shards.some(q=>q.count>0&&q.fade>0),'visible fading tower debris');
  const b=await page.evaluate(()=>{const z=river.bridgeState?.bridges.find(q=>targetLegal(q));if(!z)throw Error('no legal bridge');
   window.fixtureBridge=z;cameraFocus={x:z.x,y:z.y};cam.x=z.x;cam.y=z.y;return {id:z.id,x:z.x,y:z.y,hp:z.hp};
  });console.log('bridge before',b);
  await page.waitForTimeout(1400);
  const bridge=await page.evaluate(()=>{let z=fixtureBridge;hit(player,z,z.max*2);time+=.2;advanceBridges(.2);return {hp:z.hp,phase:z.phase,passable:river.bridgeState.bridges.filter(river.bridgeState.isPassable).length}});
  console.log('bridge after',bridge);assert.equal(bridge.hp,0);assert.ok(bridge.passable>=1);
  await page.waitForFunction(()=>{let m=BABYLON.EngineStore.LastCreatedScene.getMeshByName('bridge-current-fragments');return m?.isEnabled()&&m.thinInstanceCount>0},null,{timeout:15000});
  const fragments=await page.evaluate(()=>BABYLON.EngineStore.LastCreatedScene.getMeshByName('bridge-current-fragments').thinInstanceCount);console.log('visible bridge fragments',fragments);
  await page.waitForTimeout(800);
 }else if(process.env.NIGHT_FIXTURE==='1'){
  const fixture=await page.evaluate(()=>{
   freezeUntil=Number.MAX_SAFE_INTEGER;accumulator=0;nightHunt.reset();
   const dt=1/30;time=nightHunt.config.startAt;
   for(let i=0;i<360;i++){time+=dt;nightHuntStep(dt);}
   const wolves=nightHunt.wolves.filter(w=>w.exposed&&w.hp>0&&w.packId===0);
   const f=wolves.find(w=>w.leader)||wolves[0];
   if(!f)throw Error('authoritative night fixture did not expose a wolf');
   cameraFree=true;cameraFocus={x:f.x,y:f.y};cam.x=f.x;cam.y=f.y;cameraZoom=cameraGoal=.78;
   return wolves.map(w=>({id:w.id,leader:w.leader,x:w.x,y:w.y,action:w.action}));
  });console.log('authoritative night fixture',JSON.stringify(fixture));
  await page.waitForFunction(()=>modernRenderer.info().nightHunt.visible>=2,null,{timeout:30000});
  await page.waitForTimeout(1500);
 }else{
 const positions=await page.evaluate(()=>[...bases,...towers,...camps,...bosses].map(o=>({x:o.x,y:o.y})));
 for(let i=0;i<positions.length;i++){
  await page.evaluate(({p,i})=>{cameraFree=true;cameraFocus={...p};cam.x=p.x;cam.y=p.y;cameraZoom=cameraGoal=i%3===0?1:.78;for(let k=0;k<8/tickDuration&&!over;k++)update(tickDuration);}, {p:positions[i],i});
  await page.waitForTimeout(800);
 }
 await page.waitForTimeout(1500);
 }

 const p=await page.evaluate(()=>({trace:shaderTrace,stats:modernRenderer.info(),time,quality:classicHUD.quality,cap:classicHUD.limit}));fs.writeFileSync(process.env.REPORT||'engine2-lab/preflight/sweep.json',JSON.stringify(p,null,2));
 const m=p.trace.programs.filter(e=>e.phase==='match');console.log(JSON.stringify({time:p.time,total:p.trace.programs.length,match:m.length,releases:p.trace.releases.length,retained:p.stats.shaderRetention,keys:m.map(x=>({t:x.t,e:x.effect?.name,hash:x.src?.map(s=>s?.hash)})),errors}));assert.deepEqual(errors,[]);
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});

