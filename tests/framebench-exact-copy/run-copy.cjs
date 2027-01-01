// Adaptation of existing tests/qa-lab046-ui-restart.cjs at 6a932fa2...
// Exact .11.4 test-only CI: one browser/context, initial ready, menu restart,
// one ordinary fixed-step 5x5 terminal, actual result retry, active-page reload.
// No game source edits, no media requests, no physical FPS claim.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),crypto=require('node:crypto'),{execFileSync}=require('node:child_process');
const {chromium}=require('playwright-core'),cfg=require('./pins-copy.json');
const root=path.resolve(__dirname,'../../arena'),repo=path.resolve(root,'..'),output=path.resolve(process.env.QA_FRAMEBENCH_OUT||'qa-framebench-exact-copy-evidence');
const git=(...a)=>execFileSync('git',a,{cwd:repo,maxBuffer:32*1024*1024}).toString();
const sha=b=>crypto.createHash('sha256').update(b).digest('hex'),blob=b=>crypto.createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
const media=/\.(?:mp3|ogg|wav|m4a|aac|flac|opus|mp4|webm)(?:\?|$)/i;
const mime={html:'text/html;charset=utf-8',js:'text/javascript',mjs:'text/javascript',css:'text/css',json:'application/json',glb:'model/gltf-binary',gltf:'model/gltf+json',png:'image/png',webp:'image/webp',svg:'image/svg+xml',jpg:'image/jpeg',jpeg:'image/jpeg',wasm:'application/wasm',woff2:'font/woff2',ktx2:'image/ktx2'};
fs.mkdirSync(output,{recursive:true});
const report={scope:'exact .11.4 actual FPS panel 15-second measurement and copy action; same completed-frame snapshot fields; no gameplay changes or device FPS claim',status:'HOLD',base:cfg.base,tree:cfg.tree,cycles:[],terminalChunks:[],errors:[],blockedMedia:[],blockedExternal:[],sourceRows:{},externalRows:{}};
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
  const baseline=fs.readFileSync(f),observed=blob(baseline);assert.equal(observed,tree.get('arena/'+rel),'base blob mismatch '+rel);let b=baseline;
  if(rel==='babylon-engine.mjs'){b=require('./transform-engine.cjs')(baseline);assert.equal(sha(b),cfg.engineSHA256);report.candidateEngine=sha(b);}
  if(rel==='render-category-probe.mjs'){assert.equal(sha(baseline),'2a23923a4d3bc53751985249e77c5511be39c7444c7f6a74b0e2113c01f4408f');b=fs.readFileSync(path.join(__dirname,'render-category-probe.candidate.mjs'));assert.equal(sha(b),cfg.probeSHA256);report.candidateProbe=sha(b);}
  if(rel==='index.html'){b=require('./transform-index.cjs')(baseline);report.candidateIndex=sha(b)}
  if(rel==='classic-frame-bench.mjs'){assert.equal(sha(baseline),'33d9ee754af1efb7612e6413d3945d696e6733ab984d1ae908ab99d7675ad919');b=fs.readFileSync(path.join(__dirname,'frame-bench.candidate.mjs'));assert.equal(sha(b),cfg.frameBenchSHA256);report.candidateFrameBench=sha(b)}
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
 await p.addInitScript(()=>{let seed=813;Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);Element.prototype.requestFullscreen=async()=>{};if(!localStorage.getItem('last-city-profile-v03'))localStorage.setItem('last-city-profile-v03',JSON.stringify({hero:1,map:0,tutorial:'complete'}));localStorage.setItem('last-city.classic.quality','Ultra');localStorage.setItem('classic.fps','0')});
 const play=()=>p.locator('#lobby [data-action="play"]:visible').first();
 report.status='LOADING';report.captures=[];save();
 await p.goto(url,{waitUntil:'domcontentloaded',timeout:90000});await p.waitForFunction(()=>window.BABYLON&&window.LAST_CITY_TEST&&document.querySelector('#lobby [data-action=play]'),null,{timeout:90000});if(await p.locator('#skipIntro').isVisible())await p.locator('#skipIntro').click();
 const start=Date.now();await play().click({timeout:45000});await p.waitForFunction(()=>inMatch&&active3D&&!assetLoading&&time>.25&&modernRenderer?.info().riggedHeroes===10&&!$('artScene').hidden,null,{timeout:300000});
 report.readyMs=Date.now()-start;report.ready=await p.evaluate(()=>({valid,lab:CLASSIC_LAB_BUILD,hero:player.i,side,rigs:modernRenderer.info().riggedHeroes}));assert.ok(report.ready.valid&&report.ready.lab==='046.11.4'&&report.ready.hero===1&&report.ready.side===0&&report.ready.rigs===10);save();
 await p.waitForFunction(()=>classicFrameBench&&document.querySelector('#classicFrameBench [data-framebench-start]')&&!document.querySelector('#classicFrameBench').hidden,null,{timeout:60000});
 await p.evaluate(()=>{
  window.__frameCopyWitness={first:null,last:null,clipboardText:null,actualCopy:false};
  const panel=document.querySelector('#classicFrameBench'),start=panel.querySelector('[data-framebench-start]'),copy=panel.querySelector('[data-framebench-copy]');
  const witness=()=>{const i=modernRenderer.info();return {renderedFrames:i.renderedFrames,legacy:i.drawCalls,completed:i.completedDrawCalls,resolution:i.resolution,activeIndices:i.activeIndices}};
  start.addEventListener('click',()=>{window.__frameCopyWitness.first=witness()},{capture:true,once:true});
  copy.addEventListener('click',()=>{window.__frameCopyWitness.actualCopy=true},{capture:true,once:true});
  const original=classicFrameBench.frame;
  classicFrameBench.frame=function(...args){const r=original.apply(this,args);if(!copy.hidden&&!window.__frameCopyWitness.last)window.__frameCopyWitness.last=witness();return r;}
  // Test-only capture of exact text submitted by the real Copy control,
  // not a system clipboard or external sharing operation.
  if(navigator.clipboard)try{Object.defineProperty(navigator.clipboard,'writeText',{configurable:true,value:async text=>{window.__frameCopyWitness.clipboardText=text}})}catch{}
 });
 await p.locator('#classicFrameBench select').selectOption('15');
 await p.locator('#classicFrameBench [data-framebench-start]').click({timeout:45000});
 await p.waitForFunction(()=>window.__frameCopyWitness?.last&&!document.querySelector('#classicFrameBench [data-framebench-copy]').hidden,null,{timeout:120000});
 await p.locator('#classicFrameBench [data-framebench-copy]').click({timeout:45000});
 await p.waitForFunction(()=>window.__frameCopyWitness.clipboardText||document.querySelector('#classicFrameBench textarea'),null,{timeout:30000});
 report.copy=await p.evaluate(()=>{const w=window.__frameCopyWitness,txt=w.clipboardText||document.querySelector('#classicFrameBench textarea')?.value;return {first:w.first,last:w.last,actualCopy:w.actualCopy,copyPath:w.clipboardText?'actual-button-writeText-test-witness':'actual-button-textarea-fallback',text:txt}});
 report.frameBench=JSON.parse(report.copy.text);
 const match=(row,w)=>w?.completed&&w.completed.frame===w.renderedFrames-1&&row.drawCallsSource==='completed-render-frame'&&row.drawCallsFrame===w.completed.frame&&row.drawCalls===w.completed.draws&&row.triangles===Math.round(w.completed.activeIndices/3)&&row.resolution===w.completed.resolution;
 const cats=report.frameBench.renderCategories;
 report.gates={exactFirst:match(report.frameBench.first,report.copy.first),exactLast:match(report.frameBench.last,report.copy.last),copy:report.copy.actualCopy===true&&report.frameBench.targetMs===15000&&report.frameBench.durationMs>=15000&&report.frameBench.intervals>0,categoryCounts:cats?.sampledFrames>0&&cats.groups.every(g=>g.metrics.totalDraws.validSamples===g.sampledFrames&&g.metrics.shadowDraws.validSamples===g.sampledFrames),exactRoutes:report.candidateEngine===cfg.engineSHA256&&report.candidateProbe===cfg.probeSHA256&&report.candidateIndex===cfg.indexCandidateSHA256&&report.candidateFrameBench===cfg.frameBenchSHA256,noErrors:!report.errors.length,strictReady:report.readyMs<=90000};
 report.status=Object.values(report.gates).every(Boolean)?'NATIVE_PASS_PENDING_DEVICE':'HOLD';save();console.log(JSON.stringify(report.gates));if(report.status==='HOLD')process.exitCode=1;
 }catch(e){report.status='HOLD';report.error=e.stack;save();console.error(e.stack);process.exitCode=1}
 finally{await browser?.close();if(server)await new Promise(r=>server.close(r))}
})()
