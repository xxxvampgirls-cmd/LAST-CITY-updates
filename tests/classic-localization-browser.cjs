const {chromium}=require('playwright-core'),assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs'),http=require('node:http');
const root=path.resolve(__dirname,'../arena'),mime={'.html':'text/html;charset=utf-8','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.webp':'image/webp','.glb':'model/gltf-binary','.ogg':'audio/ogg','.woff2':'font/woff2','.ttf':'font/ttf'};
const server=http.createServer((req,res)=>{const pathname=new URL(req.url,'http://localhost').pathname;const f=path.resolve(root,'.'+(pathname==='/'?'/index.html':pathname));if(!f.startsWith(root+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile()){res.writeHead(404);return res.end()}if(pathname==='/Cute-Pets-Wildlife-FREE-Sample-CC0.zip'&&req.headers.range==='bytes=538940-1046155'){res.writeHead(206,{'content-type':'application/zip','content-range':'bytes 538940-1046155/'+fs.statSync(f).size,'content-length':507216});fs.createReadStream(f,{start:538940,end:1046155}).pipe(res);return}res.setHeader('content-type',mime[path.extname(f)]||'application/octet-stream');fs.createReadStream(f).pipe(res)});
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--no-sandbox','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});try{
 const origin='http://127.0.0.1:'+server.address().port,untranslated=[];
 for(const [width,height] of [[320,568],[390,720],[844,390]]){
  const p=await browser.newPage({viewport:{width,height},isMobile:true,hasTouch:true,ignoreHTTPSErrors:true}),errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  await p.addInitScript(()=>{Element.prototype.requestFullscreen=async()=>{};localStorage.setItem('last-city-profile-v03',JSON.stringify({hero:1,map:0,tutorial:'complete'}));
   window.lcPaintedText=new Set();for(const fn of ['fillText','strokeText']){const original=CanvasRenderingContext2D.prototype[fn];CanvasRenderingContext2D.prototype[fn]=function(s,...args){if(window.lcPaintedText.size<3000)window.lcPaintedText.add(String(s));return original.call(this,s,...args)}}
  });
  if(process.env.CLASSIC_VENDOR)await p.route('https://**/*',r=>{const f=path.join(process.env.CLASSIC_VENDOR,new URL(r.request().url()).pathname.split('/').pop());return fs.existsSync(f)?r.fulfill({path:f,contentType:'text/javascript'}):r.abort()});
  await p.route('https://raw.githubusercontent.com/**/status-data*.json',r=>r.fulfill({path:path.resolve(__dirname,'..',new URL(r.request().url()).pathname.split('/').pop()),contentType:'application/json',headers:{'Access-Control-Allow-Origin':'*'}}));
  await p.goto(origin+'/?gpu=0',{waitUntil:'domcontentloaded',timeout:70000});
  await p.locator('#skipIntro').click({timeout:2000}).catch(()=>{});
  await p.locator('[data-classic-language=en]').click();
  await p.waitForFunction(()=>document.documentElement.lang==='en'&&document.querySelector('#lobby [data-action=play]')?.textContent.includes('BATTLE'));
  const playBounds=await p.locator('#lobby [data-action=play]:visible').first().boundingBox();
  if(width===320)console.log('Narrow header dimensions:',JSON.stringify(await p.evaluate(()=>({scrollX:window.scrollX,body:document.body.scrollWidth,viewport:innerWidth,lobby:document.querySelector('#lobby').scrollWidth,header:document.querySelector('#lobby>header').getBoundingClientRect().toJSON(),children:[...document.querySelectorAll('#lobby>header>div')].map(x=>x.getBoundingClientRect().toJSON())}))));
  await p.screenshot({path:'classic-en-lobby-'+width+'.jpg'});assert.ok(playBounds&&playBounds.x>=0&&playBounds.y>=0&&playBounds.x+playBounds.width<=width+1&&playBounds.y+playBounds.height<=height+1,'Play must fit viewport: '+JSON.stringify(playBounds));
  console.log('EN lobby visible Cyrillic:',JSON.stringify((await p.locator('#lobby').innerText()).split('\n').filter(x=>/[А-Яа-яЁё]/u.test(x))));
  await p.reload({waitUntil:'domcontentloaded'});
  await p.waitForFunction(()=>document.documentElement.lang==='en'&&document.querySelector('#lobby [data-action=play]')?.textContent.includes('BATTLE'));
  await p.locator('[data-page=settings]:visible').first().click();
  await p.locator('#lcDevelopmentStatus summary').first().click();
  await p.waitForFunction(()=>document.querySelector('#lcDevelopmentStatus .lc-dev-report')?.textContent.includes('Published:'));
  const status=await p.locator('#lcDevelopmentStatus .lc-dev-report').textContent();assert.doesNotMatch(status,/[А-Яа-яЁё]/u);
  await p.screenshot({path:'classic-en-status-'+width+'.jpg'});
  await p.locator('[data-classic-language=ru]').click();
  await p.waitForFunction(()=>document.documentElement.lang==='ru'&&document.querySelector('#lcDevelopmentStatus .lc-dev-report')?.textContent.includes('Опубликована:'));
  await p.screenshot({path:'classic-ru-status-'+width+'.jpg'});
  await p.locator('[data-classic-language=en]').click();
  await p.waitForFunction(()=>document.querySelector('#lcDevelopmentStatus .lc-dev-report')?.textContent.includes('Published:'));
  assert.equal(await p.evaluate(()=>document.documentElement.lang),'en');
  if(width===390){
   const menuAudit={};
   for(const tab of ['heroes','pets','chests','challenge','setup','tasks','maps']){
    await p.locator('#lobby [data-page=home]:visible').first().click();
    await p.locator('#lobby #hub [data-page="'+tab+'"]:visible').first().click();
    await p.waitForTimeout(100);
    menuAudit[tab]=(await p.locator('#hub').innerText()).split('\n').filter(x=>/[А-Яа-яЁё]/u.test(x));
    await p.screenshot({path:'classic-en-'+tab+'.jpg'});
   }
   console.log('EN menu visible Cyrillic:',JSON.stringify(menuAudit));
   console.log('EN menu missing runtime:',JSON.stringify(await p.evaluate(()=>window.classicLocale.missing())));
   untranslated.push(...Object.values(menuAudit).flat());
  }
  if(width===844){await p.reload({waitUntil:'domcontentloaded'});await p.locator('#lobby [data-action=play]:visible').first().tap();
   await p.waitForFunction(()=>inMatch&&!assetLoading&&active3D&&modernRenderer?.info().customHeroAssets===10,null,{timeout:150000});
   const battle=await p.evaluate(()=>({lang:document.documentElement.lang,locale:window.classicLocale.language,rigs:modernRenderer.info().customHeroAssets,profileHero:profile.hero,mayk:modernRenderer.info().final04?.mayk}));
   assert.equal(battle.lang,'en');assert.equal(battle.locale,'en');assert.equal(battle.rigs,10);assert.ok(battle.mayk?.candidate&&battle.mayk.bones===21,'must load actual approved Final04');
   // The production kickoff deliberately owns the camera; wait until player camera input is unlocked before sampling actual world labels.
   await p.waitForFunction(()=>!kickoffActive()&&cameraInputAllowed(),null,{timeout:60000});
   await p.evaluate(()=>{window.lcPaintedText.clear();draw();});
   const canvas=await p.evaluate(()=>[...window.lcPaintedText]);
   // The default production camera can start with only heroes on screen.
   // Check an actual alive monster with the same stock label draw at its world
   // position; do not change its name, position, health or gameplay.
   if(!canvas.some(x=>x==='Ore Beetle'||x==='Scarab')){
    const focused=await p.evaluate(()=>{const z=camps.concat(bosses).find(m=>alive(m)&&(m.name==='Рудный жук'||m.name==='Скарабей'));if(!z)throw Error('Missing real beetle/scarab');const old={cameraFree,focus:{...cameraFocus},cam:{x:cam.x,y:cam.y},cameraZoom,cameraGoal,thirdPerson};setThirdPerson(false);setView(false);cameraFree=true;cameraFocus.x=z.x;cameraFocus.y=z.y;cam.x=z.x;cam.y=z.y;cameraZoom=cameraGoal=.78;rememberPose(cam);window.lcPaintedText.clear();draw();return {old,name:z.name,translated:window.classicLocale.text(z.name),projected:project3(z.x,z.y,36),view:[CW,CH],zoom:cameraZoom,labels:[...window.lcPaintedText]}});
    console.log('EN camera monster witness',JSON.stringify(focused));
    try{await p.waitForFunction(()=>{window.lcPaintedText.clear();draw();return [...window.lcPaintedText].some(x=>x==='Ore Beetle'||x==='Scarab')},null,{timeout:20000});canvas.push(...await p.evaluate(()=>[...window.lcPaintedText]));}
    finally{await p.evaluate(old=>{cameraFree=old.cameraFree;Object.assign(cameraFocus,old.focus);Object.assign(cam,old.cam);cameraZoom=old.cameraZoom;cameraGoal=old.cameraGoal;if(old.thirdPerson)setThirdPerson(true);rememberPose(cam);draw()},focused.old)}
   }
   console.log('EN actual canvas labels:',JSON.stringify(canvas));
   assert.ok(canvas.some(x=>x==='Ore Beetle'||x==='Scarab'),'real English monster labels missing');
   untranslated.push(...canvas.filter(x=>/[А-Яа-яЁё]/u.test(x)));
   await p.screenshot({path:'classic-en-battle.jpg'});
   await p.locator('#quickShop').click();await p.locator('#shop').waitFor({state:'visible'});
   const shop=p.locator('#shop');await p.waitForFunction(()=>document.querySelector('#shop')?.innerText.includes('Match gold:'));
   const shopText=await shop.innerText();console.log('EN shop:',JSON.stringify(shopText));untranslated.push(...shopText.split('\n').filter(x=>/[А-Яа-яЁё]/u.test(x)));
   await p.screenshot({path:'classic-en-shop.jpg'});
   await shop.locator('[data-action=closeShop]').click();
   const actual=await p.evaluate(()=>{
    const ally=heroes.find(h=>h.team===side),enemy=heroes.find(h=>h.team!==side),home=bases[enemy.team],coins=profile.coins;
    while(kickoffActive())update(tickDuration);const lord=bosses.find(b=>b.kind==='lord');time=lord.resp-.06;update(.07);
    hit(enemy,lord,lord.hp+100);hit(ally,home,home.hp+100);if(home.hp!==home.max)throw Error('unopened base protection changed');
    for(const t of towers.filter(t=>t.team===enemy.team&&t.lane===1).sort((a,b)=>b.rank-a.rank))hit(ally,t,t.hp+100);
    hit(enemy,towers.find(t=>t.team===ally.team&&t.rank===2),10000);hit(ally,home,home.hp+100);
    return {over,settled,baseHp:home.hp,reward:profile.coins-coins};
   });assert.ok(actual.over&&actual.settled&&actual.baseHp===0&&actual.reward===150,JSON.stringify(actual));
   const result=p.locator('#result');await result.waitFor({state:'visible'});await p.waitForFunction(()=>document.querySelector('#result')?.innerText.includes('VICTORY'));
   const resultText=await result.innerText();console.log('EN result:',JSON.stringify(resultText));console.log('EN missing runtime:',JSON.stringify(await p.evaluate(()=>window.classicLocale.missing())));
   untranslated.push(...resultText.split('\n').filter(x=>/[А-Яа-яЁё]/u.test(x)));assert.match(resultText,/Key objectives/);
   await p.screenshot({path:'classic-en-result.jpg'});
  }
  assert.deepEqual(errors,[]);await p.close();console.log('RU/EN real browser PASS '+width+'x'+height);
 }
 console.log('ALL visible untranslated:',JSON.stringify([...new Set(untranslated)]));assert.deepEqual(untranslated,[]);
}finally{await browser.close();await new Promise(r=>server.close(r))}})().catch(e=>{console.error(e);server.close();process.exitCode=1});
