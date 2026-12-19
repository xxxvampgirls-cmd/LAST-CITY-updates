/* The real Ember Seal attack: off the crystal, fixed in world space, same hit tick. */
const assert=require('node:assert/strict'),http=require('node:http'),path=require('node:path'),fs=require('node:fs');
const {chromium}=require('playwright-core');
const root=process.env.CLASSIC_ARENA||path.resolve(__dirname,'../arena'),vendor=process.env.CLASSIC_VENDOR;
const mime={'.js':'text/javascript','.mjs':'text/javascript','.html':'text/html;charset=utf-8','.css':'text/css','.svg':'image/svg+xml','.webp':'image/webp','.png':'image/png','.glb':'model/gltf-binary'};
const server=http.createServer((req,res)=>{
 const name=new URL(req.url,'http://localhost').pathname;
 const p=path.resolve(root,'.'+(name==='/'?'/index.html':name));
 if(!p.startsWith(root+path.sep)||!fs.existsSync(p)||!fs.statSync(p).isFile()){res.writeHead(404).end();return;}
 res.setHeader('content-type',mime[path.extname(p)]||'application/octet-stream');
 const range=/^bytes=(\d+)-(\d+)$/.exec(req.headers.range||'');
 if(range&&p.endsWith('.zip')){
  const size=fs.statSync(p).size,start=+range[1],end=+range[2];
  if(end>=size||start>end){res.writeHead(416).end();return;}
  res.writeHead(206,{'Content-Range':'bytes '+start+'-'+end+'/'+size,'Content-Length':end-start+1});
  return fs.createReadStream(p,{start,end}).pipe(res);
 }
 fs.createReadStream(p).pipe(res);
});
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--no-sandbox','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
 const mobile=process.env.LAVA_TOUCH==='1',errors=[];
 try{
  const page=await browser.newPage({viewport:mobile?{width:844,height:390}:{width:1280,height:720},isMobile:mobile,hasTouch:mobile,reducedMotion:'reduce'});
  page.on('pageerror',e=>errors.push(e.message));
  if(vendor)await page.route('https://cdn.jsdelivr.net/**',r=>{
   const f=path.join(vendor,new URL(r.request().url()).pathname.split('/').pop());
   return fs.existsSync(f)?r.fulfill({path:f,contentType:'text/javascript'}):r.continue();
  });
  await page.addInitScript(()=>localStorage.setItem('last-city-profile-v03',JSON.stringify({hero:8,map:0,menuDance:false})));
  await page.goto('http://127.0.0.1:'+server.address().port+'/?gpu=0&quality=low',{waitUntil:'domcontentloaded'});
  const click=selector=>mobile?page.locator(selector).tap():page.locator(selector).click();
  await page.locator('#skipIntro').click({timeout:1200}).catch(()=>{});
  await click('.lc-roster-strip [data-hero="8"]');
  await page.waitForFunction(()=>document.querySelector('.model-ready canvas.lc-model[data-hero-id="8"]')&&lobbyViewer[0]?.scene.getMeshByName('classic-weapon-sindikat')?.isEnabled(),null,{timeout:45000});
  const probe=async lobby=>await page.evaluate(isLobby=>{
   const s=isLobby?lobbyViewer[0].scene:BABYLON.EngineStore.Instances.flatMap(e=>e.scenes).find(s=>s.getTransformNodeByName('custom-hero-8'));
   const prop=s.getMeshByName('classic-weapon-sindikat'),point=prop.getAbsolutePosition();
   const lava=s.materials.find(m=>m.emissiveTexture?.name==='Classic lava • hot fissures');
   return {verts:prop.getTotalVertices(),parent:prop.parent?.name,shown:prop.isEnabled(),finite:Number.isFinite(point.x+point.y+point.z),glow:lava?.emissiveTexture.isReady()};
  },lobby);
  const capture=async label=>{if(process.env.LAVA_FOCUS_SCREEN)await page.screenshot({path:process.env.LAVA_FOCUS_SCREEN+'-'+label+'.png'});};
  const lobby=await probe(true);await capture('lobby');console.log('Lava lobby:',lobby);
  assert.ok(lobby.verts>360&&lobby.verts<2200,'new magical artifact should be detailed and cheap');
  assert.deepEqual([lobby.parent,lobby.shown,lobby.finite,lobby.glow],['hand1',true,true,true]);
  await click('#lobby [data-action="play"]');
  await page.waitForFunction(()=>!assetLoading&&active3D&&time>.25&&modernRenderer?.info().customHeroAssets===10,null,{timeout:110000,polling:350});
  await page.evaluate(()=>{devBots=true;guide=null;partyFoxOn=false;const p=heroes[0];player.x=p.x+140;player.y=p.y;player.angle=Math.PI;orbit=yaw=Math.PI/2;minions.length=0;cameraZoom=cameraGoal=.78;cam.x=player.x;cam.y=player.y;});
  await page.waitForFunction(()=>{const f=document.getElementById('lcFace');return f?.currentSrc.includes('/hero-portraits/hero-8.webp')&&f.naturalWidth>0;});
  const result=await probe(false);
  assert.deepEqual(result,lobby,'lobby and battle must use the exact same attached geometry and preserved UV glow');
const state=await page.evaluate(()=>{
 clearAttack();lockedTarget=null;
 const t=heroes.find(h=>h.team!==side&&alive(h)); t.x=player.x-105;t.y=player.y;t.shield=0;player.cd=0;player.spawnEnd=0;
 const before=t.hp;pendingHits.length=0;fx.length=0;
 const originTime=time;lockAttack(t);act('hit');attackHeld=false;clearAttack();
 const shot=fx.find(f=>f.projectile),due=pendingHits.find(p=>p.a===player&&p.b===t);
 if(!shot||!due)throw Error('no real attack');
 window.lv={t,before,shot,due,originTime};
 devMotionSpeed=0;
 const orig=trace;window.traces=[];
 trace=(p,c,w)=>{if(c===shot.col&&w===2&&p.length===2)traces.push(p.map(o=>[o.x,o.y]));return orig(p,c,w);};
 window.sampleLava=()=>{
 const s=BABYLON.EngineStore.Instances.flatMap(e=>e.scenes).find(s=>s.getTransformNodeByName('custom-hero-8'));
 const prop=s.getMeshByName('classic-weapon-sindikat');
 const tip=BABYLON.Vector3.TransformCoordinates(new BABYLON.Vector3(36.5,0,0),prop.computeWorldMatrix(true));
 const p=project3(tip.x,tip.z,tip.y-modernRenderer.height(tip.x,tip.z));
 const root=project3(shot.a.x,shot.a.y,22);
 const actual=traces.at(-1)||null;const dest=project3(shot.b.x,shot.b.y,22);
 return {tip:[p.x,p.y],legacyRoot:[root.x,root.y],actual:actual?.[0]??null,head:actual?.[1]??null,dest:[dest.x,dest.y],miss:actual&&Math.hypot(actual[0][0]-p.x,actual[0][1]-p.y),damage:before-t.hp,due:due.at-originTime,t:time-originTime};
 };
 return {target:t.name,damage:due.amount,due:due.at-originTime, visualContact:player.visualContact};
});
await page.waitForTimeout(320);
const before=await page.evaluate(()=>sampleLava());await capture('launch');
await page.evaluate(()=>{time=lv.originTime+.06;lv.shot.life=lv.shot.max-.06;});
await page.waitForTimeout(250);
const release=await page.evaluate(()=>sampleLava());await capture('release');
await page.evaluate(()=>{time=lv.originTime+.14;lv.shot.life=lv.shot.max-.14;});await page.waitForTimeout(220);
const mid=await page.evaluate(()=>sampleLava());await capture('flight');
await page.evaluate(()=>{time=lv.due.at+.001;resolveHits();});await page.waitForTimeout(150);
const end=await page.evaluate(()=>sampleLava());
console.log(JSON.stringify({state,before,release,mid,end,errors}));
assert.equal(before.actual,null,'Ember Seal should not fire before the release pose');
assert.ok(release.actual&&release.miss<1,'real overlay starts at the crystal tip');
assert.deepEqual(mid.actual,release.actual,'travelling shot does not move back with the caster');
assert.deepEqual(end.head,end.dest,'the visual shot arrives on the original hit tick');
assert.ok(Math.abs(state.due-.20)<1e-6);
assert.equal(before.damage,0);assert.equal(mid.damage,0);assert.equal(end.damage,state.damage);assert.deepEqual(errors,[]);
}finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);server.close();process.exitCode=1;});
