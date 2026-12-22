/* Actual Classic simulation: timed Lord, capture, attack contacts, structures, wave collision. Rendering intentionally off. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {chromium}=require('playwright-core');
const root=path.resolve(process.argv[2]||path.join(__dirname,'..'),'arena');
const mime={'.html':'text/html; charset=utf-8','.js':'application/javascript','.mjs':'application/javascript','.css':'text/css','.webp':'image/webp','.png':'image/png','.glb':'model/gltf-binary','.svg':'image/svg+xml'};
const server=http.createServer((req,res)=>{
 const f=path.resolve(root,'.'+new URL(req.url,'http://localhost').pathname.replace(/^\/$/,'/index.html'));
 if(!f.startsWith(root+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile()){res.writeHead(404);res.end();return}
 res.setHeader('Content-Type',mime[path.extname(f)]||'application/octet-stream');fs.createReadStream(f).pipe(res)
});
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM || (process.env.PLAYWRIGHT_USE_LAMBDA ? await require('@sparticuz/chromium').default.executablePath() : undefined),args:['--no-sandbox','--disable-gpu']});
 try{
  const p=await browser.newPage({viewport:{width:1280,height:720}});
  const issues=[];p.on('pageerror',e=>issues.push(String(e)));
  // Browser, not a copied simulator: runs full index JS. Rendering is deliberately suppressed
  // here to keep the exact boundary deterministic and leave art QA independent.
  await p.addInitScript(()=>{window.requestAnimationFrame=()=>1;window.cancelAnimationFrame=()=>{}});
  await p.route('https://**/*',r=>r.abort());
  await p.goto('http://127.0.0.1:'+server.address().port+'/',{waitUntil:'domcontentloaded'});
  await p.waitForFunction(()=>!!window.LAST_CITY_TEST,{polling:10});




 const v=await p.evaluate(()=>window.LAST_CITY_TEST.version);
 assert.match(v,/^\d+\.\d+$/);
 assert.ok((await p.locator('.lc-v2-version').first().textContent()).includes(v));
 assert.equal(await p.locator('#lcVersion').textContent(),'CLASSIC · '+v);
 await p.locator('#lobby [data-page="settings"]:visible').first().click();
 assert.equal(await p.locator('#lcDevelopmentStatus').getAttribute('data-installed'),v);
 assert.equal(await p.locator('#lobbyDayNight').inputValue(),'dynamic');
 await p.locator('#lobbyDayNight').selectOption('night');await p.locator('#lobbyLongShadows').check();
 assert.deepEqual(await p.evaluate(()=>[localStorage.getItem('classic.dayNight'),localStorage.getItem('classic.longShadows')]),['night','1']);
 await p.reload({waitUntil:'domcontentloaded'});await p.waitForFunction(()=>!!window.LAST_CITY_TEST);
 await p.locator('#lobby [data-page="settings"]:visible').first().click();
 assert.equal(await p.locator('#lobbyDayNight').inputValue(),'night');assert.equal(await p.locator('#lobbyLongShadows').isChecked(),true);
 const stats=await p.evaluate(()=>{
  mode='classic';mapPick=0;selected=0;$('side').value='0';inMatch=true;devBots=true;
  const snapshot=()=>({base:bases.map(x=>x.hp),hero:heroes.map(x=>[x.hp,x.max,x.spec.atk,x.spec.speed]),tower:towers.map(x=>[x.hp,x.max]),camp:camps.map(x=>[x.hp,x.max]),time});
  $('classicDayNight').value='night';$('classicDayNight').dispatchEvent(new Event('change'));reset(0);const n=snapshot();
  $('classicDayNight').value='day';$('classicDayNight').dispatchEvent(new Event('change'));reset(0);const d=snapshot();return {n,d,mode:window.classicHUD.dayNight};
 });
 assert.deepEqual(stats.n,stats.d);assert.equal(stats.mode,'day');assert.deepEqual(issues,[]);
 console.log(JSON.stringify({version:v,preference:true,visualOnly:true,errors:issues}));
 }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);server.close();process.exitCode=1});
