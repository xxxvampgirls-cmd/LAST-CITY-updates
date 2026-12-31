// Reuses Codex PR225 captureClassic. Controlled fixture of real game camera;
// no game simulation, no asset mutation, not a natural match or art verdict.
export const WEST_SITES=Object.freeze([
 {id:'west-site0',x:396.44372901713496,y:834.432249502499},
 {id:'west-site1',x:519.1768708114333,y:838.730995071065},
]);
export async function captureWestCheckpoints(page,dir,commit,capture,{sites=WEST_SITES,lanes=[{id:"default",apply:async()=>{}}],phases=[["day",150],["night",390]],modes=[false,true]}={}){
 const before=await page.evaluate(()=>{
  if(!inMatch||over||!alive(player))throw Error('checkpoint requires live match');
  const saved={time,paused,freezeUntil,accumulator,player:{x:player.x,y:player.y,angle:player.angle},cam:{x:cam.x,y:cam.y},cameraFree,thirdYaw,thirdYawGoal,thirdPitch,thirdPose,cameraZoom,cameraGoal,third:modernRenderer.info().cameraMode===0};
  paused=true; freezeUntil=Number.MAX_SAFE_INTEGER; accumulator=0;
  return saved;
 });
 const frames=[];
 try{
  for(const site of sites)for(const [phase,clock] of phases)for(const third of modes){
   const pose=await page.evaluate(({site,clock,third})=>{
    if(!free(site.x,site.y,heroRadius(player)))throw Error('checkpoint blocked: '+site.id);
    time=clock;player.x=site.x;player.y=site.y;player.angle=site.yaw??0;rememberPose(player);cam.x=site.x;cam.y=site.y;rememberPose(cam);
    cameraFree=false;setThirdPerson(third);thirdYaw=thirdYawGoal=site.yaw??0;thirdPitch=site.pitch??8;thirdPose=null;cameraZoom=cameraGoal=site.zoom??.78;
    return {x:player.x,y:player.y,time,third};
   },{site,clock,third});
   await page.waitForFunction(({phase,third})=>modernRenderer.info().dayNight?.phase===phase&&modernRenderer.info().cameraMode===(third?0:1),{phase,third},{timeout:90000});
   for(const lane of lanes){
   await lane.apply(page);
   const row=await capture(page,dir,site.id+'-'+phase+'-'+(third?'third':'overhead')+'-'+lane.id,{scenario:'CONTROLLED_NATIVE_POSE',site:site.id,lane:lane.id,...pose},commit);
   if(Math.hypot(row.actor.x-site.x,row.actor.y-site.y)>.01||row.time!==clock||row.phase!==phase||row.camera.mode!==(third?0:1))throw Error('native checkpoint drift '+site.id);
   row.site=site.id;frames.push(row);
   }
  }
  return frames;
 }finally{
  await page.evaluate(s=>{
   time=s.time;Object.assign(player,s.player);rememberPose(player);Object.assign(cam,s.cam);rememberPose(cam);
   setThirdPerson(s.third);cameraFree=s.cameraFree;thirdYaw=s.thirdYaw;thirdYawGoal=s.thirdYawGoal;thirdPitch=s.thirdPitch;thirdPose=s.thirdPose;cameraZoom=s.cameraZoom;cameraGoal=s.cameraGoal;
   freezeUntil=s.freezeUntil;accumulator=s.accumulator;paused=s.paused;
  },before);
 }
}
