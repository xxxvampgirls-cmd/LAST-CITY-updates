// Adaptation of existing tests/qa-lab046-ui-restart.cjs at 6a932fa2...
// Exact .11.4 test-only CI: one browser/context, initial ready, menu restart,
// one ordinary fixed-step 5x5 terminal, actual result retry, active-page reload.
// No game source edits, no media requests, no physical FPS claim.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),crypto=require('node:crypto'),{execFileSync}=require('node:child_process');
const cfg=require('./pins.json');const pass=process.env.FACTORY_PASS||'A';assert.ok(['A','B'].includes(pass));
const root=path.resolve(__dirname,'../../arena'),repo=path.resolve(root,'..'),output=path.resolve(process.env.QA_MASS_OUT||('qa-south-horizon-v2-'+pass));
const git=(...a)=>execFileSync('git',a,{cwd:repo,maxBuffer:32*1024*1024}).toString();
const sha=b=>crypto.createHash('sha256').update(b).digest('hex'),blob=b=>crypto.createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
const media=/\.(?:mp3|ogg|wav|m4a|aac|flac|opus|mp4|webm)(?:\?|$)/i;
const mime={html:'text/html;charset=utf-8',js:'text/javascript',mjs:'text/javascript',css:'text/css',json:'application/json',glb:'model/gltf-binary',gltf:'model/gltf+json',png:'image/png',webp:'image/webp',svg:'image/svg+xml',jpg:'image/jpeg',jpeg:'image/jpeg',wasm:'application/wasm',woff2:'font/woff2',ktx2:'image/ktx2'};
const routes=cfg.routes, query=cfg.query+'&southHorizonCap='+(pass==='B'?1:0);
for(const [route,[file,digest]] of Object.entries(routes))assert.equal(sha(fs.readFileSync(path.resolve(__dirname,file))),digest,'exact route '+route);
if(process.argv.includes('--verify-routes')){console.log(JSON.stringify({pass,routes,query}));process.exit(0);}
const {chromium}=require('playwright-core');
fs.mkdirSync(output,{recursive:true});
const report={scope:'existing .11.5 south horizon V2 and pre-mutation R6 source audit native proof; no deployment or physical FPS claim',status:'HOLD',pass,base:cfg.base,tree:cfg.tree,cycles:[],terminalChunks:[],errors:[],blockedMedia:[],blockedExternal:[],sourceRows:{},externalRows:{},routeTiming:[],externalTiming:[]};
const save=()=>{fs.writeFileSync(path.join(output,'receipt.json.tmp'),JSON.stringify(report,null,2));fs.renameSync(path.join(output,'receipt.json.tmp'),path.join(output,'receipt.json'))};
let browser,server,p;
(async()=>{try{
 assert.equal(git('rev-parse',cfg.base+'^{tree}').trim(),cfg.tree);
 assert.equal(git('diff','--name-only',cfg.base,'--','arena').trim(),'','arena must match exact base');
 assert.equal(git('ls-files','--others','--exclude-standard','--','arena').trim(),'','untracked arena files');
 assert.equal(sha(fs.readFileSync(path.join(root,'index.html'))),cfg.indexSha256);
 for(const [name,expected] of Object.entries(cfg.sources))assert.equal(sha(fs.readFileSync(path.join(root,name))),expected,'exact base source '+name);
 const tree=new Map(git('ls-tree','-r','-z',cfg.base,'arena').split('\0').filter(Boolean).map(x=>{const [meta,name]=x.split('\t');return [name,meta.split(' ')[2]]}));
 server=http.createServer((req,res)=>{const started=performance.now();res.once('finish',()=>{if(report.routeTiming.length<2048)report.routeTiming.push({path:req.url,status:res.statusCode,start:started,end:performance.now(),duration:performance.now()-started,bytes:Number(res.getHeader('Content-Length'))||null})});try{
  const u=new URL(req.url,'http://localhost'),name=decodeURIComponent(u.pathname).replace(/^\/$/,'/index.html');
  if(media.test(name)){report.blockedMedia.push(name);res.writeHead(403).end();return}
  const rel=path.posix.normalize(name).replace(/^\/+/,''),f=path.resolve(root,rel);
  if(Object.hasOwn(routes,rel)){const [file,digest]=routes[rel],b=fs.readFileSync(path.resolve(__dirname,file));assert.equal(sha(b),digest);const k=name+u.search;report.sourceRows[k]={override:true,sha256:digest,bytes:b.length,served:(report.sourceRows[k]?.served||0)+1};res.writeHead(200,{'Content-Type':mime[path.extname(rel).slice(1)]||'application/octet-stream','Content-Length':b.length,'Cache-Control':'no-store'});res.end(b);return;}
  if(!f.startsWith(root+path.sep)||!tree.has('arena/'+rel)||!fs.existsSync(f)||!fs.statSync(f).isFile()){res.writeHead(404).end();return}
  const baseline=fs.readFileSync(f),observed=blob(baseline);assert.equal(observed,tree.get('arena/'+rel),'base blob mismatch '+rel);const b=baseline;
  const key=name+u.search,old=report.sourceRows[key];report.sourceRows[key]={blob:observed,sha256:sha(b),bytes:b.length,served:(old?.served||0)+1};
  const type=mime[path.extname(f).slice(1)]||'application/octet-stream',range=/^bytes=(\d+)-(\d*)$/.exec(req.headers.range||'');
  if(range){const start=+range[1],end=range[2]?Math.min(+range[2],b.length-1):b.length-1;if(start>end||start>=b.length){res.writeHead(416).end();return}const data=b.subarray(start,end+1);res.writeHead(206,{'Content-Type':type,'Content-Length':data.length,'Content-Range':`bytes ${start}-${end}/${b.length}`,'Accept-Ranges':'bytes'});res.end(data);return}
  res.writeHead(200,{'Content-Type':type,'Content-Length':b.length,'Cache-Control':'no-store'});res.end(b)
 }catch(e){report.errors.push('source:'+e.message);save();res.writeHead(409).end()}});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port,url=origin+'/?'+query;report.url=url;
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
 try{const externalStart=performance.now();const response=await r.fetch({timeout:90000}),body=await response.body();report.externalTiming.push({url:u,elapsedMs:performance.now()-externalStart,bytes:body.length});assert.equal(response.status(),200);assert.equal(body.length,pin.bytes);assert.equal(sha(body),pin.sha256);report.externalRows[u]={sha256:sha(body),bytes:body.length};return r.fulfill({response,body})}catch(e){report.errors.push('external:'+e.message);save();return r.abort('blockedbyclient')}});
 await p.addInitScript(()=>{let seed=813;Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);Element.prototype.requestFullscreen=async()=>{};if(!localStorage.getItem('last-city-profile-v03'))localStorage.setItem('last-city-profile-v03',JSON.stringify({hero:0,map:0,tutorial:'complete'}));localStorage.setItem('last-city.classic.quality','Ultra');localStorage.setItem('classic.fps','0')});
 const play=()=>p.locator('#lobby [data-action="play"]:visible').first();
 report.status='LOADING';report.captures=[];save();
 await p.goto(url,{waitUntil:'domcontentloaded',timeout:90000});await p.waitForFunction(()=>window.BABYLON&&window.LAST_CITY_TEST&&document.querySelector('#lobby [data-action=play]'),null,{timeout:90000});if(await p.locator('#skipIntro').isVisible())await p.locator('#skipIntro').click();
 const start=Date.now();await play().click({timeout:45000});await p.waitForFunction(()=>inMatch&&active3D&&!assetLoading&&time>.25&&modernRenderer?.info().riggedHeroes===10&&!$('artScene').hidden,null,{timeout:300000});
 report.readyMs=Date.now()-start;report.ready=await p.evaluate(()=>({valid,lab:CLASSIC_LAB_BUILD,hero:player.i,side,rigs:modernRenderer.info().riggedHeroes,factory:window.premiumEffectFactoryInspect?.()}));assert.ok(report.ready.valid&&report.ready.lab==='046.11.5'&&report.ready.hero===0&&report.ready.side===0&&report.ready.rigs===10);save();
 const {capturePackages}=await import('./capture-packages.mjs'),{captureClassic}=await import('./capture-classic.mjs'),{captureWestCheckpoints}=await import('./capture-west-checkpoints.mjs');
 await p.evaluate(async()=>{await import('/south-horizon-cap.mjs?v=1');});
 try{
  const audit=await p.evaluate(()=>window.captureLocalContactSourceAudit?.()??null);
  if(!audit||audit.schema!=='local-contact-source-audit-v1'||audit.ok===false||!audit.report||!Array.isArray(audit.sourceRows)||!audit.terrain||!audit.arch)throw Error('actual pre-mutation source snapshot unavailable '+JSON.stringify(audit?.reason??null));
  const encoded=Buffer.from(JSON.stringify(audit));fs.mkdirSync(path.join(output,'source-audit'),{recursive:true});
  const name='local-contact-source-'+pass+'.json';fs.writeFileSync(path.join(output,'source-audit',name),encoded,{flag:'wx'});
  report.sourceAudit={ok:true,name,sha256:sha(encoded),bytes:encoded.length,report:audit.report};
 }catch(e){report.sourceAudit={ok:false,reason:String(e.message||e)};}finally{save();}

 const prior=await p.evaluate(()=>{const s={paused,freezeUntil,accumulator};paused=true;freezeUntil=Number.MAX_SAFE_INTEGER;accumulator=0;return s;});
 try{await capturePackages(p,output,cfg.base,captureClassic,captureWestCheckpoints,pass,report,save);}finally{await p.evaluate(s=>{paused=s.paused;freezeUntil=s.freezeUntil;accumulator=s.accumulator},prior);}
 const exactRoutes=Object.entries(routes).every(([n,[file,digest]])=>Object.entries(report.sourceRows).some(([k,v])=>k.split('?')[0]==='/'+n&&v.override&&v.sha256===digest&&v.served>0));
 report.gates={actualGame:report.ready?.valid===true&&report.ready?.rigs===10,exactRoutes,strictReady:report.readyMs<=90000,noErrors:!report.errors.length,horizonCaptured:report.horizon?.groups?.length===2&&report.horizon.restored,lairReadOnly:!!report.lair,sourceAudit:report.sourceAudit?.ok===true};
 report.status=Object.values(report.gates).every(Boolean)?'NATIVE_PACKAGES_PENDING_COMPARE':'HOLD';save();console.log(JSON.stringify(report.gates));if(report.status==='HOLD')process.exitCode=1;
 }catch(e){report.status='HOLD';report.error=e.stack;save();console.error(e.stack);process.exitCode=1}
 finally{await browser?.close();if(server)await new Promise(r=>server.close(r))}
})()
