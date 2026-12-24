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
 while(kickoffActive())update(tickDuration);window.bushStep=update;update=()=>{};soundOn=false;time=100;renderClock=time;devBots=true;minions=[];nextWave=1e6;partyFoxOn=true;
 const h=player;
 const z=bush.find(b=>b.r>30&&free(b.x,b.y,heroRadius(h))&&free(b.x-22,b.y,10)&&direct({x:b.x-22,y:b.y},{x:b.x,y:b.y},10));
 if(!z)throw Error('no suitable bush');
 window.bushTestZone=z;Object.assign(h,{x:z.x,y:z.y,angle:0,walk:0,hp:h.max,spawnEnd:0,revealUntil:0,swing:0,strikeEnd:0,castUntil:0,recoilUntil:0,recallOrigin:null});ClassicHeroDrive.reset(h);clearAttack();joy={x:0,y:0};
 for(const e of heroes)if(e!==h)Object.assign(e,{x:100,y:100});
 const f=classicFoxParty.foxes[h.team*5+h.i];Object.assign(f,{x:z.x-22,y:z.y,visible:true,ownerAlive:true,state:'sit',speed:0,shelter:{zone:z,phase:'hidden',goal:{x:z.x-22,y:z.y}},shelterAlpha:.45,shelterLift:0,shelterJump:false});
 pet.summoned=false;cameraFree=false;returnCamera();cam.x=h.x;cam.y=h.y;cameraZoom=cameraGoal=.64;renderClock=time;draw();
 return {player:h.spec.name,zone:z,fox:[f.x,f.y],visible:f.visible,partyFoxOn,hidden:hidden(h),walk:h.walk,rig:modernRenderer.info().riggedHeroes,shader:active3D};
 });console.log('INIT',init);assert.equal(init.hidden,true);assert.equal(init.rig,10);
 await page.waitForFunction(()=>modernRenderer.info().partyFoxStats?.active>0&&modernRenderer.info().partyFoxStats?.animated>0,null,{timeout:15000}).catch(()=>{});
 const day=await page.evaluate(()=>{
 const scene=BABYLON.EngineStore.Instances.flatMap(e=>e.scenes).find(s=>s.getTransformNodeByName('custom-hero-1'));const f=classicFoxParty.foxes[heroStyle(player)],original=[f.x,f.y,player.x,player.y,player.hp,player.gold];const samples=[],shots=[];
 for(const at of [100,105.8,106.2,107,107.8,108.1,108.7,109]){
 time=at;renderClock=time;draw();
 const n=scene.getTransformNodeByName('Bush curiosity insect'),o=n?.isEnabled();const wing=scene.getTransformNodeByName('Bush butterfly'),fire=scene.getTransformNodeByName('Bush firefly');
 samples.push({at,visible:!!o,butterfly:!!wing?.isEnabled(),firefly:!!fire?.isEnabled(),insect:n?.position?.asArray(),hero:modernRenderer.info().final04.mayk.clip,original:[f.x,f.y,player.x,player.y,player.hp,player.gold],phase:bushLifeState?.scene&&time-bushLifeState.scene.start,party:modernRenderer.info().partyFoxStats});
 if(o&&[106.2,107,107.8].includes(at))shots.push(document.querySelector('#artScene').toDataURL('image/png'));
 }
 return {samples,original,shots}
 });console.log('DAY',JSON.stringify(day.samples));assert.ok(day.samples.some(s=>s.visible&&s.butterfly));assert.ok(day.samples.some(s=>s.hero==='Yes'),'Mayk signals fox');assert.ok(day.samples.some(s=>s.party?.companions?.some(c=>c.id==='fox-1'&&c.clip==='jump')),'actual fox jump clip');assert.ok(day.samples.some(s=>s.hero==='Yes'&&s.party?.companions?.some(c=>c.id==='fox-1'&&c.clip==='walk')),'fox returns to owner');assert.ok(day.samples.every(s=>JSON.stringify(s.original)===JSON.stringify(day.original)));assert.equal(day.samples.at(-1).visible,false);
 if(process.env.BUSH_SHOTS)for(let i=0;i<day.shots.length;i++)fs.writeFileSync(path.join(process.env.BUSH_SHOTS,'day-'+i+'.png'),Buffer.from(day.shots[i].split(',')[1],'base64'));
 const night=await page.evaluate(()=>{
 const scene=BABYLON.EngineStore.Instances.flatMap(e=>e.scenes).find(s=>s.getTransformNodeByName('custom-hero-1'));
 bushLifeState=ClassicBushLife.create();document.getElementById('classicDayNight').value='night';document.getElementById('classicDayNight').dispatchEvent(new Event('change'));let samples=[];let shot=null;
 for(const at of [120,125.8,127,127.9,128.8]){time=at;renderClock=time;draw();const n=scene.getTransformNodeByName('Bush curiosity insect'),fire=scene.getTransformNodeByName('Bush firefly');samples.push({at,visible:!!n?.isEnabled(),firefly:!!fire?.isEnabled()});if(at===127)shot=document.querySelector('#artScene').toDataURL('image/png');}
 bushLifeState=ClassicBushLife.create();time=135;renderClock=time;draw();time=141;renderClock=time;draw();time=141.4;renderClock=time;draw();const active=scene.getTransformNodeByName('Bush curiosity insect')?.isEnabled();player.revealUntil=143;time=141.5;renderClock=time;draw();return {samples,shot,active,canceled:!scene.getTransformNodeByName('Bush curiosity insect')?.isEnabled()}
 });console.log('NIGHT',JSON.stringify({samples:night.samples,active:night.active,canceled:night.canceled}));assert.ok(night.samples.some(s=>s.visible&&s.firefly));assert.ok(night.active&&night.canceled);if(process.env.BUSH_SHOTS)fs.writeFileSync(path.join(process.env.BUSH_SHOTS,'night.png'),Buffer.from(night.shot.split(',')[1],'base64'));
 const summoned=await page.evaluate(()=>{
 const h=player,z=bushTestZone;h.revealUntil=0;Object.assign(pet,{summoned:true,x:z.x-22,y:z.y,state:'sit',speed:0,shelter:{zone:z,phase:'hidden',goal:{x:z.x-22,y:z.y}},shelterAlpha:.45,shelterLift:0,shelterJump:false,walk:0,summonTime:0,attackUntil:0,pounceAt:0});bushLifeState=ClassicBushLife.create();
 const before=[pet.x,pet.y,h.x,h.y,h.hp];let jump=false,returned=false,close=null;
 for(const at of [150,155.7,156.2,156.9,157.7,158.8]){time=at;renderClock=time;draw();const m=modernRenderer.info();if(m.foxVisible&&m.foxAction==='jump')jump=true;if(m.foxVisible&&m.foxAction==='walk')returned=true;if(at===156.9)close=document.querySelector('#artScene').toDataURL('image/png');}
 return {jump,returned,before,after:[pet.x,pet.y,h.x,h.y,h.hp],close}
 });console.log('SUMMONED',JSON.stringify({jump:summoned.jump,returned:summoned.returned,before:summoned.before,after:summoned.after}));assert.ok(summoned.jump&&summoned.returned);assert.deepEqual(summoned.before,summoned.after);if(process.env.BUSH_SHOTS)fs.writeFileSync(path.join(process.env.BUSH_SHOTS,'summoned.png'),Buffer.from(summoned.close.split(',')[1],'base64'));
 assert.deepEqual(errors,[]);console.log('PASS live Sakura bush-life day/night, hero and fox scene, reveal cancel, unchanged simulation');await page.close();
 }finally{await browser.close();await new Promise(r=>server.close(r))}})().catch(e=>{console.error(e);server.close();process.exitCode=1});
