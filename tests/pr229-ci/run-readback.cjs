const fs=require('node:fs'), path=require('node:path'), http=require('node:http'),crypto=require('node:crypto'),assert=require('node:assert/strict'),cp=require('node:child_process');
const here=__dirname,repo=path.resolve(here,'../..'),arena=path.join(repo,'arena'),cfg=require('./manifest.json'),out=path.resolve(process.env.PR229_QA_OUT||'pr229-ci-evidence');
const sha=b=>crypto.createHash('sha256').update(b).digest('hex'),gitBlob=b=>crypto.createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
const media=/\.(?:mp3|ogg|wav|m4a|aac|flac|opus|mp4|webm)(?:\?|$)/i;
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.gltf':'model/gltf+json','.glb':'model/gltf-binary','.wasm':'application/wasm','.svg':'image/svg+xml','.jpg':'image/jpeg','.jpeg':'image/jpeg','.png':'image/png','.webp':'image/webp','.woff2':'font/woff2','.ktx2':'image/ktx2'};
const git=(...args)=>cp.execFileSync('git',args,{cwd:repo,maxBuffer:32*1024*1024}).toString();
const read=(name)=>fs.readFileSync(path.join(here,name));
fs.mkdirSync(out,{recursive:true});
const lane=process.env.TERRAIN_READBACK_LANE;assert.ok(['A','B'].includes(lane),'TERRAIN_READBACK_LANE A/B required');const shieldOnly=false;const report={status:'HOLD',shieldOnly,scope:'one CI native target; pinned own base + private source route overlays; no deployment, physical FPS or art acceptance',base:cfg.base,tree:cfg.tree,routes:{},baseRows:{},externalRows:{},blockMedia:[],blockExternal:[],errors:[],shield:[],terraces:[],chunks:[]};
const save=()=>{fs.writeFileSync(path.join(out,'receipt.json.tmp'),JSON.stringify(report,null,2));fs.renameSync(path.join(out,'receipt.json.tmp'),path.join(out,'receipt.json'))};
(async()=>{let browser,server;try{
 assert.equal(git('rev-parse',cfg.base+'^{tree}').trim(),cfg.tree);
 const base=fs.readFileSync(path.join(arena,'index.html'));assert.equal(sha(base),cfg.baseIndexSha256);
 const entries=new Map(git('ls-tree','-r','-z',cfg.base,'arena').split('\0').filter(Boolean).map(x=>{const [meta,name]=x.split('\t');return [name,meta.split(' ')[2]]}));
 const overlays=new Map();
 for(const [key,v]of Object.entries(cfg.routePins)){const b=read(v.path);assert.equal(sha(b),v.sha256,key);assert.equal(b.length,v.bytes,key);overlays.set(key,b);report.routes[key]={sha256:v.sha256,bytes:b.length,served:0}}
 for(const [name,expected]of Object.entries(cfg.sourceTestPins))assert.equal(sha(read(name)),expected,name);
 // Existing source pins still verified; no redundant previous test suite.
 const candidatePins=require('./terrain-readback-pins.json');
 for(const [name,v] of Object.entries(candidatePins)){const b=read(v.path);assert.equal(sha(b),v.sha256,name);assert.equal(b.length,v.bytes,name);overlays.set(name,b);report.routes[name]={sha256:v.sha256,bytes:b.length,served:0};}
 const {proposeShieldMetadata}=await import('./runtime/next-profile-shield-onset/shield-metadata.mjs'),candidate=Buffer.from(proposeShieldMetadata(base));
 assert.equal(sha(candidate),cfg.candidateIndexSha256);assert.equal(candidate.length,cfg.candidateIndexBytes);overlays.set('/',candidate);overlays.set('/index.html',candidate);
 report.routes['/']={sha256:sha(candidate),bytes:candidate.length,served:0,producerGenerator:cfg.sourceTestPins['runtime/next-profile-shield-onset/shield-metadata.mjs']};
 report.status='SOURCE_PASS';save();if(process.argv.includes('--preflight-only'))return;
 // Own source files only. Verify each requested file against pinned immutable Git tree before response.
 server=http.createServer((req,res)=>{try{const u=new URL(req.url,'http://localhost'),name=decodeURIComponent(u.pathname);if(media.test(name)){report.blockMedia.push(name);res.writeHead(403).end();return}
 let body=overlays.get(name),key=name==='/index.html'?'/':name;
 if(body){report.routes[key].served++;}else{
 const rel=path.posix.normalize(name).replace(/^\/+/,''),target=path.resolve(arena,rel);if(!target.startsWith(arena+path.sep))throw Error('local path escape');
 const expected=entries.get('arena/'+rel);if(!expected||!fs.existsSync(target)){res.writeHead(404).end();return}body=fs.readFileSync(target);const observed=gitBlob(body);assert.equal(observed,expected,'base tree mismatch '+rel);report.baseRows[name+u.search]={blob:observed,sha256:sha(body),bytes:body.length};
 }res.writeHead(200,{'Content-Type':mime[path.extname(name)||'.html']||'application/octet-stream','Content-Length':body.length,'Cache-Control':'no-store'});res.end(body)
 }catch(e){report.errors.push('local-source:'+e.message);save();res.writeHead(409).end()}});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
 const {chromium}=require('playwright-core');browser=await chromium.launch({headless:true,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});report.browser=browser.version();
 const p=await browser.newPage({viewport:{width:832,height:384},deviceScaleFactor:1.44,isMobile:true,hasTouch:true,serviceWorkers:'block'});
 p.on('pageerror',e=>{report.errors.push('page:'+e.message);save()});
 await p.route('**/*',async r=>{const url=r.request().url();if(media.test(url)){report.blockMedia.push(url);return r.abort('blockedbyclient')}if(url.startsWith(origin+'/'))return r.continue();
 const pin=cfg.externalPins[url];if(!pin){report.blockExternal.push(url);return r.abort('blockedbyclient')}
 try{const response=await r.fetch({timeout:90000}),body=await response.body();assert.equal(response.status(),200);assert.equal(body.length,pin.bytes);assert.equal(sha(body),pin.sha256);report.externalRows[url]={sha256:sha(body),bytes:body.length};return r.fulfill({response,body})}catch(e){report.errors.push('external-pinned:'+e.message);save();return r.abort('blockedbyclient')}});
 await p.addInitScript(()=>{let seed=813;Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);Element.prototype.requestFullscreen=async()=>{};localStorage.setItem('last-city-profile-v03',JSON.stringify({hero:0,map:0,tutorial:'complete'}));localStorage.setItem('last-city.classic.quality','Ultra');localStorage.setItem('classic.fps','0')});
 const url=new URL('/?'+cfg.baseQuery,origin);for(const [k,v]of new URLSearchParams(cfg.flags))url.searchParams.set(k,v);url.searchParams.set('startupDetail','1');url.searchParams.set('terrainReadbackAudit','1');url.searchParams.set('terrainReadbackCPU',lane==='B'?'1':'0');report.lane=lane;
 report.url=url.href;report.status='LOADING';save();await p.goto(url.href,{waitUntil:'domcontentloaded',timeout:90000});await p.waitForFunction(()=>window.BABYLON&&window.LAST_CITY_TEST&&document.querySelector('#lobby [data-action=play]'),null,{timeout:90000});await p.evaluate(()=>{const trace=[],start=performance.now();let last='';const capture=()=>{const pct=document.querySelector('#assetPct')?.textContent??null,step=document.querySelector('#assetStep')?.textContent??null,k=JSON.stringify([pct,step]);if(k!==last){const row={t:performance.now()-start,pct,step};if(trace.length&&/^Подготовка объектов \d+/.test(step)&&/^Подготовка объектов \d+/.test(trace.at(-1).step)&&trace.length>1&&/^Подготовка объектов \d+/.test(trace.at(-2).step))trace[trace.length-1]=row;else trace.push(row);last=k;}};const observer=new MutationObserver(capture);for(const id of ['#assetPct','#assetStep']){const el=document.querySelector(id);if(el)observer.observe(el,{subtree:true,characterData:true,childList:true});}capture();window.__pr229StartupTrace={trace,observer};});const t0=Date.now();await p.locator('#lobby [data-action=play]:visible').first().click({timeout:45000});
 await p.waitForFunction(()=>window.__terrainReadbackAudit?.done===true,null,{timeout:420000});
 report.terrain=await p.evaluate(()=>window.__terrainReadbackAudit);
 report.trace=await p.evaluate(()=>{const t=window.__pr229StartupTrace;t?.observer.disconnect();return t?.trace??[]});
 report.auditWallMs=Date.now()-t0;
 const x=report.terrain;assert.ok(x.worker?.applied&&x.worker?.audit&&x.finalRGBA);assert.equal(x.readbackCPU,lane==='B');assert.equal(x.worker.audit.sourceContext,lane==='B');assert.deepEqual(x.worker.audit.tiles,Array(6).fill(lane==='B'));assert.equal(x.worker.audit.tileFloat32.length,6);
 assert.ok(['/classic-world.mjs','/classic-terrain.mjs','/nature-ground-loader.mjs'].every(k=>report.routes[k].served===1));
 assert.equal(report.errors.length,0);report.status='TERRAIN_CAPTURED_NOT_PARITY_CERTIFIED';save();console.log(report.status,lane);
 }catch(e){report.error=e.stack;save();console.error(e.stack);process.exitCode=1}
 finally{await browser?.close();if(server)await new Promise(r=>server.close(r));if(report.status==='HOLD')process.exitCode=1}
})()
