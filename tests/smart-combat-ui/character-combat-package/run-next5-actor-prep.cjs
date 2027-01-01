// QA-only scoped read-only actor preparation timing from actual rendered NEXT5 stock play.
// All runtime source files remain unmodified; this runner serves one explicitly
// instrumented engine response with exact anchors and records its source hashes.
'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),http=require('node:http'),assert=require('node:assert/strict'),{execFileSync}=require('node:child_process');
const repo=path.resolve(process.env.QA_REPO_ROOT||path.join(__dirname,'../../..')),root=path.join(repo,'arena'),out=path.resolve(process.env.QA_ECONOMY_OUT||'qa-sync-evidence');
const base='ed186c52f13551f4da40d36985b53e5649ff76d8',treeSHA='06b486d1bc34d1938d2ed5aaed38a1d7abeb8bd8',index='9d5dc471642b4688542c837a16e1fb609990d3ce',engineBlob='3c5abcf1f1c7f3fc896f0981f12261aedb60f5a1';
const git=(...a)=>execFileSync('git',a,{cwd:repo,maxBuffer:32*1024*1024}).toString(),blob=b=>crypto.createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const original=fs.readFileSync(path.join(root,'babylon-engine.mjs')),html=fs.readFileSync(path.join(root,'index.html'));assert.equal(blob(original),engineBlob);assert.equal(blob(html),index);
let source=original.toString();
const inject=(anchor,replacement)=>{assert.equal(source.split(anchor).length,2,'nonunique engine anchor '+anchor.slice(0,100));source=source.replace(anchor,replacement)};
inject('function render(w,v,data,detail){ownerLifeDriver', 'function render(w,v,data,detail){const ap=globalThis.__lcActorPrepProbe;const ar=ap?.active&&ap.rows.length<600?{time:v.time,phase:ap.phase,camera:v.thirdPerson?"third-person":"overhead",heroes:v.heroes?.length||0,poses:v.poses?.length||0,contacts:v.contacts?.length||0,partyFoxes:v.partyFoxes?.length||0,stages:{}}:null;let aLast=0;const aMark=ar?name=>{const n=performance.now();if(aLast)ar.stages[name]=n-aLast;aLast=n}:null;ownerLifeDriver');
inject('if(detail)detail.worldEnd=performance.now();updateContacts', 'if(detail)detail.worldEnd=performance.now();aMark?.("begin");updateContacts');
inject('updateEffects(v.effects||[]);let newPet', 'updateEffects(v.effects||[]);aMark?.("contactsShadowsFX");let newPet');
inject('else fox?.hide();nightHuntView.sync(w,v);', 'else fox?.hide();aMark?.("fox");nightHuntView.sync(w,v);');
// New distinct owner attribution within previously measured monster stage.
inject('nightHuntView.sync(w,v);wolfView.sync(w,v);','nightHuntView.sync(w,v);aMark?.("nightHunt");wolfView.sync(w,v);');
inject('wolfView.sync(w,v);scarabView.sync(w,v);','wolfView.sync(w,v);aMark?.("wolf");scarabView.sync(w,v);');
inject('scarabView.sync(w,v);lordView.sync(w,','scarabView.sync(w,v);aMark?.("scarab");lordView.sync(w,');
inject(']}:v);if(jungleNativeOnly',' ]}:v);aMark?.("lord");if(jungleNativeOnly');
inject('}plasmaView.sync(w,v);droneView.sync(w,v);const jungleHidden=updateJungle(w,v);v.poses=','}aMark?.("lordArchive");plasmaView.sync(w,v);aMark?.("plasma");droneView.sync(w,v);aMark?.("drone");const jungleHidden=updateJungle(w,v);aMark?.("jungle");v.poses=');
inject('updateRigs(v.heroes||[],v.heroTime??v.time,w.index===0);updatePartyFoxRender', 'aMark?.("poseBatches");updateRigs(v.heroes||[],v.heroTime??v.time,w.index===0);aMark?.("heroRigs");updatePartyFoxRender');
inject('characterDebug(v.characterDebug);updateRaw(data);engine.beginFrame();', 'characterDebug(v.characterDebug);updateRaw(data);engine.beginFrame();aMark?.("partyBushRaw");');
inject('if(detail)detail.actorEnd=performance.now();\n try{scene.render()', 'if(detail)detail.actorEnd=performance.now();aMark?.("actorTail");\n try{scene.render()');
inject('}cpu=cpu*.9+(performance.now()-now)*.1;frame++;if(detail)detail.engineEnd=performance.now();return true', '}if(ar){aMark("sceneRender");ar.actorMs=Object.entries(ar.stages).filter(([k])=>k!=="sceneRender").reduce((n,[,v])=>n+v,0);ar.renderMs=performance.now()-now;ar.indices=scene.getActiveIndices();ar.draws=meter.drawCallsCounter?.current??null;ar.resolution=[canvas.width,canvas.height];ap.rows.push(ar)}cpu=cpu*.9+(performance.now()-now)*.1;frame++;if(detail)detail.engineEnd=performance.now();return true');
const instrumented=Buffer.from(source),diagnostic={base,treeSHA,index,engineBlob,engineOriginalSha256:sha(original),engineInstrumentedSha256:sha(instrumented),engineInstrumentedBlob:blob(instrumented),scope:'instrumentation-only engine response, actual WebGL scene CPU group wall, not GPU/display FPS'};
if(process.argv.includes('--verify-local')){fs.writeFileSync(path.join(out,'instrumented-engine.mjs'),instrumented);console.log(diagnostic);process.exit(0)}
assert.equal(git('rev-parse',base+'^{tree}').trim(),treeSHA);assert.equal(git('diff','--name-only',base,'--','arena').trim(),'');
if(process.argv.includes('--verify-routes')){console.log(diagnostic);process.exit(0)}
const external={
 'https://cdn.jsdelivr.net/npm/babylonjs-loaders@9.39.0/babylonjs.loaders.min.js':{bytes:901729,sha256:'e58ccf01354c56a981ddf5969c42d0d60865bb76f3f408f2bda9c05441a2e35c'},
 'https://cdn.jsdelivr.net/npm/babylonjs@9.39.0/babylon.js':{bytes:9083440,sha256:'afd5c5f989c527555213580fbd3b0fd8b8884b4a3adab8008d7d146e728866ea'}
};
const media=/\.(?:mp3|ogg|wav|m4a|aac|flac|opus|mp4|webm)(?:\?|$)/i,mime={html:'text/html;charset=utf-8',mjs:'text/javascript',js:'text/javascript',css:'text/css',json:'application/json',glb:'model/gltf-binary',gltf:'model/gltf+json',png:'image/png',webp:'image/webp',svg:'image/svg+xml',jpg:'image/jpeg',jpeg:'image/jpeg',wasm:'application/wasm',woff2:'font/woff2',ktx2:'image/ktx2'};
const tree=new Map(git('ls-tree','-r','-z','HEAD','arena').split('\0').filter(Boolean).map(x=>{const [m,n]=x.split('\t');return [n,m.split(' ')[2]]}));fs.mkdirSync(out,{recursive:true});
const report={...diagnostic,head:git('rev-parse','HEAD').trim(),status:'HOLD',blockedMedia:[],blockedExternal:[],errors:[],routes:{},external:{},frames:[],phases:[]};
const save=()=>fs.writeFileSync(path.join(out,'monster-prep-receipt.json'),JSON.stringify(report,null,2));
const server=http.createServer((req,res)=>{try{const u=new URL(req.url,'http://localhost'),rel=decodeURIComponent(u.pathname==='/'?'/index.html':u.pathname).replace(/^\/+/,''),f=path.resolve(root,rel);if(media.test(rel)){report.blockedMedia.push(rel);res.writeHead(403).end();return}if(!f.startsWith(root+path.sep)||!tree.has('arena/'+rel)||!fs.existsSync(f)){res.writeHead(404).end();return}const b=fs.readFileSync(f);assert.equal(blob(b),tree.get('arena/'+rel));const served=rel==='babylon-engine.mjs'?instrumented:b,old=report.routes[rel];report.routes[rel]={original:blob(b),served:blob(served),count:(old?.count||0)+1,override:rel==='babylon-engine.mjs'};
 const type=mime[path.extname(f).slice(1)]||'application/octet-stream',range=/^bytes=(\d+)-(\d*)$/.exec(req.headers.range||'');if(range){let a=+range[1],z=range[2]?Math.min(+range[2],served.length-1):served.length-1;if(a>z||a>=served.length){res.writeHead(416).end();return}const d=served.subarray(a,z+1);res.writeHead(206,{'Content-Type':type,'Content-Length':d.length,'Content-Range':'bytes '+a+'-'+z+'/'+served.length,'Accept-Ranges':'bytes'});res.end(d);return}
 res.writeHead(200,{'Content-Type':type,'Content-Length':served.length,'Cache-Control':'no-store'});res.end(served)}catch(e){report.errors.push('route:'+e.message);res.writeHead(409).end()}});
