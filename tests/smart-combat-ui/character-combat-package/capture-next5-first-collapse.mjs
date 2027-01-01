// Exact stock match: observe first actual structural destruction anywhere, then move ONLY the QA camera.
import {writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
export async function captureFirstCollapse(p,output,head){
 const r={scope:'Native first natural structural collapse at fixed stock ticks with free diagnostic camera; no injected scar, health, damage, or player location',head,frames:[],gates:{},errors:[]};
 try{
 const result=await p.evaluate(()=>{
  const B=BABYLON,canvas=$('artScene'),scene=B.Engine.Instances.flatMap(e=>e.scenes).find(s=>!s.isDisposed&&s.getEngine().getRenderingCanvas()===canvas),engine=scene?.getEngine();
  if(!scene||!alive(player)||kickoffActive())throw Error('actual live match missing');
  const pool=(name,scar=null)=>{const m=scene.meshes.find(q=>q.material?.name===name),e=m?.subMeshes?.[0]?.effect??m?.subMeshes?.[0]?._drawWrapper?.effect,rows=[];const n=m?.thinInstanceCount??0,data=m?._thinInstanceDataStorage?.matrixData??[];
   for(let i=0;i<n;i++){const a=Array.from(data.slice(i*16,i*16+16)),x=a[12],y=a[13],z=a[14],sy=Math.hypot(...a.slice(4,7));if(scar&&Math.hypot(x-scar.x,z-scar.y)>scar.r+1)continue;rows.push({x,y,z,tilt:sy?Math.hypot(a[4],a[6])/sy:0,wet:river.blocked(x,z),matrix:a});}
   return {id:m?.uniqueId??null,material:m?.material?.uniqueId??null,lit:m?.material?.disableLighting===false,ready:e?._isReady===true,key:e?.key??null,n,rows};
  };
  const initial={wood:pool('cedar posts'),roof:pool('slate eaves'),keys:Object.keys(engine._compiledEffects??{}),time,scars:battleScars.filter(q=>q.structure&&q.kind==='rubble').length};
  const prev={paused,freezeUntil,accumulator,renderClock,animations:scene.animationsEnabled,cameraFree,cameraFocus:{...cameraFocus},cam:{x:cam.x,y:cam.y},zoom:cameraZoom,goal:cameraGoal,third:thirdPerson};
  const frames=[],deaths=[];let ticks=0,protectedHits=0,first=null;const realHit=hit;
  hit=function(a,b,...args){const hp=b.hp,kind=b.kind,wasProtected=(kind==='tower'||kind==='base')&&towerProtected(b),value=realHit(a,b,...args);if(b.hp<hp&&wasProtected)protectedHits++;if(hp>0&&b.hp===0&&(kind==='tower'||kind==='base'))deaths.push({x:b.x,y:b.y,time,kind,hpBefore:hp,hpAfter:b.hp,wasProtected});return value};
  function tick(){const dt=tickDuration;if(kickoffActive()){update(dt);return;}
   for(const h of heroes)rememberPose(h);for(const u of minions)rememberPose(u);for(const b of camps.concat(bosses))if(b.species){rememberPose(b);b.lastTravel=b.travel;}rememberPose(cam);if(pet.summoned)rememberPose(pet);
   if(alive(player)){bot(player,dt);if(ticks%15===0&&player.petCd<=time&&heroes.some(a=>a.team!==side&&alive(a)&&D(player,a)<200&&lineClear(player,a)))act('pet');if(ticks%15===0&&player.petBattleLevel===7&&!(pet.flameReadyAt>time))act('petUlt');}
   const before=time;update(dt);ticks++;if(!(time>before))throw Error('stock tick did not advance: paused='+paused+' time='+time+' ticks='+ticks);
  }
  function capture(name,scar){
   setThirdPerson(false);cameraFree=true;cameraFocus.x=scar.x;cameraFocus.y=scar.y;Object.assign(cam,{x:scar.x,y:scar.y});rememberPose(cam);cameraZoom=cameraGoal=.78;
   let got;const observer=scene.onAfterRenderObservable.addOnce(()=>{const i=modernRenderer.info();got={name,image:canvas.toDataURL('image/png').split(',')[1],resolution:[canvas.width,canvas.height],native:true,renderClock,backend:engine.isWebGPU?'WebGPU':'WebGL',time,age:time-scar.born,scar:{...scar},wood:pool('cedar posts',scar),roof:pool('slate eaves',scar),draws:engine._drawCalls?.current??null,resources:[scene.meshes.length,scene.materials.length,scene.textures.length,scene.lights.length],actor:{x:player.x,y:player.y,hp:player.hp,gold:player.gold},view:{x:cam.x,y:cam.y,zoom:cameraZoom,phase:i.dayNight?.phase},cameraMode:i.cameraMode};});
   const was=paused;paused=true;try{drawFrame({});if(Math.abs(renderClock-time)>1e-6)throw Error('native drawFrame did not synchronize render clock')}finally{paused=was;scene.onAfterRenderObservable.remove(observer)}if(!got)throw Error('no genuine render '+name);frames.push(got);
  }
  try{paused=false;freezeUntil=Number.MAX_SAFE_INTEGER;accumulator=0;scene.animationsEnabled=false;if(!pet.summoned)act('pet');
   while(!over&&time<300&&ticks<18000){tick();const q=battleScars.find(q=>q.structure&&q.kind==='rubble'&&Number.isFinite(q.born)&&deaths.some(d=>Math.hypot(d.x-q.x,d.y-q.y)<.01&&Math.abs(d.time-q.born)<.1));if(q){first={...q};break;}}
   if(!first)throw Error('no natural structural destruction witness under stock match: time='+time+' ticks='+ticks+' deaths='+deaths.length+' scars='+battleScars.filter(q=>q.structure&&q.kind==='rubble').length);
   capture('next5-first-collapse-born',first);
   for(const [name,age] of [['next5-first-collapse-fall',.48],['next5-first-collapse-late',.82],['next5-first-collapse-rest',1.5]]){while(!over&&time<first.born+age&&ticks<18000)tick();capture(name,first);}
  }finally{hit=realHit;paused=prev.paused;freezeUntil=prev.freezeUntil;accumulator=prev.accumulator;renderClock=prev.renderClock;scene.animationsEnabled=prev.animations;setThirdPerson(prev.third);cameraFree=prev.cameraFree;Object.assign(cameraFocus,prev.cameraFocus);Object.assign(cam,prev.cam);rememberPose(cam);cameraZoom=prev.zoom;cameraGoal=prev.goal;}
  return {initial,first,deaths,ticks,protectedHits,frames,teams:[0,1].map(t=>heroes.filter(h=>h.team===t).length)};
 });
 Object.assign(r,{initial:result.initial,first:result.first,deaths:result.deaths,ticks:result.ticks,protectedHits:result.protectedHits,teams:result.teams});
 for(const f of result.frames){const {image,...m}=f,b=Buffer.from(image,'base64'),name=m.name+'.png';writeFileSync(join(output,name),b,{flag:'wx'});r.frames.push({...m,name,sha256:createHash('sha256').update(b).digest('hex')})}
 const all=r.frames,fall=all.filter(f=>f.age<.9&&f.age>.25),rest=all.find(f=>f.age>=1.45),first=r.first,one=r.deaths.find(d=>Math.hypot(d.x-first.x,d.y-first.y)<.01&&Math.abs(d.time-first.born)<.1);
 const visible=f=>f.wood.rows.length>0&&f.roof.rows.length>0;
 r.gates={stockAuthority:!!one&&!one.wasProtected&&one.hpBefore>0&&one.hpAfter===0&&r.protectedHits===0&&r.teams.join()==='5,5',newScar:r.initial.scars===0&&first.born>=r.initial.time,
  actualFalling:fall.some(f=>visible(f)&&f.wood.rows.some(q=>q.tilt>.05)&&f.roof.rows.some(q=>q.tilt>.05)),
  actualRest:!!rest&&visible(rest)&&[...rest.wood.rows,...rest.roof.rows].every(q=>q.tilt<.005),
  physicalMotion:!!rest&&fall.some(f=>visible(f)&&Math.max(...f.roof.rows.map(q=>q.y))>Math.max(...rest.roof.rows.map(q=>q.y))+2),
  noWater:all.every(f=>[...f.wood.rows,...f.roof.rows].every(q=>!q.wet)),
  samePool:all.every(f=>['wood','roof'].every(k=>f[k].id===r.initial[k].id&&f[k].material===r.initial[k].material&&f[k].lit)),
  precompiled:!!rest&&['wood','roof'].every(k=>r.initial[k].id!=null&&r.initial[k].ready&&rest[k].ready&&r.initial.keys.includes(rest[k].key)),
  sameScar:all.length===4&&all.every(f=>f.scar.born===first.born&&f.scar.x===first.x&&f.scar.y===first.y&&Math.hypot(f.view.x-first.x,f.view.y-first.y)<1&&Math.abs(f.view.zoom-.78)<.001&&Math.abs(f.renderClock-f.time)<1e-6),
  native:all.length===4&&all.every(f=>f.native&&f.backend==='WebGL'),noErrors:r.errors.length===0};
 }catch(e){r.errors.push(String(e.stack||e))}
 return r;
}

