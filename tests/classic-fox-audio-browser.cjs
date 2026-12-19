/* Verify authoritative Classic companion events and the same Studio bank on desktop and touch. */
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
    window.foxProbe=[];
    const connect=AudioNode.prototype.connect;
    AudioNode.prototype.connect=function(destination,...rest){
      if(destination===this.context?.destination&&!window.foxAnalyser){
        const probe=this.context.createAnalyser();probe.fftSize=2048;
        connect.call(this,probe);window.foxAnalyser=probe;
      }
      return connect.call(this,destination,...rest);
    };
    const start=AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start=function(...args){
      if(this.buffer?.sampleRate===24000)foxProbe.push(Math.round(this.buffer.duration*1000));
      return Reflect.apply(start,this,args);
    };
  });
  await page.goto('http://127.0.0.1:'+server.address().port+'/?quality=low',{waitUntil:'domcontentloaded'});
  // Rendering is independently gated; keep this audio timeline stable even on CI without a GPU.
  await page.evaluate(()=>{want3D=false;});
  await page.locator('#lobby [data-page="settings"]:visible').first().click();
  await page.locator('#lobbyAudio').click();
  await page.locator('#lobby [data-page="home"]:visible').first().click();
  await page.locator('#lobby [data-hero="0"][title="Сакура"]').click();
  const play=page.locator('#lobby [data-action="play"]');
  if(touch)await play.tap();else await play.click();
  await page.waitForFunction(()=>time>1&&inMatch&&heroes.length===10,null,{timeout:45000});
  const normal=await page.evaluate(()=>{
   const before=foxProbe.length;
   act('pet');
   return {summoned:pet.summoned,clips:foxProbe.slice(before)};
  });
  assert.deepEqual(normal,{summoned:true,clips:[287]});
  await page.waitForTimeout(600);
  const alert=await page.evaluate(()=>{
   const before=foxProbe.length;player.petCd=0;
   act('pet');act('pet');
   return {duration:Math.round(pet.commandUntil-time),clips:foxProbe.slice(before)};
  });
  assert.deepEqual(alert,{duration:5,clips:[193]});
  const victory=await page.evaluate(()=>{
   const before=foxProbe.length,winning=side;
   finish(true);finish(true);
   return {winning,actual:partyFoxWinner,clips:foxProbe.slice(before).filter(n=>n===466)};
  });
  assert.equal(victory.actual,victory.winning);assert.deepEqual(victory.clips,[466]);
  await page.goto('http://127.0.0.1:'+server.address().port+'/audio-studio.html',{waitUntil:'domcontentloaded'});
  const level=page.evaluate(()=>new Promise(resolve=>{
    const block=new Float32Array(2048),until=performance.now()+1100;
    let peak=0;
    function sample(){if(window.foxAnalyser){foxAnalyser.getFloatTimeDomainData(block);for(const n of block)peak=Math.max(peak,Math.abs(n));}
      if(performance.now()<until)setTimeout(sample,8);else resolve(peak);}
    sample();
  }));
  await page.getByRole('button',{name:'Лиса · встреча',exact:true}).click();
  await page.waitForFunction(()=>foxProbe.includes(324));
  const studioPeak=await level;assert.ok(studioPeak>.003&&studioPeak<.7,'post-mixer fox peak '+studioPeak);
  for(const [name,n] of [['Лиса · призыв',287],['Лиса · насторожилась',193],['Лиса · играет',212],['Лиса · победа',466]]){
   const b=page.getByRole('button',{name,exact:true});
   if(touch)await b.tap();else await b.click();
   await page.waitForFunction(ms=>foxProbe.includes(ms),n);
   await page.waitForTimeout(95);
  }
  assert.deepEqual(issues,[]);console.log(JSON.stringify({touch,normal,alert,victory,heroes:10,studioPeak,studioPreviewCount:5}));
  await page.close();
  }
 }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);server.close();process.exitCode=1;});
