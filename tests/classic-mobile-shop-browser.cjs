const {chromium}=require('playwright-core'), assert=require('node:assert/strict'),path=require('path');
const root=process.env.TEST_CLASSIC_URL||'http://127.0.0.1:8080', mode=process.argv[2]||'live', width=Number(process.argv[3]||800), height=width===800?360:390;
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROMIUM||undefined,args:['--no-sandbox','--enable-unsafe-swiftshader','--disable-dev-shm-usage'],proxy:process.env.CLASSIC_PROXY?{server:process.env.CLASSIC_PROXY}:undefined});try{
const p=await b.newPage({viewport:{width,height},isMobile:true,hasTouch:true,ignoreHTTPSErrors:true});
const errors=[];p.on('pageerror',e=>errors.push(e.message));
if(process.env.CLASSIC_SHOP_OVERRIDE)await p.route('**/classic-shop-tray.css?*',r=>r.fulfill({path:path.resolve(process.env.CLASSIC_SHOP_OVERRIDE),contentType:'text/css'}));
if(process.env.CLASSIC_VENDOR_DIR)await p.route(/^https:\/\/cdn\.jsdelivr\.net\/npm\/(?:babylonjs|babylonjs-loaders)@9\.39\.0\//,r=>r.fulfill({path:path.resolve(process.env.CLASSIC_VENDOR_DIR,new URL(r.request().url()).pathname.split('/').pop()),contentType:'text/javascript',headers:{'access-control-allow-origin':'*'}}));
await p.goto(root+'/?v=shop-touch1&quality=low&gpu=0',{waitUntil:'domcontentloaded',timeout:50000});
await p.waitForFunction(()=>typeof begin==='function'&&!!document.querySelector('.lc-roster-strip'));
await p.evaluate(()=>{want3D=true;});await p.locator('#lobby [data-action="play"]:visible').first().tap();
await p.waitForFunction(()=>inMatch&&!assetLoading&&active3D&&modernRenderer?.info().riggedHeroes===10&&time>.25,null,{timeout:120000});
await p.locator('#quickShop').tap();await p.locator('#shop').waitFor({state:'visible'});
const dots=await p.evaluate(()=>[...document.querySelectorAll('[data-skill]')].map(el=>{const r=el.getBoundingClientRect();return {skill:el.dataset.skill,rect:{x:r.x,y:r.y,w:r.width,h:r.height}}}).filter(({rect:r})=>r.w&&r.h));
const box=await p.evaluate(()=>{let panel=$('shop').getBoundingClientRect();return Array.from(document.querySelectorAll('[data-skill]')).filter(e=>e.getClientRects().length).map(btn=>{const r=btn.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+9,el=document.elementFromPoint(x,y);return {skill:btn.dataset.skill,panelBottom:panel.bottom,panelRight:panel.right,top:r.top,left:r.left,x,y,target:el?.closest('button')?.dataset?.skill||el?.closest('button')?.innerText||el?.id}})});
const sample=box.find(o=>Math.abs(o.x-710)<8&&Math.abs(o.y-216)<8)??box.sort((a,b)=>a.top-b.top)[0];assert.ok(sample);
console.log(mode,width,JSON.stringify({box,dots,sample}));
if(mode==='baseline'&&width===800){assert.notEqual(sample.target,sample.skill);assert.ok(sample.panelBottom>sample.y);return}
assert.equal(sample.target,sample.skill);assert.ok(box.every(o=>o.top-o.panelBottom>=5||o.left-o.panelRight>=4),'shop needs a gap from every combat button');
const listFits=await p.locator('#shop').evaluate(e=>e.scrollHeight<=e.clientHeight+2);assert.ok(listFits,'all shop contents must remain visible');
await p.evaluate(()=>{const e=$('shop');e.scrollTop=e.scrollHeight;});
const last=p.locator('#shop [data-buy]').last();await last.scrollIntoViewIfNeeded();assert.ok(await last.isVisible());const before=await p.evaluate(()=>({lobby:profile.coins,items:inventory.length,gold:player.gold}));
await p.evaluate(()=>window.testSkillEvents=[],null);await p.evaluate(()=>document.addEventListener('pointerdown',e=>{window.testSkillEvents.push(e.target.closest('[data-skill]')?.dataset.skill||null)},true));
await p.touchscreen.tap(sample.x,sample.y);assert.equal(await p.evaluate(()=>window.testSkillEvents.at(-1)),sample.skill);assert.deepEqual(await p.evaluate(()=>({lobby:profile.coins,items:inventory.length,gold:player.gold})),before);
await p.locator('#quickMenu').tap();await p.waitForFunction(()=>menuOpen&&$('shop').hidden);await p.locator('#resumeMenu').tap();await p.waitForFunction(()=>!menuOpen&&inMatch&&active3D);
assert.deepEqual(errors,[]);if(process.env.CLASSIC_SHOP_SCREENSHOT)await p.screenshot({path:process.env.CLASSIC_SHOP_SCREENSHOT,quality:85});console.log('PASS real 3D shop regression',width);
}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
