/* Final04 preview, actual Classic gameplay scene. Existing release remains unchanged. */
const {chromium}=require('playwright-core'),assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs'),http=require('node:http');
const root=path.resolve(__dirname,'../arena'),mime={'.html':'text/html;charset=utf-8','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.webp':'image/webp','.glb':'model/gltf-binary','.ogg':'audio/ogg','.woff2':'font/woff2','.ttf':'font/ttf'};
const server=http.createServer((req,res)=>{const pathname=new URL(req.url,'http://localhost').pathname;const f=path.resolve(root,'.'+(pathname==='/'?'/index.html':pathname));if(!f.startsWith(root+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile()){res.writeHead(404);return res.end()}if(pathname==='/Cute-Pets-Wildlife-FREE-Sample-CC0.zip'&&req.headers.range==='bytes=538940-1046155'){res.writeHead(206,{'content-type':'application/zip','content-range':'bytes 538940-1046155/'+fs.statSync(f).size,'content-length':507216});fs.createReadStream(f,{start:538940,end:1046155}).pipe(res);return}res.setHeader('content-type',mime[path.extname(f)]||'application/octet-stream');fs.createReadStream(f).pipe(res)});


(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--no-sandbox','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});try{
 const page=await browser.newPage({viewport:{width:390,height:720},isMobile:true,hasTouch:true,ignoreHTTPSErrors:true}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(()=>{Element.prototype.requestFullscreen=async()=>{};if(!localStorage.getItem('progressionHubTest')){localStorage.setItem('last-city-profile-v03',JSON.stringify({hero:1,map:0,tutorial:'complete',coins:800,eggs:9,pets:{1:1},petCollection:{seed:'test-match',pending:2},mastery:{heroes:{1:{xp:450,matches:6,wins:3,title:'hero3'}},weeklyCompleted:1}}));localStorage.setItem('progressionHubTest','1')}localStorage.setItem('classic.language.v1','ru')});
 if(process.env.CLASSIC_VENDOR)await page.route('https://**/*',r=>{const f=path.join(process.env.CLASSIC_VENDOR,new URL(r.request().url()).pathname.split('/').pop());return fs.existsSync(f)?r.fulfill({path:f,contentType:'text/javascript'}):r.abort()});
 await page.goto('http://127.0.0.1:'+server.address().port+'/?gpu=0',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>document.querySelector('#lobby .lc-v2-companion')&&window.ClassicPetCollection,null,{timeout:65000});
 const wallet=page.locator('#wallet .lc-money').nth(1);
 assert.equal(await wallet.getAttribute('aria-label'),'Талисманы: 2');
 assert.match(await page.locator('.lc-v2-hero-name .lc-mastery-current').innerText(),/Ученик сакуры/);
 assert.match(await page.locator('.lc-v2-links [data-page=chests]').innerText(),/Талисманы/i);
 await page.locator('.lc-v2-links [data-page=chests]').tap();
 const archive=page.locator('#legacyRewards');assert.equal(await archive.getAttribute('open'),null);assert.equal(await page.locator('#hub [data-action=hatch]').isVisible(),false);
 assert.equal(await page.evaluate(()=>profile.eggs),9);
 await page.locator('[data-action=openTalisman]').tap();
 await page.waitForFunction(()=>!talismanBusy);assert.equal(await wallet.getAttribute('aria-label'),'Талисманы: 1');
 assert.equal(await page.evaluate(()=>profile.eggs),9);
 await archive.locator('summary').tap();assert.equal(await page.locator('[data-action=hatch]').isVisible(),true);
 const before=await page.evaluate(()=>({coins:profile.coins,eggs:profile.eggs,pending:collectionView().pending}));
 await page.locator('[data-action=hatch]').tap();await page.waitForFunction(()=>!hatchBusy,null,{timeout:10000});
 const after=await page.evaluate(()=>({coins:profile.coins,eggs:profile.eggs,pending:collectionView().pending}));
 assert.deepEqual(after,{coins:before.coins+160,eggs:before.eggs-1,pending:before.pending});
 // Close legacy reward popup through existing control if present before proceeding.
 await page.evaluate(()=>{document.querySelector('#closeReward')?.click();go('heroes')});
 assert.match(await page.locator('[data-mastery-title=week4]').innerText(),/Недель 4/);
 await page.evaluate(()=>go('home'));await page.locator('[data-classic-language=en]:visible').first().tap();await page.waitForFunction(()=>window.classicLocale?.language==='en');
 assert.equal(await wallet.getAttribute('aria-label'),'Talismans: 1');
 assert.match(await page.locator('.lc-v2-hero-name .lc-mastery-current').innerText(),/Sakura Apprentice/i);
 if(process.env.PROGRESSION_SHOTS)await page.screenshot({path:process.env.PROGRESSION_SHOTS+'/home-en.png'});
 for(const [w,h] of [[320,568],[844,390]]){
  await page.setViewportSize({width:w,height:h});await page.waitForTimeout(250);
  const g=await page.evaluate(()=>{const title=document.querySelector('.lc-v2-hero-name .lc-mastery-current').getBoundingClientRect(),play=document.querySelector('[data-action=play]').getBoundingClientRect(),pet=document.querySelector('.lc-v2-companion').getBoundingClientRect();return {title:[title.left,title.top,title.right,title.bottom],play:[play.left,play.top,play.right,play.bottom],pet:[pet.left,pet.top,pet.right,pet.bottom],screen:[innerWidth,innerHeight]}});
  const overlap=(a,b)=>a[0]<b[2]&&a[2]>b[0]&&a[1]<b[3]&&a[3]>b[1];
  assert.ok(g.title[0]>=0&&g.title[2]<=w&&g.title[1]>=0&&g.title[3]<=h);assert.equal(overlap(g.title,g.play),false);assert.equal(overlap(g.title,g.pet),false);
  if(process.env.PROGRESSION_SHOTS)await page.screenshot({path:process.env.PROGRESSION_SHOTS+'/home-'+w+'.png'});
 }
 await page.setViewportSize({width:844,height:390});await page.evaluate(()=>go('chests'));
 assert.match(await archive.locator('summary').innerText(),/Legacy rewards/i);
 assert.equal(await archive.getAttribute('open'),null);
 await archive.locator('summary').tap();
 await page.waitForFunction(()=>document.querySelector('#legacyRewards h2').textContent.includes('Legacy seals'));
 assert.match(await archive.innerText(),/Reveal legacy seal/);
 assert.ok(!(await archive.innerText()).match(/Киберяйцо|Инкубация|Open an egg|Cyber Egg/));
 if(process.env.PROGRESSION_SHOTS)await page.screenshot({path:process.env.PROGRESSION_SHOTS+'/rewards-en.png'});
 await page.reload({waitUntil:'domcontentloaded'});await page.waitForFunction(()=>document.querySelector('#wallet .lc-money'),null,{timeout:65000});
 assert.deepEqual(await page.evaluate(()=>({coins:profile.coins,eggs:profile.eggs,pending:collectionView().pending})),after);
 assert.deepEqual(errors,[]);console.log('PASS actual separate wallet counts, earn/open cosmetic talisman and legacy exchange unchanged, title, weekly gate, RU/EN, reload');
 }finally{await browser.close();await new Promise(r=>server.close(r))}})().catch(e=>{console.error(e);server.close();process.exitCode=1});
