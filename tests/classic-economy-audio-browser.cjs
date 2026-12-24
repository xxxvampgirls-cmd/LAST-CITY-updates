/* Verify authoritative Classic economy events and the same Studio bank on desktop and touch. */
const assert=require('node:assert/strict'),http=require('node:http'),path=require('node:path'),fs=require('node:fs');
const {chromium}=require('playwright-core');
const root=path.resolve(__dirname,'../arena');
const mime={'.html':'text/html;charset=utf-8','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.glb':'model/gltf-binary','.webp':'image/webp','.png':'image/png','.ogg':'audio/ogg','.mp3':'audio/mpeg'};
const server=http.createServer((req,res)=>{
 const u=new URL(req.url,'http://localhost');
 const f=path.resolve(root,'.'+u.pathname.replace(/^\/$/,'/index.html'));
 if(!f.startsWith(root+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile()){res.writeHead(404);return res.end();}
 res.setHeader('content-type',mime[path.extname(f)]||'application/octet-stream');
 fs.createReadStream(f).pipe(res);
});

(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--no-sandbox','--disable-gpu','--disable-dev-shm-usage']});
 try{
  for(const touch of [false,true]){
  const page=await browser.newPage({viewport:touch?{width:844,height:390}:{width:1280,height:720},isMobile:touch,hasTouch:touch});
  const issues=[];page.on('pageerror',e=>{issues.push(e.message);console.error('Page error:',e.message)});
  if(process.env.CLASSIC_VENDOR)await page.route('https://**/*',r=>{
    const f=path.join(process.env.CLASSIC_VENDOR,new URL(r.request().url()).pathname.split('/').pop());
    return fs.existsSync(f)?r.fulfill({path:f,contentType:'text/javascript'}):r.abort();
  });
  await page.addInitScript(()=>{
    window.economyProbe=[];
    const connect=AudioNode.prototype.connect;
    AudioNode.prototype.connect=function(destination,...rest){
      if(destination===this.context?.destination&&!window.economyAnalyser){
        const probe=this.context.createAnalyser();probe.fftSize=2048;
        connect.call(this,probe);window.economyAnalyser=probe;
      }
      return connect.call(this,destination,...rest);
    };
    const start=AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start=function(...args){
      if(this.buffer?.sampleRate===24000)economyProbe.push(Math.round(this.buffer.duration*1000));
      return Reflect.apply(start,this,args);
    };
  });
  await page.goto('http://127.0.0.1:'+server.address().port+'/?quality=low',{waitUntil:'domcontentloaded'});
  // Rendering is independently gated; keep this audio timeline stable even on CI without a GPU.
  await page.evaluate(()=>{want3D=false;});
  await page.locator('#lobby [data-page="settings"]:visible').first().click();
  assert.equal(await page.evaluate(()=>soundOn),true,'sound must be enabled by default');
  await page.locator('#lobby [data-page="home"]:visible').first().click();
  await page.locator('#lobby [data-hero="0"][title="Сакура"]').click();
  const play=page.locator('#lobby [data-action="play"]');
  if(touch)await play.tap();else await play.click();
  await page.waitForFunction(()=>time>1&&inMatch&&heroes.length===10,null,{timeout:45000});
  const payout=await page.evaluate(()=>{
    const start=economyProbe.length;
    const place=(h,value)=>({ox:h.x,oy:h.y,tx:h.x,ty:h.y,born:time-1,value});
    const enemy=heroes.find(h=>h.team!==side&&alive(h)&&D(h,player)>150),before=player.gold,enemyGold=enemy.gold;
    loot=[place(enemy,15)];updateLoot();
    const enemySounds=economyProbe.slice(start);
    loot=[place(player,8),place(player,8),place(player,8)];updateLoot();
    return {enemy:enemy.gold-enemyGold,player:player.gold-before,enemySounds,sounds:economyProbe.slice(start)};
  });
  assert.deepEqual(payout,{enemy:15,player:24,enemySounds:[],sounds:[173]});
  await page.evaluate(()=>{player.gold=0;});
  await page.locator('#quickShop').click();
  assert.ok(await page.locator('#shop [data-buy="0"]').isDisabled());
  await page.evaluate(()=>{player.gold=200;renderShop();window.preBuy=economyProbe.length;});
  await page.locator('#shop [data-buy="0"]').click();
  const purchase=await page.evaluate(()=>({gold:player.gold,items:inventory.length,clips:economyProbe.slice(preBuy)}));
  assert.ok(purchase.gold>=80&&purchase.gold<90);assert.equal(purchase.items,1);
  assert.ok(purchase.clips.includes(231));
  await page.evaluate(()=>{leave();profile.eggs=1;go('chests');window.preEgg=economyProbe.length;});
  await page.locator('#legacyRewards summary').click();
  await page.locator('#lobby [data-action="hatch"]').click();
  await page.locator('#rewardFX').waitFor({state:'visible'});
  const hatch=await page.evaluate(()=>({eggs:profile.eggs,clips:economyProbe.slice(preEgg).filter(x=>[357,518,683].includes(x))}));
  assert.deepEqual(hatch,{eggs:0,clips:[357,518]});
  await page.goto('http://127.0.0.1:'+server.address().port+'/audio-studio.html',{waitUntil:'domcontentloaded'});
  const level=page.evaluate(()=>new Promise(resolve=>{
    const block=new Float32Array(2048),until=performance.now()+1100;
    let peak=0;
    function sample(){if(window.economyAnalyser){economyAnalyser.getFloatTimeDomainData(block);for(const n of block)peak=Math.max(peak,Math.abs(n));}
      if(performance.now()<until)setTimeout(sample,8);else resolve(peak);}
    sample();
  }));
  await page.getByRole('button',{name:'Раскол скорлупы',exact:true}).click();
  await page.waitForFunction(()=>economyProbe.includes(357));
  const studioPeak=await level;assert.ok(studioPeak>.003&&studioPeak<.84,'post-mixer egg peak '+studioPeak);
  assert.deepEqual(issues,[]);console.log({touch,payout,purchase,hatch,heroes:10,studioPeak});
  await page.close();
  }
 }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);server.close();process.exitCode=1;});
