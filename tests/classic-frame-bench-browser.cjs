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
 const origin='http://127.0.0.1:'+server.address().port;
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--no-sandbox','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
 try{
  const gpu=(await (await browser.newBrowserCDPSession()).send('SystemInfo.getInfo')).gpu.devices.map(x=>x.deviceString);
  const light = process.env.PERF_LIGHT === '1';
  for(const touch of process.env.PERF_TOUCH_ONLY?[true]:process.env.PERF_DESKTOP_ONLY?[false]:[false,true]){
   const context=await browser.newContext({viewport:light?{width:640,height:360}:touch?{width:844,height:390}:{width:1280,height:720},isMobile:touch,hasTouch:touch,permissions:['clipboard-read','clipboard-write']});
   try{
    const page=await context.newPage(),issues=[],requests=[];
    page.on('pageerror',e=>issues.push(e.message));
    page.on('request',q=>requests.push(q.url()));
    if(process.env.CLASSIC_VENDOR)await page.route('https://**/*',r=>{
     const f=path.join(process.env.CLASSIC_VENDOR,new URL(r.request().url()).pathname.split('/').pop());
     return fs.existsSync(f)?r.fulfill({path:f,contentType:'text/javascript'}):r.abort();
    });
    await page.goto(origin+'/?quality=low&gpu=0&framebench=1',{waitUntil:'domcontentloaded'});
    const panel=page.locator('#classicFrameBench');
    await panel.waitFor({state:'attached'});
    assert.equal(await panel.isVisible(),false,'not shown in lobby');
    await page.locator('#lobby [data-hero="0"][title="Сакура"]').click();
    const play=page.locator('#lobby [data-action="play"]');
    await (touch?play.tap():play.click());
    try{await page.waitForFunction(()=>time>1&&modernRenderer?.info().riggedHeroes===10&&!$('artScene').hidden,null,{timeout:180000,polling:600});}
    catch(e){console.error('Classic boot',await page.evaluate(()=>({time,inMatch,paused,assetLoading,rotateBlocked,modernBackend,babylonFailed,rigs:modernRenderer?.info()?.riggedHeroes,log:document.querySelector('#assetStep')?.textContent})),issues);throw e;}
    await panel.locator('select').selectOption('15');
    await (touch?panel.getByText('Замер FPS').tap():panel.getByText('Замер FPS').click());
    const diagnosis=()=>page.evaluate(()=>({status:document.querySelector('#classicFrameBench output').textContent,
      paused,over,menuOpen,exitOpen,rotateBlocked,overview,shopHidden:$('shop').hidden,
      inMatch,assetLoading,modernBackend,artHidden:$('artScene').hidden,time,
      prefs:getComputedStyle(document.querySelector('[data-framebench-start]')).pointerEvents}));
    assert.match((await diagnosis()).status,/Продолжай играть/);
    try{await panel.getByText('Скопировать',{exact:true}).waitFor({timeout:45000});}
    catch(e){console.error(await diagnosis().catch(err=>err.message),issues);throw e;}
    await panel.getByText('Скопировать',{exact:true}).click();
    const data=await page.evaluate(async()=>JSON.parse(await navigator.clipboard.readText()));
    assert.equal(data.first.api,'WebGL');
    assert.equal(data.first.riggedHeroes,10);
    assert.equal(data.last.riggedHeroes,10);
    assert.equal(data.first.heroes,10);
    assert.equal(data.first.map,'Сад сакуры');
    assert.equal(data.targetMs,15000);
    assert.ok(data.durationMs>=15000&&data.intervals>10&&data.low1<=data.fps);
    assert.ok(data.p95<=data.p99&&data.p99<=data.maxMs);
    assert.deepEqual(issues,[]);
    console.log(JSON.stringify({gpu,touch,...data}));
    await panel.getByText('Замер FPS',{exact:true}).click();
    await page.evaluate(()=>{
      Object.defineProperty(document,'hidden',{configurable:true,value:true});
      document.dispatchEvent(new Event('visibilitychange'));
      delete document.hidden;
    });
    await panel.getByText('Замер сброшен: вкладка была скрыта.').waitFor();
    assert.equal(await panel.locator('[data-framebench-copy]').isVisible(),false);
    requests.length=0;
    await page.goto(origin+'/?quality=low&gpu=0',{waitUntil:'domcontentloaded'});
    await page.waitForFunction(()=>!!window.LAST_CITY_TEST);
    assert.equal(await page.locator('#classicFrameBench').count(),0);
    assert.ok(!requests.some(p=>p.includes('/classic-frame-bench.mjs')));
   }finally{await context.close();}
  }
 }finally{await browser.close();server.close();}
})().catch(e=>{server.close();console.error(e);process.exitCode=1;});
