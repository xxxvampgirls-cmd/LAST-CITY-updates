/* Final04 preview, actual Classic gameplay scene. Existing release remains unchanged. */
const {chromium}=require('playwright-core'),assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs'),http=require('node:http');
const root=path.resolve(__dirname,'../arena'),mime={'.html':'text/html;charset=utf-8','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.webp':'image/webp','.glb':'model/gltf-binary','.ogg':'audio/ogg','.woff2':'font/woff2','.ttf':'font/ttf'};
const server=http.createServer((req,res)=>{const pathname=new URL(req.url,'http://localhost').pathname;const f=path.resolve(root,'.'+(pathname==='/'?'/index.html':pathname));if(!f.startsWith(root+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile()){res.writeHead(404);return res.end()}if(pathname==='/Cute-Pets-Wildlife-FREE-Sample-CC0.zip'&&req.headers.range==='bytes=538940-1046155'){res.writeHead(206,{'content-type':'application/zip','content-range':'bytes 538940-1046155/'+fs.statSync(f).size,'content-length':507216});fs.createReadStream(f,{start:538940,end:1046155}).pipe(res);return}res.setHeader('content-type',mime[path.extname(f)]||'application/octet-stream');fs.createReadStream(f).pipe(res)});
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--no-sandbox','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});try{
 const origin='http://127.0.0.1:'+server.address().port;
 for(const [id,enabled,touch] of [['base',false,false],['desktop',true,false],['mobile',true,true]]){
  const errors=[],requests=new Set();const page=await browser.newPage({viewport:touch?{width:844,height:390}:{width:1280,height:720},isMobile:touch,hasTouch:touch,ignoreHTTPSErrors:true});
  page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{const u=new URL(r.url());if(u.pathname.includes('/classic-final04/')||u.pathname.endsWith('LAST_CITY_anatomy_v2.zip'))requests.add(u.pathname)});
  await page.addInitScript(()=>{Element.prototype.requestFullscreen=async()=>{};localStorage.setItem('last-city-profile-v03',JSON.stringify({hero:1,map:0,tutorial:'complete'}));localStorage.setItem('last-city.classic.quality','Medium');localStorage.setItem('classic.dayNight','day')});
  if(process.env.CLASSIC_VENDOR)await page.route('https://**/*',r=>{const f=path.join(process.env.CLASSIC_VENDOR,new URL(r.request().url()).pathname.split('/').pop());return fs.existsSync(f)?r.fulfill({path:f,contentType:'text/javascript'}):r.abort()});
  await page.goto(origin+'/?gpu=0&final04='+(enabled?1:0),{waitUntil:'domcontentloaded',timeout:70000});
  await page.waitForFunction(()=>typeof begin==='function'&&!!document.querySelector('#lobby .lc-v2-companion'),null,{timeout:70000});
  await page.locator('#lobby [data-action="play"]:visible').first().click();
  await page.waitForFunction(()=>inMatch&&!assetLoading&&active3D&&modernRenderer?.info().riggedHeroes===10,null,{timeout:150000});
  const initial=await page.evaluate(()=>{
   while(kickoffActive())update(tickDuration);window.final04Step=update;update=()=>{};soundOn=false;
   const ore=camps.find(z=>z.name==='Рудный жук'),guard=bosses.find(z=>z.kind==='guardian');
   if(!ore||!guard)throw Error('Sakura camp missing');
   time=25;final04Step(.05); // actual guardian's first scheduled appearance
   window.qaMonsters={ore,guard};
   window.qaPose=z=>{z.agg=0;z.attacker=null;z.flash=0;z.swing=0;z.monsterAction='Idle';z.devMonsterClip=null;cameraFree=true;cameraFocus={x:z.x,y:z.y};cam.x=z.x;cam.y=z.y;renderClock=time;draw()};
   qaPose(ore);const firstOre=modernRenderer.monsterInfo(ore);qaPose(guard);const firstGuard=modernRenderer.monsterInfo(guard);
   return {model:modernRenderer.info().final04,ore:firstOre,guard:firstGuard,bothAlive:ore.hp>0&&guard.hp>0};
  });
  console.log(id,'first',JSON.stringify(initial));
  assert.ok(initial.bothAlive&&initial.ore.bones>0&&initial.guard.bones>0);
  assert.ok(!/revive/i.test(initial.ore.clip||'')&&!/revive/i.test(initial.guard.clip||''),'no revive on first presentation');
  if(enabled){
   assert.equal(initial.model.lod,touch?'LOD1':'LOD0');
   assert.ok(initial.model.loaded.includes('juk')&&initial.model.loaded.includes('lord2')&&initial.model.loaded.includes('cherepaha'));
   assert.ok(initial.ore.clips.some(c=>/revive/i.test(c))&&initial.guard.clips.some(c=>/revive/i.test(c)));
   assert.ok(!Array.from(requests).some(x=>x.endsWith('LAST_CITY_anatomy_v2.zip')),'candidate unexpectedly downloaded original archive');
   assert.ok(Array.from(requests).filter(x=>x.includes('/classic-final04/')).every(x=>touch?x.endsWith('_LOD1.glb'):!x.endsWith('_LOD1.glb')));
  }else assert.equal(initial.model.lod,null);
  for(const kind of ['ore','guard']){
   await page.evaluate(kind=>qaPose(qaMonsters[kind]),kind);
   await page.waitForTimeout(350);await page.screenshot({path:'final04-'+id+'-'+kind+'-idle.jpg'});
   if(!enabled)continue;
   const state=await page.evaluate(kind=>{
    const z=qaMonsters[kind],start=time;
    hit(player,z,z.hp+10000);renderClock=time;draw();const death=modernRenderer.monsterInfo(z),dead=z.hp<=0,resp=z.resp;
    time=start+.9;renderClock=time;draw();return {death,dead,resp};
   },kind);
   console.log(id,kind,'death',JSON.stringify(state));assert.ok(state.dead&&/death/i.test(state.death.clip||''));
   await page.screenshot({path:'final04-'+id+'-'+kind+'-death.jpg'});
   const revival=await page.evaluate(kind=>{
    const z=qaMonsters[kind];time=z.resp-.02;final04Step(.04);qaPose(z);return {hp:z.hp,max:z.max,clip:modernRenderer.monsterInfo(z).clip,info:modernRenderer.info().final04};
   },kind);
   console.log(id,kind,'revive',JSON.stringify(revival));assert.equal(revival.hp,revival.max);assert.match(revival.clip||'',/revive/i);
   await page.screenshot({path:'final04-'+id+'-'+kind+'-revive.jpg'});
   const interruption=await page.evaluate(kind=>{
    const z=qaMonsters[kind];time+=.2;z.monsterAction='Run';z.x+=2;renderClock=time;draw();const run=modernRenderer.monsterInfo(z).clip;
    z.monsterAction='Idle';renderClock=time;draw();const idle=modernRenderer.monsterInfo(z).clip;
    hit(player,z,z.hp+10000);renderClock=time;draw();const again=modernRenderer.monsterInfo(z).clip;return {run,idle,again};
   },kind);
   assert.match(interruption.run||'',/run/i);assert.match(interruption.idle||'',/idle/i);assert.match(interruption.again||'',/death/i);
  }
  assert.deepEqual(errors,[]);console.log(id,'requests',JSON.stringify([...requests]));await page.close();
 }
 console.log('PASS Final04 original/candidate Sakura 3D: independent LOD, first spawn, death, scheduled revival, interrupt and second death');
}finally{await browser.close();await new Promise(r=>server.close(r))}})().catch(e=>{console.error(e);server.close();process.exitCode=1});
