/* Final04 preview, actual Classic gameplay scene. Existing release remains unchanged. */
const {chromium}=require('playwright-core'),assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs'),http=require('node:http');
const root=path.resolve(__dirname,'../arena'),mime={'.html':'text/html;charset=utf-8','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.webp':'image/webp','.glb':'model/gltf-binary','.ogg':'audio/ogg','.woff2':'font/woff2','.ttf':'font/ttf'};
const server=http.createServer((req,res)=>{const pathname=new URL(req.url,'http://localhost').pathname;const f=path.resolve(root,'.'+(pathname==='/'?'/index.html':pathname));if(!f.startsWith(root+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile()){res.writeHead(404);return res.end()}if(pathname==='/Cute-Pets-Wildlife-FREE-Sample-CC0.zip'&&req.headers.range==='bytes=538940-1046155'){res.writeHead(206,{'content-type':'application/zip','content-range':'bytes 538940-1046155/'+fs.statSync(f).size,'content-length':507216});fs.createReadStream(f,{start:538940,end:1046155}).pipe(res);return}res.setHeader('content-type',mime[path.extname(f)]||'application/octet-stream');fs.createReadStream(f).pipe(res)});
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--no-sandbox','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});try{
 const page=await browser.newPage({viewport:{width:844,height:390},isMobile:true,hasTouch:true,ignoreHTTPSErrors:true}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(()=>{Element.prototype.requestFullscreen=async()=>{};localStorage.setItem('last-city-profile-v03',JSON.stringify({hero:1,map:0,tutorial:'complete'}));localStorage.setItem('last-city.classic.quality','Medium');localStorage.setItem('classic.dayNight','day')});
 if(process.env.CLASSIC_VENDOR)await page.route('https://**/*',r=>{const f=path.join(process.env.CLASSIC_VENDOR,new URL(r.request().url()).pathname.split('/').pop());return fs.existsSync(f)?r.fulfill({path:f,contentType:'text/javascript'}):r.abort()});
 await page.goto('http://127.0.0.1:'+server.address().port+'/?gpu=0&final04=1&petDefault=fox',{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>typeof begin==='function'&&!!document.querySelector('#lobby .lc-v2-companion'),null,{timeout:70000});
 await page.locator('#lobby [data-action="play"]:visible').first().tap();await page.waitForFunction(()=>inMatch&&!assetLoading&&active3D&&modernRenderer?.info().riggedHeroes===10,null,{timeout:150000});

 const init=await page.evaluate(()=>{
 while(kickoffActive())update(tickDuration);update=()=>{};soundOn=false;time=100;renderClock=time;devBots=true;minions=[];nextWave=1e6;
 const h=player,c=nearestFree({x:480,y:2480},heroRadius(h));let pos;
 for(let i=0;i<50;i++){const p=nearestFree({x:c.x+(i%5)*22,y:c.y+Math.floor(i/5)*22},heroRadius(h));if(!inCover(p)&&free(p.x,p.y+27,10)){pos=p;break}}
 if(!pos)throw Error('no open local area');
 for(const e of heroes)if(e!==h)Object.assign(e,{x:100,y:100});Object.assign(h,pos,{angle:0,walk:0,hp:h.max,spawnEnd:0,revealUntil:0,swing:0,strikeEnd:0,castUntil:0,recoilUntil:0,recallOrigin:null,visualEnemy:null});ClassicHeroDrive.reset(h);clearAttack();joy={x:0,y:0};partyFoxOn=true;pet.summoned=false;cameraFree=false;returnCamera();cam.x=h.x;cam.y=h.y;cameraGoal=cameraZoom=1;draw();
 return {id:heroStyle(h),hidden:hidden(h),rig:modernRenderer.info().riggedHeroes};
 });assert.equal(init.hidden,false);assert.equal(init.rig,10);console.log('INIT',init);
 const variants={fox:['idle_alt','sit'],cat:['eat','sit'],panda:['eat','wave'],polar:['sniff','shy'],smile:['blossom','offer'],shustrik:['lookout','greet'],tigritsa:['stretch','greet'],polosatik:['wash','greet']};
 let j=0;const samples=[];
 for(const [species,clips] of Object.entries(variants)){
  const t=130+j*20;j++;
  await page.evaluate(({species,t})=>{
   const h=player,f=classicFoxParty.foxes[heroStyle(h)];h.companionSpecies=species;Object.assign(f,{species,x:h.x,y:h.y+27,visible:true,state:'sit',speed:0,moving:false,shelter:null,shelterAlpha:1,shelterLift:0,shelterJump:false,pose:null,poseAge:0,attack:false,summon:false,terminal:false,coinGoal:null,social:null});
   ownerMomentState=ClassicBushLife.createOwnerMoment();bushLifeState=ClassicBushLife.create();time=t;renderClock=time;draw();
  },{species,t});
  await page.waitForFunction(species=>modernRenderer.info().partyFoxStats?.companions?.some(c=>c.id==='fox-1'&&c.species===species)&&modernRenderer.info().partyFoxStats?.animated>0,species,{timeout:45000});
  const result=await page.evaluate(({t,species,capture})=>{
   const h=player,f=classicFoxParty.foxes[heroStyle(h)];const before=[h.x,h.y,f.x,f.y,h.hp,h.gold];const frames=[];let image=null;
   const scene=BABYLON.EngineStore.Instances.flatMap(e=>e.scenes).find(s=>s.getTransformNodeByName('custom-hero-1'));const root=scene.getTransformNodeByName('custom-hero-1');
   for(const [a,dt] of [['first',9],['reply',10.5],['end',12.6]]){time=t+dt;renderClock=time;draw();const stats=modernRenderer.info().partyFoxStats;frames.push({a,clip:stats.companions.find(c=>c.id==='fox-1')?.clip,scene:ownerMomentState.scene?.species||null,rootYaw:root.rotation.y,actual:[h.x,h.y,f.x,f.y,h.hp,h.gold]});if(capture&&a==='reply'&&['panda','smile','shustrik','polosatik'].includes(species))image=document.querySelector('#artScene').toDataURL('image/png');}

   return {frames,before,image};
  },{t,species,capture:!!process.env.OWNER_SHOTS});
  console.log('PET',species,JSON.stringify(result.frames));assert.equal(result.frames[0].clip,clips[0],species+' first');assert.equal(result.frames[1].clip,clips[1],species+' reply');assert.notEqual(result.frames[0].rootYaw,result.frames[1].rootYaw,species+' owner turns');assert.ok(result.frames.every(x=>JSON.stringify(x.actual)===JSON.stringify(result.before)));assert.equal(result.frames[2].scene,null);samples.push({species,frames:result.frames});if(process.env.OWNER_SHOTS&&result.image)fs.writeFileSync(path.join(process.env.OWNER_SHOTS,species+'.png'),Buffer.from(result.image.split(',')[1],'base64'));
 }
 assert.deepEqual(errors,[]);console.log('PASS all eight actual pet models, paired gestures and unchanged simulation');await page.close();
 }finally{await browser.close();await new Promise(r=>server.close(r))}})().catch(e=>{console.error(e);server.close();process.exitCode=1});
