/* Final04 preview, actual Classic gameplay scene. Existing release remains unchanged. */
const {chromium}=require('playwright-core'),assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs'),http=require('node:http');
const root=path.resolve(__dirname,'../arena'),mime={'.html':'text/html;charset=utf-8','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.webp':'image/webp','.glb':'model/gltf-binary','.ogg':'audio/ogg','.woff2':'font/woff2','.ttf':'font/ttf'};
const server=http.createServer((req,res)=>{const pathname=new URL(req.url,'http://localhost').pathname;const f=path.resolve(root,'.'+(pathname==='/'?'/index.html':pathname));if(!f.startsWith(root+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile()){res.writeHead(404);return res.end()}if(pathname==='/Cute-Pets-Wildlife-FREE-Sample-CC0.zip'&&req.headers.range==='bytes=538940-1046155'){res.writeHead(206,{'content-type':'application/zip','content-range':'bytes 538940-1046155/'+fs.statSync(f).size,'content-length':507216});fs.createReadStream(f,{start:538940,end:1046155}).pipe(res);return}res.setHeader('content-type',mime[path.extname(f)]||'application/octet-stream');fs.createReadStream(f).pipe(res)});

(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--no-sandbox','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});try{
const page=await browser.newPage({viewport:{width:390,height:720},isMobile:true,hasTouch:true,ignoreHTTPSErrors:true}),errors=[];
page.on('pageerror',e=>errors.push(e.message));
await page.addInitScript(()=>{Element.prototype.requestFullscreen=async()=>{};if(!localStorage.getItem('sealTestReady')){localStorage.setItem('last-city-profile-v03',JSON.stringify({hero:1,map:0,tutorial:'complete',companions:{1:'fox'},petCollection:{owned:{'fox:common':1,'fox:rare':1,'fox:legendary':1}}}));localStorage.setItem('sealTestReady','1')}localStorage.setItem('last-city.classic.quality','Medium');localStorage.setItem('classic.dayNight','day')});
if(process.env.CLASSIC_VENDOR)await page.route('https://**/*',r=>{const f=path.join(process.env.CLASSIC_VENDOR,new URL(r.request().url()).pathname.split('/').pop());return fs.existsSync(f)?r.fulfill({path:f,contentType:'text/javascript'}):r.abort()});
await page.goto('http://127.0.0.1:'+server.address().port+'/?gpu=0&final04=1',{waitUntil:'domcontentloaded'});
await page.waitForFunction(()=>document.querySelector('.model-ready canvas.lc-model')&&lobbyViewer[0]?.scene.meshes.some(m=>m.name.includes('fox')),null,{timeout:65000});
const snapshot=()=>page.evaluate(()=>{const s=lobbyViewer[0]?.scene;return {seals:s?.meshes.filter(m=>m.name.startsWith('earned-talisman-')).map(m=>({name:m.name,position:m.position.asArray(),visible:m.isEnabled(),pick:m.isPickable})),lights:s?.lights.length,scale:profile.companions,selected}});
assert.equal((await snapshot()).seals.length,0);
if(process.env.SEAL_SHOTS)await page.screenshot({path:process.env.SEAL_SHOTS+'/untouched.png'});
await page.evaluate(()=>go('chests'));assert.equal(await page.evaluate(()=>collectionCore.equip(profile.petCollection,selected,'cat','legendary').ok),false);await page.locator('[data-talisman-equip="fox:legendary"]').tap();assert.equal(await page.evaluate(()=>equippedSeal(selected,'fox')),'legendary');await page.evaluate(()=>go('home'));
await page.waitForFunction(()=>lobbyViewer[0]?.scene.getMeshByName('earned-talisman-legendary')?.isEnabled(),null,{timeout:65000});
console.log('LEGENDARY',await snapshot());assert.equal((await snapshot()).lights,3);assert.equal((await snapshot()).seals[0].pick,false);
if(process.env.SEAL_SHOTS)await page.screenshot({path:process.env.SEAL_SHOTS+'/legendary.png'});
await page.setViewportSize({width:844,height:390});await page.waitForTimeout(800);
if(process.env.SEAL_SHOTS)await page.screenshot({path:process.env.SEAL_SHOTS+'/landscape.png'});
await page.evaluate(()=>go('pets'));await page.waitForFunction(()=>document.querySelector('[data-pet-preview]')?.dataset.state==='ready',null,{timeout:65000});
assert.ok(await page.evaluate(()=>BABYLON.EngineStore.Instances.flatMap(e=>e.scenes).find(s=>s.metadata?.classicPetGallery==='fox')?.getMeshByName('earned-talisman-legendary')?.isEnabled()));
if(process.env.SEAL_SHOTS)await page.screenshot({path:process.env.SEAL_SHOTS+'/gallery.png'});
await page.evaluate(()=>go('chests'));await page.locator('[data-talisman-equip="fox:rare"]').tap();await page.evaluate(()=>go('home'));await page.waitForFunction(()=>lobbyViewer[0]?.scene.getMeshByName('earned-talisman-rare')?.isEnabled(),null,{timeout:65000});
assert.equal((await snapshot()).seals.length,1);
await page.reload({waitUntil:'domcontentloaded'});await page.waitForFunction(()=>lobbyViewer[0]?.scene.getMeshByName('earned-talisman-rare')?.isEnabled(),null,{timeout:65000});assert.equal(await page.evaluate(()=>equippedSeal(selected,'fox')),'rare');
await page.evaluate(()=>go('chests'));await page.locator('[data-talisman-equip="fox:common"]').tap();await page.emulateMedia({reducedMotion:'reduce'});await page.evaluate(()=>go('home'));await page.waitForFunction(()=>lobbyViewer[0]?.scene.getMeshByName('earned-talisman-common')?.isEnabled(),null,{timeout:65000});const position=(await snapshot()).seals[0].position;await page.waitForTimeout(350);assert.deepEqual((await snapshot()).seals[0].position,position);
await page.evaluate(()=>go('pets'));await page.waitForFunction(()=>document.querySelector('[data-pet-preview]')?.dataset.state==='ready',null,{timeout:65000});await page.evaluate(()=>clearTalisman());await page.evaluate(()=>go('home'));await page.waitForFunction(()=>document.querySelector('.model-ready canvas.lc-model')&&lobbyViewer[0]?.scene.meshes.some(m=>m.name.includes('fox')),null,{timeout:65000});assert.equal((await snapshot()).seals.length,0);
assert.deepEqual(errors,[]);console.log('PASS unlocked only, no original model changes, no added lights, mobile layout, gallery, swap/persistence/clear');
}finally{await browser.close();await new Promise(r=>server.close(r))}})().catch(e=>{console.error(e);server.close();process.exitCode=1});
