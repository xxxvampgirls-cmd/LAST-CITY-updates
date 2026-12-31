const sites=[
 {id:'central-allied',x:1242.389321881345,y:1757.610678118655,yaw:-Math.PI/4,pitch:8,zoom:.78},
 {id:'central-enemy',x:1757.610678118655,y:1242.389321881345,yaw:3*Math.PI/4,pitch:8,zoom:.78},
 {id:'west',x:396.44372901713496,y:834.432249502499,yaw:0,pitch:8,zoom:.78}
];
export async function capturePhoneWarm(page,dir,commit,capture,onFrame=()=>{}){
 const before=await page.evaluate(()=>{
  if(!inMatch||over||!alive(player)||!frameBenchReady())throw Error('actual match trace not ready');
  const s={time,freezeUntil,accumulator,player:{x:player.x,y:player.y,angle:player.angle},cam:{x:cam.x,y:cam.y},cameraFree,thirdYaw,thirdYawGoal,thirdPitch,thirdPose,cameraZoom,cameraGoal,third:modernRenderer.info().cameraMode===0};
  freezeUntil=Number.MAX_SAFE_INTEGER;accumulator=0;return s;
 });
 const frames=[];let sceneAnimations=null;
 try{
  sceneAnimations=await page.evaluate(()=>{
    const canvas=document.getElementById('artScene'),scenes=(BABYLON.Engine.Instances||BABYLON.EngineStore.Instances).flatMap(e=>e.scenes).filter(s=>!s.isDisposed&&s.activeCamera&&s.getEngine().getRenderingCanvas()===canvas);
    if(scenes.length!==1)throw Error('actual scene not unique');const s=scenes[0],prev=s.animationsEnabled;s.animationsEnabled=false;return prev;
  });
  const panel=page.locator('#classicFrameBench');await panel.locator('select').selectOption('60');
  await panel.locator('[data-framebench-start]').click();
  for(const site of sites)for(const third of [false,true]){
   const pose=await page.evaluate(({site,third})=>{
    if(!free(site.x,site.y,heroRadius(player)))throw Error('blocked checkpoint '+site.id);
    time=158;player.x=site.x;player.y=site.y;player.angle=site.yaw;rememberPose(player);cam.x=site.x;cam.y=site.y;rememberPose(cam);cameraFree=false;setThirdPerson(third);thirdYaw=thirdYawGoal=site.yaw;thirdPitch=site.pitch;thirdPose=null;cameraZoom=cameraGoal=site.zoom;
    return {x:player.x,y:player.y,third,time,frame:modernRenderer.info().renderedFrames};
   },{site,third});
   await page.waitForFunction(({third,frame})=>modernRenderer.info().cameraMode===(third?0:1)&&modernRenderer.info().renderedFrames>=frame+3&&modernRenderer.info().dayNight?.phase==='day',{third,frame:pose.frame},{timeout:90000});
   const f=await capture(page,dir,site.id+'-'+(third?'third':'overhead'),{scenario:'CONTROLLED_NATIVE_PHYSICAL_OWNER_TEST',site:site.id,...pose},commit);
   frames.push(f);await onFrame(frames.slice(),await page.evaluate(()=>pacingProbe.report()));
  }
  const trace=await page.evaluate(()=>pacingProbe.report());
  return {frames,trace,warm:await page.evaluate(()=>modernRenderer.info().observedPhoneLiveWarmup??null)};
 }finally{
  await page.evaluate(({s,animation})=>{
   const canvas=document.getElementById('artScene'),scenes=(BABYLON.Engine.Instances||BABYLON.EngineStore.Instances).flatMap(e=>e.scenes).filter(s=>!s.isDisposed&&s.activeCamera&&s.getEngine().getRenderingCanvas()===canvas);
   if(scenes.length===1&&typeof animation==='boolean')scenes[0].animationsEnabled=animation;
   time=s.time;Object.assign(player,s.player);rememberPose(player);Object.assign(cam,s.cam);rememberPose(cam);setThirdPerson(s.third);cameraFree=s.cameraFree;thirdYaw=s.thirdYaw;thirdYawGoal=s.thirdYawGoal;thirdPitch=s.thirdPitch;thirdPose=s.thirdPose;cameraZoom=s.cameraZoom;cameraGoal=s.cameraGoal;freezeUntil=s.freezeUntil;accumulator=s.accumulator;
  },{s:before,animation:sceneAnimations});
 }
}
