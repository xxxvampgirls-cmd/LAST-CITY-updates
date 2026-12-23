/* Final04 preview, actual Classic gameplay scene. Existing release remains unchanged. */
const {chromium}=require('playwright-core'),assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs'),http=require('node:http');
const root=path.resolve(__dirname,'../arena'),mime={'.html':'text/html;charset=utf-8','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.webp':'image/webp','.glb':'model/gltf-binary','.ogg':'audio/ogg','.woff2':'font/woff2','.ttf':'font/ttf'};
const server=http.createServer((req,res)=>{const pathname=new URL(req.url,'http://localhost').pathname;const f=path.resolve(root,'.'+(pathname==='/'?'/index.html':pathname));if(!f.startsWith(root+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile()){res.writeHead(404);return res.end()}if(pathname==='/Cute-Pets-Wildlife-FREE-Sample-CC0.zip'&&req.headers.range==='bytes=538940-1046155'){res.writeHead(206,{'content-type':'application/zip','content-range':'bytes 538940-1046155/'+fs.statSync(f).size,'content-length':507216});fs.createReadStream(f,{start:538940,end:1046155}).pipe(res);return}res.setHeader('content-type',mime[path.extname(f)]||'application/octet-stream');fs.createReadStream(f).pipe(res)});
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--no-sandbox','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});try{
 const page=await browser.newPage({viewport:{width:844,height:390},isMobile:true,hasTouch:true,ignoreHTTPSErrors:true}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(()=>{Element.prototype.requestFullscreen=async()=>{};localStorage.setItem('last-city-profile-v03',JSON.stringify({hero:1,map:0,tutorial:'complete'}));localStorage.setItem('last-city.classic.quality','Medium');localStorage.setItem('last-city.classic.render-mode','2D');localStorage.setItem('classic.dayNight','day')});
 if(process.env.CLASSIC_VENDOR)await page.route('https://**/*',r=>{const f=path.join(process.env.CLASSIC_VENDOR,new URL(r.request().url()).pathname.split('/').pop());return fs.existsSync(f)?r.fulfill({path:f,contentType:'text/javascript'}):r.abort()});
 await page.goto('http://127.0.0.1:'+server.address().port+'/?gpu=0&final04=1',{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>typeof begin==='function'&&!!document.querySelector('#lobby .lc-v2-companion'),null,{timeout:70000});
 await page.locator('#lobby [data-action="play"]:visible').first().tap();await page.waitForFunction(()=>inMatch&&!assetLoading&&!want3D,null,{timeout:150000});

 const record=await page.evaluate(()=>{
 while(kickoffActive())update(tickDuration);update=()=>{};soundOn=false;time=100;renderClock=time;minions=[];nextWave=1e6;
 const h=player,c=nearestFree({x:480,y:2480},heroRadius(h));Object.assign(h,c,{hp:h.max,spawnEnd:0,walk:0,angle:0,castUntil:0,revealUntil:0});ClassicHeroDrive.reset(h);clearAttack();joy={x:0,y:0};cameraFree=false;returnCamera();
 const enemies=heroes.filter(e=>e.team!==side),foe=enemies[0],hiddenEnemy=enemies[1];const zone=bush.find(b=>D(h,b)>500&&free(b.x,b.y,heroRadius(hiddenEnemy)));if(!zone)throw Error('no far bush');
 Object.assign(hiddenEnemy,{x:zone.x,y:zone.y,hp:hiddenEnemy.max,revealUntil:0,spawnEnd:0});
 if(visibleTarget(hiddenEnemy))throw Error('test concealed hero is visible');
 Object.assign(foe,nearestFree({x:h.x+45,y:h.y},heroRadius(foe)),{hp:2,shield:0,spawnEnd:0,revealUntil:Infinity,petBattleLevel:0});
 startSmartReplay(false);
 for(let i=0;i<25;i++){time=100+i*.2;renderClock=time;h.x=c.x+i*.5;draw();if(i===10)hit(h,foe,25);}
 const lord=bosses.find(b=>b.kind==='lord');Object.assign(lord,{hp:1,shield:0});
 time=105.6;renderClock=time;draw();hit(h,lord,1000);
 for(let i=1;i<=18;i++){time=105.6+i*.2;renderClock=time;draw();}
 const before=[h.gold,h.xp,profile.coins,profile.matches];over=true;finish(true);
 const data=ClassicSmartReplay.load(localStorage);return {data,hiddenId:'h'+heroStyle(hiddenEnemy),killed:foe.hp,lord:lord.hp,before,after:[h.gold,h.xp,profile.coins,profile.matches],result:!document.querySelector('#result').hidden};
 });assert.equal(record.killed,0);assert.equal(record.lord,0);assert.ok(record.result);assert.ok(record.data);assert.ok(record.data.clips.some(c=>c.event.kind==='kill')&&record.data.clips.some(c=>c.event.kind==='lord'));assert.ok(record.data.clips.every(c=>c.frames.every(f=>!f.units.some(u=>u[0]===record.hiddenId))),'hidden enemy leaked');const bytes=JSON.stringify(record.data).length;assert.ok(bytes<160000);console.log('RECORDED',JSON.stringify({events:record.data.clips.map(c=>({event:c.event,frames:c.frames.length})),hidden:record.hiddenId,bytes,before:record.before,after:record.after}));
 await page.locator('#smartReplayResult details summary').tap();await page.waitForFunction(()=>document.querySelector('#smartReplayResult details').open);console.log('OPEN');
 const before=await page.evaluate(()=>[player.gold,player.xp,profile.coins,profile.matches]);
 const details=page.locator('#smartReplayResult details');const first=Number(await details.getAttribute('data-replay-time'));
 await details.locator('button').tap();await page.waitForFunction(t=>Number(document.querySelector('#smartReplayResult details')?.dataset.replayTime)>t+.25,first);
 console.log('PLAYING');const after=await page.evaluate(()=>[player.gold,player.xp,profile.coins,profile.matches]);assert.deepEqual(before,after);await details.locator('button').tap();
 await details.locator('select').selectOption({index:1});await details.locator('input[type=range]').fill('700');const replayTime=Number(await details.getAttribute('data-replay-time'));assert.ok(replayTime>100);
 if(process.env.REPLAY_SHOT)await page.screenshot({path:process.env.REPLAY_SHOT,timeout:10000});
 await page.locator('#result [data-action=leave]').tap();await page.locator('#lobby [data-page=tasks]:visible').first().tap();await page.waitForFunction(()=>!!document.querySelector('#smartReplayLast details'));await page.locator('[data-classic-language="en"]:visible').first().tap();await page.waitForFunction(()=>document.querySelector('#smartReplayLast summary')?.textContent==='Tactical replay · highlights');
 assert.deepEqual(errors,[]);console.log('PASS actual kill and Lord capture, bounded saved replay, scrub, hidden enemy absent, result and last replay accessible without rewards');await page.close();
 }finally{await browser.close();await new Promise(r=>server.close(r))}})().catch(e=>{console.error(e);server.close();process.exitCode=1});
