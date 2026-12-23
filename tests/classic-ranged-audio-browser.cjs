/* Actual WebGL match and Audio Studio exercise ranged audio on desktop and touch. */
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
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--no-sandbox','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
 try{
  for(const touch of [false,true]){
  const page=await browser.newPage({viewport:touch?{width:844,height:390}:{width:1280,height:720},isMobile:touch,hasTouch:touch});
  const issues=[];page.on('pageerror',e=>issues.push(e.message));
  if(process.env.CLASSIC_VENDOR)await page.route('https://**/*',r=>{
    const f=path.join(process.env.CLASSIC_VENDOR,new URL(r.request().url()).pathname.split('/').pop());
    return fs.existsSync(f)?r.fulfill({path:f,contentType:'text/javascript'}):r.abort();
  });
  await page.addInitScript(()=>{
    window.rangedProbe=[];
    const connect=AudioNode.prototype.connect;
    AudioNode.prototype.connect=function(destination,...rest){
      if(destination===this.context?.destination&&!window.rangedAnalyser){
        const probe=this.context.createAnalyser();probe.fftSize=2048;
        connect.call(this,probe);window.rangedAnalyser=probe;
      }
      return connect.call(this,destination,...rest);
    };
    const start=AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start=function(...args){
      const ms=Math.round((this.buffer?.duration??0)*1000);
      if(this.buffer?.sampleRate===24000&&[170,195,245,315].includes(ms))rangedProbe.push(ms);
      return Reflect.apply(start,this,args);
    };
  });
  await page.goto('http://127.0.0.1:'+server.address().port+'/?quality=low',{waitUntil:'domcontentloaded'});
  await page.locator('#lobby [data-page="settings"]:visible').first().click();
  assert.equal(await page.evaluate(()=>soundOn),true,'sound must be enabled by default');
  await page.locator('#lobby [data-page="home"]:visible').first().click();
  await page.locator('#lobby [data-hero="0"][title="Сакура"]').click();
  const play=page.locator('#lobby [data-action="play"]');
  if(touch)await play.tap();else await play.click();
  await page.waitForFunction(()=>time>1&&modernRenderer?.info().riggedHeroes===10&&!$('artScene').hidden,null,{timeout:90000}).catch(async e=>{ console.error('match state',issues,await page.evaluate(()=>({simTime:typeof time==='number'?time:null,graphics:typeof want3D!=='undefined'?want3D:null,webgl:!!document.createElement('canvas').getContext('webgl2'),rigs:typeof modernRenderer==='undefined'?null:modernRenderer?.info(),assetLoading:typeof assetLoading==='undefined'?null:assetLoading,artHidden:document.getElementById('artScene')?.hidden})));throw e;});
  // Freeze unrelated bots after the real match renders; direct combat events still run.
  const results=await page.evaluate(()=>{
    paused=true;
    const enemy=role=>heroes.find(h=>h.team!==side&&h.spec.role===role&&alive(h));
    const originalPlay=recordedContact.play, guards=[];
    recordedContact.play=function(event,src){if(event.blocked)guards.push(src===player);return originalPlay.call(this,event,src);};
    function basic(a,{miss=false,shield=false}={}){
     pendingHits.length=0;
     a.x=player.x+42;a.y=player.y;a.cd=0;player.shield=shield?time+5:0;player.hp=player.max;
     const start=rangedProbe.length,hp=player.hp;
     attack(a,player,20);attack(a,player,20);
     const launches=rangedProbe.slice(start);
     const queued=pendingHits.length;
     if(miss){a.x+=950;}
     time+=.23;resolveHits();
     return {launches,sounds:rangedProbe.slice(start),queued,damage:Math.round((hp-player.hp)*10)/10};
    }
    try{return {arrow:basic(enemy('Стрелок')),miss:basic(enemy('Маг'),{miss:true}),guards};}
    finally{recordedContact.play=originalPlay;window.rangedAfterFirst=audioCtx.currentTime;}
  });
  assert.deepEqual(results.arrow,{launches:[170],sounds:[170,195],queued:1,damage:20});
  assert.deepEqual(results.miss,{launches:[245],sounds:[245],queued:1,damage:0});
  await page.waitForFunction(()=>audioCtx.currentTime-window.rangedAfterFirst>.38);
  const secondary=await page.evaluate(()=>{
    const enemy=role=>heroes.find(h=>h.team!==side&&h.spec.role===role&&alive(h));
    const originalPlay=recordedContact.play, guards=[];
    recordedContact.play=function(event,src){if(event.blocked)guards.push(src===player);return originalPlay.call(this,event,src);};
    function fire(role,shield){
     pendingHits.length=0;
     const a=enemy(role);a.x=player.x+40;a.y=player.y;a.cd=0;
     player.shield=shield?time+5:0;player.hp=player.max;
     const begin=rangedProbe.length,hp=player.hp;
     attack(a,player,20);
     time+=.23;resolveHits();
     return {sounds:rangedProbe.slice(begin),damage:Math.round((hp-player.hp)*10)/10};
    }
    try{return {mage:fire('Маг',false),shield:fire('Стрелок',true),guards};}
    finally{recordedContact.play=originalPlay;}
  });
  assert.deepEqual(secondary.mage,{sounds:[245,315],damage:20});
  assert.deepEqual(secondary.shield,{sounds:[170],damage:7.6});
  assert.deepEqual(secondary.guards,[true]);
  await page.goto('http://127.0.0.1:'+server.address().port+'/audio-studio.html',{waitUntil:'domcontentloaded'});
  const level=page.evaluate(()=>new Promise(resolve=>{
    const block=new Float32Array(2048),until=performance.now()+1500;
    let max=0;
    function sample(){
      const probe=window.rangedAnalyser;
      if(probe){
        probe.getFloatTimeDomainData(block);
        for(const magnitude of block)max=Math.max(max,Math.abs(magnitude));
      }
      if(performance.now()<until)setTimeout(sample,8);else resolve(max);
    }
    sample();
  }));
  await page.getByRole('button',{name:'Магия · попадание',exact:true}).click();
  await page.waitForFunction(()=>rangedProbe.includes(315));
  const studioPeak=await level;assert.ok(studioPeak>.003&&studioPeak<.93,'post-mixer spell peak '+studioPeak);
  for(const [name,duration] of [['Лук · выстрел',170],['Лук · попадание',195],['Магия · запуск',245]]){
   await page.getByRole('button',{name,exact:true}).click();
   await page.waitForFunction(ms=>rangedProbe.includes(ms),duration);
  }
  assert.deepEqual(issues,[]);console.log(JSON.stringify({touch,results,secondary,rigs:10,studioPeak}));
  await page.close();
  }
 }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);server.close();process.exitCode=1;});
