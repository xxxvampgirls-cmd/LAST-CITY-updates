/* Controlled poses of the Lord, Guardian and ore beetle in actual Classic WebGL. */
const {chromium}=require('playwright-core'),assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs'),http=require('node:http');
const root=path.resolve(__dirname,'../arena'),mime={'.html':'text/html;charset=utf-8','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.webp':'image/webp','.glb':'model/gltf-binary','.ogg':'audio/ogg','.woff2':'font/woff2','.ttf':'font/ttf'};
const server=http.createServer((req,res)=>{const pathname=new URL(req.url,'http://localhost').pathname;const f=path.resolve(root,'.'+(pathname==='/'?'/index.html':pathname));if(!f.startsWith(root+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile()){res.writeHead(404);return res.end()}if(pathname==='/Cute-Pets-Wildlife-FREE-Sample-CC0.zip'&&req.headers.range==='bytes=538940-1046155'){res.writeHead(206,{'content-type':'application/zip','content-range':'bytes 538940-1046155/'+fs.statSync(f).size,'content-length':507216});fs.createReadStream(f,{start:538940,end:1046155}).pipe(res);return}res.setHeader('content-type',mime[path.extname(f)]||'application/octet-stream');fs.createReadStream(f).pipe(res)});
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--no-sandbox','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});try{
 const page=await browser.newPage({viewport:{width:844,height:390},isMobile:true,hasTouch:true,ignoreHTTPSErrors:true}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(()=>{Element.prototype.requestFullscreen=async()=>{};localStorage.setItem('last-city-profile-v03',JSON.stringify({hero:0,map:0,tutorial:'complete'}));localStorage.setItem('last-city.classic.quality','Medium');localStorage.setItem('classic.dayNight','day');localStorage.setItem('classic.language.v1','ru')});
 if(process.env.CLASSIC_VENDOR)await page.route('https://**/*',r=>{const f=path.join(process.env.CLASSIC_VENDOR,new URL(r.request().url()).pathname.split('/').pop());return fs.existsSync(f)?r.fulfill({path:f,contentType:'text/javascript'}):r.abort()});
 await page.goto('http://127.0.0.1:'+server.address().port+'/?gpu=0&final04=1',{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>typeof begin==='function'&&!!document.querySelector('#lobby .lc-v2-companion'),null,{timeout:70000});
 await page.locator('#lobby [data-action="play"]:visible').first().tap();await page.waitForFunction(()=>inMatch&&!assetLoading&&active3D&&modernRenderer?.info().riggedHeroes===10,null,{timeout:150000});



 const setup=await page.evaluate(()=>{while(kickoffActive())update(tickDuration);update=()=>{};soundOn=false;time=190;renderClock=time;draw();window.auditScene=BABYLON.EngineStore.Instances.flatMap(e=>e.scenes).find(s=>s.getTransformNodeByName('custom-hero-1'));window.auditTargets=[...camps.filter(c=>c.owner===0&&c.name==='Рудный жук'),...bosses];return auditTargets.map(c=>({name:c.name,species:c.species,x:c.x,y:c.y}))});
 console.log('TARGETS',JSON.stringify(setup));await page.waitForTimeout(1200);
 const results=[];
 for(let i=0;i<setup.length;i++){
 const selected=await page.evaluate(i=>{const c=auditTargets[i];c.hp=c.max;c.resp=0;Object.assign(player,nearestFree({x:c.x+45,y:c.y},heroRadius(player)),{hp:player.max,spawnEnd:0});cameraFree=true;cameraFocus={x:c.x,y:c.y};cam.x=c.x;cam.y=c.y;cameraGoal=1;cameraZoom=1;renderClock=time;draw();auditScene.render();window.testMonster=c;return modernRenderer.monsterInfo(c)},i);
 await page.waitForFunction(()=>modernRenderer.monsterInfo(testMonster)?.bones>0,null,{timeout:45000});
 const result=await page.evaluate(()=>{
 const c=testMonster,B=BABYLON,scene=auditScene,info=modernRenderer.monsterInfo(c),ns=scene.transformNodes.filter(n=>n.isEnabled()&&Math.hypot(n.position.x-c.x,n.position.z-c.y)<3&&(/^classic-(cyberwolf|scarab|lord|plasmabeast|hunterdrone)-/.test(n.name)||/^jungle-(juk|energygolem|cherepaha|lord2)$/.test(n.name)));if(!ns.length)throw Error('No native node '+c.name);
 const inspect=()=>{let min=Infinity,max=-Infinity,meshes=0;for(const n of ns)for(const m of n.getChildMeshes()){if(!m.skeleton||!m.isEnabled()||!m.getTotalVertices())continue;meshes++;const p=m.getPositionData(true,true),mat=m.computeWorldMatrix(true),v=new B.Vector3;for(let i=0;i<p.length;i+=3){B.Vector3.TransformCoordinatesFromFloatsToRef(p[i],p[i+1],p[i+2],mat,v);const y=v.y-modernRenderer.height(v.x,v.z);min=Math.min(min,y);max=Math.max(max,y)}}return {min,max,meshes,clip:modernRenderer.monsterInfo(c).clip}};
 const clips=info.clips,select=(...names)=>names.map(n=>clips.find(x=>x.toLowerCase().replace(/^jungle-/,'')===n.toLowerCase())).find(Boolean);
 const requested=[select('Idle','IdleRelax','Hover'),select('Walk','Run','Fly_Orbit'),select('Slam','Attack','Bite','Discharge','Warning')].filter(Boolean);
 const rows=[];let tt=time;const base={x:c.x,y:c.y};
 for(const clip of requested){c.devMonsterClip=clip;c.devMonsterSerial=++devMonsterSerial;const cast=c.kind==='guardian'&&/Attack/i.test(clip);if(cast){c.devMonsterClip=null;c.warning={at:tt+1.24,radius:87,damage:20};}const start=tt;const samples=[];for(let k=0;k<16;k++){tt+=cast?.11:.065;time=renderClock=tt;if(cast&&time>=start+1.24)c.warning=null;const moving=/walk|run|fly/i.test(clip);if(moving){c.x=base.x+Math.min(k*2,28);c.y=base.y;c.visualTravel=(c.visualTravel||0)+2;c.travel=(c.travel||0)+2}draw();samples.push(inspect())}rows.push({request:clip,samples});c.x=base.x;c.y=base.y;}
 c.devMonsterClip=null;c.warning=null;return {name:c.name,species:c.species,nodes:ns.map(n=>n.name),info,rows};
 });
 results.push(result);console.log('MONSTER',result.name,JSON.stringify(result.rows.map(r=>({request:r.request,clips:[...new Set(r.samples.map(s=>s.clip))],min:Math.min(...r.samples.map(s=>s.min)),max:Math.max(...r.samples.map(s=>s.max)),meshes:r.samples[0].meshes}))));
 if(process.env.MONSTER_OUT)fs.writeFileSync(process.env.MONSTER_OUT,JSON.stringify(results));if(process.env.MONSTER_SHOTS){fs.mkdirSync(process.env.MONSTER_SHOTS,{recursive:true});await page.screenshot({path:path.join(process.env.MONSTER_SHOTS,'boss-'+i+'.png')});} 
 }
 assert.deepEqual(errors,[]);assert.equal(results.length,3);
 for(const t of results){assert.equal(t.rows.length,3);for(const r of t.rows){
 assert.equal(r.samples.length,16);assert.ok(r.samples.every(s=>s.meshes>0&&Number.isFinite(s.min)&&s.min>=-.55),'Boss/ore model penetrates surface: '+t.name+' '+r.request);
 assert.ok(r.samples.some(s=>s.clip===r.request),'Authored clip missing: '+t.name+' '+r.request);
 }}
 console.log('MONSTER MOTION AUDIT DONE');await page.close();
 }finally{await browser.close();await new Promise(r=>server.close(r))}})().catch(e=>{console.error(e);server.close();process.exitCode=1});
