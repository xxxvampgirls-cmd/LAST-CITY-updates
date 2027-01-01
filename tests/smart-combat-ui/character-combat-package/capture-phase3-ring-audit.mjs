// Actual stock Oni cast. Fixture positions a player beside a real neutral target;
// no gameplay/asset source override. Matrix probe only, never published.
import {writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
export async function captureRingAudit(p,output,head){
 const r={scope:'Actual Oni ability through stock act(), fixed simulation ticks, native stock warning vs isolated post-impact matrix diagnostic; no physical FPS or final art claim',head,frames:[],errors:[],gates:{}};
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
    frame('oni-idle',{},draw);
    hit=function(a,b,...args){const hp=b.hp,res=old.hit(a,b,...args);if(a===player&&b===target&&b.hp<hp)hits.push({time,before:hp,after:b.hp});return res};
    const prior=new Set(fx);act('ult',station.yaw);
    const cast=fx.find(f=>!prior.has(f)&&f.mode==='ultimate'&&f.style===3&&f.cone===true);
    if(!cast||cast.reach!==290||cast.windup!==.18||cast.max!==.75)throw Error('unexpected actual ultimate');
    const start=snapshot();for(let i=0;i<5;i++)step();frame('oni-windup',{authority:snapshot()},draw);
    for(let i=0;i<15;i++)step();draw();
    const impact=snapshot(),k=(cast.max-cast.life-cast.windup)/.57,R=cast.reach*(1+.04*k),width=2*Math.acos(.2);
    if(!(k>0&&k<1))throw Error('stock cast not in impact phase');
    const mesh=scene.meshes.find(m=>m.name==='shard'&&m.material?.name==='fx 3'&&m.thinInstanceCount>0);
    if(!mesh)throw Error('actual stock Oni shard batch absent');
    const matrices=mesh._thinInstanceDataStorage.matrixData,backup=new Float32Array(matrices),count=mesh.thinInstanceCount;
    const selection=[];
    for(let i=0;i<count;i++){
     const off=16*i,q=backup.subarray(off,off+16),sx=Math.hypot(q[0],q[1],q[2]),sy=Math.hypot(q[4],q[5],q[6]),sz=Math.hypot(q[8],q[9],q[10]),d=Math.hypot(q[12]-cast.a.x,q[14]-cast.a.y),t=Math.atan2(q[14]-cast.a.y,q[12]-cast.a.x),angle=Math.atan2(Math.sin(t-cast.angle),Math.cos(t-cast.angle));
     if(Math.abs(sx-1.1)<.001&&Math.abs(sy-3.5*(1-k))<.005&&Math.abs(d-R)<.01&&Math.abs(angle)<=width/2+.001)selection.push({i,sx,sy,sz,d,angle,at:[q[12],q[13],q[14]]});
    }
    if(selection.length<20)throw Error('could not identify actual perimeter instances: '+selection.length);
    // Do not touch authoritative warnings, damage, timings, materials or any
    // other matrix. Compare a narrower and lower post-impact visual rim only.
    paused=true;scene.animationsEnabled=false;
    frame('oni-impact-A',{authority:impact},render);
    let changed=false;
    try{
     for(const {i} of selection){const o=i*16;for(let j=4;j<7;j++)matrices[o+j]=backup[o+j]*.50;for(let j=8;j<11;j++)matrices[o+j]=backup[o+j]*.60;}
     mesh.thinInstanceBufferUpdated('matrix');changed=true;frame('oni-impact-B',{authority:snapshot()},render);
    }finally{matrices.set(backup);mesh.thinInstanceBufferUpdated('matrix');frame('oni-impact-A2',{authority:snapshot()},render);}
    const same=matrices.every((x,i)=>x===backup[i]);
    return {station:{...station,target:target.name,initialHP},start,impact,final:snapshot(),hits,selection,comparison:{k,radius:R,width,mesh:mesh.name,material:mesh.material.name,color:mesh.material.emissiveColor.asArray(),alpha:mesh.material.alpha,count,changed,same,thinCount:mesh.thinInstanceCount},frames};
   }finally{hit=old.hit;paused=old.paused;freezeUntil=old.freezeUntil;accumulator=old.accumulator;scene.animationsEnabled=old.animations}
  });
  const {frames,...rest}=data;Object.assign(r,rest);
  for(const f of frames){const {image,...meta}=f,b=Buffer.from(image,'base64'),name=f.name+'.png';writeFileSync(join(output,name),b,{flag:'wx'});r.frames.push({...meta,name,native:true,backend:'WebGL',sha256:createHash('sha256').update(b).digest('hex')})}
  const A=r.frames[2],B=r.frames[3],A2=r.frames[4],eq=(x,y)=>JSON.stringify(x)===JSON.stringify(y);
  r.gates={stockCast:r.start?.ult>r.start?.time&&r.start?.warning?.length===1&&r.start.warning[0].reach===290,stockHit:r.hits.some(h=>h.before>h.after),actualPerimeter:r.selection.length>=20&&r.comparison.changed&&r.comparison.same&&r.comparison.thinCount===r.comparison.count,authorityUnchanged:eq(A.extra.authority,B.extra.authority)&&eq(B.extra.authority,A2.extra.authority),cameraAndExposure:eq(A.view,B.view)&&eq(A2.view,A.view)&&eq(A.projection,B.projection)&&eq(A.projection,A2.projection)&&A.exposure===B.exposure&&B.exposure===A2.exposure,resourceBudget:eq(A.resources,B.resources)&&eq(A.resources,A2.resources)&&A.indices===B.indices&&A.indices===A2.indices&&A.draws===B.draws&&A.draws===A2.draws,visualChanged:A.sha256!==B.sha256,exactPixelRestore:A.sha256===A2.sha256};
 }catch(e){r.errors.push(String(e.stack||e))}
 return r;
}
