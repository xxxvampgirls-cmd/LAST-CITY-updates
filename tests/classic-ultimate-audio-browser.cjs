/* Verify authoritative Classic ultimate events and the same Studio bank on desktop and touch. */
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
    window.ultProbe=[];
    const connect=AudioNode.prototype.connect;
    AudioNode.prototype.connect=function(destination,...rest){
      if(destination===this.context?.destination&&!window.ultAnalyser){
        const probe=this.context.createAnalyser();probe.fftSize=2048;
        connect.call(this,probe);window.ultAnalyser=probe;
      }
      return connect.call(this,destination,...rest);
    };
    const start=AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start=function(...args){
      if(this.buffer?.sampleRate===24000)ultProbe.push(Math.round(this.buffer.duration*1000));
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
  const result=await page.evaluate(()=>{
    paused=true;pendingHits.length=0;player.ult=0;player.lv=1;
    const before=ultProbe.length,now=time,targets=heroes.filter(h=>h.team!==side&&alive(h)).slice(0,3);
    targets.forEach((h,i)=>{h.x=player.x+34+i*12;h.y=player.y;h.shield=i===0?time+5:0;h.hp=h.max;});
    const guards=[],orig=recordedContact.play;
    recordedContact.play=function(event,source){if(event.blocked)guards.push(true);return orig.call(this,event,source);};
    try{
      const hp=targets.map(h=>h.hp);
      const cast=heroUltimate(player,targets),cooldown=Math.round((player.ult-now)*1000)/1000;
      const repeat=heroUltimate(player,targets),queued=pendingHits.length,launch=ultProbe.slice(before);
      time+=.20;resolveHits();
      const damage=targets.map((h,i)=>Math.round((hp[i]-h.hp)*100)/100);
      player.ult=0;heroUltimate(player,[]);
      time+=.20;resolveHits();
      const escaped=targets[1],escapeHp=escaped.hp;
      player.ult=0;heroUltimate(player,[escaped]);const queuedEscape=pendingHits.length;
      escaped.x+=990;time+=.20;resolveHits();
      return {cast,repeat,cooldown,queued,launch,damage,guards,queuedEscape,escapedDamage:escapeHp-escaped.hp,clips:ultProbe.slice(before)};
    }finally{recordedContact.play=orig;}
  });
  assert.deepEqual(result,{cast:true,repeat:false,cooldown:16,queued:3,launch:[223],damage:[47.88,126,126],guards:[true],queuedEscape:1,escapedDamage:0,clips:[223,375,223,223]});
  await page.goto('http://127.0.0.1:'+server.address().port+'/audio-studio.html',{waitUntil:'domcontentloaded'});
  const level=page.evaluate(()=>new Promise(resolve=>{
    const block=new Float32Array(2048),until=performance.now()+1100;
    let peak=0;
    function sample(){if(window.ultAnalyser){ultAnalyser.getFloatTimeDomainData(block);for(const n of block)peak=Math.max(peak,Math.abs(n));}
      if(performance.now()<until)setTimeout(sample,8);else resolve(peak);}
    sample();
  }));
  await page.getByRole('button',{name:'Ульта · попадание',exact:true}).click();
  await page.waitForFunction(()=>ultProbe.includes(375));
  const studioPeak=await level;assert.ok(studioPeak>.003&&studioPeak<.84,'post-mixer ultimate peak '+studioPeak);
  for(let id=0;id<11;id++){
   await page.locator('#ultimateCue').selectOption(String(id));
   for(const [name,n] of [['Ульта · активация',223+id*5],['Ульта · попадание',375+id*7]]){
    if(id===0&&n===375)continue;
    const b=page.getByRole('button',{name,exact:true});
    if(touch)await b.tap();else await b.click();
    await page.waitForFunction(ms=>ultProbe.includes(ms),n);
    await page.waitForTimeout(95);
   }
  }
  assert.deepEqual(issues,[]);console.log(JSON.stringify({touch,result,heroes:10,studioPeak,studioPreviewCount:22}));
  await page.close();
  }
 }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);server.close();process.exitCode=1;});
