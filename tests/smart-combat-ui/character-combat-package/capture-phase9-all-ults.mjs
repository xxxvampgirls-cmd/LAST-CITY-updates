// Actual stock UI fixture, isolated browser context. No game source override,
// no direct HP/cooldown writes. Existing scene reused; positions/ownership
// switched explicitly to exercise each of the ten existing heroes.
import {readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
const sha=b=>createHash('sha256').update(b).digest('hex');
export async function capturePhase9AllUlts(p,output,head){
 const r={scope:'Controlled real stock 3D ultimate input and legal neutral damage, ten present hero objects in one loaded scene; trusted browser mouse touch-style pointer handlers, not handset/multitouch or natural movement',head,cases:[],errors:[],setup:null};
 let initialized=false;
 try{
  r.setup=await p.evaluate(()=>{
   if(window.__qaPhase9Ult)throw Error('fixture already present');
   if(!active3D||assetLoading||!inMatch||!ultimateAimReady()||kickoffActive()||idx!==0||modernRenderer?.info().riggedHeroes!==10)throw Error('native Sakura controls unavailable');
   const B=BABYLON,scene=B.Engine.Instances.flatMap(e=>e.scenes).find(s=>!s.isDisposed&&s.getEngine().getRenderingCanvas()===$('artScene'));
   if(!scene)throw Error('actual Babylon scene absent');
   const old={player,side,selected,freezeUntil,accumulator,paused,hit,yaw,orbit,ca,sa,tilt,tiltGoal,animations:scene.animationsEnabled};
   const f=window.__qaPhase9Ult={old,scene,used:new Set(),rows:[],state:null,step(){
    for(const h of heroes)rememberPose(h);for(const m of minions)rememberPose(m);
    for(const z of camps.concat(bosses))if(z.species){rememberPose(z);z.lastTravel=z.travel}
    if(pet.summoned)rememberPose(pet);rememberPose(cam);update(tickDuration);freezeUntil=Number.MAX_SAFE_INTEGER;
   },draw(){freezeUntil=Number.MAX_SAFE_INTEGER;accumulator=tickDuration;try{drawFrame({});if(Math.abs(renderClock-time)>1e-6)throw Error('actual frame clock mismatch')}finally{accumulator=0}},
   restoreCase(){clearUltimateAim();if(this.state){const {h,original}=this.state;clearAttack();if(alive(h)&&free(original.x,original.y,heroRadius(h))){Object.assign(h,original);rememberPose(h);}this.state=null;}},
   finish(){this.restoreCase();player=old.player;side=old.side;selected=old.selected;paused=old.paused;freezeUntil=old.freezeUntil;accumulator=old.accumulator;hit=old.hit;yaw=old.yaw;orbit=old.orbit;ca=old.ca;sa=old.sa;tilt=old.tilt;tiltGoal=old.tiltGoal;scene.animationsEnabled=old.animations;delete window.__qaPhase9Ult;}};
   // Observation only: stock hit executes exactly once, no amounts or
   // authority modified. Record pre-hit legality and genuine HP outcome.
   hit=function(a,b,n,origin=a,ranged=null,cast=null,...rest){
    const watch=f.state&&a===f.state.h&&!!cast, hp=b.hp;
    const row=watch?{time,kind:b.kind,name:b.spec?.name||b.name||b.kind,team:b.team,index:cast.index,queuedAmount:n,before:hp,protected:towerProtected(b),sameSpace:duelSameSpace(a,b),los:lineClear(a,strikeAim(a,b)),range:D(a,strikeAim(a,b)),target:b===f.state.z}:null;
    const result=old.hit(a,b,n,origin,ranged,cast,...rest);
    if(row){row.after=b.hp;f.rows.push(row)}return result;
   };
   freezeUntil=Number.MAX_SAFE_INTEGER;accumulator=tickDuration;clearAttack();route=[];target=null;joy.x=joy.y=0;
   return {map:idx,time,rigs:modernRenderer.info().riggedHeroes,backend:modernRenderer.info().api,teams:heroes.map(h=>({id:h.team*5+h.i,name:h.spec.name,team:h.team})),camps:camps.length,quality:classicHUD.quality};
  }); initialized=true;
  const capture=async (row,label)=>{
   const name='phase9-ult-'+String(row.id).padStart(2,'0')+'-'+label+'.png';
   await p.screenshot({path:join(output,name),animations:'allow',timeout:45000});
   const b=readFileSync(join(output,name));
   row.frames.push({name,sha256:sha(b),resolution:[b.readUInt32BE(16),b.readUInt32BE(20)],phase:label});
  };
  for(let id=0;id<10;id++){
   const row={id,frames:[],gates:{},errors:[]};r.cases.push(row);
   try{
    row.owner=await p.evaluate(id=>{
     const f=window.__qaPhase9Ult;f.restoreCase();
     const h=heroes.find(q=>q.team*5+q.i===id);if(!h||!alive(h)||h.ult>time||h.petStunUntil>time)throw Error('actual hero unavailable/ult cooling '+id);
     f.state={h,z:null,original:{x:h.x,y:h.y,angle:h.angle},initialUlt:h.ult,initialTime:time,ownFx:new Set(fx),ownPending:new Set(pendingHits)};
     player=h;side=h.team;selected=id;clearAttack();route=[];target=null;joy.x=joy.y=0;ClassicHeroDrive.reset(h);
     cameraFree=false;setThirdPerson(false);cameraZoom=cameraGoal=.78;thirdPose=null;
     Object.assign(cam,{x:h.x,y:h.y});rememberPose(h);rememberPose(cam);
     yaw=orbit;ca=Math.cos(yaw);sa=Math.sin(yaw);tilt=tiltGoal=clamp(tiltGoal,29-pitches[pitchChoice],73-pitches[pitchChoice]);
     f.draw();
     const b=document.querySelector('[data-skill="ult"]'),q=b.getBoundingClientRect(),spec=ULTIMATES[id];
     if(!ultimateAimReady()||!q.width||!q.height)throw Error('stock ult unavailable after scene selection');
     return {id,name:h.spec.name,team:h.team,ultimate:spec.name,cone:!!spec.cone,ready:ultimateAimReady(),box:{x:q.x,y:q.y,width:q.width,height:q.height},center:{x:q.left+q.width/2,y:q.top+q.height/2},initialUlt:h.ult,time};
    },id);
    const c=row.owner.center;
    await p.mouse.move(c.x,c.y);await p.mouse.down();
    row.cancelDown=await p.evaluate(()=>{
     const s=window.__qaPhase9Ult.state,q=ultimateAimGesture,b=ultimateAimCancelTarget?.getBoundingClientRect();
     if(!q||q.owner!==s.h||!b||ultimateAimCancelTarget.hidden)throw Error('actual cancel control not ready');
     return {pointer:q.id,directional:q.directional,box:{x:b.x,y:b.y,w:b.width,h:b.height},center:{x:b.left+b.width/2,y:b.top+b.height/2}};
    });
    const cancel=row.cancelDown.center;
    await p.mouse.move(cancel.x,cancel.y,{steps:3});
    row.cancelMove=await p.evaluate(()=>({cancelled:!!ultimateAimGesture?.cancelled,visible:!ultimateAimCancelTarget.hidden}));
    await p.mouse.up();
    row.cancelResult=await p.evaluate(()=>{
     const s=window.__qaPhase9Ult.state;
     return {time,ult:s.h.ult,gesture:!!ultimateAimGesture,cancelHidden:ultimateAimCancelTarget.hidden,newOwnHits:pendingHits.filter(p=>p.a===s.h&&!s.ownPending.has(p)).length,newUltimateFx:fx.filter(q=>q.mode==='ultimate'&&q.style===heroStyle(s.h)&&!s.ownFx.has(q)).length};
    });
    row.gates.cancel=row.cancelDown.directional===row.owner.cone&&row.cancelMove.cancelled&&row.cancelMove.visible&&!row.cancelResult.gesture&&row.cancelResult.cancelHidden&&row.cancelResult.ult===row.owner.initialUlt&&row.cancelResult.time===row.owner.time&&row.cancelResult.newOwnHits===0&&row.cancelResult.newUltimateFx===0;
    if(!row.gates.cancel)throw Error('stock pointer cancellation failed');
    row.station=await p.evaluate(cancelBox=>{
     const f=window.__qaPhase9Ult,s=f.state,h=s.h,id=heroStyle(h),spec=ULTIMATES[id];
     const choice=tacticsEnabled()?h.heroEvolution:'normal',power=heroEvolutionPreview(h,choice),button=document.querySelector('[data-skill="ult"]'),b=button.getBoundingClientRect(),cx=b.left+b.width/2,cy=b.top+b.height/2;
     const vectors=[];
     if(spec.cone){for(const radius of [36,48,60])for(let j=0;j<32;j++){
      const a=j*Math.PI/16,dx=Math.cos(a)*radius,dy=Math.sin(a)*radius,x=cx+dx,y=cy+dy;
      if(x<8||x>innerWidth-8||y<8||y>innerHeight-8)continue;
      if(x>=cancelBox.x-4&&x<=cancelBox.x+cancelBox.w+4&&y>=cancelBox.y-4&&y<=cancelBox.y+cancelBox.h+4)continue;
      const v=moveVector(dx,dy);if(Math.hypot(v.x,v.y)<1e-6)continue;
      vectors.push({x,y,angle:Math.atan2(v.y,v.x)});
     }} else for(let j=0;j<32;j++)vectors.push({x:cx,y:cy,angle:j*Math.PI/16});
     const isolation=z=>Math.min(...heroes.filter(o=>o!==h&&alive(o)).map(o=>D(o,z)),9999);
     const eligible=camps.filter(z=>alive(z)&&!z.returning&&!f.used.has(z)&&duelSameSpace(h,z)&&!towerProtected(z)).sort((a,b)=>Math.min(400,isolation(b))-Math.min(400,isolation(a))||D(h,a)-D(h,b));
     // Each real camp used at most once. No health writes or spawned target.
     let station=null,z=null;
     for(const camp of eligible){for(const d of [Math.min(107,power.reach*.70),Math.min(130,power.reach*.82),Math.min(84,power.reach*.58)]){
      for(const v of vectors){
       const pos={x:camp.x-d*Math.cos(v.angle),y:camp.y-d*Math.sin(v.angle)};
       if(!free(pos.x,pos.y,heroRadius(h))||inCover(pos)||!lineClear(pos,camp)||!heroes.every(o=>o===h||!alive(o)||D(o,pos)>100))continue;
       // Existing tower proximity is legal. Keep stock defender actions,
       // and use only the observer's actual local ultimate hit as evidence.
       station={...pos,yaw:v.angle,pointer:{x:v.x,y:v.y},center:{x:cx,y:cy}};z=camp;break;
      }if(station)break;}if(station)break;}
     if(!station||!z)throw Error('no fresh legal neutral station for hero '+id);
     s.z=z;f.used.add(z);s.station=station;s.power=power;s.ownFx=new Set(fx);s.ownPending=new Set(pendingHits);s.hpBefore=z.hp;
     // For directional skills begin facing away, so a committed measured
     // direction, not the hero's preset facing, is needed to hit the target.
     Object.assign(h,{x:station.x,y:station.y,angle:spec.cone?station.yaw+Math.PI:station.yaw});rememberPose(h);
     Object.assign(cam,{x:h.x,y:h.y});rememberPose(cam);clearAttack();route=[];target=null;f.draw();
     return {...station,hero:heroStyle(h),target:z.name||z.species,targetX:z.x,targetY:z.y,nearestOtherHero:isolation(z),hp:z.hp,power,legal:free(h.x,h.y,heroRadius(h))&&lineClear(h,z)&&!towerProtected(z)&&D(h,z)<power.reach,initialAngle:h.angle,initialUlt:h.ult,time};
    },row.cancelDown.box);
    if(!row.station.legal)throw Error('station illegal');
    const cc=row.station.center,pp=row.station.pointer;
    await p.mouse.move(cc.x,cc.y);await p.mouse.down();
    if(row.owner.cone)await p.mouse.move(pp.x,pp.y,{steps:3});
    row.aim=await p.evaluate(()=>{
     const s=window.__qaPhase9Ult.state,q=ultimateAimGesture,angle=q?ultimateAimDirection(q):null;
     const dx=s.z.x-s.h.x,dy=s.z.y-s.h.y,d=Math.hypot(dx,dy);
     return {owner:q?.owner===s.h,directional:!!q?.directional,dragged:!!q?.dragged,cancelled:!!q?.cancelled,angle,dot:Number.isFinite(angle)?(dx*Math.cos(angle)+dy*Math.sin(angle))/d:null,preAngle:s.h.angle,ult:s.h.ult,ready:ultimateAimReady(),targetHP:s.z.hp};
    });
    row.gates.aim=row.aim.owner&&row.aim.ready&&!row.aim.cancelled&&row.aim.directional===row.owner.cone&&row.aim.preAngle===row.station.initialAngle&&row.aim.ult===row.station.initialUlt&&row.aim.targetHP===row.station.hp&&(!row.owner.cone||row.aim.dragged&&row.aim.dot>=.9);
    if(!row.gates.aim)throw Error('stock aim input did not resolve');
    await p.mouse.up();
    row.cast=await p.evaluate(()=>{
     const f=window.__qaPhase9Ult,s=f.state,h=s.h,z=s.z,id=heroStyle(h);
     const casts=fx.filter(q=>q.style===id&&q.mode==='ultimate'&&!s.ownFx.has(q)),markers=fx.filter(q=>q.readability?.casterId===id&&!s.ownFx.has(q));
     const own=pendingHits.filter(q=>q.a===h&&!s.ownPending.has(q)&&q.ultimateCast);
     s.cast=casts[0];s.marker=markers[0];s.castTime=time;
     const event=own.filter(q=>q.b===z);
     return {time,ult:h.ult,cooldown:h.ult-time,duration:castDurations.get(h),angle:h.angle,casts:casts.length,markers:markers.length,targetQueued:event.length,cast:casts[0]?{style:casts[0].style,reach:casts[0].reach,windup:casts[0].windup,max:casts[0].max,cone:!!casts[0].cone,angle:casts[0].angle}:null,queued:own.map(q=>({kind:q.b.kind,name:q.b.name,team:q.b.team,range:q.range,amount:q.amount,at:q.at,index:q.ultimateCast.index,legal:alive(q.b)&&duelSameSpace(h,q.b)&&D(h,q.b)<s.power.reach&&lineClear(h,q.b)&&!towerProtected(q.b)&&q.b.team!==h.team})),targetHP:z.hp,gesture:!!ultimateAimGesture};
    });
    const eps=1e-6,near=(a,b)=>Number.isFinite(a)&&Number.isFinite(b)&&Math.abs(a-b)<eps;
    const cast=row.cast, power=row.station.power;
    row.gates.release=cast.casts===1&&cast.markers===1&&cast.targetQueued===1&&!cast.gesture&&near(cast.cooldown,power.cooldown)&&near(cast.duration,power.cooldown)&&cast.cast?.style===id&&near(cast.cast?.reach,power.reach)&&cast.cast?.cone===row.owner.cone&&cast.targetHP===row.station.hp&&(!row.owner.cone||Math.cos(cast.angle-row.aim.angle)>.999);
    row.gates.legalQueue=cast.queued.length>0&&cast.queued.every(q=>q.legal&&near(q.amount,power.damage)&&near(q.range,power.reach)&&near(q.at,cast.time+cast.cast.windup)&&[id,...(id===1?[10]:[])].includes(q.index));
    if(!row.gates.release||!row.gates.legalQueue)throw Error('actual cast/queue mismatch');
    row.warning=await p.evaluate(()=>{
     const f=window.__qaPhase9Ult,s=f.state,until=s.castTime+s.cast.windup*.50;
     while(time+tickDuration<=until)f.step();
     f.draw();
     return {time,renderClock,phase:s.cast.max-s.cast.life,hp:s.z.hp,marker:fx.includes(s.marker),hitCount:f.rows.filter(q=>q.index===heroStyle(s.h)&&q.target&&q.time>=s.castTime).length,draws:modernRenderer.info().drawCalls,rigs:modernRenderer.info().riggedHeroes};
    });
    row.gates.warning=row.warning.marker&&row.warning.phase>=0&&row.warning.phase<cast.cast.windup&&row.warning.hp===row.station.hp&&row.warning.hitCount===0&&row.warning.rigs===10&&near(row.warning.time,row.warning.renderClock);
    await capture(row,'warning');
    row.impact=await p.evaluate(()=>{
     const f=window.__qaPhase9Ult,s=f.state,until=s.castTime+s.cast.windup+.08;
     while(time<until)f.step();
     f.draw();
     const id=heroStyle(s.h);
     return {time,renderClock,phase:s.cast.max-s.cast.life,hp:s.z.hp,hitRows:f.rows.filter(q=>[id,...(id===1?[10]:[])].includes(q.index)&&q.time>=s.castTime),pending:pendingHits.filter(q=>q.a===s.h&&q.ultimateCast).length,rigs:modernRenderer.info().riggedHeroes,draws:modernRenderer.info().drawCalls,sceneMeshes:f.scene.meshes.length,sceneMaterials:f.scene.materials.length,sceneTextures:f.scene.textures.length};
    });
    row.gates.actualDamage=row.impact.hitRows.some(q=>q.target&&q.before>q.after&&q.after>=0&&q.time>=cast.time+cast.cast.windup-eps)&&row.impact.hp<row.station.hp&&row.impact.pending===0;
    row.gates.noIllegalDamage=row.impact.hitRows.length>0&&row.impact.hitRows.every(q=>q.protected===false&&q.sameSpace&&q.los&&q.team!==row.owner.team&&q.range<=power.reach+eps)&&near(row.impact.time,row.impact.renderClock)&&row.impact.rigs===10;
    await capture(row,'impact');
    row.cleanup=await p.evaluate(()=>{
     const f=window.__qaPhase9Ult,s=f.state,until=s.castTime+s.cast.max+.10;
     while(time<until)f.step();f.draw();
     return {time,castExpired:!fx.includes(s.cast),markerExpired:!fx.includes(s.marker),gesture:!!ultimateAimGesture,pending:pendingHits.filter(q=>q.a===s.h&&q.ultimateCast).length,cooldown:s.h.ult>time,rigs:modernRenderer.info().riggedHeroes};
    });
    row.gates.cleanup=row.cleanup.castExpired&&row.cleanup.markerExpired&&!row.cleanup.gesture&&row.cleanup.pending===0&&row.cleanup.cooldown&&row.cleanup.rigs===10;
   }catch(e){row.errors.push(String(e.stack||e));try{await p.evaluate(()=>clearUltimateAim());await p.mouse.up()}catch{}}
   finally{try{await p.evaluate(()=>{const f=window.__qaPhase9Ult;f?.restoreCase();freezeUntil=Number.MAX_SAFE_INTEGER;});}catch(e){row.errors.push(String(e.stack||e))}}
   row.pass=!row.errors.length&&Object.keys(row.gates).length===8&&Object.values(row.gates).every(Boolean)&&row.frames.length===2;
   writeFileSync(join(output,'phase9-ults-partial.json'),JSON.stringify(r,null,2));
  }
 }catch(e){r.errors.push(String(e.stack||e))}
 finally{if(initialized)try{await p.evaluate(()=>window.__qaPhase9Ult?.finish())}catch(e){r.errors.push(String(e.stack||e))}}
 r.pass=r.cases.length===10&&r.cases.every(q=>q.pass)&&!r.errors.length;
 r.status=r.pass?'ALL_TEN_STOCK_ULTS_NATIVE_PASS':'HOLD';
 return r;
}
