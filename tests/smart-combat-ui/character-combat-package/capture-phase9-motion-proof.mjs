// Current in-game skinned meshes only. No pose forcing, asset reload, HP writes,
// invented contacts, animation substitution, or private renderer state injection.
import {writeFileSync,readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {join} from 'node:path';
const sha=b=>createHash('sha256').update(b).digest('hex');
export async function capturePhase9Motion(p,out,commit,save=()=>{}){
 const r={scope:'Actual current native stock walk/stop/turn and basic strikes on 5/6 + existing Sakura/Mayk; controlled legal actor station, genuine bounded bot death/respawn; no device claim',commit,cases:[],lifecycle:[],errors:[]};
 let setup=false;
 async function frame(id,label){
  const meta=await p.evaluate(({id,label})=>{
   const q=window.__motionQA,B=BABYLON,h=heroes.find(h=>heroStyle(h)===id),scene=q.scene;
   if(!h)throw Error('hero absent');
   let frame=null,watch=scene.onAfterRenderObservable.addOnce(()=>{
    const root=scene.getTransformNodeByName('custom-hero-'+id);
    if(!root)throw Error('actual custom rig absent '+id);
    const meshes=root.getChildMeshes(false).filter(m=>m.skeleton&&m.getTotalVertices()&&!m.name.includes('SakuraGlaive'));
    const owner=meshes.find(m=>m.skeleton.bones.some(b=>b.name==='hand1'))||meshes[0];
    if(!owner)throw Error('actual skinned mesh absent '+id);
    const sk=owner.skeleton;sk.computeAbsoluteMatrices(true);const matrix=owner.computeWorldMatrix(true),V=B.Vector3;
    const names=sk.bones.filter(b=>/hand|wrist|elbow|shoulder|upperarm|lowerarm|foot|ankle|knee|hip|thigh/i.test(b.name));
    const bones=names.map(b=>({name:b.name,parent:b.getParent()?.name??null,world:V.TransformCoordinates(b.getAbsolutePosition(),matrix).asArray(),rotation:b.getRotationQuaternion(B.Space.LOCAL)?.asArray()??null,length:b.position?.length()??null}));
    const byName=Object.fromEntries(bones.map(x=>[x.name,x.world])),dist=(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i]));
    const groups=scene.animationGroups.filter(g=>g.targetedAnimations.some(a=>sk.bones.includes(a.target)||names.some(b=>b.getTransformNode()===a.target))).filter(g=>g.isStarted).map(g=>({name:g.name,playing:g.isPlaying,from:g.from,to:g.to,frame:g.animatables?.[0]?.masterFrame??null,weight:g.animatables?.[0]?.weight??null}));
    const weapon=scene.getMeshByName(id===5?'classic-weapon-oni':id===6?'classic-weapon-zhnec':'__none__');
    const prop=id===1?scene.getTransformNodeByName('Kitsune • crescent'):null;
    const nativeBlade=id===0?root.getChildMeshes(false).find(m=>m.name.includes('SakuraGlaive')&&m.getTotalVertices()):null;
    let grip=null;
    if(weapon&&byName.hand1&&byName['hand-1']){
      const wm=weapon.computeWorldMatrix(true),primary=V.TransformCoordinates(V.Zero(),wm).asArray(),secondary=V.TransformCoordinates(new V(-8,0,0),wm).asArray(),span=dist(primary,secondary),mainGap=dist(primary,byName.hand1),supportGap=dist(secondary,byName['hand-1']);
      grip={weapon:weapon.name,enabled:weapon.isEnabled(),primary,secondary,mainGap,supportGap,span,supportRatio:supportGap/span,primaryRatio:mainGap/span,world:Array.from(wm.m),arms:[-1,1].map(i=>({side:i,upper:dist(byName['shoulder'+i],byName['elbow'+i]),lower:dist(byName['elbow'+i],byName['hand'+i])}))};
    }
    const nativeWeapon=prop?{name:prop.name,enabled:prop.isEnabled(),world:Array.from(prop.computeWorldMatrix(true).m),runtimeMetadata:prop.metadata??null}:nativeBlade?{name:nativeBlade.name,enabled:nativeBlade.isEnabled(),world:Array.from(nativeBlade.computeWorldMatrix(true).m),endpoints: ['GlaiveTip','GlaiveHeel'].map(n=>{const node=scene.getTransformNodeByName(n);return node?.getAbsolutePosition()?.asArray()??null})}:null;
    const surface=modernRenderer.height(h.x,h.y),feet=bones.filter(b=>/foot|ankle/i.test(b.name)).map(b=>({name:b.name,world:b.world,terrainY:modernRenderer.height(b.world[0],b.world[2]),pivotClearance:b.world[1]-modernRenderer.height(b.world[0],b.world[2])}));
    frame={id,label,time,renderClock,version:CLASSIC_RELEASE,lab:CLASSIC_LAB_BUILD,actor:{x:h.x,y:h.y,angle:h.angle,hp:h.hp,max:h.max,sequence:h.sequence??0,period:h.period??null,strike:h.strikeEnd-time,visualContact:h.visualContact??null,motion:h.motion??null,motionUntil:h.motionUntil??null,walk:h.walk>time,speed:h.speed??null,fallEnd:h.fallEnd??null,spawnEnd:h.spawnEnd??null},rig:{root:root.name,enabled:root.isEnabled(),x:root.position.x,y:root.position.y,z:root.position.z,yaw:root.rotation.y,scale:root.scaling.asArray(),matrix:Array.from(root.computeWorldMatrix(true).m),owner:owner.name,ownerId:owner.uniqueId,ownerVisible:owner.visibility,ownerEnabled:owner.isEnabled(),skinBones:sk.bones.length,vertices:owner.getTotalVertices(),groups,bones,feet,surface},grip,nativeWeapon,phase:modernRenderer.info().dayNight?.phase,drawCalls:modernRenderer.info().drawCalls,backend:modernRenderer.info().api,riggedHeroes:modernRenderer.info().riggedHeroes,camera:{position:scene.activeCamera.position.asArray(),mode:scene.activeCamera.mode,view:Array.from(scene.activeCamera.getViewMatrix().m),projection:Array.from(scene.activeCamera.getProjectionMatrix().m)},resolution:[scene.getEngine().getRenderingCanvas().width,scene.getEngine().getRenderingCanvas().height],image:scene.getEngine().getRenderingCanvas().toDataURL('image/png').split(',')[1]};
   });
   try{q.draw()}finally{scene.onAfterRenderObservable.remove(watch)}
   if(!frame)throw Error('actual native frame unavailable');
   if(Math.abs(frame.time-frame.renderClock)>1e-6)throw Error('actual stock render clock mismatch');
   return frame;
  },{id,label});
  const {image,...row}=meta,name='motion-'+id+'-'+label+'.png',b=Buffer.from(image,'base64');
  writeFileSync(join(out,name),b);if(b.readUInt32BE(16)!==row.resolution[0]||b.readUInt32BE(20)!==row.resolution[1])throw Error('native PNG dimensions');
  const hudName='motion-'+id+'-'+label+'-hud.png';await p.screenshot({path:join(out,hudName),animations:'allow'});const hb=readFileSync(join(out,hudName));
  return {...row,name,sha256:sha(b),native:true,hud:{name:hudName,sha256:sha(hb),resolution:[hb.readUInt32BE(16),hb.readUInt32BE(20)]}};
 }
 try{
  r.setup=await p.evaluate(()=>{
   if(!active3D||!inMatch||assetLoading||kickoffActive()||idx!==0||modernRenderer?.info().riggedHeroes!==10)throw Error('actual 3D 5v5 unavailable');
   const scene=BABYLON.Engine.Instances.flatMap(e=>e.scenes).find(s=>!s.isDisposed&&s.getEngine().getRenderingCanvas()===$('artScene'));
   if(!scene)throw Error('native scene absent');
   const old={player,side,selected,freezeUntil,accumulator,paused,hit};
   const q=window.__motionQA={old,scene,used:new Set(),hits:[],state:null,
    step(n=1,natural=false){let count=0;for(;count<n&&!over;count++){for(const h of heroes.concat(minions))rememberPose(h);for(const c of camps.concat(bosses))if(c.species){rememberPose(c);c.lastTravel=c.travel;}if(pet.summoned)rememberPose(pet);rememberPose(cam);if(natural&&alive(player))bot(player,tickDuration);update(tickDuration);freezeUntil=Number.MAX_SAFE_INTEGER;}return count;},
    draw(){freezeUntil=Number.MAX_SAFE_INTEGER;accumulator=tickDuration;try{drawFrame({});if(Math.abs(renderClock-time)>1e-6)throw Error('frame clock mismatch');}finally{accumulator=0;}},
    restore(){clearAttack();route=[];target=null;joy.x=joy.y=0;if(this.state){const {h,original}=this.state;if(alive(h)&&free(original.x,original.y,heroRadius(h))){Object.assign(h,original);rememberPose(h);ClassicHeroDrive.reset(h);}this.state=null;}player=old.player;side=old.side;selected=old.selected;returnCamera();},
    finish(){this.restore();hit=old.hit;paused=old.paused;freezeUntil=old.freezeUntil;accumulator=old.accumulator;delete window.__motionQA;}
   };
   // Only observe stock authority, call it exactly once.
   hit=function(a,b,n,...args){const before=b.hp,protect=towerProtected(b),los=lineClear(a,strikeAim(a,b)),sameSpace=duelSameSpace(a,b),range=D(a,strikeAim(a,b));const res=old.hit(a,b,n,...args);
    if(b.hp<before&&[0,1,5,6].includes(heroStyle(a)))q.hits.push({attacker:heroStyle(a),target:b.name??b.spec?.name??b.kind,kind:b.kind,time,before,after:b.hp,protect,los,sameSpace,range,targetTeam:b.team,team:a.team});
    return res;};
   freezeUntil=Number.MAX_SAFE_INTEGER;accumulator=0;clearAttack();route=[];target=null;joy.x=joy.y=0;
   return {time,backend:modernRenderer.info().api,rigged:modernRenderer.info().riggedHeroes,flags:Object.fromEntries(new URLSearchParams(location.search)),roster:heroes.map(h=>[heroStyle(h),h.spec.name])};
  });setup=true;
  for(const id of [5,6,0,1]){
   const c={id,frames:[],errors:[],gates:{}};r.cases.push(c);
   try{
    c.station=await p.evaluate(id=>{
     const q=window.__motionQA;q.restore();const h=heroes.find(h=>heroStyle(h)===id);if(!h||!alive(h))throw Error('hero not alive');
     q.state={h,original:{x:h.x,y:h.y,angle:h.angle}};
     player=h;side=h.team;selected=id;clearAttack();route=[];target=null;joy.x=joy.y=0;ClassicHeroDrive.reset(h);setThirdPerson(false);cameraZoom=cameraGoal=1;
     let station=null,z=null;
     const isolated=z=>Math.min(9999,...heroes.filter(o=>o!==h&&alive(o)).map(o=>D(z,o)));
     const options=camps.filter(z=>alive(z)&&!q.used.has(z)&&targetLegal(z)&&z.hp>=h.atk*2).sort((a,b)=>isolated(b)-isolated(a));
     for(const camp of options){for(const d of [Math.max(36,Math.min(62,h.spec.range*.63)),Math.max(42,Math.min(77,h.spec.range*.82))]){for(let i=0;i<24;i++){const a=i*Math.PI/12,pos={x:camp.x-d*Math.cos(a),y:camp.y-d*Math.sin(a)};if(!free(pos.x,pos.y,heroRadius(h))||!lineClear(pos,camp)||inCover(pos)||heroes.some(o=>o!==h&&alive(o)&&D(o,pos)<120))continue;station={...pos,angle:a};z=camp;break}if(z)break}if(z)break}
     if(!z)throw Error('no isolated existing legal neutral station');
     q.state.z=z;q.used.add(z);Object.assign(h,station);rememberPose(h);returnCamera();Object.assign(cam,{x:h.x,y:h.y});rememberPose(cam);q.draw();
     return {id,actor:h.spec.name,station,neutral:{name:z.name,x:z.x,y:z.y,hp:z.hp},attackRange:h.spec.range,actualTime:time,legal:free(h.x,h.y,heroRadius(h))&&lineClear(h,z)&&targetLegal(z)&&D(h,z)<=basicAttackRange(h,z)};
    },id);
    if(!c.station.legal)throw Error('controlled station not legal');
    c.frames.push(await frame(id,'idle'));
    c.walk=await p.evaluate(()=>{
     const q=window.__motionQA,{h}=q.state,start={x:h.x,y:h.y};let goal=null;
     for(let i=0;i<16;i++){const a=i*Math.PI/8,pt={x:h.x+85*Math.cos(a),y:h.y+85*Math.sin(a)};if(free(pt.x,pt.y,heroRadius(h))&&direct(h,pt,heroRadius(h))){goal=pt;break}}
     if(!goal)throw Error('no legal stock walk corridor');route=findRoute(h,goal,heroRadius(h));target=goal;if(!route.length)throw Error('stock walk route absent');q.step(10);return {start,goal,after:{x:h.x,y:h.y},time,route:route.length};
    });
    c.frames.push(await frame(id,'walk-1'));await p.evaluate(()=>window.__motionQA.step(8));c.frames.push(await frame(id,'walk-2'));
    c.stop=await p.evaluate(()=>{const q=window.__motionQA,h=q.state.h;for(let i=0;i<120&&route.length&&alive(h);i++)q.step();const end={x:h.x,y:h.y};q.step(18);return {end,after:{x:h.x,y:h.y},time,route:route.length,alive:alive(h)};});
    c.frames.push(await frame(id,'stop'));
    c.turn=await p.evaluate(goal=>{const q=window.__motionQA,h=q.state.h;if(!alive(h)||!free(goal.x,goal.y,heroRadius(h))||!direct(h,goal,heroRadius(h)))throw Error('reverse route now blocked');const old=h.angle;route=findRoute(h,goal,heroRadius(h));target=goal;q.step(12);return {old,newAngle:h.angle,after:{x:h.x,y:h.y},time};},c.walk.start);
    c.frames.push(await frame(id,'turn'));
    await p.evaluate(()=>{const q=window.__motionQA,h=q.state.h;for(let i=0;i<120&&route.length&&alive(h);i++)q.step();q.step(12);});
    // Attack via stock target selection, stock act() and real combatStep.
    // Never assign sequence, cooldown, period, motion, HP or pending hits.
    c.strike=await p.evaluate(id=>{
     const q=window.__motionQA,{h,z}=q.state;
     const support=()=>id===5?((h.sequence||1)-1)%3<=1:id===6?((h.sequence||1)-1)%3===0:true;
     for(let tries=0;tries<4;tries++){
      for(let k=0;k<100&&h.cd>time&&alive(h);k++)q.step();
      if(!alive(h)||!targetLegal(z)||!lineClear(h,z)||D(h,z)>basicAttackRange(h,z))throw Error('actual stock attack target unavailable');
      clearAttack();route=[];target=null;const prev=h.sequence??0;lockAttack(z);act('hit');if((h.sequence??0)===prev)throw Error('stock hit command did not start attack');
      const start=time,period=h.period,seq=h.sequence;
      if(support()){clearAttack();return {time:start,period,sequence:seq,target:z.name,hp:z.hp,visualContact:h.visualContact,legal:true};}
      clearAttack();while(time<start+period&&alive(h))q.step();
     }throw Error('no eligible genuine support sequence within bounded attempts');
    },id);
    for(const fraction of [.28,.50,.74]){await p.evaluate(t=>{const q=window.__motionQA;while(time<t&&alive(q.state.h)&&!over)q.step();},c.strike.time+c.strike.period*fraction);c.frames.push(await frame(id,'strike-'+String(Math.round(fraction*100))));}
    await p.evaluate(t=>{const q=window.__motionQA;while(time<t&&alive(q.state.h)&&!over)q.step();},c.strike.time+c.strike.period+.04);
    c.actualHits=await p.evaluate(t=>{const q=window.__motionQA;return q.hits.filter(x=>x.attacker===heroStyle(q.state.h)&&x.time>=t);},c.strike.time);
    const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),finite=x=>x.every(Number.isFinite),hitRows=c.frames.filter(f=>f.label.startsWith('strike-')),walkRows=c.frames.filter(f=>f.label.startsWith('walk-'));
    c.gates.native=c.frames.every(f=>f.native&&f.rig.enabled&&f.rig.ownerEnabled&&f.rig.skinBones>=15&&f.rig.vertices>0&&f.backend==='WebGL'&&f.riggedHeroes===10&&f.rig.bones.length>=4&&f.rig.bones.every(b=>finite(b.world)));
    c.gates.walk=dist(c.walk.start,c.walk.after)>5&&walkRows.length===2&&Math.hypot(walkRows[1].actor.x-walkRows[0].actor.x,walkRows[1].actor.y-walkRows[0].actor.y)>2&&walkRows.some(f=>f.rig.groups.some(g=>/walk|jog|sprint|run/i.test(g.name)));
    c.gates.stop=c.stop.alive&&c.stop.route===0&&dist(c.stop.end,c.stop.after)<1;
    c.gates.turn=Math.abs(Math.atan2(Math.sin(c.turn.newAngle-c.turn.old),Math.cos(c.turn.newAngle-c.turn.old)))>.4;
    c.gates.strike=hitRows.length===3&&hitRows.every(f=>f.actor.sequence===c.strike.sequence&&f.actor.strike>0&&f.rig.groups.some(g=>/attack|sword|slash|spin|strike/i.test(g.name)));
    c.gates.stockDamage=c.actualHits.some(h=>h.target===c.strike.target&&h.before>h.after&&h.sameSpace&&h.los&&!h.protect&&h.targetTeam!==h.team);
    if(id===5||id===6){
     const eligible=id===5?(c.strike.sequence-1)%3<=1:(c.strike.sequence-1)%3===0;
     c.gripMetrics=hitRows.map(f=>({time:f.time,phase:1-f.actor.strike/f.actor.period,...f.grip}));
     // Transparent diagnostic bands, not artistic acceptance. Wrist pivots
     // (not weighted skin palms); report actual distances and grip span.
     c.gates.actualGripWitness=eligible&&hitRows.every(f=>f.grip?.enabled&&f.grip.span>0&&Number.isFinite(f.grip.supportRatio)&&f.grip.primaryRatio<.25)&&hitRows.some(f=>f.grip.supportRatio<=.50);
     const lengths=c.gripMetrics.flatMap(g=>g.arms??[]);c.gripLengthDeviation=lengths.length?Math.max(...[-1,1].map(i=>{const a=lengths.filter(z=>z.side===i);return Math.max(...['upper','lower'].map(k=>Math.max(...a.map(z=>z[k]))-Math.min(...a.map(z=>z[k]))));})):null;
     c.gates.armLengthsStable=Number.isFinite(c.gripLengthDeviation)&&c.gripLengthDeviation<.25;
    }else c.gates.nativeWeapon=hitRows.every(f=>f.nativeWeapon?.enabled&&f.nativeWeapon.world.every(Number.isFinite));
   }catch(e){c.errors.push(e.stack||e.message);}save(r);
  }
  // Observational natural lifecycle: restore controlled stations, let real bot
  // logic progress. No deliberate kill, setHP, synthetic death or respawn.
  await p.evaluate(()=>window.__motionQA.restore());
  const observed=new Map();
  for(let n=0;n<72;n++){
   const event=await p.evaluate(seen=>{const q=window.__motionQA;for(let j=0;j<120&&!over;j++){const before=new Map(heroes.filter(h=>[0,1,5,6].includes(heroStyle(h))).map(h=>[heroStyle(h),{alive:alive(h),hp:h.hp}]));q.step(1,true);for(const h of heroes.filter(h=>before.has(heroStyle(h)))){const id=heroStyle(h),prev=before.get(id),aliveNow=alive(h);if(prev.alive===aliveNow)continue;const type=aliveNow?'respawn':'death',key=id+'-'+type;if(seen.includes(key)||type==='respawn'&&!seen.includes(id+'-death'))continue;return {id,type,time,before:prev.hp,after:h.hp,x:h.x,y:h.y,motion:h.motion,fallEnd:h.fallEnd??null,spawnEnd:h.spawnEnd??null,resp:h.resp??null};}}return {time,over};},[...observed.keys()]);
   if(event.type){const key=event.id+'-'+event.type;observed.set(key,event);
    const previous=await p.evaluate(id=>{const h=heroes.find(a=>heroStyle(a)===id),old={side,free:cameraFree,focus:{...cameraFocus},cam:{x:cam.x,y:cam.y},zoom:cameraZoom,goal:cameraGoal};side=h.team;setThirdPerson(false);cameraFree=true;cameraFocus={x:h.x,y:h.y};Object.assign(cam,{x:h.x,y:h.y});rememberPose(cam);cameraZoom=cameraGoal=1;return old;},event.id);
    try{const f=await frame(event.id,'natural-'+event.type);event.frames=[f];event.stockLifecycle=event.type==='death'?event.before>0&&event.after<=0&&f.actor.hp<=0&&f.actor.fallEnd>f.time&&f.rig.enabled:event.before<=0&&event.after>0&&f.actor.hp>0&&f.actor.spawnEnd>f.time&&f.rig.enabled;}catch(e){event.captureError=e.message;}
    finally{await p.evaluate(old=>{side=old.side;cameraFree=old.free;cameraFocus=old.focus;Object.assign(cam,old.cam);rememberPose(cam);cameraZoom=old.zoom;cameraGoal=old.goal;},previous);}
    r.lifecycle.push(event);save(r);
   }
   if(event.over||[5,6].every(id=>observed.has(id+'-death')&&observed.has(id+'-respawn')))break;
  }
  r.lifecycleCoverage=[0,1,5,6].map(id=>({id,death:observed.has(id+'-death'),respawn:observed.has(id+'-respawn'),nativePair:r.lifecycle.filter(e=>e.id===id&&e.frames?.length===1&&e.stockLifecycle===true).length===2}));
  r.lifecycleStatus=r.lifecycleCoverage.filter(x=>[5,6].includes(x.id)).every(x=>x.death&&x.respawn&&x.nativePair)?'OBSERVED_REVIEW_PENDING':'HOLD_MISSING_NATURAL_LIFECYCLE_WITNESS';
  r.status=r.cases.length===4&&r.cases.every(c=>!c.errors.length&&Object.values(c.gates).every(Boolean))?'MOTION_DIAGNOSTIC_PASS_ART_PENDING':'HOLD';
 }catch(e){r.errors.push(e.stack||e.message);r.status='HOLD';}
 finally{if(setup)await p.evaluate(()=>window.__motionQA?.finish()).catch(()=>{});}
 save(r);return r;
}
