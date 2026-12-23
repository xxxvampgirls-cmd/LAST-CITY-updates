/* Actual public button geometry and original channel, in the existing Classic entry point. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{chromium}=require('playwright-core');
const root=path.resolve(__dirname,'../arena');
(async()=>{const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--no-sandbox','--disable-gpu']});
try{const p=await browser.newPage({viewport:{width:320,height:568},isMobile:true,hasTouch:true}),issues=[];p.on('pageerror',e=>issues.push(e.message));await p.addInitScript(()=>{window.requestAnimationFrame=()=>1;window.cancelAnimationFrame=()=>{};Element.prototype.requestFullscreen=async()=>{}});
await p.route('**/*',r=>{const u=new URL(r.request().url()),n=u.pathname==='/'?'index.html':u.pathname.slice(1),f=path.join(root,n);if(u.hostname==='last-city-classic.pages.dev'&&f.startsWith(root+path.sep)&&fs.existsSync(f)&&fs.statSync(f).isFile())return r.fulfill({path:f,contentType:n.endsWith('.html')?'text/html; charset=utf-8':n.endsWith('.js')||n.endsWith('.mjs')?'text/javascript':n.endsWith('.css')?'text/css':'application/octet-stream'});return r.fulfill({status:404,body:''})});
await p.goto('https://last-city-classic.pages.dev/?gpu=0',{waitUntil:'domcontentloaded'});await p.waitForFunction(()=>!!window.LAST_CITY_TEST);
await p.evaluate(()=>{want3D=false;selected=1;mapPick=0;begin('classic',1,false,true);while(kickoffActive())update(1/60);time=30;const at=along(paths[2],.22);Object.assign(player,nearestFree(at,heroRadius(player)));returnCamera();paused=false;rotateBlocked=false;syncRecall(true);draw();});
const row=await p.evaluate(()=>{const b=$('home'),r=b.getBoundingClientRect(),p=b.parentElement.getBoundingClientRect();return {label:b.textContent,title:b.title,rect:{x:r.x,y:r.y,w:r.width,h:r.height},visible:r.width>0&&r.height>0,inside:r.left>=0&&r.top>=0&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1,topmost:document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)===b,dist:D(player,bases[side])}});
console.log(JSON.stringify(row));assert.ok(row.label.includes('На базу')&&row.title.includes('Телепорт'));assert.ok(row.visible&&row.inside&&row.dist>115&&row.topmost&&row.rect.w>=60&&row.rect.h>=32);
await p.locator('#home').tap();const cast=await p.evaluate(()=>({p:recallEngine.progress(player,time),label:$('home').textContent}));assert.ok(cast.p!==null&&cast.label.includes('6'));
await p.locator('#home').tap();assert.equal(await p.evaluate(()=>recallEngine.progress(player,time)),null);assert.deepEqual(issues,[]);
// A new player gets the same real recall, rather than a walking route.
await p.evaluate(()=>{leave();want3D=false;selected=1;mapPick=0;begin('classic',1,true,true);time=30;Object.assign(player,nearestFree(along(paths[2],.22),heroRadius(player)));returnCamera();paused=false;rotateBlocked=false;for(let j=0;j<3;j++)guideSignal('move',{distance:20});guideSignal('attack');syncRecall(true);draw()});
assert.equal(await p.evaluate(()=>guide.state.stage),'ability');assert.match(await p.locator('#lcGuideText').innerText(),/6 с/);
await p.locator('#home').tap();assert.notEqual(await p.evaluate(()=>recallEngine.progress(player,time)),null);
await p.evaluate(()=>{joy.x=.6;advanceRecall();joy.x=0});assert.equal(await p.evaluate(()=>recallEngine.progress(player,time)),null);
await p.locator('#home').tap();const result=await p.evaluate(()=>{time+=6.1;advanceRecall();return {d:D(player,bases[side]),progress:recallEngine.progress(player,time),guide:guide.state.status}});assert.ok(result.d<=115);assert.equal(result.progress,null);assert.equal(result.guide,'active');
await p.evaluate(()=>guideSignal('ability'));assert.ok(await p.locator('#lcGuideShop').isVisible());await p.locator('#lcGuideShop').tap();assert.ok(await p.locator('#shop').isVisible());await p.locator('#shop [data-action=closeShop]').tap();await p.locator('#lcGuideDismiss').tap();assert.equal(await p.evaluate(()=>guide.state.status),'dismissed');assert.equal(await p.evaluate(()=>recallEnabled()),true);assert.deepEqual(issues,[]);console.log('GUIDED RECALL PASS',result);

}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
