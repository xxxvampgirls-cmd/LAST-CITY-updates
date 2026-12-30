// Adaptation of existing tests/qa-lab046-ui-restart.cjs at 6a932fa2...
// Exact .11.4 test-only CI: one browser/context, initial ready, menu restart,
// one ordinary fixed-step 5x5 terminal, actual result retry, active-page reload.
// No game source edits, no media requests, no physical FPS claim.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),crypto=require('node:crypto'),{execFileSync}=require('node:child_process');
const {chromium}=require('playwright-core'),cfg=require('./qa-lab046-ui-restart-pins.json');
const root=path.resolve(__dirname,'../arena'),repo=path.resolve(root,'..'),output=path.resolve(process.env.QA_RESTART_OUT||'qa-lab046-restart-evidence');
const git=(...a)=>execFileSync('git',a,{cwd:repo,maxBuffer:32*1024*1024}).toString();
const sha=b=>crypto.createHash('sha256').update(b).digest('hex'),blob=b=>crypto.createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
const media=/\.(?:mp3|ogg|wav|m4a|aac|flac|opus|mp4|webm)(?:\?|$)/i;
const mime={html:'text/html;charset=utf-8',js:'text/javascript',mjs:'text/javascript',css:'text/css',json:'application/json',glb:'model/gltf-binary',gltf:'model/gltf+json',png:'image/png',webp:'image/webp',svg:'image/svg+xml',jpg:'image/jpeg',jpeg:'image/jpeg',wasm:'application/wasm',woff2:'font/woff2',ktx2:'image/ktx2'};
fs.mkdirSync(output,{recursive:true});
const report={scope:'exact .11.4 native UI restart+actual terminal retry+reload; one browser; no runtime edits or physical FPS claim',status:'HOLD',base:cfg.base,tree:cfg.tree,cycles:[],terminalChunks:[],errors:[],blockedMedia:[],blockedExternal:[],sourceRows:{},externalRows:{}};
const save=()=>{fs.writeFileSync(path.join(output,'receipt.json.tmp'),JSON.stringify(report,null,2));fs.renameSync(path.join(output,'receipt.json.tmp'),path.join(output,'receipt.json'))};
let browser,server,p;
(async()=>{try{
 assert.equal(git('rev-parse',cfg.base+'^{tree}').trim(),cfg.tree);
 assert.equal(git('diff','--name-only',cfg.base,'--','arena').trim(),'','arena must match exact base');
 assert.equal(git('ls-files','--others','--exclude-standard','--','arena').trim(),'','untracked arena files');
 assert.equal(sha(fs.readFileSync(path.join(root,'index.html'))),cfg.indexSha256);
 const tree=new Map(git('ls-tree','-r','-z',cfg.base,'arena').split('\0').filter(Boolean).map(x=>{const [meta,name]=x.split('\t');return [name,meta.split(' ')[2]]}));
 server=http.createServer((req,res)=>{try{
  const u=new URL(req.url,'http://localhost'),name=decodeURIComponent(u.pathname).replace(/^\/$/,'/index.html');
  if(media.test(name)){report.blockedMedia.push(name);res.writeHead(403).end();return}
  const rel=path.posix.normalize(name).replace(/^\/+/,''),f=path.resolve(root,rel);
  if(!f.startsWith(root+path.sep)||!tree.has('arena/'+rel)||!fs.existsSync(f)||!fs.statSync(f).isFile()){res.writeHead(404).end();return}
  const b=fs.readFileSync(f),observed=blob(b);assert.equal(observed,tree.get('arena/'+rel),'base blob mismatch '+rel);
  const key=name+u.search,old=report.sourceRows[key];report.sourceRows[key]={blob:observed,sha256:sha(b),bytes:b.length,served:(old?.served||0)+1};
  const type=mime[path.extname(f).slice(1)]||'application/octet-stream',range=/^bytes=(\d+)-(\d*)$/.exec(req.headers.range||'');
  if(range){const start=+range[1],end=range[2]?Math.min(+range[2],b.length-1):b.length-1;if(start>end||start>=b.length){res.writeHead(416).end();return}const data=b.subarray(start,end+1);res.writeHead(206,{'Content-Type':type,'Content-Length':data.length,'Content-Range':`bytes ${start}-${end}/${b.length}`,'Accept-Ranges':'bytes'});res.end(data);return}
  res.writeHead(200,{'Content-Type':type,'Content-Length':b.length,'Cache-Control':'no-store'});res.end(b)
 }catch(e){report.errors.push('source:'+e.message);save();res.writeHead(409).end()}});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port,url=origin+'/?'+cfg.query;report.url=url;
 browser=await chromium.launch({headless:true,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});report.browser=browser.version();
 p=await browser.newPage({viewport:{width:832,height:384},deviceScaleFactor:1.44,hasTouch:true,isMobile:true,serviceWorkers:'block'});
 const pending=new Set(),blocked=new Set();
 p.on('pageerror',e=>{report.errors.push('page:'+e.message);save()});
 p.on('request',r=>{if(r.url().startsWith(origin+'/')&&!media.test(r.url()))pending.add(r)});
 p.on('requestfinished',r=>pending.delete(r));
 p.on('requestfailed',r=>{pending.delete(r);if(r.url().startsWith(origin+'/')&&!media.test(r.url())&&!blocked.has(r.url())&&!r.failure()?.errorText.includes('ERR_ABORTED'))report.errors.push('local-request:'+r.url()+' '+r.failure()?.errorText)});
 p.on('response',r=>{if(r.url().startsWith(origin+'/')&&r.status()>=400&&!media.test(r.url()))report.errors.push('local-http:'+r.status()+' '+r.url())});
 await p.route('**/*',async r=>{const u=r.request().url();if(media.test(u)){blocked.add(u);report.blockedMedia.push(u);return r.abort('blockedbyclient')}if(u.startsWith(origin+'/'))return r.continue();
 const pin=cfg.external[u];if(!pin){blocked.add(u);report.blockedExternal.push(u);return r.abort('blockedbyclient')}
 try{const response=await r.fetch({timeout:90000}),body=await response.body();assert.equal(response.status(),200);assert.equal(body.length,pin.bytes);assert.equal(sha(body),pin.sha256);report.externalRows[u]={sha256:sha(body),bytes:body.length};return r.fulfill({response,body})}catch(e){report.errors.push('external:'+e.message);save();return r.abort('blockedbyclient')}});
 await p.addInitScript(()=>{let seed=813;Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);Element.prototype.requestFullscreen=async()=>{};if(!localStorage.getItem('last-city-profile-v03'))localStorage.setItem('last-city-profile-v03',JSON.stringify({hero:0,map:0,tutorial:'complete'}));localStorage.setItem('last-city.classic.quality','Ultra');localStorage.setItem('classic.fps','0')});
 const play=()=>p.locator('#lobby [data-action="play"]:visible').first();
 async function finishReady(label,started,prev=null,strictMs=30000,hardMs=180000){
  const row={label,strictMs,hardMs,status:'LOADING'};report.cycles.push(row);save();
  try{
   await p.waitForFunction(prev=>{const a=window.LAST_CITY_TEST;if(!a)return false;const s=a.state(),v=a.performance();return inMatch&&active3D&&!v.assetLoading&&!v.babylonFailed&&v.backend==='babylon'&&v.stats?.riggedHeroes===10&&s.heroes.length===10&&s.time>.25&&preparedSerial===modernSerial&&!$('artScene').hidden&&(prev===null||v.preparedSerial!==prev)},prev,{timeout:hardMs});
   row.readyMs=Date.now()-started;row.strictReady=row.readyMs<=strictMs;
   row.state=await p.evaluate(()=>({serial:preparedSerial,modernSerial,documentEpoch:performance.timeOrigin,time,map:M.name,mapIndex:idx,rigs:modernRenderer.info().riggedHeroes,api:modernRenderer.info().api,heroes:heroes.length,teams:[0,1].map(t=>heroes.filter(h=>h.team===t).length),bases:bases.map(b=>b.hp),towers:towers.length,score:score.slice(),over,settled,valid,menuOpen,resultHidden:$('result').hidden,profile:{matches:profile.matches,wins:profile.wins,coins:profile.coins,hero:player.i,side:player.team},renderedFrames:modernRenderer.renderedFrames}));
   // Actual completed native renders, not merely readiness boolean.
   row.nativeFrames=await p.evaluate(async()=>{const s=BABYLON.Engine.Instances.flatMap(e=>e.scenes).find(s=>s.getEngine().getRenderingCanvas()===$('artScene')&&!s.isDisposed);if(!s)throw Error('active match scene absent');return await new Promise((resolve,reject)=>{let n=0;const timer=setTimeout(()=>{s.onAfterRenderObservable.remove(o);reject(Error('native frame timeout'))},90000),o=s.onAfterRenderObservable.add(()=>{if(++n>=5){clearTimeout(timer);s.onAfterRenderObservable.remove(o);resolve(n)}})})});
   const until=Date.now()+5000;while(pending.size&&Date.now()<until)await p.waitForTimeout(100);
   row.pending=[...pending].map(r=>r.url());row.status='READY';
   row.functional=row.state.valid&&row.state.heroes===10&&row.state.teams.join(',')==='5,5'&&row.state.towers===18&&row.state.bases.every(x=>x>0)&&row.state.score.every(x=>x===0)&&!row.state.over&&row.state.resultHidden&&row.state.mapIndex===0&&row.state.serial===row.state.modernSerial&&row.nativeFrames===5;
   await p.screenshot({path:path.join(output,label+'.png')});save();console.log(JSON.stringify(row));return row;
  }catch(e){row.status='HOLD';row.reason=e.message;save();return row}
 }
 report.status='MATCH_SEQUENCE';save();
 await p.goto(url,{waitUntil:'domcontentloaded',timeout:90000});await p.waitForFunction(()=>window.BABYLON&&window.LAST_CITY_TEST&&document.querySelector('#lobby [data-action=play]'),null,{timeout:90000});const skip=p.locator('#skipIntro');if(await skip.isVisible())await skip.click();
 let t=Date.now();await play().click({timeout:45000});const first=await finishReady('initial',t,null,90000,300000);if(first.status!=='READY')throw Error('initial did not reach native match');
 t=Date.now();await p.locator('#quickMenu').click();await p.locator('#start').click();const menu=await finishReady('menu-restart',t,first.state.serial,30000,180000);if(menu.status!=='READY')throw Error('menu restart did not reach native match');
 // One ordinary accelerated match only, to test the actual result retry control once.
 // No injected damage, result, levels, state or FX.
 for(let i=0;i<40;i++){const row=await p.evaluate(()=>{paused=false;freezeUntil=0;const start=time;let ticks=0;for(;ticks<1200&&!over;ticks++){update(.05);if(alive(player)&&!over)bot(player,.05)}paused=true;freezeUntil=Number.MAX_SAFE_INTEGER;accumulator=0;return{start,time,ticks,over,settled,bases:bases.map(b=>b.hp),score:score.slice(),heroes:heroes.length,profile:{matches:profile.matches,wins:profile.wins,coins:profile.coins}}});report.terminalChunks.push(row);save();if(row.over)break}
 const terminal=report.terminalChunks.at(-1);assert.ok(terminal?.over&&terminal.settled&&terminal.heroes===10&&terminal.bases.some(x=>x<=0),'natural terminal not reached');assert.equal(terminal.profile.matches,menu.state.profile.matches+1,'result reward/record not settled once');
 await p.locator('#result [data-action="retry"]').waitFor({state:'visible',timeout:30000});await p.screenshot({path:path.join(output,'terminal.png')});
 t=Date.now();await p.locator('#result [data-action="retry"]').click();const retry=await finishReady('result-retry',t,menu.state.serial,30000,180000);if(retry.status!=='READY')throw Error('result retry did not reach native match');
 // Reload same active browser context and actual lobby button; do not rewrite storage.
 await p.reload({waitUntil:'domcontentloaded',timeout:90000});await p.waitForFunction(()=>window.BABYLON&&window.LAST_CITY_TEST&&document.querySelector('#lobby [data-action=play]'),null,{timeout:90000});if(await skip.isVisible())await skip.click();
 t=Date.now();await play().click({timeout:45000});const reload=await finishReady('reload',t,null,90000,300000);
 const states=report.cycles.map(x=>x.state).filter(Boolean);report.gates={sourceExact:!report.errors.some(x=>x.startsWith('source:')||x.startsWith('external:')),pageAndLocalRequests:!report.errors.some(x=>x.startsWith('page:')||x.startsWith('local-')),functional:report.cycles.length===4&&report.cycles.every(x=>x.functional),samePageNewSerial:first.state.serial!==menu.state.serial&&menu.state.serial!==retry.state.serial&&first.state.documentEpoch===menu.state.documentEpoch&&menu.state.documentEpoch===retry.state.documentEpoch,newDocument:reload.state?.documentEpoch!==retry.state.documentEpoch,resetState:states.length===4&&states.every(s=>JSON.stringify(s.bases)===JSON.stringify(first.state.bases)&&s.profile.hero===first.state.profile.hero&&s.profile.side===first.state.profile.side&&s.time<15),profilePersist:retry.state.profile.matches===terminal.profile.matches&&reload.state?.profile.matches===terminal.profile.matches&&retry.state.profile.coins===terminal.profile.coins&&reload.state?.profile.coins===terminal.profile.coins,pendingClear:report.cycles.every(x=>x.pending?.length===0),strictTiming:report.cycles.every(x=>x.strictReady===true)};
 report.functionalPass=Object.entries(report.gates).filter(([k])=>k!=='strictTiming').every(([,v])=>v);report.status=Object.values(report.gates).every(Boolean)?'NATIVE_UI_RESTART_RELOAD_PASS':report.functionalPass?'FUNCTIONAL_PASS_HOLD_TIMING':'HOLD';save();console.log(report.status,JSON.stringify(report.gates));
 }catch(e){report.status='HOLD';report.error=e.stack;save();console.error(e.stack);process.exitCode=1}
 finally{await browser?.close();if(server)await new Promise(r=>server.close(r));if(report.status!=='NATIVE_UI_RESTART_RELOAD_PASS')process.exitCode=1}
})()
