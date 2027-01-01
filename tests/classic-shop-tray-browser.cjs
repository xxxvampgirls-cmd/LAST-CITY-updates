const assert=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright-core');
const root=path.resolve(__dirname,'../arena');
const mime={'.html':'text/html;charset=utf-8','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.webp':'image/webp'};
const server=http.createServer((req,res)=>{
 const pathname=new URL(req.url,'http://localhost').pathname;
 const f=path.resolve(root,'.'+(pathname==='/'?'/index.html':pathname));
 if(!f.startsWith(root+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile()){res.writeHead(404);return res.end()}
 res.setHeader('content-type',mime[path.extname(f)]||'application/octet-stream');fs.createReadStream(f).pipe(res);
});
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--no-sandbox','--disable-dev-shm-usage']});
 try{
  for(const [width,height,touch] of [[1280,720,false],[844,390,true],[832,384,true],[667,375,true],[390,720,true],[320,568,true]]){
   const page=await browser.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch});
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   // No third-party renderer request is necessary for the game's built-in 2D mode.
   await page.route('https://**/*',r=>r.abort());
   await page.goto('http://127.0.0.1:'+server.address().port+'/?quality=low',{waitUntil:'domcontentloaded'});
   await page.locator('#lobby .lc-v2-tools [data-page=settings]').click();
   await page.locator('#lobbyGraphics').click();
   await page.getByRole('button',{name:'Графика: 2D',exact:true}).waitFor();
   await page.locator('#lobby [data-page=home]:visible').first().click();
   await page.locator('#lobby [data-action=play]').click();
   if(width<height)await page.locator('#portraitPlay').click();
   const shop=page.locator('#shop'),launcher=page.locator('#quickShop'),close=shop.locator('[data-action=closeShop]');
   // Wide fallback glyphs can wrap the guidance on a short screen.
   if(width===844)await page.addStyleTag({content:'#shop .lc-shop-safety{max-width:100px;min-block-size:44px} #shop .lc-shop-safety,#shop .lc-shop-item b{font-family:monospace;letter-spacing:.55px}'});
   // Cover narrow portrait and wide font fallback without relaxing existing visibility checks.
   if(width<height)await page.addStyleTag({content:'#shop .lc-shop-safety,#shop .lc-shop-item b,#shop .lc-shop-header *{font-family:monospace!important;letter-spacing:.55px}'});
   await launcher.click();
   await shop.waitFor();
   assert.equal(await shop.getAttribute('aria-labelledby'),'classicShopTitle');
   assert.match(await shop.innerText(),/Золото матча/);
   if(await page.evaluate(()=>typeof kickoffActive==='function'&&kickoffActive())){
    const pendingGold=await page.evaluate(()=>player.gold);
    const choice=shop.locator('[data-buy="0"]');
    await choice.click();
    assert.equal(await choice.getAttribute('aria-pressed'),'true');
    assert.deepEqual(await page.evaluate(()=>[player.gold,inventory.length,time]),[pendingGold,0,0]);
    await page.evaluate(()=>{
     for(let i=0;i<601&&kickoffActive();i++)update(1/60);
     syncShop();
    });
    assert.equal(await page.locator('#classicKickoff').isVisible(),false);
    await close.focus();
   }
   assert.match(await shop.innerText(),/Не хватает 120/);
   assert.equal(await close.evaluate(e=>e===document.activeElement),true);
   if(process.env.SHOP_SHOTS)await page.screenshot({path:process.env.SHOP_SHOTS+"/shop-"+width+".jpg",type:"jpeg",quality:76});
   const bounds=await shop.boundingBox();
   assert.ok(bounds.width<=Math.min(340,width-12)&&bounds.height<height*.57,JSON.stringify(bounds));
   const dims=await shop.evaluate(e=>[e.scrollHeight,e.clientHeight]);
   assert.ok(dims[0]<=dims[1]+2,"initial shop content clipped at "+width+"×"+height+": "+dims);
   const visibleRows=await shop.evaluate(e=>{
    const bounds=e.getBoundingClientRect();
    return Array.from(e.querySelectorAll('[data-buy]')).filter(row=>{
     const r=row.getBoundingClientRect();return r.top>=bounds.top&&r.bottom<=bounds.bottom;
    }).length;
   });
   assert.equal(visibleRows,3,'all purchases are fully visible without scrolling');
   assert.ok(bounds.x>=0&&bounds.x+bounds.width<=width&&bounds.y+bounds.height<=height);
   const before=await page.evaluate(()=>({t:time,coins:profile.coins,gold:player.gold,n:inventory.length,hp:player.hp,max:player.max,atk:extraAtk}));
   const katana=shop.locator('[data-buy="0"]');
   assert.equal(await katana.getAttribute('aria-disabled'),'true');
   await katana.click({force:true});
   assert.match(await shop.locator('[role=status]').innerText(),/Не хватает 120/);
   assert.equal(await page.evaluate(()=>inventory.length),before.n);
   await page.waitForFunction(x=>time>x+.12,before.t);
   let area=await page.evaluate(()=>({paused,focus:document.activeElement.dataset.buy}));
   assert.equal(area.paused,false);assert.equal(area.focus,'0');
   // Force enough match gold in this isolated fixture; purchase itself uses the normal HUD controls.
   await page.evaluate(()=>{player.gold=150});
   await page.waitForFunction(()=>document.querySelector('#shop [data-buy="1"]').getAttribute('aria-disabled')==='false');
   await shop.locator('[data-buy="1"]').click();
   const bought=await page.evaluate(()=>({coins:profile.coins,gold:player.gold,n:inventory.length,max:player.max,atk:extraAtk}));
   assert.deepEqual(bought,{coins:before.coins,gold:0,n:before.n+1,max:before.max+100,atk:before.atk});
   assert.match(await shop.locator('[role=status]').innerText(),/Куплено: Броня Сёгуна/);
   // The actual equipped inventory needs the original icon and real stats for each bought item.
   const loadout=shop.locator('#classicShopLoadout');
   await loadout.locator('summary').click();
   const owned=loadout.locator('[data-owned-item="1"]');
   assert.equal(await owned.locator('svg[data-item-art="armor"]').count(),1,'equipped item lacks original icon');
   assert.match(await owned.innerText(),/Броня Сёгуна/);
   assert.match(await owned.innerText(),/Здоровье \+100/);
   assert.equal(await owned.locator('svg').evaluate(e=>e.getBoundingClientRect().width>=20),true);
   assert.match(await loadout.locator('.lc-owned-stats').innerText(),/Здоровье \+100/);
   assert.equal(await page.evaluate(()=>paused),false);
   await loadout.locator('summary').click();
   if(width===844){
    // Real purchase controls fill all six slots (gold is fixture-supplied).
    await page.evaluate(()=>{player.gold=5000;syncShop()});
    for(const id of [0,2,0])await shop.locator('[data-buy="'+id+'"]').tap();
    await shop.locator('[data-action="counterTab"]').tap();
    for(const id of [3,4])await shop.locator('[data-buy="'+id+'"]').tap();
    const full=await page.evaluate(()=>({ids:inventory.map(x=>ITEMS.indexOf(x)),gold:player.gold,expected:5000-inventory.slice(1).reduce((s,x)=>s+x.price,0),paused}));
    assert.deepEqual(full.ids,[1,0,2,0,3,4]);assert.equal(full.gold,full.expected);assert.equal(full.paused,false);
    await loadout.locator('summary').tap();
    const list=loadout.locator('.lc-owned-list'),tiles=list.locator('[data-owned-item]');
    assert.equal(await tiles.count(),6);
    const actual=await tiles.evaluateAll(els=>els.map(el=>({id:+el.dataset.ownedItem,icon:el.querySelector('svg')?.dataset.itemArt,name:el.querySelector('b')?.textContent,stats:el.querySelector('.lc-owned-item-stats')?.textContent})));
    assert.deepEqual(actual.map(x=>x.icon),['armor','katana','reactor','katana','ward','pierce']);
    assert.ok(actual.every(x=>x.name&&x.stats),'all actual inventory items show name and true stats');
    const expanded=await shop.boundingBox();assert.ok(expanded.height<height*.57&&expanded.width<=bounds.width+1);
    assert.ok(await list.evaluate(e=>e.scrollHeight>e.clientHeight),'six slots must stay scrollable');
    await tiles.last().scrollIntoViewIfNeeded();
    const hit=await tiles.last().evaluate(e=>{const r=e.getBoundingClientRect();return e.contains(document.elementFromPoint(r.x+r.width/2,r.y+Math.min(r.height/2,12)))});
    if(!hit){console.log('inventory-scroll-diagnostic',await tiles.last().evaluate(e=>{const r=e.getBoundingClientRect(),l=e.parentElement,k=document.elementFromPoint(r.x+r.width/2,r.y+Math.min(r.height/2,12));return{tile:r.toJSON(),list:l.getBoundingClientRect().toJSON(),scroll:[l.scrollTop,l.scrollHeight,l.clientHeight],hit:k?.outerHTML?.slice(0,240),shop:document.querySelector('#shop').getBoundingClientRect().toJSON()}}));if(process.env.SHOP_SHOTS)await page.screenshot({path:process.env.SHOP_SHOTS+'/inventory-six-debug.png'});}
    assert.ok(hit,'last inventory item can be exposed without expanding the tray');
    if(process.env.SHOP_SHOTS)await page.screenshot({path:process.env.SHOP_SHOTS+"/inventory-six-844.png"});
    await loadout.locator('summary').tap();
    assert.equal(await page.evaluate(()=>paused),false);
   }
   if(!touch){
    await page.keyboard.press('Escape');
    await shop.waitFor({state:'hidden'});
    assert.equal(await launcher.evaluate(e=>e===document.activeElement),true);
    assert.equal(await page.evaluate(()=>menuOpen),false);
    await launcher.click();
    await page.keyboard.press('Tab');assert.equal(await page.evaluate(()=>document.activeElement.dataset.action),'counterTab');
    await page.keyboard.press('Tab');const summary=shop.locator('#classicShopLoadout summary');
    assert.ok(await summary.evaluate(e=>e===document.activeElement),'inventory must be keyboard reachable');
    await page.keyboard.press('Enter');assert.equal(await shop.locator('#classicShopLoadout').evaluate(e=>e.open),true);
    await page.keyboard.press('Enter');assert.equal(await shop.locator('#classicShopLoadout').evaluate(e=>e.open),false);
    await page.keyboard.press('Shift+Tab');await page.keyboard.press('Shift+Tab');
    assert.ok(await close.evaluate(e=>e===document.activeElement));
    await page.keyboard.press('Shift+Tab');await shop.waitFor({state:'hidden'});
   }else{
    // A genuine touch must hit Close rather than a game/DEV overlay.
    const hit=await close.evaluate(e=>{
     const r=e.getBoundingClientRect(),target=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
     return {close:e.contains(target),blocker:target?.id};
    });
    assert.equal(hit.close,true,'Close covered at '+width+'x'+height+': '+hit.blocker);
    await close.tap();await shop.waitFor({state:'hidden'});
   }
   assert.equal(await launcher.getAttribute('aria-expanded'),'false');
   if(width!==844){
    await page.evaluate(()=>{player.gold=5000;syncQuickProgress();syncPetBattleHud()});
    // Exercise the real pet panel after closing the shop, rather than relying
    // on the next timed HUD update to make it visible.
    if(await page.evaluate(()=>petBattlePilotFor(player)))assert.ok(await page.locator('#petBattleHud').isVisible(),'active pet HUD must be visible before measuring quick purchase');
    const offer=page.locator('#classicQuickOffer');
    await offer.waitFor();
    const expected=await page.evaluate(()=>{const id=+document.querySelector('#classicQuickOffer').dataset.offer,item=ITEMS[id];return {id,stat:shopItemStats(item,false),price:item.price,gold:player.gold,count:inventory.length}});
    assert.ok(expected.stat);
    const shown=offer.locator('.lc-quick-offer-stats');
    assert.equal(await shown.count(),1,'HUD offer missing visible item stat line');
    assert.equal(await shown.innerText(),expected.stat);
    assert.ok(await shown.isVisible());
    const offerHit=await offer.evaluate(e=>{const r=e.getBoundingClientRect(),t=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return e.contains(t)});
    assert.ok(offerHit,'HUD offer blocked by another control');
    // Exercise the actual dynamic HUD geometry with a larger objective
    // (localization/accessibility/font fallback), not a hardcoded screen offset.
    if(width===667||width===832)await page.addStyleTag({content:'#classicHUD #lcLordObjective{width:calc(clamp(148px,21vw,186px) + 18px)}'});
    await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
    const clearLord=await offer.evaluate(e=>{const a=e.getBoundingClientRect(),lord=document.querySelector('#lcLordObjective');if(!lord||lord.hidden)return true;const b=lord.getBoundingClientRect();return a.right<=b.left+1||a.left>=b.right-1||a.bottom<=b.top+1||a.top>=b.bottom-1});
    if(!clearLord)console.log('quick layout diagnostic',await page.evaluate(()=>Object.fromEntries(['classicQuickOffer','edgeControls','lcLordObjective','lcScores','stage'].map(id=>{const e=document.getElementById(id);return [id,{rect:e.getBoundingClientRect().toJSON(),inline:e.style.cssText,computedRight:getComputedStyle(e).right,hidden:e.hidden}]}))));
    assert.ok(clearLord,'quick-purchase HUD overlaps the Lord objective');
    const overlap=await offer.evaluate(e=>{const a=e.getBoundingClientRect();return ['lcScores','quickShop','quickMenu','matchClose','cameraControls','petBattleHud'].filter(id=>{const el=document.getElementById(id);if(!el||el.hidden||getComputedStyle(el).display==='none')return false;const b=el.getBoundingClientRect();return b.width&&b.height&&a.right>b.left+1&&a.left<b.right-1&&a.bottom>b.top+1&&a.top<b.bottom-1})});
    if(overlap.length)console.log('quick-overlap diagnostic',width,height,await page.evaluate(ids=>Object.fromEntries(['classicQuickOffer',...ids].map(id=>[id,document.getElementById(id).getBoundingClientRect().toJSON()])),overlap));
    assert.deepEqual(overlap,[],'quick-purchase HUD must not obscure other HUD controls');


    if(process.env.SHOP_SHOTS)await page.screenshot({path:process.env.SHOP_SHOTS+'/quick-offer-'+width+'.png'});
    if(touch)await offer.tap();else await offer.click();
    const quick=await page.evaluate(()=>({gold:player.gold,count:inventory.length,id:ITEMS.indexOf(inventory.at(-1)),paused}));
    assert.deepEqual(quick,{gold:expected.gold-expected.price,count:expected.count+1,id:expected.id,paused:false});
   }

   assert.deepEqual(errors,[]);
   console.log(width,height,'shop bounds',Math.round(bounds.width),Math.round(bounds.height),'reject + valid armor + running match + focus');
   await page.close();
  }
 }finally{await browser.close();await new Promise(r=>server.close(r))}
})().catch(e=>{console.error(e);server.close();process.exitCode=1});
