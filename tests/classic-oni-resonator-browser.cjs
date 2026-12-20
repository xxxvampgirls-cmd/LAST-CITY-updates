/* Real WebGL match: Oni resonator, do not change combat timing. */
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),{chromium}=require('playwright-core');
const root=path.resolve(__dirname,'../arena'),vendor=process.env.CLASSIC_VENDOR;
const config=process.argv.includes('--touch');
const mime={'.html':'text/html;charset=utf-8','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.glb':'model/gltf-binary','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml'};
const server=http.createServer((req,res)=>{
 const u=new URL(req.url,'http://127.0.0.1');
 const f=path.resolve(root,'.'+u.pathname.replace(/^\/$/,'/index.html'));
 if(!f.startsWith(root+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile()){res.writeHead(404).end();return;}
 res.setHeader('content-type',mime[path.extname(f)]||'application/octet-stream');
 fs.createReadStream(f).pipe(res);
});
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--no-sandbox','--enable-unsafe-swiftshader']});
 try{
  const page=await browser.newPage({viewport:config?{width:390,height:844}:{width:1280,height:720},hasTouch:config,isMobile:config});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('crash',()=>console.error('Classic Chromium page crashed'));
  if(vendor)await page.route('https://**/*',r=>{
   const f=path.join(vendor,new URL(r.request().url()).pathname.split('/').pop());
   return fs.existsSync(f)?r.fulfill({path:f,contentType:'text/javascript'}):r.abort();
  });
  const click=el=>config?el.tap():el.click();
  await page.goto('http://127.0.0.1:'+server.address().port+'/?quality=low&gpu=0',{waitUntil:'domcontentloaded'});
  await click(page.locator('.lc-roster-strip [data-hero="3"]'));
  if(config)await page.setViewportSize({width:844,height:390});
  await click(page.locator('#lobby [data-action="play"]'));
  await page.waitForFunction(()=>time>2&&modernRenderer?.info().riggedHeroes===10&&!$('artScene').hidden,null,{timeout:120000});
  await page.evaluate(()=>devInspectView('front'));
  const inspect=()=>page.evaluate(()=>{
   const scene=BABYLON.EngineStore.Instances.flatMap(x=>x.scenes).find(s=>s.getTransformNodeByName('custom-hero-3'));
   const root=scene.getTransformNodeByName('custom-hero-3');
   const ob=root.getChildMeshes().find(m=>m.skeleton&&m.getTotalVertices());
   if(!ob)throw Error('Oni GLB not active');
   const sk=ob.skeleton;sk.computeAbsoluteMatrices(true);ob.computeWorldMatrix(true);
   const B=BABYLON, find=n=>sk.bones.find(b=>b.name===n), at=n=>find(n).getAbsolutePosition(ob);
   const arms=[-1,1].map(sign=>{
    const S=at('shoulder'+sign), E=at('elbow'+sign), H=at('hand'+sign);
    const arm=E.subtract(S), fore=H.subtract(E), total=arm.length()+fore.length(), reach=H.subtract(S);
    return {elevation:reach.y/total,extension:reach.length()/total,lateral:Math.hypot(reach.x,reach.z)/total,
      bend:B.Vector3.Dot(arm.normalize(),fore.normalize())};
   });
   const clips=scene.animationGroups.filter(g=>g.isStarted&&g.targetedAnimations.some(t=>sk.bones.includes(t.target))).map(g=>[g.name,g.animatables[0]?.masterFrame,g.animatables[0]?.weight]);
   return {t:time,arms,clips,strike:player.strikeEnd-time,cast:player.castUntil-time,motion:player.motion,hit:player.recoilUntil-time,spawn:player.spawnEnd-time,enabled:ob.isEnabled()};
  });
  const baseline=process.env.ONI_BASELINE==='1';
  const base=await inspect();
  assert.ok(base.enabled&&base.clips.length,JSON.stringify(base));
  await page.evaluate(()=>{
   const scene=BABYLON.EngineStore.Instances.flatMap(x=>x.scenes).find(s=>s.getTransformNodeByName('custom-hero-3'));
   const root=scene.getTransformNodeByName('custom-hero-3');
   const mesh=root.getChildMeshes().find(m=>m.skeleton&&m.getTotalVertices()),sk=mesh.skeleton;
   window.silverFrames=[];
   scene.onAfterRenderObservable.add(()=>{
    const gs=scene.animationGroups.filter(g=>g.isStarted&&g.targetedAnimations.some(t=>sk.bones.includes(t.target)));
    const g=gs.sort((a,b)=>(b.animatables[0]?.weight||0)-(a.animatables[0]?.weight||0))[0];
    if(!g||!player||!root.isEnabled())return;
    const B=BABYLON;
    sk.computeAbsoluteMatrices(true);
    const at=n=>sk.bones.find(b=>b.name===n).getAbsolutePosition();
    const H=at('hand1'),S=at('shoulder1'),F=at('hand-1'),L=at('shoulder-1');
    const rel=H.subtract(S),off=F.subtract(L);
    window.silverFrames.push({time,seq:player.sequence,clip:g.name,frame:g.animatables[0]?.masterFrame,arm:[rel.x,rel.y,rel.z,off.x,off.y,off.z]});
   });
  });
  const fixture=await page.evaluate(()=>{
   clearAttack();pendingHits=[];
   const z=camps.find(x=>alive(x)&&!x.species); if(!z)throw Error('no real camp');
   let p;
   for(let i=0;i<32;i++){
    const t=i*Math.PI/16, q={x:player.x+50*Math.cos(t),y:player.y+50*Math.sin(t)};
    if(free(q.x,q.y,24)&&direct(player,q,6)){p=q;break}
   }
   if(!p)throw Error('no safe target position');
   for(const other of heroes)if(other!==player){other.hp=0;other.resp=time+40}
   Object.assign(z,{...p,hp:700,max:700,home:{...p},homeX:p.x,homeY:p.y,tx:p.x,ty:p.y,cd:time+10});
   player.sequence=2;player.cd=time;player.strikeEnd=0;player.combo=0;player.comboAt=-99;player.comboTarget=null;
   lockAttack(z);window.testSilverEnemy=z;window.silverPlayerDamage=[];
   const gameHit=hit;
   hit=function(a,b,...rest){
    const hp=b.hp;const answer=gameHit(a,b,...rest);
    if(a===player&&b===z)window.silverPlayerDamage.push({time,amount:hp-b.hp});
    return answer;
   };
   // Invoke the same handler as the already exercised touch button, then
   // clear auto-chase synchronously so one test input schedules exactly one hit.
   act('hit');clearAttack();
   const queued=pendingHits.filter(x=>x.a===player&&x.b===z);
   return {start:time,hp:z.hp,amount:queued[0]?.amount,delay:queued[0]?.at-time,count:queued.length,period:player.period};
  });
  assert.equal(fixture.count,1,JSON.stringify(fixture));
  assert.equal(fixture.amount,40);
  assert.equal(fixture.period,.68);
  assert.ok(Math.abs(fixture.delay-.200)<1e-6,JSON.stringify(fixture));
  await page.waitForFunction(()=>player.sequence===3&&silverPlayerDamage.length>0,null,{timeout:16000});
  await page.waitForFunction(t=>time>t+.70,fixture.start,{timeout:16000});
  if(process.env.ONI_QA)await page.screenshot({path:process.env.ONI_QA+'/oni-shot.jpg',quality:93});
  const actual=await page.evaluate(x=>({damage:silverPlayerDamage,period:player.period,
   frames:silverFrames.filter(f=>f.seq===3&&f.time>=x)}),fixture.start);
  assert.equal(actual.damage.length,1,JSON.stringify(actual.damage));
  assert.equal(actual.damage[0].amount,fixture.amount);
  assert.ok(Math.abs(actual.damage[0].time-fixture.start-fixture.delay)<.04,JSON.stringify(actual.damage));
  const used=baseline?'Bow_Shoot':'Oni_Resonator_Shot',rows=actual.frames.filter(f=>f.clip===used);
  assert.ok(rows.length>1,JSON.stringify(actual));
  const excursion=Math.max(...rows.map(row=>Math.hypot(...row.arm.map((x,j)=>x-rows[0].arm[j]))));
  // The personality layer still moves the frozen fallback slightly; actual
  // authored sweep must travel appreciably beyond that small additive layer.
  assert.ok(baseline?excursion<.095:excursion>.095,JSON.stringify({used,excursion,rows}));
  await page.evaluate(()=>{player.ult=time;act('ult');});
  const ultimate=baseline?'OverhandThrow':'Oni_Resonator_Burst';
  await page.waitForFunction(k=>silverFrames.filter(x=>x.clip===k).length>=3,ultimate,{timeout:12000});
  const burst=await page.evaluate(k=>silverFrames.filter(x=>x.clip===k),ultimate);
  const burstTravel=Math.max(...burst.map(row=>Math.hypot(...row.arm.map((x,j)=>x-burst[0].arm[j]))));
  assert.ok(baseline?burstTravel<.06:burstTravel>.06,JSON.stringify({ultimate,burstTravel}));
  if(process.env.ONI_QA){
   // Same real rig and lighting, with a clear screen to review the prop and
   // forearm at the shot contact rather than at an arbitrary rendered frame.
   await page.evaluate(()=>{
    for(const z of heroes)if(z!==player){z.fallEnd=-100;z.hp=0;z.resp=time+100;}
    for(const z of camps)if(z===testSilverEnemy){z.hp=0;z.fallen=-100;z.resp=time+100;}
    devInspectView('side');setCameraGoal(1.32);
   });
   for(const f of [.10,.39,.65]){
    await page.evaluate(({n,f})=>{player.devClip=n;player.devClipPhase=f;player.devClipSerial=(player.devClipSerial||0)+1;},{n:used,f});
    await page.waitForTimeout(180);
    await page.screenshot({path:process.env.ONI_QA+'/oni-pose-'+f+'.jpg',quality:93});
   }
  }
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify({baseline,used,excursion,damage:actual.damage[0].amount,delay:fixture.delay,period:actual.period,ultimate,burstTravel}));
 }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);server.close();process.exitCode=1});
