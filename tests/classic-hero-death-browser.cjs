const {chromium}=require('playwright-core'),assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs'),http=require('node:http');
const root=path.resolve(__dirname,'../arena'),mime={'.html':'text/html;charset=utf-8','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.webp':'image/webp','.glb':'model/gltf-binary','.ogg':'audio/ogg','.woff2':'font/woff2','.ttf':'font/ttf'};
const server=http.createServer((req,res)=>{const pathname=new URL(req.url,'http://localhost').pathname;const f=path.resolve(root,'.'+(pathname==='/'?'/index.html':pathname));if(!f.startsWith(root+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile()){res.writeHead(404);return res.end()}if(pathname==='/Cute-Pets-Wildlife-FREE-Sample-CC0.zip'&&req.headers.range==='bytes=538940-1046155'){res.writeHead(206,{'content-type':'application/zip','content-range':'bytes 538940-1046155/'+fs.statSync(f).size,'content-length':507216});fs.createReadStream(f,{start:538940,end:1046155}).pipe(res);return}res.setHeader('content-type',mime[path.extname(f)]||'application/octet-stream');fs.createReadStream(f).pipe(res)});
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--no-sandbox','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});try{
 const page=await browser.newPage({viewport:{width:844,height:390},isMobile:true,hasTouch:true,ignoreHTTPSErrors:true}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(()=>{Element.prototype.requestFullscreen=async()=>{};localStorage.setItem('last-city-profile-v03',JSON.stringify({hero:1,map:0,tutorial:'complete'}));localStorage.setItem('last-city.classic.quality','Medium');localStorage.setItem('classic.dayNight','day')});
 if(process.env.CLASSIC_VENDOR)await page.route('https://**/*',r=>{const f=path.join(process.env.CLASSIC_VENDOR,new URL(r.request().url()).pathname.split('/').pop());return fs.existsSync(f)?r.fulfill({path:f,contentType:'text/javascript'}):r.abort()});
 const origin='http://127.0.0.1:'+server.address().port;
 await page.goto(origin+'/?gpu=0&deathAudit=1&final04=1',{waitUntil:'domcontentloaded',timeout:70000});
 await page.waitForFunction(()=>typeof begin==='function'&&!!document.querySelector('#lobby .lc-v2-companion'),null,{timeout:70000});
 await page.locator('#lobby [data-action="play"]:visible').first().tap();
 await page.waitForFunction(()=>inMatch&&!assetLoading&&active3D&&modernRenderer?.info().riggedHeroes===10&&modernRenderer.info().customHeroAssets===10,null,{timeout:150000});
 const start=await page.evaluate(()=>{while(kickoffActive())update(tickDuration);window.deathAuditStep=update;update=()=>{};soundOn=false;time=20;return {names:heroes.map(h=>h.spec.name),rigs:modernRenderer.info().customHeroAssets,mayk:modernRenderer.info().final04.mayk}});
 const results=[];assert.equal(start.rigs,10);assert.ok(start.mayk?.candidate&&start.mayk.bones===21&&start.mayk.scarf===981,"Final04 MAYK must actually be loaded");
 for(let id=0;id<10;id++){
  const initial=await page.evaluate(id=>{
   const h=heroes.find(z=>z.team*5+z.i===id),attacker=heroes.find(z=>z.team!==h.team);
   const point=nearestFree({x:550,y:680},heroRadius(h));Object.assign(h,point,{hp:h.max,shield:0,spawnEnd:0,invulnUntil:0});
   if(player!==h)Object.assign(player,nearestFree({x:point.x+38,y:point.y},heroRadius(player)),{hp:player.max,spawnEnd:0});
   Object.assign(attacker,nearestFree({x:point.x-40,y:point.y},heroRadius(attacker)),{hp:attacker.max,spawnEnd:0});
   cameraFree=true;cameraFocus={x:point.x,y:point.y};cam.x=point.x;cam.y=point.y;renderClock=time;draw();const began=time;
   hit(attacker,h,h.hp+150);renderClock=time;draw();window.auditHero=h;window.auditStart=began;
   return {dead:h.hp===0,fall:h.fallEnd-began,resp:h.resp-began,id};
  },id);
  assert.ok(initial.dead,JSON.stringify(initial));assert.ok(Math.abs(initial.fall-1.5)<1e-6&&Math.abs(initial.resp-5)<1e-6);
  for(const age of [.18,.55,.9,1.3]){
   const r=await page.evaluate(({id,age})=>{time=auditStart+age;renderClock=time;draw();return modernRenderer.info().deathAudit.find(h=>h.id===id)}, {id,age});
   assert.ok(r,JSON.stringify({id,age,r}));assert.ok(Number.isFinite(r.fullGap)&&r.probes>0&&r.probes<=1000);
   results.push({id,age,...r,fullBefore:r.fullGap-r.lift});
   if([0,1,2,4,6,8].includes(id)&&[.55,1.3].includes(age))await page.screenshot({path:'hero-death-'+id+'-'+age+'.jpg'});
  }
  const ret=await page.evaluate(id=>{const h=auditHero;time=h.resp-.02;deathAuditStep(.04);cameraFree=true;cameraFocus={x:h.x,y:h.y};cam.x=h.x;cam.y=h.y;renderClock=time;draw();return {hp:h.hp,deathAudit:modernRenderer.info().deathAudit.some(x=>x.id===id)}},id);
  assert.ok(ret.hp>0&&!ret.deathAudit,JSON.stringify(ret));
 }
 console.log(JSON.stringify({start,results}));assert.ok(results.some(r=>r.fullBefore<-1),'did not reproduce actual body penetration');
 const failed=results.filter(r=>r.fullGap<-1.2);assert.deepEqual(failed,[],'body still penetrates terrain');
 for(let id=0;id<10;id++){const frames=results.filter(r=>r.id===id);assert.ok(frames[0].opacity>.95&&frames.at(-1).opacity<.25,'dissolve missing');}
 // Extend the existing 3D death test in the same match, not a second browser job.
 for(const [name,rootName] of [['Энергоголем','jungle-energygolem'],['Рудный жук','jungle-juk']]){
 const corpse=await page.evaluate(({name,rootName})=>{
  const c=camps.find(z=>isFinite(z.x)&&z.name===name&&z.owner===0);
  if(!c)throw Error(name+' camp absent');c.hp=c.max;
  Object.assign(player,nearestFree({x:c.x+45,y:c.y},heroRadius(player)),{hp:player.max,spawnEnd:0});
  cameraFree=true;cameraFocus={x:c.x,y:c.y};cam.x=c.x;cam.y=c.y;cameraGoal=1;cameraZoom=1;renderClock=time;draw();
  const B=BABYLON,scene=B.EngineStore.Instances.flatMap(e=>e.scenes).find(s=>s.getTransformNodeByName('custom-hero-1'));
  const n=scene.transformNodes.find(n=>n.name===rootName&&Math.hypot(n.position.x-c.x,n.position.z-c.y)<3&&n.isEnabled());
  if(!n)throw Error(name+' model absent');
  const inspect=()=>{let min=Infinity,alpha=0;for(const m of n.getChildMeshes()){if(!m.skeleton||!m.isEnabled()||!m.getTotalVertices())continue;const p=m.getPositionData(true,true),mat=m.computeWorldMatrix(true),v=new B.Vector3;for(let i=0;i<p.length;i+=3){B.Vector3.TransformCoordinatesFromFloatsToRef(p[i],p[i+1],p[i+2],mat,v);min=Math.min(min,v.y-modernRenderer.height(v.x,v.z));}alpha=Math.max(alpha,m.visibility);}return{min,alpha,enabled:n.isEnabled()};};
  const before=inspect(),t=time;hit(player,c,c.hp+150);renderClock=time;draw();const dead=c.hp===0,delay=c.resp-t,frames=[];
  for(const age of [.1,.6,.9,1.2,1.5,1.8,2,2.3]){time=t+age;renderClock=time;draw();scene.render();frames.push({age,...inspect()});}
  const hidden=!n.isEnabled();time=c.resp-.02;deathAuditStep(.04);renderClock=time;draw();
  return {before,dead,delay,frames,hidden,respawn:c.hp>0&&n.isEnabled()};
 },{name,rootName});
 console.log(name+' death',JSON.stringify(corpse));assert.ok(corpse.dead&&Math.abs(corpse.delay-24)<1e-6&&corpse.hidden&&corpse.respawn,name+' life cycle changed');
 assert.ok(corpse.frames.filter(f=>f.enabled).every(f=>Number.isFinite(f.min)&&f.min>=-.65),name+' penetrates terrain: '+JSON.stringify(corpse.frames));
 }
 assert.deepEqual(errors,[]);console.log('PASS all ten hero corpses grounded including Final04 MAYK, fade and early-match 5-second respawn.');
}finally{await browser.close();await new Promise(r=>server.close(r))}})().catch(e=>{console.error(e);server.close();process.exitCode=1});

