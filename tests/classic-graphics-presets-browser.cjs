/* Graphics presets and shadow preference migration through the actual Classic lobby. Rendering intentionally disabled; actual 3D presets are smoke-tested separately. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright-core');
const root=path.resolve(process.argv[2]||path.join(__dirname,'..'),'arena');
const mime={'.html':'text/html; charset=utf-8','.js':'application/javascript','.mjs':'application/javascript','.css':'text/css','.webp':'image/webp','.png':'image/png','.glb':'model/gltf-binary','.svg':'image/svg+xml'};
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM || (process.env.PLAYWRIGHT_USE_LAMBDA ? await require('@sparticuz/chromium').default.executablePath() : undefined),proxy:process.env.HTTPS_PROXY?{server:process.env.HTTPS_PROXY}:undefined,args:['--no-sandbox','--disable-gpu']});
 try{
  const p=await browser.newPage({viewport:{width:1280,height:720}});
  const issues=[];p.on('pageerror',e=>issues.push(String(e)));
  // Browser, not a copied simulator: runs full index JS. Rendering is deliberately suppressed
  // here to keep the exact boundary deterministic and leave art QA independent.
  await p.addInitScript(()=>{window.requestAnimationFrame=()=>1;window.cancelAnimationFrame=()=>{};if(!localStorage.getItem('last-city.classic.quality'))localStorage.setItem('classic.longShadows','0')});
  await p.route('**/*',r=>{
   const u=new URL(r.request().url()),f=path.resolve(root,'.'+u.pathname.replace(/^\/$/,'/index.html'));
   if(u.hostname==='last-city-classic.pages.dev'&&f.startsWith(root+path.sep)&&fs.existsSync(f)&&fs.statSync(f).isFile())return r.fulfill({path:f,contentType:mime[path.extname(f)]||'application/octet-stream'});
   return r.fulfill({status:404,body:''});
  });
  const res=await p.goto('https://last-city-classic.pages.dev/',{waitUntil:'domcontentloaded'});assert.equal(res.status(),200);
  await p.waitForFunction(()=>!!window.LAST_CITY_TEST,null,{polling:10,timeout:15000});





 await p.locator('#lobby [data-page="settings"]:visible').first().click();
 const rows=[];
 for(const tier of ['Medium','Low','High','Ultra']){
  await p.locator('#lobbyQuality').selectOption(tier);
  rows.push({tier,shadows:await p.locator('#lobbyLongShadows').isChecked(),core:await p.evaluate(()=>window.classicHUD.longShadows)});
 }
 console.log(JSON.stringify({rows,issues}));
 assert.deepEqual(rows.map(x=>[x.tier,x.shadows,x.core]),[['Medium',true,true],['Low',false,false],['High',true,true],['Ultra',true,true]]);
 await p.reload({waitUntil:'domcontentloaded'});await p.waitForFunction(()=>!!window.LAST_CITY_TEST,null,{polling:10});
 await p.locator('#lobby [data-page="settings"]:visible').first().click();
 assert.equal(await p.locator('#lobbyQuality').inputValue(),'Ultra');
 assert.equal(await p.locator('#lobbyLongShadows').isChecked(),true);
 assert.equal(await p.evaluate(()=>{document.getElementById('classicQuality').value='Low';return window.classicHUD.longShadows}),false,'direct Low preset must be cheap before next match');
 assert.deepEqual(issues,[]);
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
