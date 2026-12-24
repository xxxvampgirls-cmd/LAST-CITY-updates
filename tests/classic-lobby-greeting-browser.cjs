/* Final04 preview, actual Classic gameplay scene. Existing release remains unchanged. */
const {chromium}=require('playwright-core'),assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs'),http=require('node:http');
const root=path.resolve(__dirname,'../arena'),mime={'.html':'text/html;charset=utf-8','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.webp':'image/webp','.glb':'model/gltf-binary','.ogg':'audio/ogg','.woff2':'font/woff2','.ttf':'font/ttf'};
const server=http.createServer((req,res)=>{const pathname=new URL(req.url,'http://localhost').pathname;const f=path.resolve(root,'.'+(pathname==='/'?'/index.html':pathname));if(!f.startsWith(root+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile()){res.writeHead(404);return res.end()}if(pathname==='/Cute-Pets-Wildlife-FREE-Sample-CC0.zip'&&req.headers.range==='bytes=538940-1046155'){res.writeHead(206,{'content-type':'application/zip','content-range':'bytes 538940-1046155/'+fs.statSync(f).size,'content-length':507216});fs.createReadStream(f,{start:538940,end:1046155}).pipe(res);return}res.setHeader('content-type',mime[path.extname(f)]||'application/octet-stream');fs.createReadStream(f).pipe(res)});
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--no-sandbox','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});try{
 const page=await browser.newPage({viewport:{width:390,height:720},isMobile:true,hasTouch:true,ignoreHTTPSErrors:true}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(()=>{Element.prototype.requestFullscreen=async()=>{};localStorage.setItem('last-city-profile-v03',JSON.stringify({hero:1,map:0,tutorial:'complete',companions:{1:'fox'}}));localStorage.setItem('last-city.classic.quality','Medium');localStorage.setItem('classic.dayNight','day')});
 if(process.env.CLASSIC_VENDOR)await page.route('https://**/*',r=>{const f=path.join(process.env.CLASSIC_VENDOR,new URL(r.request().url()).pathname.split('/').pop());return fs.existsSync(f)?r.fulfill({path:f,contentType:'text/javascript'}):r.abort()});
 await page.goto('http://127.0.0.1:'+server.address().port+'/?gpu=0&final04=1',{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>typeof begin==='function'&&!!document.querySelector('#lobby .lc-v2-companion'),null,{timeout:70000});

 await page.locator('#lobby [data-page=settings]:visible').first().tap({timeout:20000});
 assert.equal(await page.evaluate(()=>soundOn),true);
 await page.waitForFunction(()=>quietAudio.menuTime()>.45);
 await page.locator('#lobby [data-page=home]:visible').first().tap();
 const canvas=page.locator('.model-ready canvas.lc-model');
 await page.waitForFunction(()=>document.querySelector('.model-ready canvas.lc-model[role=button]')&&lobbyViewer[0]?.danceMix>.8,null,{timeout:45000});
 const original=await page.evaluate(()=>({song:quietAudio.menuTime(),hero:document.querySelector('.model-ready canvas').dataset.heroId,mix:lobbyViewer[0].danceMix}));
 console.log('BEFORE',original);assert.ok(original.mix>.8);
 const readLight=()=>page.evaluate(()=>{const scene=lobbyViewer[0].scene,c=document.querySelector('.model-ready canvas.lc-model'),b=c.getBoundingClientRect(),bg=document.querySelector('#lobby'),light=scene.getLightByName('sunset rim');return {phase:scene.metadata?.classicLobbyLight,key:light.diffuse.asArray(),strength:light.intensity,fill:scene.getLightByName('lantern fill').intensity,lights:scene.lights.length,rect:[b.x,b.y,b.width,b.height],tint:bg.style.getPropertyValue('--lc-lobby-atmo'),background:getComputedStyle(bg).backgroundSize,clock:lobbyLightStart}});
 const warm=await readLight();assert.equal(warm.phase,0);assert.ok(warm.key[0]>.9&&warm.key[2]<.4);assert.ok(warm.background.includes('134%'));
 if(process.env.LOBBY_LIGHT_SHOTS)await page.screenshot({path:process.env.LOBBY_LIGHT_SHOTS+'/warm.png',timeout:10000});
 const setMode=mode=>page.evaluate(mode=>{const el=document.querySelector('#classicDayNight');el.value=mode;el.dispatchEvent(new Event('change',{bubbles:true}))},mode);
 await setMode('night');await page.waitForFunction(()=>lobbyViewer[0]?.scene.metadata?.classicLobbyLight===1);
 const night=await readLight();assert.equal(night.phase,1);assert.ok(night.key[2]>.95&&night.key[0]<.7&&night.fill>warm.fill);assert.equal(night.lights,warm.lights);assert.deepEqual(night.rect,warm.rect);assert.notEqual(night.tint,warm.tint);assert.equal(night.clock,warm.clock);
 if(process.env.LOBBY_LIGHT_SHOTS)await page.screenshot({path:process.env.LOBBY_LIGHT_SHOTS+'/night.png',timeout:10000});
 await setMode('dynamic');await page.waitForFunction(()=>{const k=lobbyViewer[0]?.scene.metadata?.classicLobbyLight;return k>0&&k<1});const dynamic=await readLight();assert.equal(dynamic.clock,warm.clock);assert.ok(Math.abs(dynamic.strength-2.05)<1);console.log('LIGHT',JSON.stringify({warm,night,dynamic}));

 await canvas.evaluate(el=>{el.dispatchEvent(new PointerEvent('pointerdown',{pointerId:99,clientX:10,clientY:10,bubbles:true}));el.dispatchEvent(new PointerEvent('pointerup',{pointerId:99,clientX:70,clientY:10,bubbles:true}));});assert.equal(await page.evaluate(()=>lobbyViewer[0].greeting),null);
 await canvas.tap();
 await page.waitForFunction(()=>lobbyViewer[0]?.greeting&&lobbyViewer[0].danceMix<.1,null,{timeout:10000});
 const first=await page.evaluate(()=>({greeting:lobbyViewer[0].greeting,mix:lobbyViewer[0].danceMix,song:quietAudio.menuTime(),label:document.querySelector('.model-ready canvas').ariaLabel}));
 console.log('GREETING',first);assert.ok(first.greeting&&first.mix<.1);assert.ok(first.song>=original.song);
 await page.waitForFunction(()=>lobbyViewer[0]?.greeting?.clip==='sit'&&lobbyViewer[0]?.greeting?.phase>.4,null,{timeout:10000});
 if(process.env.LOBBY_GREETING_SHOT)await page.screenshot({path:process.env.LOBBY_GREETING_SHOT,timeout:10000})
 await page.waitForFunction(()=>!lobbyViewer[0]?.greeting&&lobbyViewer[0]?.danceMix>.8,null,{timeout:15000});
 const resumed=await page.evaluate(()=>({song:quietAudio.menuTime(),mix:lobbyViewer[0].danceMix,hero:document.querySelector('.model-ready canvas').dataset.heroId,canvases:document.querySelectorAll('.model-ready canvas.lc-model').length}));
 console.log('RESUMED',resumed);assert.ok(resumed.song>first.song&&resumed.mix>.8&&resumed.canvases===1&&resumed.hero===original.hero);
 await page.locator('[data-classic-language="en"]:visible').first().tap();await page.waitForFunction(()=>document.querySelector('.model-ready canvas.lc-model').getAttribute('aria-label')==='Tap to greet');
 await canvas.press('Enter');await page.waitForFunction(()=>!!lobbyViewer[0]?.greeting);
 await page.locator('.lc-roster-strip [data-hero="0"]').tap();
 await page.waitForFunction(()=>document.querySelector('.model-ready canvas.lc-model')?.dataset.heroId==='0'&&!lobbyViewer[0]?.greeting&&lobbyViewer.length===1,null,{timeout:45000});
 const changed=await readLight();assert.equal(changed.clock,warm.clock);assert.ok(changed.phase>=0&&changed.phase<=1);assert.equal(changed.lights,warm.lights);assert.deepEqual(errors,[]);console.log('PASS lighting, tap, song continues, greeting ends, dance resumes, keyboard, safe hero swap');await page.close();
 }finally{await browser.close();await new Promise(r=>server.close(r))}})().catch(e=>{console.error(e);server.close();process.exitCode=1});
