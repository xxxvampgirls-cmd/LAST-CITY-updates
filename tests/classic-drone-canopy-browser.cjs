const {chromium}=require('playwright-core'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'../arena'),vendor=process.env.CLASSIC_VENDOR,shots=process.env.CLASSIC_DRONE_SCREENSHOTS;
const dev=process.env.DEV_CAMERA==='1',baseline=process.env.FOCUS_OFF==='1';
if(shots)fs.mkdirSync(shots,{recursive:true});
const mime={'.html':'text/html;charset=utf-8','.mjs':'text/javascript','.js':'text/javascript','.css':'text/css','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml'};
const server=http.createServer((req,res)=>{
 const p=new URL(req.url,'http://localhost').pathname, f=path.resolve(root,'.'+(p==='/'?'/index.html':p));
 if(!f.startsWith(root+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile()){res.writeHead(404).end();return}
 res.setHeader('content-type',mime[path.extname(f)]||'application/octet-stream');fs.createReadStream(f).pipe(res);
});
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const b=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--no-sandbox','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
 try{
  const p=await b.newPage({viewport:{width:844,height:390},isMobile:true,hasTouch:true,reducedMotion:'reduce'}),issues=[];
  p.on('pageerror',e=>issues.push(e.message));
  if(vendor)await p.route('https://cdn.jsdelivr.net/**',r=>{
   const f=path.join(vendor,new URL(r.request().url()).pathname.split('/').pop());
   return fs.existsSync(f)?r.fulfill({path:f,contentType:'text/javascript'}):r.continue();
  });
  await p.addInitScript(()=>localStorage.setItem('last-city-profile-v03',JSON.stringify({map:0,menuDance:false})));
  await p.goto('http://127.0.0.1:'+server.address().port+'/?gpu=0&quality=low'+(baseline?'&droneReadability=off':''),{waitUntil:'domcontentloaded'});
  await p.locator('#skipIntro').tap({timeout:1500}).catch(()=>{});
  await p.locator('#lobby [data-action="play"]').tap();
  await p.waitForFunction(()=>!assetLoading&&active3D&&modernRenderer?.info().customHeroAssets===10,null,{timeout:120000,polling:350}).catch(async e=>{console.error(await p.evaluate(()=>[assetLoading,babylonFailed,$('assetStep')?.textContent]));throw e});
  for(const owner of [1,0]){
   const out=await p.evaluate(async owner=>{
    const {livingCampEntrance}=await import('/classic-living-camps.mjs?v=reactor1-quarry1');
    const z=camps.find(z=>z.species==='hunterdrone'&&z.owner===owner);
    if(!z)throw Error('expected stock Hunter Drone camp');
    devBots=true;devMotionSpeed=0;guide=null;partyFoxOn=false;
    const h=z.home||z,t=livingCampEntrance(modernWorld,z);
    const from=nearestFree({x:h.x+Math.cos(t)*169,y:h.y+Math.sin(t)*169},heroRadius(player)),
          goal=nearestFree({x:h.x+Math.cos(t)*88,y:h.y+Math.sin(t)*88},heroRadius(player));
    player.x=from.x;player.y=from.y;const walk=findRoute(player,goal);
    for(const node of walk)for(let i=0;i<64&&D(player,node)>2;i++)move(player,node,10);
    returnCamera();cameraZoom=cameraGoal=.78;cam.x=player.x;cam.y=player.y;orbit=yaw=homeYaw;
    window.targetDrone=z;
    return {owner,game:D(player,z),goal:D(player,goal),drone:modernRenderer.monsterInfo(z),route:walk.length};
   },owner);
   await p.waitForTimeout(850);
   if(dev)await p.evaluate(()=>{
    const z=targetDrone;reviveJungle(z);inspectCreatureCamera(z,'close');yaw=orbit;tilt=tiltGoal;cameraZoom=cameraGoal=.78;cam.x=z.x;cam.y=z.y;
   });
   const steps=!dev&&owner===1?[Math.PI/3]:[0];
   for(const offset of steps){
    if(!dev)await p.evaluate(delta=>{orbit=yaw=homeYaw+delta},offset);
    await p.waitForTimeout(430);
    const im=await p.evaluate(owner=>{
    const s=BABYLON.EngineStore.Instances.flatMap(e=>e.scenes).find(s=>s.getTransformNodeByName('classic-hunterdrone-'+owner));
    const r=s?.getTransformNodeByName('classic-hunterdrone-'+owner),B=BABYLON;
    if(!r||!r.isEnabled())throw Error('native scene missing');
    const camera=s.activeCamera,v=camera.viewport.toGlobal(s.getEngine().getRenderWidth(),s.getEngine().getRenderHeight());
    const q=B.Vector3.Project(r.getAbsolutePosition(),B.Matrix.Identity(),s.getTransformMatrix(),v);
    return {point:[Math.round(q.x*innerWidth/v.width),Math.round(q.y*innerHeight/v.height)],maples:s.getMeshByName('classic / maple')?.thinInstanceCount??0,ghost:s.getMeshByName('canopy fade maple')?.thinInstanceCount??0,skeleton:r.getChildMeshes().some(m=>m.skeleton?.bones.length>20),focus:modernRenderer.info().droneCanopyFocus??null,faded:modernRenderer.info().droneCanopyFaded??0};
   },owner);
   console.log('approach',JSON.stringify({out,im}));
   assert.ok(out.route&&out.goal<3&&out.game<145&&im.skeleton);
   assert.match(out.drone.model,/оригинальная GLB/);
   if(shots)await p.screenshot({path:path.join(shots,`${baseline?'before':'after'}-${dev?'dev':'match'}-${owner}.png`)});
   }
   if(!baseline){
    const state=await p.evaluate(()=>({faded:modernRenderer.info().droneCanopyFaded,owner:targetDrone.owner}));
    assert.ok(state.faded>=0&&state.faded<=1,'exactly one allowed target-specific canopy');
    assert.equal(state.faded,owner===1?1:0,'red repro cleared, blue control stays unchanged');
    if(owner===1&&!dev){
     await p.evaluate(()=>{orbit=yaw=homeYaw;});
     await p.waitForFunction(()=>modernRenderer.info().droneCanopyFaded===0);
     if(shots)await p.screenshot({path:path.join(shots,'after-match-red-default.png')});
     await p.evaluate(()=>{orbit=yaw=homeYaw+Math.PI/3;});
     await p.waitForFunction(()=>modernRenderer.info().droneCanopyFaded===1);

     await p.evaluate(()=>{window.savedDroneApproach={x:player.x,y:player.y};player.x=350;player.y=2400;returnCamera();});
     await p.waitForFunction(()=>modernRenderer.info().droneCanopyFaded===0);
     await p.evaluate(()=>{Object.assign(player,savedDroneApproach);returnCamera();});
     await p.waitForFunction(()=>modernRenderer.info().droneCanopyFaded===1);
     const snapshot=await p.evaluate(()=>{
      const z=targetDrone;
      const cone=Array.from({length:16},(_,j)=>({x:z.x+52*Math.cos(j*Math.PI/8),y:z.y+52*Math.sin(j*Math.PI/8)}))
       .find(p=>free(p.x,p.y,heroRadius(player))&&droneApi.clear(z,p));
      if(!cone)throw Error('no legal attack line');
      player.x=cone.x;player.y=cone.y;player.spawnEnd=0;player.shield=0;
      const before=player.hp;ClassicHunterDrone.reset(z,time-.30);ClassicHunterDrone.step(z,time,.02,[player],droneApi);
      if(!z.attackTelegraph)throw Error('warning disappeared');
      window.droneQA={z,before,fire:z.attackTelegraph.fire};
      return [z.monsterAction,z.attackTelegraph.reach];
     });
     assert.equal(snapshot[0],'Warning');
     await p.waitForFunction(()=>modernRenderer.monsterInfo(targetDrone).clip==='Warning');
     const shot=await p.evaluate(()=>{
      const {z,before,fire}=droneQA;time=fire+.01;ClassicHunterDrone.step(z,time,.02,[player],droneApi);
      const beam=fx.some(f=>f.projectile&&f.col==='#65eafa');
      Object.assign(player,savedDroneApproach);returnCamera();
      return [before-player.hp,beam,z.attackTelegraph===null];
     });assert.deepEqual(shot,[14,true,true]);
     await p.waitForFunction(()=>modernRenderer.info().droneCanopyFaded===1);
     const death=await p.evaluate(()=>{
      const z=targetDrone,before=loot.length;hit(player,z,999);
      return [z.hp, Math.round(z.resp-time), loot.slice(before).reduce((sum,c)=>sum+c.value,0)];
     });
     await p.waitForFunction(()=>modernRenderer.info().droneCanopyFaded===0);
     console.log('restore and stock drone hit/death:',shot,death);
     assert.deepEqual(death,[0,24,40]);
    }
   }
  }
  assert.deepEqual(issues,[]);
 }finally{await b.close();server.close();}
})().catch(e=>{console.error(e);server.close();process.exitCode=1;});
