// Exact existing native source server and single renderer; no arena changes.
// Exact .11.4 test-only CI: one browser/context, initial ready, menu restart,
// one ordinary fixed-step 5x5 terminal, actual result retry, active-page reload.
// No game source edits, no media requests, no physical FPS claim.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),crypto=require('node:crypto'),{execFileSync}=require('node:child_process');
const {chromium}=require('playwright-core'),cfg=require('./pins.json');
const root=path.resolve(__dirname,'../../arena'),repo=path.resolve(root,'..'),output=path.resolve(process.env.QA_HOUSE_OUT||'qa-house-contact-evidence');
const git=(...a)=>execFileSync('git',a,{cwd:repo,maxBuffer:32*1024*1024}).toString();
const sha=b=>crypto.createHash('sha256').update(b).digest('hex'),blob=b=>crypto.createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
const media=/\.(?:mp3|ogg|wav|m4a|aac|flac|opus|mp4|webm)(?:\?|$)/i;
const mime={html:'text/html;charset=utf-8',js:'text/javascript',mjs:'text/javascript',css:'text/css',json:'application/json',glb:'model/gltf-binary',gltf:'model/gltf+json',png:'image/png',webp:'image/webp',svg:'image/svg+xml',jpg:'image/jpeg',jpeg:'image/jpeg',wasm:'application/wasm',woff2:'font/woff2',ktx2:'image/ktx2'};
fs.mkdirSync(output,{recursive:true});
const report={scope:'exact .11.4 single House1 corrected GLB imported into existing native scene; controlled A/B/A2; no terrain change or deployment',status:'HOLD',base:cfg.base,tree:cfg.tree,cycles:[],terminalChunks:[],errors:[],blockedMedia:[],blockedExternal:[],sourceRows:{},externalRows:{}};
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
  const baseline=fs.readFileSync(f),observed=blob(baseline);assert.equal(observed,tree.get('arena/'+rel),'base blob mismatch '+rel);const b=baseline;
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
 const pose={x:371,y:2962.0769515458674,angle:Math.PI/3,pitch:8};
 const candidate=fs.readFileSync(process.env.QA_HOUSE_GLB||'/tmp/House1-Codex228-outward.glb');
 assert.equal(sha(candidate),'bbc40ec4a533ed7bc088c5f210619c4cc6562eefa72f40be10483ed5433fc04b');
 const source=fs.readFileSync(path.join(root,'assets/world/Buildings/House1-Codex228.glb'));
 assert.equal(sha(source),'66617841b723f2154e4bb047ca114a66473064e0e3888abef20dd4f625e18b79');
 report.sourceGLB=sha(source);report.candidateGLB=sha(candidate);
 await p.evaluate(pose=>{if(!free(pose.x,pose.y,heroRadius(player)))throw Error('reviewer approach not legal');paused=true;freezeUntil=Number.MAX_SAFE_INTEGER;accumulator=0;Object.assign(player,{x:pose.x,y:pose.y,angle:pose.angle,revealUntil:0});rememberPose(player);cameraZoom=cameraGoal=.78;cameraFree=false;orbit=0;cam.x=pose.x;cam.y=pose.y;rememberPose(cam);setThirdPerson(true);thirdYaw=thirdYawGoal=pose.angle;thirdPitch=pose.pitch;thirdPose=null;time=150},pose);
 await p.waitForFunction(()=>modernRenderer.info().cameraMode===0&&modernRenderer.info().dayNight?.phase==='day',null,{timeout:90000});
 const prepare=await p.evaluate(async({candidate,contactSource})=>{
 const B=BABYLON,scene=B.Engine.Instances.flatMap(e=>e.scenes).find(s=>s.getEngine().getRenderingCanvas()===$('artScene')&&!s.isDisposed);
 if(!scene)throw Error('active scene missing');
 const status=window.naturePreviewInspect?.()?.status;
 const m=scene.getMeshByName('classic / house:codex228-reference');
 if(!m||m.getTotalIndices()!==4246*3||m.getTotalVertices()!==12738||m.thinInstanceCount!==1)throw Error('exact native house absent');
 const bytes=Uint8Array.from(atob(candidate),x=>x.charCodeAt(0));
 const before={meshes:scene.meshes.length,materials:scene.materials.length,lights:scene.lights.length,textures:scene.textures.length};
 const c=await B.SceneLoader.LoadAssetContainerAsync('',new File([bytes],'House1-Codex228.glb',{type:'model/gltf-binary'}),scene,undefined,'.glb');
 let data;
 try{const parts=c.meshes.filter(m=>m.getTotalVertices()&&!m.name.includes('_door'));if(parts.length!==1)throw Error('candidate body count drift');data=B.VertexData.ExtractFromMesh(parts[0],true,true)}
 finally{c.dispose()}
 const after={meshes:scene.meshes.length,materials:scene.materials.length,lights:scene.lights.length,textures:scene.textures.length};
 const copy=a=>Array.from(a),eq=(a,b)=>a.length===b.length&&a.every((v,i)=>v===b[i]);
 const base={positions:copy(m.getVerticesData(B.VertexBuffer.PositionKind)),normals:copy(m.getVerticesData(B.VertexBuffer.NormalKind)),indices:copy(m.getIndices()),colors:copy(m.getVerticesData(B.VertexBuffer.ColorKind))};
 if(!eq(base.positions,copy(data.positions)))throw Error('candidate native position order drift');
 const n=copy(data.normals),ix=copy(data.indices),changed=[];
 for(let t=0;t<4246;t++){const a=base.indices.slice(t*3,t*3+3),b=ix.slice(t*3,t*3+3);if(eq(a,b)){for(const j of a)if(!eq(base.normals.slice(j*3,j*3+3),n.slice(j*3,j*3+3)))throw Error('unchanged face normals drift');continue;}
 if(t<3574||!([0,1,2].some(k=>b[0]===a[k]&&b[1]===a[(k+2)%3]&&b[2]===a[(k+1)%3])))throw Error('unapproved native winding change '+t);for(const j of a)if(!eq(base.normals.slice(j*3,j*3+3).map(x=>-x),n.slice(j*3,j*3+3)))throw Error('native normal sign drift '+t);changed.push(t)}
 if(changed.length!==660)throw Error('native corrected count '+changed.length);
 const {nativeHouseProbe}=await import('data:text/javascript;base64,'+contactSource);
 const {createNativeTerrainHeight}=await import('/natural-world-final-structural-probe.mjs');
 const support=nativeHouseProbe(B,scene,status,createNativeTerrainHeight);
 const matrix=copy(m.thinInstanceGetWorldMatrices()[0].m);
 const ghostMeshes=scene.meshes.filter(x=>x!==m&&x.geometry===m.geometry).map(x=>({name:x.name,enabled:x.isEnabled(),thin:x.thinInstanceCount}));
 window.__houseQA={m,base,n,ix,matrix,support,before,after,eq,nativeHouseProbe,createNativeTerrainHeight};
 return {changed:changed.length,protectedUpper:3574,before,after,ghostMeshes,matrix,support,material:m.material.name,sourceStatus:status.codex228House};
 },{candidate:candidate.toString('base64'),contactSource:fs.readFileSync(path.join(__dirname,'contact-probe.mjs')).toString('base64')});
 report.prepare=prepare;save();
 for(const third of [true,false])for(const t of [150,390]){
 await p.evaluate(({pose,third,t})=>{time=t;Object.assign(player,{x:pose.x,y:pose.y,angle:pose.angle,revealUntil:0});rememberPose(player);setThirdPerson(third);thirdYaw=thirdYawGoal=pose.angle;thirdPitch=pose.pitch;thirdPose=null;cameraZoom=cameraGoal=.78;cameraFree=false;orbit=0;cam.x=pose.x;cam.y=pose.y;rememberPose(cam)},{pose,third,t});
 await p.waitForFunction(({third,t})=>modernRenderer.info().cameraMode===(third?0:1)&&modernRenderer.info().dayNight?.phase===(t===390?'night':'day'),{third,t},{timeout:90000});
 for(const lane of ['A','B','A2']){
 const row=await p.evaluate(async lane=>{
 const q=window.__houseQA,m=q.m,B=BABYLON,s=m.getScene(),candidate=lane==='B',normals=candidate?q.n:q.base.normals,indices=candidate?q.ix:q.base.indices;
 if(!q.eq(Array.from(m.getVerticesData(B.VertexBuffer.NormalKind)),normals))m.setVerticesData(B.VertexBuffer.NormalKind,Float32Array.from(normals),false);
 if(!q.eq(Array.from(m.getIndices()),indices))m.setIndices(Uint32Array.from(indices),12738,false);
 await new Promise((resolve,reject)=>{let n=0;const timer=setTimeout(()=>{s.onAfterRenderObservable.remove(o);reject(Error('native frame timeout'))},90000),o=s.onAfterRenderObservable.add(()=>{if(++n>=5){clearTimeout(timer);s.onAfterRenderObservable.remove(o);resolve()}})});
 const info=modernRenderer.info(),eq=q.eq,read=k=>Array.from(m.getVerticesData(k));
 const actualMatrix=Array.from(m.thinInstanceGetWorldMatrices()?.[0]?.m??[]);
 return {lane,normalExact:eq(read(B.VertexBuffer.NormalKind),normals),indexExact:eq(Array.from(m.getIndices()),indices),positionsExact:eq(read(B.VertexBuffer.PositionKind),q.base.positions),colorsExact:eq(read(B.VertexBuffer.ColorKind),q.base.colors),matrixExact:eq(actualMatrix,q.matrix),material:m.material.name,meshEnabled:m.isEnabled(),thin:m.thinInstanceCount,triangles:m.getTotalIndices()/3,draws:info.drawCalls,indices:info.activeIndices,resolution:info.resolution,lights:s.lights.length,materials:s.materials.length,shaderKey:m.subMeshes?.[0]?.effect?.key??m.subMeshes?.[0]?.getEffect?.()?.key??null,camera:s.activeCamera.position.asArray(),view:Array.from(s.activeCamera.getViewMatrix().m),phase:info.dayNight?.phase,legal:free(player.x,player.y,heroRadius(player)),png:s.getEngine().getRenderingCanvas().toDataURL('image/png')};
 },lane);
 const png=Buffer.from(row.png.split(',')[1],'base64');delete row.png;const name='house-'+(third?'third':'overhead')+'-'+(t===390?'night':'day')+'-'+lane;fs.writeFileSync(path.join(output,name+'.png'),png);report.captures.push({name,third,t,sha256:sha(png),...row});save();
 }
 }
 const end=await p.evaluate(()=>{const q=window.__houseQA,m=q.m;return q.nativeHouseProbe(BABYLON,m.getScene(),window.naturePreviewInspect?.()?.status,q.createNativeTerrainHeight)});
 report.supportAfter=end;
 const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
 report.groups=[];for(let i=0;i<report.captures.length;i+=3){const[a,b,c]=report.captures.slice(i,i+3);report.groups.push({name:a.name,geometry:[a,b,c].every(r=>r.normalExact&&r.indexExact&&r.positionsExact&&r.colorsExact&&r.matrixExact&&r.meshEnabled&&r.thin===1&&r.triangles===4246&&r.legal),view:eq(a.view,b.view)&&eq(b.view,c.view),resources:['draws','indices','resolution','lights','materials','material','shaderKey'].every(k=>a[k]===b[k]&&b[k]===c[k])})}
 report.gates={captures:report.groups.length===4,geometry:report.groups.every(g=>g.geometry),view:report.groups.every(g=>g.view),resources:report.groups.every(g=>g.resources)&&eq(prepare.before,prepare.after),nativeContact:prepare.support.points>800&&prepare.support.missing===0&&eq(prepare.support,end),groundContact:prepare.support.aboveGround.length===0,strictReady:report.readyMs<=90000,noErrors:!report.errors.length};
 report.status=Object.values(report.gates).every(Boolean)?'NATIVE_PASS_PENDING_ART_DEVICE':'HOLD';save();console.log(JSON.stringify(report.gates));if(report.status==='HOLD')process.exitCode=1;
 }catch(e){report.status='HOLD';report.error=e.stack;save();console.error(e.stack);process.exitCode=1}
 finally{await browser?.close();if(server)await new Promise(r=>server.close(r))}
})()
