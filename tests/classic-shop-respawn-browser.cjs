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
  for(const [width,height,touch] of [[1280,720,false],[390,720,true]]){
   const page=await browser.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch});
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.route('https://**/*',r=>r.abort());
   await page.goto('http://127.0.0.1:'+server.address().port+'/',{waitUntil:'domcontentloaded'});
   await page.locator('#lobby .lc-v2-tools [data-page=settings]').click();
   await page.locator('#lobbyGraphics').click();
   await page.getByRole('button',{name:'Графика: 2D',exact:true}).waitFor();
   await page.locator('#lobby [data-page=home]:visible').first().click();
   await page.locator('#lobby [data-action=play]').click();
   if(touch)await page.locator('#portraitPlay').click();
   await page.locator('#quickShop').click();
   const shop=page.locator('#shop');
   // Death stays authoritative even if the hero buys max HP before the scheduled respawn.
   const dead=await page.evaluate(()=>{
    // Test buying after combat has started, not the planning window.
    for(let i=0;i<601&&typeof kickoffActive==='function'&&kickoffActive();i++)update(1/60);
    player.hp=0;player.resp=time+4;player.gold=200;
    return {hp:player.hp,max:player.max,resp:player.resp,n:inventory.length,coins:profile.coins,atk:extraAtk};
   });
   const reactor=shop.locator('[data-buy="2"]');
   await page.waitForFunction(()=>document.querySelector('#shop [data-buy="2"]').getAttribute('aria-disabled')==='false');
   await reactor.click();
   const waiting=await page.evaluate(()=>({hp:player.hp,max:player.max,resp:player.resp,n:inventory.length,coins:profile.coins,atk:extraAtk,gold:player.gold,alive:alive(player)}));
   assert.deepEqual(waiting,{...dead,max:dead.max+45,n:dead.n+1,atk:dead.atk+22,gold:0,alive:false},'buying reactor while dead must not bypass respawn');
   const spawned=await page.evaluate(()=>{
    time=player.resp-.025;
    update(.05);
    return {hp:player.hp,max:player.max,alive:alive(player),gold:player.gold,coins:profile.coins};
   });
   assert.deepEqual(spawned,{hp:dead.max+45,max:dead.max+45,alive:true,gold:0,coins:dead.coins});
   assert.deepEqual(errors,[]);
   console.log(width,height,'match Gold once, durable profile unchanged, waited for normal respawn with upgraded HP');
   await page.close();
  }
 }finally{await browser.close();await new Promise(r=>server.close(r))}
})().catch(e=>{console.error(e);server.close();process.exitCode=1});
