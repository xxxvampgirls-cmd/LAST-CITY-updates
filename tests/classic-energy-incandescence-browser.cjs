/* Checks the localized Energy Golem material and its portrait in the actual Babylon lobby and match. */
const assert=require('node:assert/strict'),http=require('node:http'),path=require('node:path'),fs=require('node:fs');
const {chromium}=require('playwright-core');
const root=path.resolve(__dirname,'../arena'),vendor=process.env.CLASSIC_VENDOR;
const mime={'.js':'text/javascript','.mjs':'text/javascript','.html':'text/html;charset=utf-8','.css':'text/css','.svg':'image/svg+xml','.webp':'image/webp','.png':'image/png','.glb':'model/gltf-binary'};
const server=http.createServer((req,res)=>{
 const name=new URL(req.url,'http://localhost').pathname;
 const p=path.resolve(root,'.'+(name==='/'?'/index.html':name));
 if(!p.startsWith(root+path.sep)||!fs.existsSync(p)||!fs.statSync(p).isFile()){res.writeHead(404).end();return;}
 res.setHeader('content-type',mime[path.extname(p)]||'application/octet-stream');
 const range=/^bytes=(\d+)-(\d+)$/.exec(req.headers.range||'');
 if(range&&p.endsWith('.zip')){
  const size=fs.statSync(p).size,start=+range[1],end=+range[2];
  if(end>=size||start>end){res.writeHead(416).end();return;}
  res.writeHead(206,{'Content-Range':'bytes '+start+'-'+end+'/'+size,'Content-Length':end-start+1});
  return fs.createReadStream(p,{start,end}).pipe(res);
 }
 fs.createReadStream(p).pipe(res);
});
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--no-sandbox','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
 const mobile=process.env.ENERGY_TOUCH==='1',errors=[];
 try{
  const page=await browser.newPage({viewport:mobile?{width:844,height:390}:{width:1280,height:720},isMobile:mobile,hasTouch:mobile,reducedMotion:'reduce'});
  page.on('pageerror',e=>errors.push(e.message));
  if(vendor)await page.route('https://cdn.jsdelivr.net/**',r=>{
   const f=path.join(vendor,new URL(r.request().url()).pathname.split('/').pop());
   return fs.existsSync(f)?r.fulfill({path:f,contentType:'text/javascript'}):r.continue();
  });
  await page.addInitScript(()=>localStorage.setItem('last-city-profile-v03',JSON.stringify({hero:9,map:0,menuDance:false})));
  await page.goto('http://127.0.0.1:'+server.address().port+'/?hero=9&gpu=0&quality=low',{waitUntil:'domcontentloaded'});
  const click=selector=>mobile?page.locator(selector).tap():page.locator(selector).click();
  await page.locator('#skipIntro').click({timeout:1200}).catch(()=>{});
  await click('.lc-roster-strip [data-hero="9"]');
  await page.waitForFunction(()=>document.querySelector('.model-ready canvas.lc-model[data-hero-id="9"]')&&lobbyViewer[0]?.scene.materials.some(m=>m.emissiveTexture?.name==='Classic energy • teal inlays'&&m.emissiveTexture.isReady()),null,{timeout:60000});
  if(!mobile)assert.equal(await page.locator('.model-ready canvas.lc-model[data-hero-id="9"]').evaluate(c=>getComputedStyle(c).transform),'none','Energy Golem head and feet stay in the desktop framing');
  const capture=async label=>{if(process.env.ENERGY_SCREEN)await page.screenshot({path:process.env.ENERGY_SCREEN+'-'+label+'.png'});};
  if(process.env.ENERGY_SCREEN){
   await page.evaluate(()=>{const s=lobbyViewer[0].scene;s.animationsEnabled=false;const m=s.materials.find(x=>x.emissiveTexture?.name==='Classic energy • teal inlays');m.emissiveColor.set(0,0,0);});
   await page.waitForTimeout(210);await capture('before-lobby');
   await page.evaluate(()=>lobbyViewer[0].scene.materials.find(x=>x.emissiveTexture?.name==='Classic energy • teal inlays').emissiveColor.set(.44,.54,.54));
   await page.waitForTimeout(240);
  }
  await capture('lobby');
  console.log('Lobby:',await page.evaluate(()=>{
   const s=lobbyViewer[0].scene,m=s.materials.find(x=>x.emissiveTexture?.name==='Classic energy • teal inlays');
   return {atlas:m.albedoTexture?.isReady(),emissive:m.emissiveTexture.isReady(),uv:m.emissiveTexture.coordinatesIndex};
  }));
  await click('#lobby [data-action="play"]');
  await page.waitForFunction(()=>!assetLoading&&active3D&&time>.25&&modernRenderer?.info().customHeroAssets===10,null,{timeout:120000,polling:350});
  await page.waitForFunction(()=>{const f=document.getElementById('lcFace');return player.spec.name==='Энергоголем'&&f?.currentSrc.includes('/hero-portraits/hero-9.webp')&&f.naturalWidth>0&&!f.classList.contains('concept');});
  const result=await page.evaluate(()=>{
   const ss=BABYLON.EngineStore.Instances.flatMap(e=>e.scenes);
   const s=ss.find(x=>x.getTransformNodeByName('custom-hero-9')),root=s.getTransformNodeByName('custom-hero-9');
   const mesh=root.getChildMeshes().find(m=>m.skeleton&&m.material?.emissiveTexture?.name==='Classic energy • teal inlays');
   const props=s.meshes.filter(m=>m.material?.emissiveTexture?.name==='Classic energy • teal inlays');
   return {body:!!mesh,texture:mesh?.material?.emissiveTexture?.isReady(),propsOutsideActor:props.filter(m=>!m.isDescendantOf(root)).length,face:document.querySelector('#lcFace').getAttribute('src')};
  });
  assert.equal(result.body,true);
  assert.equal(result.texture,true);
  assert.equal(result.propsOutsideActor,0);
  assert.equal(result.face,'hero-portraits/hero-9.webp');
  assert.deepEqual(errors,[]);
  await capture('match');
  console.log('Match:',result);
 }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);server.close();process.exitCode=1;});
