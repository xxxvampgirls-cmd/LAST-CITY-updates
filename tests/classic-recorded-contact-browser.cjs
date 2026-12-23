/* Checks confirmed contact events and matching Audio Studio previews on desktop and touch. */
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
  const fallback=[];
  if(touch){
    await page.route('**/audio/classic/contact/*.ogg',r=>r.abort());
    page.on('response',r=>{if(r.ok()&&/contact\/[^/]+\.mp3$/.test(r.url()))fallback.push(r.url());});
  }
  const issues=[];page.on('pageerror',e=>issues.push(e.message));
  if(process.env.CLASSIC_VENDOR)await page.route('https://**/*',r=>{
    const f=path.join(process.env.CLASSIC_VENDOR,new URL(r.request().url()).pathname.split('/').pop());
    return fs.existsSync(f)?r.fulfill({path:f,contentType:'text/javascript'}):r.abort();
  });
  await page.addInitScript(()=>{
    window.contactProbe=[];
    const connect=AudioNode.prototype.connect;
    AudioNode.prototype.connect=function(destination,...rest){
      if(destination===this.context?.destination&&!window.contactAnalyser){
        const probe=this.context.createAnalyser();probe.fftSize=2048;
        connect.call(this,probe);window.contactAnalyser=probe;
      }
      return connect.call(this,destination,...rest);
    };
    const start=AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start=function(...args){
      if(this.buffer?.sampleRate!==24000&&this.buffer?.duration>.27&&this.buffer.duration<1.2)contactProbe.push(this.buffer.duration);
      return Reflect.apply(start,this,args);
    };
  });
  await page.goto('http://127.0.0.1:'+server.address().port+'/?quality=low',{waitUntil:'domcontentloaded'});
  await page.locator('#lobby [data-page="settings"]:visible').first().click();
  assert.equal(await page.evaluate(()=>soundOn),true,'sound must be enabled by default');
  await page.evaluate(()=>window.ClassicRecordedContacts.preload(audioCtx));
  await page.locator('#lobby [data-page="home"]:visible').first().click();
  await page.locator('#lobby [data-hero="0"][title="Сакура"]').click();
  const play=page.locator('#lobby [data-action="play"]');
  if(touch)await play.tap();else await play.click();
  await page.waitForFunction(()=>time>1&&modernRenderer?.info().riggedHeroes===10&&!$('artScene').hidden,null,{timeout:90000});
  const first=await page.evaluate(()=>{
    const enemy=heroes.find(h=>h.team!==player.team);
    enemy.x=player.x+20;enemy.y=player.y;enemy.hp=340;player.cd=0;enemy.shield=0;
    const count=contactProbe.length;
    const tones=[],oldTone=playTone;playTone=(...args)=>{tones.push(args[0]);return oldTone(...args)};
    try{
      attack(player,enemy,36);
      const swing=contactProbe.slice(count);
      const hp=enemy.hp;
      time+=.37;resolveHits();
      return {swing,damaged:enemy.hp<hp,hit:contactProbe.slice(count+swing.length),tones};
    }finally{playTone=oldTone}
  });
  assert.ok(first.damaged&&first.swing.length===1&&first.hit.length===1,JSON.stringify(first));
  assert.ok(first.swing[0]<.4&&first.hit[0]>.45,JSON.stringify(first));assert.deepEqual(first.tones,[],'recorded swing/contact must not duplicate synthetic fallback');
  await page.waitForTimeout(190);
  const block=await page.evaluate(()=>{
    const enemy=heroes.find(h=>h.team!==player.team);
    enemy.x=player.x+20;enemy.y=player.y;enemy.hp=340;enemy.shield=time+2;
    const count=contactProbe.length;hit(player,enemy,100);
    return [enemy.hp,contactProbe.slice(count)];
  });
  assert.equal(block[0],302);assert.ok(block[1].length===1&&block[1][0]<.4);
  // The neutral camp's energy barrier can absorb all damage without a timed shield.
  // Reuse this exact match and the real recorded contact path; do not start another browser.
  for(const [incoming,expectedDamage,full] of [[25,0,true],[60,15,false]]){
    await page.waitForTimeout(190);
    const guarded=await page.evaluate(({incoming})=>{
      const enemy=heroes.find(h=>h.team!==player.team);
      enemy.x=player.x+20;enemy.y=player.y;enemy.hp=340;enemy.shield=0;
      ClassicCampBoons.clear(enemy);ClassicCampBoons.grant(enemy,{kind:'camp',team:2,species:'energy'},time);
      const start=contactProbe.length,fxStart=fx.length;hit(player,enemy,incoming);
      return {damage:340-enemy.hp,remaining:enemy.campBoon.remaining,played:contactProbe.slice(start),events:fx.slice(fxStart).map(f=>({mode:f.mode,float:f.float}))};
    },{incoming});
    assert.equal(guarded.damage,expectedDamage,JSON.stringify(guarded));
    assert.equal(guarded.remaining,full?20:0);
    assert.ok(guarded.events.some(e=>e.mode===(full?'guard':'impact')));
    assert.ok(guarded.events.some(e=>e.float===(full?'БЛОК':15)));
    assert.ok(guarded.played.length===1&&(full?guarded.played[0]<.4:guarded.played[0]>.45),JSON.stringify(guarded));
  }
  // Real level-seven bot companion action: one impact belongs to the pet, not its hero;
  // the visible ray must not launch a second synthetic contact beep.
  const petHit=await page.evaluate(()=>{
    const foe=heroes.find(h=>h.team!==player.team);foe.companionSpecies='fox';
    const p=botPetFor(foe);if(!p)throw Error('bot pet unavailable');
    const loc=nearestFree({x:500,y:600},heroRadius(player));Object.assign(player,loc);
    Object.assign(foe,nearestFree({x:loc.x+40,y:loc.y},heroRadius(foe)));
    Object.assign(p,{x:loc.x+24,y:loc.y,visible:true,ownerAlive:true,summoned:true,botThink:0,biteAt:time+100,flameReadyAt:0,botBite:null,pounceTarget:null});
    foe.hp=foe.max;foe.aiHeal=false;foe.petBattleXP=72;foe.aiPlan={type:'fight',target:player};
    player.shield=0;player.hp=player.max;player.spawnEnd=0;ClassicCampBoons.clear(player);
    const hp=player.hp,fxStart=fx.length,events=[],tones=[],_play=recordedContact.play,_tone=playTone;
    recordedContact.play=d=>{events.push({...d});return true};playTone=(...args)=>tones.push(args.slice(0,2));
    try{stepBotPet(foe,p);}finally{recordedContact.play=_play;playTone=_tone}
    return {damage:hp-player.hp,level:foe.petBattleLevel,events,tones,ray:fx.slice(fxStart).some(z=>!!z.b)};
  });
  assert.equal(petHit.damage,36,JSON.stringify(petHit));assert.equal(petHit.level,7);
  assert.ok(petHit.ray&&petHit.events.some(e=>e.style===10));
  assert.equal(petHit.tones.length,0,'redundant pet-contact cue');
  if(touch)assert.equal(new Set(fallback).size,5,'all five fallback files decoded');
  await page.goto('http://127.0.0.1:'+server.address().port+'/audio-studio.html',{waitUntil:'domcontentloaded'});
  const level=page.evaluate(()=>new Promise(resolve=>{
    const block=new Float32Array(2048),until=performance.now()+1500;
    let max=0;
    function sample(){
      const probe=window.contactAnalyser;
      if(probe){
        probe.getFloatTimeDomainData(block);
        for(const magnitude of block)max=Math.max(max,Math.abs(magnitude));
      }
      if(performance.now()<until)setTimeout(sample,8);else resolve(max);
    }
    sample();
  }));
  await page.getByRole('button',{name:'Щит',exact:true}).click();
  await page.waitForFunction(()=>contactProbe.some(x=>x>.30&&x<.36));
  const studioPeak=await level;assert.ok(studioPeak>.003&&studioPeak<.93,'post-mixer shield peak '+studioPeak);
  assert.deepEqual(issues,[]);console.log({touch,first,block,rigs:10,studioPeak});
  await page.close();
  }
 }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);server.close();process.exitCode=1;});
