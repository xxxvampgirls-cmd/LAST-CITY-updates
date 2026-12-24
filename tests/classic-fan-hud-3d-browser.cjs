/* Real 3D touch match: contextual bridge and compact combat fan, quick squad orders. */
const {chromium}=require('playwright-core'),assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs'),http=require('node:http');
const root=path.resolve(__dirname,'../arena'),mime={'.html':'text/html;charset=utf-8','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.webp':'image/webp','.glb':'model/gltf-binary','.ogg':'audio/ogg','.woff2':'font/woff2','.ttf':'font/ttf'};
const server=http.createServer((req,res)=>{const pathname=new URL(req.url,'http://localhost').pathname;const f=path.resolve(root,'.'+(pathname==='/'?'/index.html':pathname));if(!f.startsWith(root+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile()){res.writeHead(404);return res.end()}if(pathname==='/Cute-Pets-Wildlife-FREE-Sample-CC0.zip'&&req.headers.range==='bytes=538940-1046155'){res.writeHead(206,{'content-type':'application/zip','content-range':'bytes 538940-1046155/'+fs.statSync(f).size,'content-length':507216});fs.createReadStream(f,{start:538940,end:1046155}).pipe(res);return}res.setHeader('content-type',mime[path.extname(f)]||'application/octet-stream');fs.createReadStream(f).pipe(res)});
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--no-sandbox','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});try{
 const page=await browser.newPage({viewport:{width:844,height:390},isMobile:true,hasTouch:true,ignoreHTTPSErrors:true}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(()=>{Element.prototype.requestFullscreen=async()=>{};localStorage.setItem('last-city-profile-v03',JSON.stringify({hero:1,map:0,tutorial:'complete',companions:{1:'oreshek',3:'oreshek'}}));localStorage.setItem('last-city.classic.quality','Medium');localStorage.setItem('classic.dayNight','day')});
 if(process.env.CLASSIC_VENDOR)await page.route('https://**/*',r=>{const f=path.join(process.env.CLASSIC_VENDOR,new URL(r.request().url()).pathname.split('/').pop());return fs.existsSync(f)?r.fulfill({path:f,contentType:'text/javascript'}):r.abort()});
 await page.goto('http://127.0.0.1:'+server.address().port+'/?gpu=0&final04=1',{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>typeof begin==='function'&&!!document.querySelector('#lobby .lc-v2-companion'),null,{timeout:70000});
 assert.deepEqual(await page.evaluate(()=>[companionFor(1).id,companionFor(3).id,companionFor(0).id]),['oreshek','oreshek','buran']);
 await page.locator('#lobby [data-action="play"]:visible').first().tap();await page.waitForFunction(()=>inMatch&&!assetLoading&&active3D&&modernRenderer?.info().riggedHeroes===10,null,{timeout:150000});


 await page.evaluate(()=>{while(kickoffActive())update(tickDuration);time=181;renderClock=time;const b=river.bridgeState.bridges.find(q=>targetLegal(q));const p=nearestFree(bridgeAim(player,b),heroRadius(player));Object.assign(player,p,{cd:0,castUntil:0,strikeEnd:0,spawnEnd:0});cam.x=p.x;cam.y=p.y;cameraGoal=cameraZoom=1;syncBridgeDirect();update=()=>{};draw()});
 await page.waitForTimeout(250);assert.ok(await page.locator('#bridgeDirectControl').isVisible());
 const all=await page.evaluate(()=>[...document.querySelectorAll('.skills button[data-command],#combatUtility button,#bridgeDirectControl')].filter(b=>!b.hidden).map(b=>{const r=b.getBoundingClientRect(),hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return {key:b.dataset.command||b.id,w:r.width,h:r.height,hit:hit===b||b.contains(hit)}}));assert.ok(all.every(b=>b.hit),JSON.stringify(all));
 fs.mkdirSync('touch1778',{recursive:true});await page.screenshot({path:'touch1778/fan-3d-844.png'});
 await page.locator('#tacticButton').tap();assert.equal(await page.locator('#tacticPanel').isVisible(),true);assert.equal(await page.locator('#tacticExtra').evaluate(e=>e.open),false);await page.screenshot({path:'touch1778/fan-3d-orders.png'});
 await page.locator('[data-tactic=retreat]').tap();assert.equal(await page.locator('#tacticPanel').isVisible(),false);
 console.log('REAL MATCH',JSON.stringify(all),'3D');
 assert.deepEqual(errors,[]);await page.close();
 }finally{await browser.close();await new Promise(r=>server.close(r))}})().catch(e=>{console.error(e);server.close();process.exitCode=1});