let browser,page;
(async()=>{try{await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port,{chromium}=require('playwright-core');
 browser=await chromium.launch({headless:true,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});page=await browser.newPage({viewport:{width:832,height:384},deviceScaleFactor:1.44,isMobile:true,hasTouch:true,serviceWorkers:'block'});report.profile={viewport:[832,384],dpr:1.44,speed:4,quality:'Ultra',nativeSoftware:'SwiftShader',notPhysicalPhone:true};
 page.on('pageerror',e=>report.errors.push('page:'+e.message));page.on('response',r=>{if(r.url().startsWith(origin+'/')&&r.status()>=400&&!media.test(r.url()))report.errors.push('http:'+r.status()+' '+r.url())});
 await page.route('**/*',async r=>{const u=r.request().url();if(media.test(u)){report.blockedMedia.push(u);return r.abort('blockedbyclient')}if(u.startsWith(origin+'/'))return r.continue();const p=external[u];if(!p){report.blockedExternal.push(u);return r.abort('blockedbyclient')}try{const a=await r.fetch({timeout:90000}),b=await a.body();assert.equal(a.status(),200);assert.equal(b.length,p.bytes);assert.equal(sha(b),p.sha256);report.external[u]={bytes:b.length,sha256:sha(b)};return r.fulfill({response:a,body:b})}catch(e){report.errors.push('external:'+e.message);return r.abort('blockedbyclient')}});
 await page.addInitScript(()=>{let seed=813;Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);Element.prototype.requestFullscreen=async()=>{};localStorage.setItem('last-city-profile-v03',JSON.stringify({hero:0,map:0,tutorial:'complete'}));localStorage.setItem('last-city.classic.quality','Ultra');localStorage.setItem('classic.fps','0')});
 await page.goto(origin+'/?productionPreview=1&nextControls=1&phase3=1&phase4=1&phase5=1&shoalSurface=1&hero=0&gpu=0&quality=Ultra&native=1&startupDetail=1&framebench=1&stallTrace=1&stallDetail=1&pacingTrace=1&kickoffWallClock=1&terrainLocalCache=1',{waitUntil:'domcontentloaded',timeout:90000});
 await page.waitForFunction(()=>window.BABYLON&&window.LAST_CITY_TEST&&document.querySelector('#lobby [data-action=play]'),null,{timeout:90000});if(await page.locator('#skipIntro').isVisible())await page.locator('#skipIntro').tap();const start=Date.now();await page.locator('#lobby [data-action="play"]:visible').first().click({timeout:45000});await page.waitForFunction(()=>inMatch&&active3D&&!assetLoading&&time>.25&&modernRenderer?.info().riggedHeroes===10&&!$('artScene').hidden,null,{timeout:300000});
 report.readyMs=Date.now()-start;save();
 // Cloud frame scheduling was too slow to reach 60 game seconds in the former
 // real-time fixture; reuse stock fixed-tick natural simulation and stock drawFrame.
 // This measures actual renderer CPU group wall, never completion pacing or FPS.
 const sampled=await page.evaluate(()=>{
  const B=BABYLON,canvas=$('artScene'),scene=B.Engine.Instances.flatMap(e=>e.scenes).find(s=>!s.isDisposed&&s.getEngine().getRenderingCanvas()===canvas);
  if(!scene||kickoffActive())throw Error('stock match scene unavailable');
  const prev={paused,freezeUntil,accumulator,renderClock,third:thirdPerson},phases=[];let ticks=0;
  function tick(){const dt=tickDuration;if(kickoffActive()){update(dt);return}for(const h of heroes)rememberPose(h);for(const u of minions)rememberPose(u);for(const b of camps.concat(bosses))if(b.species){rememberPose(b);b.lastTravel=b.travel;}rememberPose(cam);if(pet.summoned)rememberPose(pet);if(alive(player)){bot(player,dt);if(ticks%15===0&&player.petCd<=time&&heroes.some(a=>a.team!==side&&alive(a)&&D(player,a)<200&&lineClear(player,a)))act('pet');if(ticks%15===0&&player.petBattleLevel===7&&!(pet.flameReadyAt>time))act('petUlt')}const old=time;update(dt);ticks++;if(!(time>old))throw Error('fixed stock tick stalled')}
  function drawOne(){const was=paused;paused=true;try{drawFrame({});if(Math.abs(renderClock-time)>1e-6)throw Error('stock render clock mismatch')}finally{paused=was}}
  try{const s=$('speed');s.value='4';if(s.value!=='4')throw Error('stock 4x unavailable');paused=false;freezeUntil=Number.MAX_SAFE_INTEGER;accumulator=0;if(!pet.summoned)act('pet');
   while(!over&&time<60&&ticks<4000)tick();if(time<60||over)throw Error('stock warmup progression missing');
   for(const [name,third] of [['overhead',false],['third',true]]){
    setThirdPerson(third);if(thirdPerson!==third)throw Error('stock camera unavailable');cameraZoom=cameraGoal=.78;
    const before={time,x:player.x,y:player.y,rigs:modernRenderer.info().riggedHeroes,backend:modernRenderer.info().api,quality:classicHUD.quality};
    window.__lcActorPrepProbe={active:true,phase:name,rows:[]};
    for(let i=0;i<24&&!over;i++){for(let j=0;j<60&&!over;j++)tick();drawOne()}
    const q=window.__lcActorPrepProbe;q.active=false;
    let img=null;const observer=scene.onAfterRenderObservable.addOnce(()=>{img=canvas.toDataURL('image/png').split(',')[1]});try{drawOne()}finally{scene.onAfterRenderObservable.remove(observer)}
    if(!img)throw Error('actual native frame unavailable');
    phases.push({name,before,end:{time,x:player.x,y:player.y,rigs:modernRenderer.info().riggedHeroes,minions:minions.length},rows:q.rows,img});
   }
  }finally{if(window.__lcActorPrepProbe)window.__lcActorPrepProbe.active=false;paused=prev.paused;freezeUntil=prev.freezeUntil;accumulator=prev.accumulator;renderClock=prev.renderClock;setThirdPerson(prev.third)}
  return{phases,ticks};
 });
 report.fixedTickCount=sampled.ticks;report.profile.method='stock fixed ticks; 24 actual drawFrame samples per camera; not real-time pacing';
 for(const {img,rows,name,before,end} of sampled.phases){const b=Buffer.from(img,'base64'),file='monster-prep-'+name+'.png';fs.writeFileSync(path.join(out,file),b);report.frames.push({file,sha256:sha(b),width:b.readUInt32BE(16),height:b.readUInt32BE(20)});report.phases.push({name,before,end,rows})}save();
 const quantile=(a,q)=>a.slice().sort((x,y)=>x-y)[Math.min(a.length-1,Math.floor(a.length*q))],summary=rows=>{const keys=Object.keys(rows[0]?.stages||{});return{frames:rows.length,actorP95:quantile(rows.map(r=>r.actorMs),.95),actorMax:Math.max(...rows.map(r=>r.actorMs)),groups:Object.fromEntries(keys.map(k=>{const x=rows.map(r=>r.stages[k]);return[k,{mean:x.reduce((a,b)=>a+b,0)/x.length,p95:quantile(x,.95),max:Math.max(...x)}]})),worst:rows.slice().sort((a,b)=>b.actorMs-a.actorMs).slice(0,5)}};
 report.summary=report.phases.map(p=>({name:p.name,...summary(p.rows)}));report.gates={sourceExact:report.routes['index.html']?.original===index&&report.routes['babylon-engine.mjs']?.original===engineBlob&&report.routes['babylon-engine.mjs']?.served===blob(instrumented)&&Object.entries(report.routes).filter(([,r])=>r.override).length===1,externalExact:Object.keys(external).every(k=>report.external[k]?.sha256===external[k].sha256),native:report.phases.every(p=>p.before.rigs===10&&p.before.backend==='WebGL'&&p.before.quality==='Ultra'),realProgress:report.phases.every(p=>p.end.time>p.before.time&&p.rows.length>=20&&p.rows.every(r=>r.camera===(p.name==='third'?'third-person':'overhead')&&Object.keys(r.stages).length===15)),noErrors:!report.errors.length,strictReady90:report.readyMs<=90000};
 report.status=Object.values(report.gates).every(Boolean)?'NATIVE_ACTOR_PREP_DIAGNOSTIC_PASS':'HOLD';save();console.log('MONSTER_PREP',JSON.stringify({gates:report.gates,readyMs:report.readyMs,summary:report.summary,phases:report.phases.map(p=>({name:p.name,before:p.before,end:p.end,rows:p.rows.length})),errors:report.errors}));if(report.status==='HOLD')process.exitCode=1;
}catch(e){report.error=e.stack;save();console.error(e.stack);process.exitCode=1}finally{await browser?.close();await new Promise(r=>server.close(r))}})();
