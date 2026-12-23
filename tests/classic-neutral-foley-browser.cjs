/* Verify authoritative Classic neutral creature foley and the same Studio bank on desktop and touch. */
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
    window.neutralProbe=[];
    const connect=AudioNode.prototype.connect;
    AudioNode.prototype.connect=function(destination,...rest){
      if(destination===this.context?.destination&&!window.neutralAnalyser){
        const probe=this.context.createAnalyser();probe.fftSize=2048;
        connect.call(this,probe);window.neutralAnalyser=probe;
      }
      return connect.call(this,destination,...rest);
    };
    const start=AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start=function(...args){
      if(this.buffer?.sampleRate===24000)neutralProbe.push(Math.round(this.buffer.duration*1000));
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
  const golem=await page.evaluate(()=>{
   const z=camps.find(x=>x.name==='Энергоголем'), p=player;
   const nearPoint=(d)=>Array.from({length:12},(_,i)=>({x:p.x+Math.cos(i*Math.PI/6)*d,y:p.y+Math.sin(i*Math.PI/6)*d})).find(o=>free(o.x,o.y,12)&&lineClear(o,p));
   const start=neutralProbe.length, position=nearPoint(66);
   if(!position)throw Error('No passable neutral test location');
   Object.assign(z,position,{hp:z.max,home:position,attacker:p,agg:time+10,cd:0,travel:26.9});
   update(.02);
   const moved=z.travel>26.9;
   pendingHits.length=0;
   Object.assign(z,nearPoint(32),{cd:0});
   p.shield=0;p.hp=p.max;
   const hp=p.hp;
   attack(z,p,22);attack(z,p,22);
   const queued=pendingHits.length;
   time+=.22;resolveHits();
   const damage=hp-p.hp, preLoot=loot.length;
   z.hp=1;hit(p,z,2);hit(p,z,2);
   const boon=ClassicCampBoons.active(p,time);
   return {moved,queued,damage,boon:boon?.id,barrier:boon?.remaining,reward:loot.length-preLoot,respawn:Math.round(z.resp-time),clips:neutralProbe.slice(start).filter(n=>[201,276,579].includes(n))};
  });
  assert.deepEqual(golem,{moved:true,queued:1,damage:22,boon:'guard',barrier:45,reward:5,respawn:24,clips:[201,276,579]});
  const guardian=await page.evaluate(()=>{
   const z=bosses.find(x=>x.kind==='guardian'),p=player;
   const nearPoint=d=>Array.from({length:16},(_,i)=>({x:p.x+Math.cos(i*Math.PI/8)*d,y:p.y+Math.sin(i*Math.PI/8)*d})).find(o=>free(o.x,o.y,12)&&lineClear(o,p));
   const start=nearPoint(96),close=nearPoint(43);
   if(!start||!close)throw Error('No passable guardian test location');
   const before=neutralProbe.length;
   Object.assign(z,start,{hp:z.max,home:start,attacker:p,agg:time+20,cd:time+20,phaseCd:time+20,warning:null,travel:37.9});
   // Isolate the Guardian's native damage/audio from the previously earned golem barrier.
   ClassicCampBoons.clear(p);p.shield=0;p.hp=p.max;pendingHits.length=0;
   update(.02);
   const moved=z.travel>37.9;
   Object.assign(z,close,{home:close,cd:0});
   const basicHp=p.hp;
   attack(z,p,24);attack(z,p,24);
   // The preceding match tick can queue attacks by other units. Only count the two explicit requests from this guardian.
   const attacks=pendingHits.filter(hit=>hit.a===z&&hit.b===p).length;time+=.22;resolveHits();
   const basicDamage=basicHp-p.hp;z.cd=time+20;z.phaseCd=0;
   // Allied hits can steal aggro during the basic strike. Start the warning phase
   // from its intended target independently of the surrounding real bot tick.
   z.attacker=p;z.agg=time+20;pendingHits.length=0;
   const hp=p.hp;
   update(0);const warningAt=z.warning?.at;
   if(!warningAt)throw Error('Guardian did not issue the actual warning');
   const warningDelay=Math.round((warningAt-time)*100)/100;
   time=warningAt+.001;update(0);
   const pulseDamage=hp-p.hp, clear=z.warning===null, preLoot=loot.length;
   z.hp=1;hit(p,z,2);hit(p,z,2);
   return {moved,attacks,basicDamage,warningDelay,pulseDamage,clear,reward:loot.length-preLoot,respawn:Math.round(z.resp-time),shield:Math.round(p.shield-time),clips:neutralProbe.slice(before).filter(n=>[194,316,705,547,641].includes(n))};
  });
  assert.deepEqual(guardian,{moved:true,attacks:1,basicDamage:24,warningDelay:1.24,pulseDamage:20,clear:true,reward:10,respawn:75,shield:18,clips:[194,316,705,547,641]});
  await page.goto('http://127.0.0.1:'+server.address().port+'/audio-studio.html',{waitUntil:'domcontentloaded'});
  const level=page.evaluate(()=>new Promise(resolve=>{
    const block=new Float32Array(2048),until=performance.now()+1100;
    let peak=0;
    function sample(){if(window.neutralAnalyser){neutralAnalyser.getFloatTimeDomainData(block);for(const n of block)peak=Math.max(peak,Math.abs(n));}
      if(performance.now()<until)setTimeout(sample,8);else resolve(peak);}
    sample();
  }));
  await page.locator('#monster').selectOption('guardian');
  await page.locator('#neutral [data-cue="impact"]').click();
  await page.waitForFunction(()=>neutralProbe.includes(547));
  const studioPeak=await level;assert.ok(studioPeak>.003&&studioPeak<.7,'guardian wave peak '+studioPeak);
  for(const [species,entries] of [
   ['guardian',[['warning',705],['step',194],['attack',316],['death',641]]],
   ['golem',[['step',201],['attack',276],['death',579]]]
  ]){
   await page.locator('#monster').selectOption(species);
   for(const [kind,n] of entries){
    const b=page.locator('#neutral [data-cue="'+kind+'"]');
    if(touch)await b.tap();else await b.click();
    await page.waitForFunction(ms=>neutralProbe.includes(ms),n);
    await page.waitForTimeout(105);
   }
  }
  await page.locator('#monster').selectOption('orebeetle');
  assert.equal(await page.locator('#neutral [data-cue="impact"]').isHidden(),true);
  assert.equal(await page.locator('#neutral [data-cue="attack"]').isHidden(),true);
  assert.deepEqual(issues,[]);console.log(JSON.stringify({touch,golem,guardian,heroes:10,studioPeak,studioPreviewCount:8}));
  await page.close();
  }
 }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);server.close();process.exitCode=1;});
