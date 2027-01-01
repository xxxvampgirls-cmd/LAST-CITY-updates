// Actual game water geometry and fish instances, same native mesh and FX atlas.
// The fixture controls camera and time only to select reproducible day/night views.
import {writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
export async function captureNext5ShoalMotion(p,output,head){
 const r={scope:'Actual NEXT5 matched daytime shoal motion sequence in both ordinary camera modes using existing batch; no FX overrides or device FPS claim',head,frames:[],gates:{},errors:[]};
 try{
  const result=await p.evaluate(()=>{
   const B=BABYLON,canvas=$('artScene'),scene=B.Engine.Instances.flatMap(e=>e.scenes).find(s=>!s.isDisposed&&s.getEngine().getRenderingCanvas()===canvas),engine=scene?.getEngine(),river=modernWorld?.river;
   if(!scene||!river?.stream||!river.blocked||!alive(player)||player.i!==0||kickoffActive())throw Error('live river unavailable');
   const water=scene.getMeshByName('river of lanterns'),bolt=scene.meshes.find(m=>m.name==='bolt'&&m.material?.name==='blue-bolts');
   if(!water||!bolt||!water.getTotalVertices())throw Error('native river and existing fish batch absent');
   water.computeWorldMatrix(true);const wm=water.getWorldMatrix(),vp=water.getVerticesData('position'),vi=water.getIndices(),verts=[];
   for(let i=0;i<vp.length;i+=3){const p=B.Vector3.TransformCoordinates(new B.Vector3(vp[i],vp[i+1],vp[i+2]),wm);verts.push(p.asArray())}
   function waterY(x,z){
    for(let i=0;i<vi.length;i+=3){const a=verts[vi[i]],b=verts[vi[i+1]],c=verts[vi[i+2]],den=(b[2]-c[2])*(a[0]-c[0])+(c[0]-b[0])*(a[2]-c[2]);if(Math.abs(den)<1e-9)continue;
     const u=((b[2]-c[2])*(x-c[0])+(c[0]-b[0])*(z-c[2]))/den,v=((c[2]-a[2])*(x-c[0])+(a[0]-c[0])*(z-c[2]))/den,w=1-u-v;if(Math.min(u,v,w)>=-1e-5)return a[1]*u+b[1]*v+c[1]*w;
    }return null;
   }
   const clock=120,sites=[];
   for(let i=2;i<15;i++){const u=i*180+90+38*Math.sin(.54*clock+i),c=river.stream(u);if((river.bridges||[]).some(b=>Math.hypot(b.x-c.x,b.y-c.y)<150))continue;
    for(const d of [45,60,80,100])for(const sign of [-1,1]){const x=c.x+sign*d,z=c.y-sign*d;if(free(x,z,heroRadius(player))&&!inCover({x,y:z})&&Math.abs((x+z)*.5-u)<80)sites.push({x,y:z,u,c});}}
   if(!sites.length)throw Error('no legal bank station');const site=sites[Math.floor(sites.length/2)];
   const prev={time,renderClock,paused,freezeUntil,accumulator,animations:scene.animationsEnabled};const frames=[];
   const near=(a,b)=>Math.abs(a-b)<.025;
   function fishRows(){const data=bolt._thinInstanceDataStorage?.matrixData??[],rows=[],count=bolt.thinInstanceCount;
    for(let i=0;i<count;i++){const k=i*16,len=j=>Math.hypot(data[k+j],data[k+j+1],data[k+j+2]),sx=len(0),sy=len(4),sz=len(8),body=near(sx,3.1)&&near(sy,.25)&&near(sz,.79),tail=near(sx,1.6)&&near(sy,.21)&&near(sz,.38);if(!body&&!tail)continue;
     const x=data[k+12],y=data[k+13],z=data[k+14],surface=waterY(x,z);rows.push({type:body?'body':'tail',x,y,z,sx,sy,sz,yaw:Math.atan2(-data[k+2],data[k]),surface,bottomClearance:surface==null?null:y-sy-surface,inRiver:river.blocked(x,z),bridgeDistance:Math.min(...(river.bridges||[]).map(b=>Math.hypot(x-b.x,z-b.y)))});}
    return rows;
   }
   function capture(name,t,third){time=renderClock=t;setThirdPerson(third);thirdPose=null;cameraZoom=cameraGoal=.78;let got;const obs=scene.onAfterRenderObservable.addOnce(()=>{const info=modernRenderer.info();got={name,image:canvas.toDataURL('image/png').split(',')[1],resolution:[canvas.width,canvas.height],native:true,backend:engine.isWebGPU?'WebGPU':'WebGL',dayNight:info.dayNight?.phase,fish:fishRows(),water:{mesh:water.name,vertices:water.getTotalVertices(),indices:water.getTotalIndices(),minY:Math.min(...verts.map(p=>p[1])),maxY:Math.max(...verts.map(p=>p[1]))},batch:{name:bolt.name,material:bolt.material?.name,count:bolt.thinInstanceCount,matching:scene.meshes.filter(m=>m.name==='bolt'&&m.material?.name==='blue-bolts').length},resources:[scene.meshes.length,scene.materials.length,scene.textures.length,scene.lights.length],draws:engine._drawCalls?.current??null,indices:scene.getActiveIndices(),hp:player.hp,gold:player.gold,ult:player.ult};});try{draw({})}finally{scene.onAfterRenderObservable.remove(obs)}if(!got)throw Error('no native render '+name);frames.push(got);}
   try{clearAttack();route=[];Object.assign(player,{x:site.x,y:site.y,angle:Math.atan2(site.c.y-site.y,site.c.x-site.x)});rememberPose(player);Object.assign(cam,{x:site.x,y:site.y});rememberPose(cam);cameraFree=false;thirdYaw=thirdYawGoal=player.angle;thirdPitch=8;paused=true;freezeUntil=Number.MAX_SAFE_INTEGER;accumulator=0;scene.animationsEnabled=false;
    for(const [mode,third] of [['overhead',false],['third',true]])for(const [i,dt] of [0,.325,.65].entries())capture('next5-fauna-'+mode+'-'+i,clock+dt,third);capture('next5-fauna-night-third',353.5,true);
   }finally{time=prev.time;renderClock=prev.renderClock;paused=prev.paused;freezeUntil=prev.freezeUntil;accumulator=prev.accumulator;scene.animationsEnabled=prev.animations}
   return {site,frames};
  });
  r.site=result.site;
  for(const f of result.frames){const {image,...m}=f,b=Buffer.from(image,'base64'),name=m.name+'.png';writeFileSync(join(output,name),b,{flag:'wx'});r.frames.push({...m,name,sha256:createHash('sha256').update(b).digest('hex')})}
  const day=r.frames.slice(0,6),night=r.frames[6],body=f=>f?.fish.filter(x=>x.type==='body')??[];const motion=(a,b)=>body(a).length>0&&body(b).length>0&&body(a).some(x=>!body(b).some(y=>Math.hypot(x.x-y.x,x.z-y.z)<.05&&Math.abs(x.yaw-y.yaw)<.05));
  r.gates={actualLiveFish:day.length===6&&day.every(f=>body(f).length>0&&f.fish.some(x=>x.type==='tail')),waterOwnership:day.every(f=>f.fish.every(x=>x.inRiver&&Number.isFinite(x.surface)&&x.bridgeDistance>60)),actualMotion:motion(day[0],day[2])&&motion(day[3],day[5]),actualSurfaceContact:day.every(f=>f.fish.length>0&&f.fish.every(x=>Number.isFinite(x.surface)&&Math.abs(x.y-x.surface-(x.type==='body'?.04:.02))<.012&&x.bottomClearance<0)),existingBatchBudget:r.frames.every(f=>f.batch?.matching===1&&f.batch.count<=64&&f.fish.length<=12&&f.water.vertices===3971&&f.water.indices===21600),sameSceneBudget:day[0]?.resources.every((_,i)=>day.slice(0,3).every(f=>f.resources[i]===day[0].resources[i]))&&day[3]?.resources.every((_,i)=>day.slice(3).every(f=>f.resources[i]===day[3].resources[i]))&&day.every(f=>f.resources[3]===3),nightNoShoal:night?.dayNight==='night'&&night.fish.length===0,dayPhases:day.every(f=>f.dayNight==='day'),authority:r.frames.length===7&&r.frames.every(f=>f.hp===r.frames[0].hp&&f.gold===r.frames[0].gold&&f.ult===r.frames[0].ult),noErrors:!r.errors.length};
 }catch(e){r.errors.push(String(e.stack||e))}
 return r;
}



