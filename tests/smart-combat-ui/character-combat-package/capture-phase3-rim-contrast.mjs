// Actual stock Oni cast. Fixture positions a player beside a real neutral target;
// no gameplay/asset source override. Source opt-in only; no test-side edits to matrices.
import {writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
export async function captureRimContrast(p,output,head){
 const r={scope:'Actual integrated opt-in Oni perimeter recipe: stock act, actual warning and hit, unmodified native buffers; no controlled pixel A/B or art acceptance',head,frames:[],errors:[],gates:{}};
 try{
  const data=await p.evaluate(()=>{
   const canvas=$('artScene'),scene=BABYLON.Engine.Instances.flatMap(e=>e.scenes).find(s=>!s.isDisposed&&s.getEngine().getRenderingCanvas()===canvas);
   if(!scene||!active3D||player.i!==3||player.team!==0||kickoffActive()||paused||player.ult>time)throw Error('actual native Oni not available');
   let station=null,target=null;
   for(const z of camps.filter(z=>alive(z)&&!z.returning).sort((a,b)=>D(player,a)-D(player,b))){
    for(const d of [105,130,155,180]){
     for(let i=0;i<16;i++){
      const angle=i*Math.PI/8,x=z.x+Math.cos(angle)*d,y=z.y+Math.sin(angle)*d;
      if(free(x,y,heroRadius(player))&&!inCover({x,y})&&lineClear({x,y},z)&&heroes.every(h=>h===player||!alive(h)||D(h,z)>320)){station={x,y,yaw:Math.atan2(z.y-y,z.x-x)};target=z;break}
     }if(station)break;
    }if(station)break;
   }
   if(!station)throw Error('no legal isolated neutral target');
   const old={paused,freezeUntil,accumulator,animations:scene.animationsEnabled,hit};
   const hits=[],frames=[];
   const capture=(name,extra={})=>({name,extra,image:canvas.toDataURL('image/png').split(',')[1],time,resources:[scene.meshes.length,scene.materials.length,scene.textures.length,scene.lights.length],indices:scene.getActiveIndices(),draws:scene.getEngine()._drawCalls?.current??null,view:Array.from(scene.activeCamera.getViewMatrix().m),projection:Array.from(scene.activeCamera.getProjectionMatrix().m),exposure:scene.imageProcessingConfiguration.exposure,resolution:[canvas.width,canvas.height]});
   const step=()=>{for(const h of heroes)rememberPose(h);for(const m of minions)rememberPose(m);for(const b of camps.concat(bosses))if(b.species){rememberPose(b);b.lastTravel=b.travel;}rememberPose(cam);if(pet.summoned)rememberPose(pet);update(tickDuration)};
   const snapshot=()=>({time,ult:player.ult,hit:target.hp,hero:player.i,x:player.x,y:player.y,warning:fx.filter(f=>f.readability?.casterId===3).map(f=>({...f.readability})),pending:pendingHits.filter(f=>f.a===player).map(f=>[f.at,f.amount,f.range]),nav:free(player.x,player.y,heroRadius(player))});
   const renderer=scene.getEngine(),render=()=>{renderer.beginFrame();try{scene.render(false,true)}finally{renderer.endFrame()}};
   // Read within actual native onAfterRender; preserveDrawingBuffer is false.
   const frame=(name,extra,run)=>{let got;const observer=scene.onAfterRenderObservable.addOnce(()=>{got=capture(name,extra)});try{run()}finally{scene.onAfterRenderObservable.remove(observer)}if(!got)throw Error('native frame absent '+name);frames.push(got)};
   try{
    clearAttack();route=[];Object.assign(player,{x:station.x,y:station.y,angle:station.yaw});rememberPose(player);Object.assign(cam,{x:station.x,y:station.y});rememberPose(cam);cameraFree=false;setThirdPerson(false);cameraZoom=cameraGoal=.78;thirdPose=null;freezeUntil=Number.MAX_SAFE_INTEGER;accumulator=0;
    const initialHP=target.hp;
    // The same act entry point used by the already verified gesture.
    frame('oni-contrast-idle',{},draw);
    hit=function(a,b,...args){const hp=b.hp,res=old.hit(a,b,...args);if(a===player&&b===target&&b.hp<hp)hits.push({time,before:hp,after:b.hp});return res};
    const prior=new Set(fx);act('ult',station.yaw);
    const cast=fx.find(f=>!prior.has(f)&&f.mode==='ultimate'&&f.style===3&&f.cone===true);
    if(!cast||cast.reach!==290||cast.windup!==.18||cast.max!==.75)throw Error('unexpected actual ultimate');
    const start=snapshot();
    const measure=charging=>{
     const k=charging?(cast.max-cast.life)/cast.windup:(cast.max-cast.life-cast.windup)/.57,R=charging?cast.reach:cast.reach*(1+.04*k),width=2*Math.acos(.2);
     const mesh=scene.meshes.find(m=>m.name==='shard'&&m.material?.name==='fx 3'&&m.thinInstanceCount>0);
     if(!mesh)throw Error('actual stock Oni shard batch absent');
     const matrices=mesh._thinInstanceDataStorage.matrixData,count=mesh.thinInstanceCount,selection=[];
     const expectedY=charging?1+k:3.5*(1-k)*.5;
     for(let i=0;i<count;i++){
      const off=16*i,q=matrices.subarray(off,off+16),sx=Math.hypot(q[0],q[1],q[2]),sy=Math.hypot(q[4],q[5],q[6]),sz=Math.hypot(q[8],q[9],q[10]),d=Math.hypot(q[12]-cast.a.x,q[14]-cast.a.y),t=Math.atan2(q[14]-cast.a.y,q[12]-cast.a.x),angle=Math.atan2(Math.sin(t-cast.angle),Math.cos(t-cast.angle));
      if(Math.abs(sx-1.1)<.001&&Math.abs(d-R)<.01&&Math.abs(angle)<=width/2+.001)selection.push({i,sx,sy,sz,d,angle,at:[q[12],q[13],q[14]]});
     }
     const expectedZ=R*width/(selection.length-1)*.34*(charging?1:.6);
     return {charging,k,R,width,expectedY,expectedZ,selection,count,correct:selection.length>=20&&selection.every(q=>Math.abs(q.sy-expectedY)<.005&&Math.abs(q.sz-expectedZ)<.005),mesh:mesh.name,material:mesh.material.name,alpha:mesh.material.alpha,color:mesh.material.emissiveColor.asArray()};
    };
    for(let i=0;i<5;i++)step();frame('oni-contrast-windup',{authority:snapshot()},draw);const windup=measure(true);
    for(let i=0;i<15;i++)step();frame('oni-contrast-impact',{authority:snapshot()},draw);const impact=measure(false);
    return {station:{...station,target:target.name,initialHP},start,final:snapshot(),hits,windup,impact,frames};
   }finally{hit=old.hit;paused=old.paused;freezeUntil=old.freezeUntil;accumulator=old.accumulator;scene.animationsEnabled=old.animations}
  });
  const {frames,...rest}=data;Object.assign(r,rest);
  for(const f of frames){const {image,...meta}=f,b=Buffer.from(image,'base64'),name=f.name+'.png';writeFileSync(join(output,name),b,{flag:'wx'});r.frames.push({...meta,name,native:true,backend:'WebGL',sha256:createHash('sha256').update(b).digest('hex')})}
  r.gates={stockCast:r.start?.ult>r.start?.time&&r.start?.warning?.length===1&&r.start.warning[0].reach===290,stockHit:r.hits.some(h=>h.before>h.after),actualStockWindup:r.windup.correct&&r.windup.charging&&r.windup.R===290,actualRuntimeRim:r.impact.correct&&!r.impact.charging&&r.impact.selection.length>=20&&r.impact.R>290,sameOriginalMaterial:r.windup.mesh===r.impact.mesh&&r.windup.material===r.impact.material&&r.windup.alpha===r.impact.alpha&&JSON.stringify(r.windup.color)===JSON.stringify(r.impact.color),actualNativeChanges:r.frames.length===3&&new Set(r.frames.map(f=>f.sha256)).size===3};
 }catch(e){r.errors.push(String(e.stack||e))}
 return r;
}
