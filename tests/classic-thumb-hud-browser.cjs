const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{chromium}=require('playwright-core');
const root=path.resolve(process.env.AUDIT_ROOT||path.resolve(__dirname,'../arena'));
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-5,a+' != '+b);
(async()=>{const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--no-sandbox','--disable-gpu','--disable-dev-shm-usage']});try{
 for(const [lang,w,h,id] of [['ru',667,375,0],['en',800,360,0],['ru',844,390,0],['en',568,320,0],['ru',320,568,0],['en',390,720,0]]){
 const page=await browser.newPage({viewport:{width:w,height:h},isMobile:true,hasTouch:true}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(lang=>{requestAnimationFrame=()=>1;cancelAnimationFrame=()=>{};Element.prototype.requestFullscreen=async()=>{};localStorage.setItem('classic.language.v1',lang);localStorage.setItem('last-city.classic.render-mode','2D')},lang);
 await page.route('**/*',r=>{const u=new URL(r.request().url()),n=u.pathname==='/'?'index.html':u.pathname.slice(1),f=path.join(root,n);if(u.hostname==='last-city-classic.pages.dev'&&f.startsWith(root+path.sep)&&fs.existsSync(f)&&fs.statSync(f).isFile())return r.fulfill({path:f,contentType:n.endsWith('.html')?'text/html; charset=utf-8':n.endsWith('.js')||n.endsWith('.mjs')?'text/javascript':n.endsWith('.css')?'text/css':'application/octet-stream'});return r.fulfill({status:404,body:''})});
 await page.goto('https://last-city-classic.pages.dev/?gpu=0',{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>!!window.LAST_CITY_TEST);
 await page.evaluate(id=>{want3D=false;selected=id;mapPick=0;begin('classic',1,false,true);while(kickoffActive())update(1/60);time=100;paused=false;rotateBlocked=false;draw();loop(performance.now()+100);},id);
 const bounds=()=>page.evaluate(()=>[...document.querySelectorAll('.skills button[data-command],#combatUtility button')].map(b=>{const r=b.getBoundingClientRect(),cx=r.x+r.width/2,cy=r.y+r.height/2,at=document.elementFromPoint(cx,cy);return {key:b.dataset.command||b.id,x:r.x,y:r.y,w:r.width,h:r.height,hit:at===b||b.contains(at)}}));
 const base=await bounds();console.log('LAYOUT',lang,w,h,JSON.stringify(base));assert.ok(base.every(b=>b.w>=44&&b.h>=44&&b.hit&&b.x>=-1&&b.y>=-1&&b.x+b.w<=w+1&&b.y+b.h<=h+1),'unusable control center');const get=k=>base.find(b=>b.key===k);assert.ok(get('hit').w/get('heavy').w>=1.60,'attack should be prominent');assert.ok(get('home').w>=44&&get('home').h>=44,'Recall touch target too small');
 assert.ok(await page.locator('#classicHudSize').count(),'size option missing');assert.ok(await page.locator('#classicHudOpacity').count(),'opacity option missing');
 await page.evaluate(()=>{document.getElementById('classicHudSize').value='large';document.getElementById('classicHudSize').dispatchEvent(new Event('change'));document.getElementById('classicHudOpacity').value='70';document.getElementById('classicHudOpacity').dispatchEvent(new Event('change'));draw()});
 const large=await bounds();assert.ok(large.find(b=>b.key==='hit').w>get('hit').w);assert.ok(large.every(b=>b.hit&&b.x>=-1&&b.y>=-1&&b.x+b.w<=w+1&&b.y+b.h<=h+1),'large controls not usable');
 if(h>w){await page.locator('#tacticButton').tap();assert.equal(await page.locator('#tacticPanel').isVisible(),true);await page.locator('[data-tactic=retreat]').tap();assert.equal(await page.locator('#tacticPanel').isVisible(),false);console.log('PORTRAIT',JSON.stringify(large));assert.deepEqual(errors,[]);await page.close();continue;}
 assert.equal(await page.evaluate(()=>localStorage.getItem('classic.hud.size')),'large');
 assert.equal(await page.evaluate(()=>getComputedStyle(document.querySelector('[data-command="hit"]')).opacity),'0.7');
 assert.equal(await page.locator('#classicHudSize option[value="large"]').textContent(),lang==='en'?'Large':'Крупные');
 const tap=async selector=>{const r=await page.locator(selector).boundingBox();assert.ok(r,selector+' missing');await page.touchscreen.tap(r.x+r.width/2,r.y+r.height/2)};
 await page.evaluate(()=>{document.getElementById('classicHudOpacity').value='100';document.getElementById('classicHudOpacity').dispatchEvent(new Event('change'));const p=nearestFree(along(paths[1],.3),heroRadius(player));Object.assign(player,p,{cd:0,castUntil:0,strikeEnd:0,spawnEnd:0,shield:0,petStunUntil:0});nextHudUpdate=0;draw()});
 await tap('#tacticButton');assert.equal(await page.locator('#tacticPanel').isVisible(),true);await tap('[data-tactic=retreat]');assert.equal(await page.locator('#tacticPanel').isVisible(),false);await tap('#tacticButton');assert.equal(await page.locator('#tacticPanel').isVisible(),true);
 await tap('#home');assert.equal(await page.locator('#tacticPanel').isVisible(),false);assert.notEqual(await page.evaluate(()=>recallEngine.progress(player,time)),null,'Recall tap did not start');
 await tap('#home');assert.equal(await page.evaluate(()=>recallEngine.progress(player,time)),null,'Recall tap did not cancel');
 await tap('#targetMode');assert.equal(await page.evaluate(()=>targetPref),'hero');
 await page.evaluate(()=>{player.gold=1000});const beforeBuy=await page.evaluate(()=>inventory.length);
 await tap('#quickShop');assert.equal(await page.locator('#shop').isVisible(),true);
 const shop=await page.locator('#shop').boundingBox();const withShop=await bounds();assert.ok(withShop.filter(b=>['hit','heavy','dash','ult','block','dodge','pet'].includes(b.key)).every(b=>b.hit),'shop covers combat controls '+JSON.stringify({shop,withShop}));
 const item=await page.locator('#shop .lc-shop-item:visible').first().boundingBox();assert.ok(item);await page.touchscreen.tap(item.x+item.width/2,item.y+item.height/2);assert.equal(await page.evaluate(()=>inventory.length),beforeBuy+1,'shop item tap failed');
 await tap('#shop [data-action=closeShop]');assert.equal(await page.locator('#shop').isVisible(),false);
 await page.evaluate(()=>{time=181;const b=river.bridgeState.bridges.find(q=>targetLegal(q));if(!b)throw Error('bridge unavailable');const p=nearestFree(bridgeAim(player,b),heroRadius(player));Object.assign(player,p,{cd:0,strikeEnd:0,castUntil:0});nextHudUpdate=0;draw();syncBridgeDirect();console.log('bridge near',nearAttackableBridge()?.name)});
 console.log('BRIDGE',await page.evaluate(()=>({time,near:nearAttackableBridge()?.name,hidden:bridgeDirect.hidden,paused,menuOpen,exitOpen,rotateBlocked,assetLoading,alive:alive(player),inMatch,over,kickoff:kickoffActive(),duel:duelIn(player),point:[player.x,player.y]})));assert.equal(await page.locator('#bridgeDirectControl').isVisible(),true);await tap('#bridgeDirectControl');assert.equal(await page.evaluate(()=>lockedTarget?.kind),'bridge');await tap('#bridgeDirectControl');assert.equal(await page.evaluate(()=>lockedTarget?.kind??null),null);
 await page.evaluate(()=>{const p=nearestFree(along(paths[1],.35),heroRadius(player)),q=heroes.find(h=>h.team!==player.team);Object.assign(player,p,{cd:0,castUntil:0,strikeEnd:0});Object.assign(q,{x:p.x+30,y:p.y,hp:q.max,spawnEnd:0,invulnUntil:0});lockedTarget=q;targetPref='hero';nextHudUpdate=0;draw()});
 await tap('[data-command="hit"]');assert.ok(await page.evaluate(()=>player.cd>time||player.strikeEnd>time),'attack tap did not trigger'); 
 fs.mkdirSync('touch1778',{recursive:true});if(w===844||w===568)await page.screenshot({path:'touch1778/hud-'+w+'.png'});
 console.log('LARGE',JSON.stringify(large));assert.deepEqual(errors,[]);await page.close();
 }
 console.log('PASS thumb HUD geometry');
 }finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
