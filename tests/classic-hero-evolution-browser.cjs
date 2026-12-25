const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{chromium}=require('playwright-core');
const root=path.resolve(__dirname,'../arena');
(async()=>{const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--no-sandbox','--disable-gpu','--disable-dev-shm-usage']});try{
 for(const [lang,w,h,id,choice] of [['ru',320,568,2,'frequent'],['en',844,390,2,'burst'],['en',800,360,0,'normal'],['ru',320,568,1,'signature'],['en',844,390,7,'signature']]){
 const p=await browser.newPage({viewport:{width:w,height:h},isMobile:true,hasTouch:true}),issues=[];p.on('pageerror',e=>issues.push(e.message));
 await p.addInitScript(lang=>{requestAnimationFrame=()=>1;cancelAnimationFrame=()=>{};Element.prototype.requestFullscreen=async()=>{};localStorage.setItem('classic.language.v1',lang)},lang);
 await p.route('**/*',r=>{const u=new URL(r.request().url()),n=u.pathname==='/'?'index.html':u.pathname.slice(1),f=path.join(root,n);if(u.hostname==='last-city-classic.pages.dev'&&f.startsWith(root+path.sep)&&fs.existsSync(f)&&fs.statSync(f).isFile())return r.fulfill({path:f,contentType:n.endsWith('.html')?'text/html; charset=utf-8':n.endsWith('.js')||n.endsWith('.mjs')?'text/javascript':n.endsWith('.css')?'text/css':'application/octet-stream'});return r.fulfill({status:404,body:''})});
 await p.goto('https://last-city-classic.pages.dev/?gpu=0',{waitUntil:'domcontentloaded'});await p.waitForFunction(()=>!!window.LAST_CITY_TEST);
 await p.evaluate(id=>{want3D=false;selected=id;mapPick=0;begin('classic',1,false,true);while(kickoffActive())update(1/60);time=100;player.lv=4;player.xp=210;returnCamera();paused=false;rotateBlocked=false;draw()},id);
 assert.equal(await p.locator('#quickShop').getAttribute('data-evolution-ready'),null);
 await p.locator('#quickShop').tap();const tab=p.locator('[data-action=evolutionTab]');assert.equal(await tab.isVisible(),false);
 await p.evaluate(()=>{player.lv=5;player.xp=280;nextHudUpdate=0;draw();syncShop()});assert.equal(await tab.isVisible(),true);
 assert.equal(await p.locator('#quickShop').getAttribute('data-evolution-ready'),'true');assert.equal(await tab.getAttribute('data-evolution-ready'),'true');
 assert.match(await p.locator('#heroEvolutionHint').textContent(),lang==='ru'?/усиление ульты/i:/ultimate specialization/i);
 await tab.tap();await p.waitForFunction(()=>document.querySelectorAll('[data-evolution]').length===4);
 assert.equal(await p.locator('#classicShopTitle').innerText(),lang==='en'?'Ultimate':'Ульта');
 if(w===844)await p.addStyleTag({content:'#shop .lc-evolution-choice .lc-evolution-preview{font-size:13px!important;letter-spacing:.35px}'}); // wider platform/accessibility font regression
 const rows=p.locator('[data-evolution]');
 const text=await rows.allTextContents();console.log('CHOICES',lang,w,h,text);
 assert.equal(text.length,4);assert.ok(text[3].includes(lang==='ru'?'Дальность':'Range'));assert.ok(text.every(s=>s.includes(lang==='ru'?'Урон':'DMG')&&s.includes(lang==='ru'?'КД':'CD')));
 for(const row of await rows.all()){await row.scrollIntoViewIfNeeded();const geometry=await row.evaluate(e=>{const r=e.getBoundingClientRect(),preview=e.querySelector('.lc-evolution-preview'),d=preview.getBoundingClientRect(),range=document.createRange();range.selectNodeContents(preview);const t=range.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;return {topmost:e.contains(document.elementFromPoint(x,y)),row:[r.x,r.y,r.width,r.height],preview:[d.x,d.y,d.width,d.height],text:[t.x,t.y,t.width,t.height],fits:d.right<=r.right+1&&d.bottom<=r.bottom+1&&t.right<=r.right+1&&t.bottom<=r.bottom+1}});assert.ok(geometry.topmost&&geometry.fits,'choice and preview fit '+JSON.stringify(geometry))}
 if(process.env.EVOLUTION_SHOTS)await p.screenshot({path:path.join(process.env.EVOLUTION_SHOTS,lang+'-'+w+'x'+h+'.png')});
 const start=await p.evaluate(()=>({gold:player.gold,hp:player.hp,max:player.max,ult:player.ult,inventory:inventory.length,extraAtk,extraHp}));
 await p.locator('[data-evolution="'+choice+'"]').tap();const chosen=await p.evaluate(()=>({gold:player.gold,hp:player.hp,max:player.max,ult:player.ult,inventory:inventory.length,extraAtk,extraHp,pick:player.heroEvolution,factor:heroEvolutionFactor(player)}));
 assert.equal(chosen.pick,choice);assert.equal(chosen.factor,(choice==='signature'?(id===1?1.18:.82):({normal:1,frequent:.9,burst:1.12})[choice]));delete chosen.pick;delete chosen.factor;assert.deepEqual(chosen,start);
 assert.equal(await p.locator('[data-evolution]:disabled').count(),4);assert.equal(await p.locator('#quickShop').getAttribute('data-evolution-ready'),null);assert.equal(await tab.getAttribute('data-evolution-ready'),null);
 await tab.tap();assert.equal(await p.locator('[data-buy]').count(),3);
 await p.locator('[data-action=closeShop]').tap();
 const cast=await p.evaluate(choice=>{let foe=heroes.find(x=>x.team!==side),ally=heroes.find(x=>x.team===side&&x!==player);let a=nearestFree(along(paths[1],.44),heroRadius(player));Object.assign(player,a,{angle:0,ult:0,shield:0});Object.assign(foe,{x:a.x+35,y:a.y,hp:foe.max,shield:0});Object.assign(ally,{x:a.x+30,y:a.y,shield:0});let preview=heroEvolutionPreview(player,choice);pendingHits.length=0;let now=time,hp=foe.hp;const cast=heroUltimate(player,[foe]);let queued=pendingHits[0];if(queued){time=queued.at+.001;resolveHits()}return {cast,queued:queued?.amount,damage:hp-foe.hp,cd:player.ult-now,preview,shield:player.shield?player.shield-now:0,ally:ally.shield?ally.shield-now:0}},choice);
 console.log('CAST',cast);assert.ok(cast.cast);assert.ok(Math.abs(cast.queued-cast.preview.damage)<1e-6);assert.ok(Math.abs(cast.damage-cast.preview.damage)<1e-6);assert.ok(Math.abs(cast.cd-cast.preview.cooldown)<1e-6);assert.ok(Math.abs(cast.shield-cast.preview.shield)<1e-6);assert.ok(Math.abs(cast.ally-cast.preview.teamShield)<1e-6);
 const life=await p.evaluate(()=>{let foe=heroes.find(x=>x.team!==side);player.shield=0;hit(foe,player,player.hp+100);const dead=!alive(player),pick=player.heroEvolution;time=player.resp+.01;update(1/60);const respawned=alive(player),retained=player.heroEvolution;leave();begin('classic',1,false,true);return {dead,respawned,pick,retained,reset:player.heroEvolution??null,factor:heroEvolutionFactor(player)}});assert.deepEqual(life,{dead:true,respawned:true,pick:choice,retained:choice,reset:null,factor:1});assert.deepEqual(issues,[]);await p.close();
 }
 console.log('PASS evolution mobile RU/EN, actual hits, cooldown, shield, death/restart');
 }finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});


