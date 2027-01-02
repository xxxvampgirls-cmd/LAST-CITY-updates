// Actual current .11.6 committed arena. Generate/replay exact canonical cache for this real integrated package.
// No media downloads, no deployment or device FPS claim.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),crypto=require('node:crypto'),{execFileSync}=require('node:child_process');
const cfg=require('./pins-next6-match.json');
const repo=path.resolve(process.env.QA_REPO_ROOT||path.join(__dirname,'../../..')),root=path.join(repo,'arena'),output=path.resolve(process.env.QA_ECONOMY_OUT||'qa-smart-ui-economy-icons');
const git=(...a)=>execFileSync('git',a,{cwd:repo,maxBuffer:32*1024*1024}).toString();
const sha=b=>crypto.createHash('sha256').update(b).digest('hex'),blob=b=>crypto.createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
const media=/\.(?:mp3|ogg|wav|m4a|aac|flac|opus|mp4|webm)(?:\?|$)/i;
const mime={html:'text/html;charset=utf-8',js:'text/javascript',mjs:'text/javascript',css:'text/css',json:'application/json',glb:'model/gltf-binary',gltf:'model/gltf+json',png:'image/png',webp:'image/webp',svg:'image/svg+xml',jpg:'image/jpeg',jpeg:'image/jpeg',wasm:'application/wasm',woff2:'font/woff2',ktx2:'image/ktx2'};
const committed=new Map(Object.entries(cfg.routes).map(([route,p])=>[route,fs.readFileSync(path.join(root,route))]));
function verifyInputs(){for(const [route,b] of committed){const p=cfg.routes[route];assert.equal(sha(b),p.sha256);assert.equal(blob(b),p.blob);assert.equal(b.length,p.bytes);}for(const [name,digest] of Object.entries(cfg.files))assert.equal(sha(fs.readFileSync(path.join(__dirname,name))),digest,name);}
verifyInputs();
if(process.argv.includes('--verify-inputs')){console.log(JSON.stringify({sourceOnly:true,routes:cfg.routes}));process.exit(0);}
fs.mkdirSync(output,{recursive:true});
const report={scope:'Full natural 5v5 on three technically verified but art-pending opt-in packages; source checkpoint only, no deployment or mobile FPS proof',status:'HOLD',base:cfg.base,tree:cfg.tree,cycles:[],terminalChunks:[],errors:[],blockedMedia:[],blockedExternal:[],sourceRows:{},externalRows:{},routeTiming:[],externalTiming:[]};
const save=()=>{fs.writeFileSync(path.join(output,'receipt.json.tmp'),JSON.stringify(report,null,2));fs.renameSync(path.join(output,'receipt.json.tmp'),path.join(output,'receipt.json'))};
let browser,server,p;const generated=new Map();
(async()=>{try{
 assert.equal(git('rev-parse',cfg.base+'^{tree}').trim(),cfg.tree);
 assert.deepEqual(git('diff','--name-only',cfg.base,'--','arena').trim().split('\n').filter(Boolean).sort(),cfg.changedRoutes.map(r=>'arena/'+r).sort(),'only specified committed profile adjustments differ');
 assert.equal(git('ls-files','--others','--exclude-standard','--','arena').trim(),'','untracked arena files');
 const base=fs.readFileSync(path.join(root,'index.html'));assert.equal(sha(base),cfg.indexSha256);assert.equal(blob(base),cfg.indexBlob);report.routePins=cfg.routes;report.provenance=cfg.provenance;report.integratedHead=git("rev-parse","HEAD").trim();report.integratedTree=git("rev-parse","HEAD^{tree}").trim();
 if(process.argv.includes('--verify-routes')){report.status='SOURCE_PREFLIGHT_PASS_NATIVE_NOT_RUN';save();return;}
 const tree=new Map(git('ls-tree','-r','-z','HEAD','arena').split('\0').filter(Boolean).map(x=>{const [meta,name]=x.split('\t');return [name,meta.split(' ')[2]]}));
 server=http.createServer((req,res)=>{const started=performance.now();res.once('finish',()=>{if(report.routeTiming.length<2048)report.routeTiming.push({path:req.url,status:res.statusCode,start:started,end:performance.now(),duration:performance.now()-started,bytes:Number(res.getHeader('Content-Length'))||null})});try{
  const u=new URL(req.url,'http://localhost'),name=decodeURIComponent(u.pathname).replace(/^\/$/,'/index.html');
  if(media.test(name)){report.blockedMedia.push(name);res.writeHead(403).end();return}
  const rel=path.posix.normalize(name).replace(/^\/+/,''),f=path.resolve(root,rel);
  if(generated.has(rel)){const b=generated.get(rel);report.generatedServes??={};report.generatedServes[rel]=(report.generatedServes[rel]||0)+1;res.writeHead(200,{'Content-Type':rel.endsWith('.json')?'application/json':'image/png','Content-Length':b.length,'Cache-Control':'no-store'});res.end(b);return;}
  if(!f.startsWith(root+path.sep)||!tree.has('arena/'+rel)||!fs.existsSync(f)||!fs.statSync(f).isFile()){res.writeHead(404).end();return}
  const baseline=fs.readFileSync(f),observed=blob(baseline);assert.equal(observed,tree.get('arena/'+rel),'base blob mismatch '+rel);const b=baseline;
  const key=name+u.search,old=report.sourceRows[key];report.sourceRows[key]={override:false,blob:observed,sha256:sha(b),bytes:b.length,served:(old?.served||0)+1};
  const type=mime[path.extname(f).slice(1)]||'application/octet-stream',range=/^bytes=(\d+)-(\d*)$/.exec(req.headers.range||'');
  if(range){const start=+range[1],end=range[2]?Math.min(+range[2],b.length-1):b.length-1;if(start>end||start>=b.length){res.writeHead(416).end();return}const data=b.subarray(start,end+1);res.writeHead(206,{'Content-Type':type,'Content-Length':data.length,'Content-Range':`bytes ${start}-${end}/${b.length}`,'Accept-Ranges':'bytes'});res.end(data);return}
  res.writeHead(200,{'Content-Type':type,'Content-Length':b.length,'Cache-Control':'no-store'});res.end(b)
 }catch(e){report.errors.push('source:'+e.message);save();res.writeHead(409).end()}});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port,url=origin+'/?'+cfg.query;report.url=url;
 const {chromium}=require('playwright-core');browser=await chromium.launch({headless:true,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});report.browser=browser.version();
 // Exact requested phone-like browser profile by default; explicit lower-resolution diagnostic is not a phone-profile pass.
 const phoneProfile=false;report.requestedBrowserProfile={viewport:[832,384],dpr:1.44,phoneProfile,scope:'Explicit lower-DPR diagnostic only; high DPR prior HOLD; no physical phone claim'};
 
 async function boot(flag,id){
 p=await browser.newPage({viewport:{width:832,height:384},deviceScaleFactor:report.requestedBrowserProfile.dpr,hasTouch:true,isMobile:true,serviceWorkers:'block'});
 const pending=new Set(),blocked=new Set();
 p.on('pageerror',e=>{report.errors.push('page:'+e.message);save()});
 p.on('request',r=>{if(r.url().startsWith(origin+'/')&&!media.test(r.url()))pending.add(r)});
 p.on('requestfinished',r=>pending.delete(r));
 p.on('requestfailed',r=>{pending.delete(r);if(r.url().startsWith(origin+'/')&&!media.test(r.url())&&!blocked.has(r.url())&&!r.failure()?.errorText.includes('ERR_ABORTED'))report.errors.push('local-request:'+r.url()+' '+r.failure()?.errorText)});
 p.on('response',r=>{if(r.url().startsWith(origin+'/')&&r.status()>=400&&!media.test(r.url()))report.errors.push('local-http:'+r.status()+' '+r.url())});
 await p.route('**/*',async r=>{const u=r.request().url();if(media.test(u)){blocked.add(u);report.blockedMedia.push(u);return r.abort('blockedbyclient')}if(u.startsWith(origin+'/'))return r.continue();
 const pin=cfg.external[u];if(!pin){blocked.add(u);report.blockedExternal.push(u);return r.abort('blockedbyclient')}
 try{const externalStart=performance.now();const response=await r.fetch({timeout:90000}),body=await response.body();report.externalTiming.push({url:u,elapsedMs:performance.now()-externalStart,bytes:body.length});assert.equal(response.status(),200);assert.equal(body.length,pin.bytes);assert.equal(sha(body),pin.sha256);report.externalRows[u]={sha256:sha(body),bytes:body.length};return r.fulfill({response,body})}catch(e){report.errors.push('external:'+e.message);save();return r.abort('blockedbyclient')}});
 await p.addInitScript(()=>{let seed=813;Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);Element.prototype.requestFullscreen=async()=>{};if(!localStorage.getItem('last-city-profile-v03'))localStorage.setItem('last-city-profile-v03',JSON.stringify({hero:3,map:0,tutorial:'complete'}));localStorage.setItem('last-city.classic.quality','Ultra');localStorage.setItem('classic.fps','0')});

 // Verify a genuine ordinary root address BEFORE diagnostic-only query parameters.
 await p.goto(origin+'/',{waitUntil:'domcontentloaded',timeout:90000});await p.waitForFunction(()=>window.LAST_CITY_TEST&&window.LAST_CITY_TEST.version==='190.0'&&document.querySelector('#lobby [data-action=play]'),null,{timeout:90000});
 report.plainEntry=await p.evaluate(()=>({requested:'/',version:window.LAST_CITY_TEST.version,title:document.title,flags:Object.fromEntries(new URLSearchParams(location.search)),label:[...document.querySelectorAll('[data-classic-version]')].map(x=>x.textContent)}));
 assert.ok(report.plainEntry.title.includes('190.0'));assert.ok(Object.entries(cfg.profileFlags).every(([k,v])=>report.plainEntry.flags[k]===v),'ordinary root missing accepted profile flags');assert.equal(report.plainEntry.flags.v,undefined);for(const k of ['edgeApron','jungleDebrisPool','oniImpactPigment'])assert.equal(report.plainEntry.flags[k],undefined,'candidate accidentally default '+k);save();
 const target=url;await p.goto(target,{waitUntil:'domcontentloaded',timeout:90000});await p.waitForFunction(()=>window.BABYLON&&window.LAST_CITY_TEST&&document.querySelector('#lobby [data-action=play]'),null,{timeout:90000});if(await p.locator('#skipIntro').isVisible())await p.locator('#skipIntro').tap();
 // Observe actual parsed Buran asset containers by native scene, not global HTTP
 // request count (lobby and match intentionally have independent templates).
 await p.evaluate(()=>{
  const B=BABYLON,original=B.SceneLoader.LoadAssetContainerAsync,scenes=new WeakMap();let next=0;
  const sceneId=s=>{if(!s)return null;if(!scenes.has(s))scenes.set(s,++next);return scenes.get(s)};
  const q=window.__finalBuranParse={rows:[],sceneId,restore:()=>{B.SceneLoader.LoadAssetContainerAsync=original}};
  B.SceneLoader.LoadAssetContainerAsync=function(...args){
   const id=sceneId(args[2]),url=typeof args[1]==='string'?args[1]:'',out=original.apply(this,args);
   return out.then(a=>{if(a.meshes?.some(m=>/Buran_LOD/i.test(m.name)))q.rows.push({scene:id,blob:typeof url==='string'&&url.startsWith('blob:'),meshes:a.meshes.filter(m=>/Buran_LOD/i.test(m.name)).length});return a});
  };
 });
 const start=Date.now();await p.locator('#lobby [data-action="play"]:visible').first().click({timeout:45000});await p.waitForFunction(()=>inMatch&&active3D&&!assetLoading&&time>.25&&modernRenderer?.info().riggedHeroes===10&&!$('artScene').hidden,null,{timeout:300000});
 const readyMs=Date.now()-start;
 const observed=await p.evaluate(()=>{const n=window.naturePreviewInspect?.()?.status,t=window.__lcMobileTerrainTiming,nav=[];for(let x=100;x<=2900;x+=100)for(let y=100;y<=2900;y+=100)nav.push([free(x,y,heroRadius(player)),!!inCover({x,y})]);const a=window.premiumArchitectureInspect?.(),v=window.natureVertexUploadInspect?.(),g=window.mineralGlowInspect?.(),q=new URLSearchParams(location.search),scene=BABYLON.Engine.Instances.flatMap(e=>e.scenes).find(s=>!s.isDisposed&&s.getEngine().getRenderingCanvas()===$('artScene'));return {release:CLASSIC_RELEASE,versionAPI:window.LAST_CITY_TEST.version,title:document.title,towerRubbleLighting:modernRenderer.info().towerRubbleLighting,lab:CLASSIC_LAB_BUILD,backend:modernRenderer.info().api,rigs:modernRenderer.info().riggedHeroes,quality:classicHUD.quality,terrain:n?.startupDetail??null,timing:t??null,nav,world:{architecture:a?.groups.map(g=>[g.key,g.items.length,g.actualUVLength,g.expectedUVLength]),nature:v?.groups.map(g=>[g.key,g.items.length,g.witness]),surface:a?.surface?.active,architectureWitness:a?.groups,natureWitness:v?.groups,scarMesh:scene?.meshes.some(m=>m.name==='Living combat / terrain history'),glow:g?{active:g.active,groups:g.groups?.length,level:g.level}:null,natureActive:window.naturePreviewInspect?.()?.active},expanded:Object.fromEntries([...q]),factory:window.premiumEffectFactoryInspect?.()?.enabled??false,minionLighting:modernRenderer.info().minionLighting,oniCoverBinding:modernRenderer.info().oniCoverBinding,profile:{hero:player.i,side,map:idx,initialBases:bases.map(b=>b.hp),speed:Number($('speed').value),kickoff:kickoffActive()}}});
 const r={id,readyMs,...observed};report.cycles.push(r);save();
 if(!r.terrain)throw Error('actual terrain startup detail missing');
 assert.equal(r.release,'190.0');assert.equal(r.versionAPI,'190.0');assert.ok(r.title.includes('190.0'));assert.equal(r.lab,'046.11.6');assert.equal(r.rigs,10);assert.equal(r.backend,'WebGL');assert.equal(r.quality,'Ultra');assert.equal(r.factory,true);
 return r;
 }
 report.status='LOADING';save();const B=await boot(null,'production-preview-match');
 report.readyMs=B.readyMs;report.strictReady90s=B.readyMs<=90000;
 report.edge=await p.evaluate(()=>{const scene=BABYLON.Engine.Instances.flatMap(e=>e.scenes).find(s=>!s.isDisposed&&s.getEngine().getRenderingCanvas()===$('artScene')),bank=scene?.getMeshByName('cutaway banks'),pos=bank?.getVerticesData('position')??[];let outside=0;for(let i=0;i<pos.length;i+=3)if(pos[i]<0||pos[i]>3000||pos[i+2]<0||pos[i+2]>3000)outside++;return {id:bank?.uniqueId,material:bank?.material?.name,vertices:bank?.getTotalVertices(),indices:bank?.getTotalIndices(),uv:bank?.isVerticesDataPresent('uv'),outside,flags:Object.fromEntries(new URLSearchParams(location.search))}});

 const {captureIntegrated}=await import('./capture-next6-match.mjs');await captureIntegrated(p,output,report,save);
 report.buranParse=await p.evaluate(()=>{const q=window.__finalBuranParse,s=BABYLON.Engine.Instances.flatMap(e=>e.scenes).find(x=>!x.isDisposed&&x.getEngine().getRenderingCanvas()===$('artScene'));const id=q.sceneId(s),rows=q.rows.slice();q.restore();delete window.__finalBuranParse;return {matchScene:id,rows,match:rows.filter(r=>r.scene===id)}});
 const required=cfg.profileFlags;report.profileFlags=Object.fromEntries(Object.entries(required).map(([k,v])=>[k,{expected:v,actual:B.expanded[k]??null}]));
 const a=B.world.architectureWitness??[],n=B.world.natureWitness??[];
 report.worldGates={architecture:B.world.surface===true&&a.length>0&&a.every(g=>g.actualUVLength===g.expectedUVLength&&g.actualUVLength===g.vertices*2),nature:B.world.natureActive===true&&n.length>0&&n.every(g=>g.witness?.rows?.some(q=>q.changed>0)),scarLayer:B.world.scarMesh===true,glowLayer:B.world.glow?.active===true&&B.world.glow.groups===2,minionLighting:B.minionLighting?.active===true&&B.minionLighting.count===110&&B.minionLighting.texture?.active===true&&B.minionLighting.texture.count===110&&B.minionLighting.texture.eyeOnly===true&&B.minionLighting.rows?.length===2&&B.minionLighting.rows.every(r=>r.ready===true)};
 report.buranRequests=Object.entries(report.sourceRows).filter(([k])=>k.split('?')[0]==='/classic/companions/buran.glb').reduce((n,[,v])=>n+v.served,0);
 const exactRoutes=Object.entries(cfg.routes).every(([route,pin])=>Object.entries(report.sourceRows).some(([k,v])=>k.split('?')[0]==='/'+route&&v.override===false&&v.sha256===pin.sha256&&v.blob===pin.blob&&v.served>0));
 const exactExternal=Object.entries(cfg.external).every(([k,v])=>report.externalRows[k]?.sha256===v.sha256&&report.externalRows[k]?.bytes===v.bytes);
 const allFrames=[...report.integrated.captures,...Object.entries(report.integrated.controls??{}).filter(([k,v])=>k.endsWith("Frame")&&v?.name).map(([,v])=>v)];
 const rawFrames=allFrames.every(f=>{const b=fs.readFileSync(path.join(output,f.name));return sha(b)===f.sha256&&b.readUInt32BE(16)===f.resolution[0]&&b.readUInt32BE(20)===f.resolution[1]});
 report.gates={exactRoutes,exactExternal,pageAndRoutesNoError:!report.errors.length,nativeFrames:rawFrames&&report.integrated.captures.length>=3,worldAndNav:Object.values(report.worldGates).every(Boolean)&&B.nav.length===841,gameProfile:Object.values(report.profileFlags).every(q=>q.actual===q.expected)&&B.profile.hero===3&&B.profile.speed===1&&B.profile.kickoff===false,noOverrides:Object.values(report.sourceRows).every(r=>r.override===false),strictReady90s:report.strictReady90s,actualIntegrated:report.integrated.status==='INTEGRATED_NATURAL_MATCH_PASS_ART_DEVICE_PENDING',controls:report.integrated.componentGates?.shop===true&&report.integrated.componentGates?.aim===true&&report.integrated.componentGates?.quickBuy===true&&report.integrated.controls?.gates?.camera===true&&report.integrated.componentGates?.upgrade===true,combatScars:report.integrated.componentGates?.scar===true,minionMaterialRuntime:report.integrated.componentGates?.minionTexture===true,phase3Light:report.integrated.phase3Gates?.light===true,phase3River:report.integrated.phase3Gates?.river===true,oniNaturalCover:B.oniCoverBinding?.active===true&&B.oniCoverBinding?.coverAlpha?.active===true&&report.integrated.captures.some(f=>f.oniCover?.actual&&f.oniCover?.phase==='night'&&f.oniCover.hidden&&Math.abs(f.oniCover.visibility-.45)<1e-6&&f.oniCover.alpha===1&&f.oniCover.needsBlend===true&&f.oniCover.ownerReady&&f.oniCover.live&&f.oniCover.exact),next5Actual:Object.values(report.integrated.next5Gates??{}).length===8&&Object.values(report.integrated.next5Gates).every(Boolean),version1900:B.release==='190.0'&&B.versionAPI==='190.0'&&B.title.includes('190.0')&&B.expanded.v===undefined,plainDefault:report.plainEntry?.version==='190.0'&&Object.entries(cfg.profileFlags).every(([k,v])=>report.plainEntry.flags[k]===v),towerRubbleRuntime:B.towerRubbleLighting?.active===true&&B.towerRubbleLighting.count===2&&B.towerRubbleLighting.rows?.length===2&&B.towerRubbleLighting.rows.every(x=>x.ready)&&report.integrated.captures.some(f=>f.towerRubble?.rows?.length>0&&f.towerRubble.rows.every(x=>x.actual&&x.warm))&&report.integrated.captures.filter(f=>f.towerRubble?.rows?.length>0).every(f=>f.towerRubble.rows.every(x=>x.actual&&x.warm)),petCache:report.buranParse.matchScene!==null&&report.buranParse.match.length===1&&report.buranParse.match[0].blob===true&&report.integrated.componentGates?.pet===true};
 report.gates.combinedEdge=report.edge.material==='moss / limestone'&&report.edge.vertices===1032&&report.edge.outside>0&&report.edge.uv===true&&['edgeApron','jungleDebrisPool','oniImpactPigment'].every(k=>report.edge.flags[k]==='1');report.gates.naturalOniPigment=report.integrated.oniPigment?.some(f=>f.mode===f.combine&&f.count>0&&f.ribbon===f.add&&f.waves>0)===true;report.gates.naturalJungleDebris=report.integrated.jungleDebris?.some(e=>e.active>0&&e.materials>0&&e.geometries===1&&e.meshes<=80)===true&&report.integrated.jungleDebris?.some(e=>e.active===0&&e.free>0)===true;report.status=Object.values(report.gates).every(Boolean)?'INTEGRATED_NATIVE_TECH_PASS_HOLD_PHYSICAL_DEVICE_AND_ART':'HOLD';save();console.log(JSON.stringify(report.gates),JSON.stringify({readyMs:report.readyMs,final:report.integrated.final,matchGates:report.integrated.gates,components:report.integrated.componentGates,controls:report.integrated.controls?.gates,worldGates:report.worldGates,bridgeEvents:report.integrated.bridgeEvents,combinedEdge:report.edge,oniPigment:report.integrated.oniPigment,phase3:report.integrated.phase3Gates,next5:report.integrated.next5Gates,oniCover:report.integrated.captures.map(f=>({name:f.name,witness:f.oniCover}))}));if(report.status==='HOLD')process.exitCode=1;
 }catch(e){report.status='HOLD';report.error=e.stack;save();console.error(e.stack);process.exitCode=1}
 finally{await browser?.close();if(server)await new Promise(r=>server.close(r))}
})()

