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
    assert.equal(data.first.release,'180.7');
    assert.equal(data.first.simulationSpeed,1);
    assert.equal(data.first.motionSpeed,1);
    assert.ok(Array.isArray(data.worstFrames)&&data.worstFrames.length<=24);
    assert.ok(data.worstFrames.every((f,i)=>f.intervalMs>=40&&(i===0||data.worstFrames[i-1].intervalMs>=f.intervalMs)&&['outsideLoopMs','preMs','simMs','renderMs','uiMs','navSearches','navExpanded','ticks'].every(k=>Number.isFinite(f[k])&&f[k]>=0)));
    assert.ok(data.worstFrames.every(f=>f.renderStages&&['guideMs','worldMs','engineMs','sceneMs','resizeMs','overlayMs','replayMs','shaderCompiles','shaderCompileMs'].every(k=>Number.isFinite(f.renderStages[k])&&f.renderStages[k]>=0)));
    assert.ok(data.worstFrames.every(f=>f.renderStages.sceneMs<=f.renderStages.engineMs+.2&&f.renderStages.engineMs<=f.renderStages.worldMs+.2));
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
    // A phone app switch may emit visibilitychange without blur or pointercancel.
    // Hold real inputs first, then simulate only the lifecycle signal.
    let cdp;
    if(touch){
      cdp=await context.newCDPSession(page);
      const hit=await page.locator('[data-skill=hit]').boundingBox(),stick=await page.locator('#stick').boundingBox();
      const h={x:Math.round(hit.x+hit.width/2),y:Math.round(hit.y+hit.height/2),id:1};
      const j={x:Math.round(stick.x+stick.width/2),y:Math.round(stick.y+stick.height/2),id:2};
      await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[h]});
      await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[h,j]});
      await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[h,{...j,x:j.x+Math.round(stick.width*.3)}]});
      await page.waitForFunction(()=>attackHeld&&Math.hypot(joy.x,joy.y)>.25,null,{timeout:10000});
    }else{
      await page.keyboard.down('w');await page.keyboard.down('Space');
      await page.waitForFunction(()=>attackHeld&&keys.w,null,{timeout:10000});
    }
    const hidden=await page.evaluate(()=>{
      Object.defineProperty(document,'hidden',{configurable:true,value:true});
      document.dispatchEvent(new Event('visibilitychange'));
      return {time,attackHeld,attackPointer,stickPointer,joy:{...joy},keys:{...keys}};
    });
    assert.equal(hidden.attackHeld,false);assert.equal(hidden.attackPointer,null);
    assert.equal(hidden.stickPointer,null);assert.equal(Math.hypot(hidden.joy.x,hidden.joy.y),0);
    assert.ok(!hidden.keys.w);
    await page.waitForTimeout(500);
    assert.equal(await page.evaluate(()=>time),hidden.time,'hidden offline match is frozen');
    await page.evaluate(()=>{delete document.hidden;document.dispatchEvent(new Event('visibilitychange'))});
    if(touch)await cdp.send('Input.dispatchTouchEvent',{type:'touchCancel',touchPoints:[]});
    else{await page.keyboard.up('w');await page.keyboard.up('Space');}
    await page.waitForFunction(t=>time>t+.05,hidden.time,{timeout:15000});
    assert.equal(await page.evaluate(()=>attackHeld),false);
    assert.deepEqual(issues,[]);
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
