// Distinct draw-phase witness after the previous fixture observed restored bones.
// Exact Babylon 9.39.0: afterDrawPhase follows renderingManager.render, precedes
// scene afterRender (classic-motion style.restore). Raw cached draw matrices only.
import {writeFileSync,readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {join} from 'node:path';
const sha=b=>createHash('sha256').update(b).digest('hex');
export async function captureDrawPhase(p,out,commit,save=()=>{}){
 const r={scope:' actual drawn pose via afterDrawPhase and original afterRender PNG, paired restored-local witness; isolated stock keyboard release for unfinished stop/gait only; no runtime edits, no pose forcing, no lifecycle/turn/full-match repeat',commit,gait:[],grip:[],errors:[]};let setup=false;
 async function frame(id,label){
  const meta=await p.evaluate(({id,label})=>{
   const q=window.__motionQA,s=q.scene,B=BABYLON,h=heroes.find(a=>heroStyle(a)===id),root=s.getTransformNodeByName('custom-hero-'+id),weapon=s.getMeshByName(id===5?'classic-weapon-oni':id===6?'classic-weapon-zhnec':'__none__');
   if(!root||!h)throw Error('actual custom hero absent');
   const owners=root.getChildMeshes(false).filter(m=>m.skeleton&&m.getTotalVertices()>0&&!m.name.includes('SakuraGlaive')),owner=weapon?weapon._transformToBoneReferal:owners[0];
   if(!owner||!owners.includes(owner))throw Error('actual mounted owner not among current rig meshes');
   const sk=owner.skeleton,main=sk.bones.find(b=>b.name==='hand1'),off=sk.bones.find(b=>b.name==='hand-1'),pair=!!weapon;
   if(pair&&(!main||!off||weapon.parent!==main||weapon._transformToBoneReferal!==owner))throw Error('weapon parent/owner mismatch');
   const V=B.Vector3,dist=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i])),matdiff=(a,b)=>a&&b?Math.max(...a.map((v,i)=>Math.abs(v-b[i]))):Infinity,raw=m=>Array.from(m?._worldMatrix?.m||[]),locals=()=>sk.bones.filter(b=>/shoulder|elbow|hand|arm|wrist/i.test(b.name)).map(b=>({name:b.name,quat:b._localRotation?.asArray()??null,needsCompose:b._needToCompose??null,needsDecompose:b._needToDecompose??null}));
   const drawRows=[];let drawn=null,restored=null,png=null;
   const observeMesh=m=>m.onAfterRenderObservable.add(()=>{drawRows.push({id:m.uniqueId,pass:s.getEngine().currentRenderPassId,matrix:raw(m),renderId:s.getRenderId()});});
   const observers=[[owner,observeMesh(owner)]];if(weapon)observers.push([weapon,observeMesh(weapon)]);
   const drawObs=s.onAfterDrawPhaseObservable.add(()=>{
    if(drawn)return;
    const pass=s.getEngine().currentRenderPassId,camera=s.activeCamera;
    // Read matrices as actually prepared/used, never call prepare(),
    // computeWorldMatrix(), computeAbsoluteMatrices(), or getAbsolutePosition().
    const om=raw(owner),wm=weapon?raw(weapon):null;
    if(om.length!==16||!Array.isArray(om))throw Error('prepared owner matrix absent');
    const mp=owner._worldMatrix,V0=V.Zero(),palette=sk.needInitialSkinMatrix?owner._bonesTransformMatrices:sk._transformMatrices;
    const armNames=['shoulder-1','elbow-1','hand-1','shoulder1','elbow1','hand1'],bones=sk.bones.filter(b=>armNames.includes(b.name)||/foot|ankle|hand|wrist|arm/i.test(b.name)).map(b=>{
     const fm=b.getFinalMatrix(),world=V.TransformCoordinates(V.TransformCoordinates(V0,fm),mp).asArray(),index=b._index===null?sk.bones.indexOf(b):b._index;
     let paletteError=null;if(palette&&Number.isInteger(index)&&index>=0){const expected=new Float32Array(16);b.getAbsoluteInverseBindMatrix().multiplyToArray(fm,expected,0);paletteError=matdiff(Array.from(expected),Array.from(palette.slice(index*16,index*16+16)));}
     return {name:b.name,world,final:Array.from(fm.m),paletteError,index};
    });
    const by=Object.fromEntries(bones.map(b=>[b.name,b])),groups=s.animationGroups.filter(g=>g.isStarted&&g.targetedAnimations.some(a=>sk.bones.includes(a.target)||sk.bones.some(b=>b.getTransformNode()===a.target))).map(g=>({name:g.name,frame:g.animatables?.[0]?.masterFrame??null,weight:g.animatables?.[0]?.weight??null}));
    const ownerDraw=drawRows.filter(x=>x.id===owner.uniqueId&&x.pass===pass).at(-1),weaponDraw=weapon?drawRows.filter(x=>x.id===weapon.uniqueId&&x.pass===pass).at(-1):null;
    let grip=null;if(pair){const primary=V.TransformCoordinates(V0,weapon._worldMatrix).asArray(),secondary=V.TransformCoordinates(new V(-8,0,0),weapon._worldMatrix).asArray(),span=dist(primary,secondary),mainGap=dist(primary,by.hand1.world),supportGap=dist(secondary,by['hand-1'].world);grip={span,primary,secondary,mainGap,supportGap,mainRatio:mainGap/span,supportRatio:supportGap/span,armLengths:[-1,1].map(i=>({side:i,upper:dist(by['shoulder'+i].world,by['elbow'+i].world),lower:dist(by['elbow'+i].world,by['hand'+i].world)})),armsPaletteError:Math.max(...armNames.map(n=>by[n]?.paletteError??Infinity)),matchedOwner:weapon.parent===main&&weapon._transformToBoneReferal===owner,weaponWorld:wm,weaponDrawError:matdiff(weaponDraw?.matrix,wm)}}
    drawn={time,renderClock,pass,camera:camera.uniqueId,cameraPass:camera.renderPassId??null,renderId:s.getRenderId(),owner:{id:owner.uniqueId,name:owner.name,enabled:owner.isEnabled(),visible:owner.isVisible,vertices:owner.getTotalVertices(),bones:sk.bones.length,world:om,drawError:matdiff(ownerDraw?.matrix,om)},weapon:weapon?{id:weapon.uniqueId,name:weapon.name,enabled:weapon.isEnabled(),parent:weapon.parent.name,referal:weapon._transformToBoneReferal.uniqueId}:null,drawRows:drawRows.slice(),groups,bones,locals:locals(),grip,skeletonDirty:sk._isDirty,actor:{x:h.x,y:h.y,angle:h.angle,hp:h.hp,walk:h.walk>time,strike:h.strikeEnd-time,period:h.period??null,sequence:h.sequence??0,motion:h.motion??null,motionUntil:h.motionUntil??null,driveX:h.driveX??0,driveY:h.driveY??0},backend:modernRenderer.info().api,rigs:modernRenderer.info().riggedHeroes};
   });
   // Classical personality restore is already registered. This callback is
   // added last: compare raw local quaternion state, not a recomputed world.
   const afterObs=s.onAfterRenderObservable.addOnce(()=>{restored={time,renderClock,locals:locals(),skeletonDirty:sk._isDirty,ownerWorld:raw(owner),weaponWorld:weapon?raw(weapon):null};const canvas=s.getEngine().getRenderingCanvas();png={image:canvas.toDataURL('image/png').split(',')[1],resolution:[canvas.width,canvas.height]};});
   try{q.draw()}finally{s.onAfterDrawPhaseObservable.remove(drawObs);s.onAfterRenderObservable.remove(afterObs);for(const [m,o] of observers)m.onAfterRenderObservable.remove(o)}
   if(!drawn||!restored||!png)throw Error('genuine draw / restored pair absent');
   if(Math.abs(drawn.time-drawn.renderClock)>1e-6||Math.abs(restored.time-drawn.time)>1e-6)throw Error('stock draw clock mismatch');
   const afterBy=Object.fromEntries(restored.locals.map(b=>[b.name,b.quat])),localChanges=drawn.locals.filter(b=>b.quat&&afterBy[b.name]).map(b=>({name:b.name,delta:Math.min(dist(b.quat,afterBy[b.name]),dist(b.quat,afterBy[b.name].map(v=>-v)))}));
   return {id,label,version:CLASSIC_RELEASE,lab:CLASSIC_LAB_BUILD,drawn,restored,localChanges,...png};
  },{id,label});
  const {image,...row}=meta,name='drawphase-'+id+'-'+label+'.png',b=Buffer.from(image,'base64');writeFileSync(join(out,name),b);if(b.readUInt32BE(16)!==row.resolution[0]||b.readUInt32BE(20)!==row.resolution[1])throw Error('PNG dimensions');
  const hudName='drawphase-'+id+'-'+label+'-hud.png';await p.screenshot({path:join(out,hudName),animations:'allow'});const hb=readFileSync(join(out,hudName));return {...row,name,sha256:sha(b),native:true,hud:{name:hudName,sha256:sha(hb),resolution:[hb.readUInt32BE(16),hb.readUInt32BE(20)]}};
 }
 const actorState=()=>p.evaluate(()=>({time,x:player.x,y:player.y,hp:player.hp,alive:alive(player),walk:player.walk>time,route:route.length,keys:{...keys},joy:{...joy},drive:[player.driveX??0,player.driveY??0],strike:player.strikeEnd-time,motionUntil:player.motionUntil??null}));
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

  // Actual isolated no-input deceleration (old route goal remained occupied).
  // Only previously missing stops 5/6/0 and ID1 uninterrupted movement are assessed.
  for(const id of [5,6,0,1]){
   const c={id,frames:[],gates:{},errors:[]};r.gait.push(c);let key=null;
   try{
    c.station=await p.evaluate(id=>{
     const q=window.__motionQA;q.restore();const h=heroes.find(a=>heroStyle(a)===id);if(!h||!alive(h))throw Error('hero unavailable');q.state={h,original:{x:h.x,y:h.y,angle:h.angle}};
     player=h;side=h.team;selected=id;clearAttack();route=[];target=null;joy.x=joy.y=0;setThirdPerson(false);cameraZoom=cameraGoal=1;returnCamera();q.draw();
     // Wait actual stock action finishes rather than clearing motion/cooldown.
     for(let i=0;i<120&&alive(h)&&((h.strikeEnd??0)>time||(h.motionUntil??0)>time||(h.recoilUntil??0)>time);i++)q.step();
     if(!alive(h)||(h.strikeEnd??0)>time||(h.motionUntil??0)>time||(h.recoilUntil??0)>time)throw Error('no uninterrupted neutral action window');
     const base=bases[h.team],origins=[{x:h.x,y:h.y}];
     for(const radius of [180,240,300])for(let j=0;j<24;j++){const a=j*Math.PI/12;origins.push({x:base.x+radius*Math.cos(a),y:base.y+radius*Math.sin(a)})}
     const directions=[['d',1,0],['a',-1,0],['w',0,-1],['s',0,1]];
     let chosen=null;
     const threats=heroes.filter(a=>a!==h&&alive(a)).concat(camps.filter(alive),bosses.filter(alive),minions.filter(alive));
     for(const origin of origins){for(const [key,x,y] of directions){const v=moveVector(x,y),n=Math.hypot(v.x,v.y);if(n<.01)continue;const end={x:origin.x+v.x*135/n,y:origin.y+v.y*135/n};if(!free(origin.x,origin.y,heroRadius(h))||!free(end.x,end.y,heroRadius(h))||!direct(origin,end,heroRadius(h))||inCover(origin)||inCover(end))continue;if(threats.some(z=>segmentDist(z,origin,end)<(z.kind==='hero'?100:120))||towers.some(z=>z.team!==h.team&&alive(z)&&segmentDist(z,origin,end)<235))continue;chosen={key,origin,end};break}if(chosen)break}
     if(!chosen)throw Error('no isolated legal stock movement corridor');
     const relocated=Math.hypot(h.x-chosen.origin.x,h.y-chosen.origin.y)>1e-6;
     Object.assign(h,chosen.origin);rememberPose(h);returnCamera();rememberPose(cam);q.draw();
     return {...chosen,relocated,time,mode:'controlled legal corridor; real keyboard movement/release, no direct movement after station'};
    },id);key=c.station.key;
    c.before=await actorState();await p.keyboard.down(key);try{await p.evaluate(()=>window.__motionQA.step(12));c.walkOne=await actorState();c.frames.push(await frame(id,'walk-a'));await p.evaluate(()=>window.__motionQA.step(10));c.walkTwo=await actorState();c.frames.push(await frame(id,'walk-b'));}finally{await p.keyboard.up(key);key=null;}
    c.released=await actorState();await p.evaluate(()=>window.__motionQA.step(36));c.stopA=await actorState();await p.evaluate(()=>window.__motionQA.step(12));c.stopB=await actorState();c.frames.push(await frame(id,'stop'));
    const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),walks=c.frames.slice(0,2),stop=c.frames[2].drawn;
    c.gates.stockInput=c.walkOne.keys[c.station.key]===true&&c.walkTwo.keys[c.station.key]===true&&!c.released.keys[c.station.key]&&c.released.route===0&&Math.hypot(c.released.joy.x,c.released.joy.y)<.01;
    c.gates.displacement=dist(c.before,c.walkOne)>5&&dist(c.walkOne,c.walkTwo)>5;
    c.gates.genuineDraw=walks.every(f=>f.drawn.owner.drawError<1e-5&&f.drawn.owner.enabled&&f.drawn.backend==='WebGL'&&f.drawn.rigs===10)&&stop.owner.drawError<1e-5;
    if(id===1)c.gates.uninterruptedWalk=walks.every(f=>f.drawn.actor.strike<=0&&f.drawn.groups.some(g=>/Walk|Jog|Sprint|Run/i.test(g.name)&&(g.weight===null||g.weight>.05)));
    else c.gates.noInputStop=c.stopB.alive&&c.stopA.route===0&&c.stopB.route===0&&!Object.values(c.stopB.keys).some(Boolean)&&Math.hypot(...c.stopB.drive)<.5&&dist(c.stopA,c.stopB)<.5&&!c.stopB.walk&&stop.groups.some(g=>/Idle|Ready|Inspect/i.test(g.name)&&(g.weight===null||g.weight>.05));
   }catch(e){c.errors.push(e.stack||e.message);}finally{if(key)await p.keyboard.up(key).catch(()=>{});}save(r);
  }
  // Only 5/6 grip phases are repeated, because the old afterRender measurement
  // mixed restored local bones with drawn prop. Earlier stock damage, turn and
  // full matches remain prior evidence; genuine stock attack still required.
  for(const id of [5,6]){
   const c={id,frames:[],gates:{},errors:[]};r.grip.push(c);
   try{
    c.station=await p.evaluate(id=>{
     const q=window.__motionQA;q.restore();const h=heroes.find(a=>heroStyle(a)===id);if(!h||!alive(h))throw Error('hero unavailable');q.state={h,original:{x:h.x,y:h.y,angle:h.angle}};
     player=h;side=h.team;selected=id;clearAttack();route=[];target=null;joy.x=joy.y=0;setThirdPerson(false);cameraZoom=cameraGoal=1;returnCamera();
     const damage=damageForPlayer(),isolation=z=>Math.min(9999,...heroes.filter(a=>a!==h&&alive(a)).map(a=>D(z,a))),options=camps.filter(z=>alive(z)&&!z.returning&&!q.used.has(z)&&targetLegal(z)&&z.hp>=damage*2).sort((a,b)=>Math.min(400,isolation(b))-Math.min(400,isolation(a))||D(h,a)-D(h,b));let found=null;
     for(const z of options){const reach=basicAttackRange(h,z);for(const d of [Math.min(107,reach*.70),Math.min(130,reach*.82),Math.min(84,reach*.58)]){for(let k=0;k<32;k++){const a=k*Math.PI/16,pos={x:z.x-d*Math.cos(a),y:z.y-d*Math.sin(a),angle:a};if(!free(pos.x,pos.y,heroRadius(h))||!lineClear(pos,z)||inCover(pos)||heroes.some(o=>o!==h&&alive(o)&&D(o,pos)<100))continue;found={z,pos};break}if(found)break}if(found)break}
     if(!found)throw Error('actual stock neutral station unavailable');const {z,pos}=found;q.state.z=z;q.used.add(z);Object.assign(h,pos);rememberPose(h);returnCamera();rememberPose(cam);q.draw();return {pos,neutral:{name:z.name,x:z.x,y:z.y,hp:z.hp},damage,reach:basicAttackRange(h,z),legal:targetLegal(z)&&lineClear(h,z)&&D(h,z)<=basicAttackRange(h,z)};
    },id);
    if(!c.station.legal)throw Error('genuine station not legal');
    c.frames.push(await frame(id,'pre-strike'));
    c.strike=await p.evaluate(id=>{
     const q=window.__motionQA,{h,z}=q.state,eligible=()=>id===5?((h.sequence||1)-1)%3<=1:((h.sequence||1)-1)%3===0;
     for(let i=0;i<4;i++){for(let k=0;k<120&&alive(h)&&h.cd>time;k++)q.step();if(!alive(h)||!targetLegal(z)||!lineClear(h,z)||D(h,z)>basicAttackRange(h,z))throw Error('stock target no longer legal');
      const prev=h.sequence??0;clearAttack();lockAttack(z);act('hit');if((h.sequence??0)===prev)throw Error('actual stock attack did not start');const t=time,period=h.period,sequence=h.sequence;clearAttack();if(eligible())return {time:t,period,sequence,actualTarget:z.name,actualRange:D(h,z),reach:basicAttackRange(h,z)};while(time<t+period&&alive(h))q.step();}
     throw Error('actual paired strike sequence not observed');
    },id);
    for(const fraction of [.28,.50,.74]) {await p.evaluate(t=>{const q=window.__motionQA;while(time<t&&alive(q.state.h)&&!over)q.step();},c.strike.time+c.strike.period*fraction);c.frames.push(await frame(id,'strike-'+String(Math.round(fraction*100))));}
    const rows=c.frames.slice(1),eligible=id===5?(c.strike.sequence-1)%3<=1:(c.strike.sequence-1)%3===0;
    c.gates.actualDrawPair=rows.length===3&&rows.every(f=>f.drawn.grip?.matchedOwner&&f.drawn.grip.weaponDrawError<1e-5&&f.drawn.owner.drawError<1e-5&&f.drawn.grip.armsPaletteError<1e-4&&f.drawn.weapon.enabled&&f.drawn.owner.enabled&&f.drawn.rigs===10&&f.drawn.backend==='WebGL'&&f.drawn.actor.sequence===c.strike.sequence&&f.drawn.actor.strike>0&&f.restored.time===f.drawn.time);
    // Identical grip diagnostic thresholds, but actual draw-synchronous pose.
    c.gates.actualGripWitness=eligible&&rows.every(f=>Number.isFinite(f.drawn.grip?.supportRatio)&&f.drawn.grip.span>0&&f.drawn.grip.mainRatio<.25)&&rows.some(f=>f.drawn.grip.supportRatio<=.50);
    c.metrics=rows.map(f=>({time:f.drawn.time,phase:1-f.drawn.actor.strike/f.drawn.actor.period,...f.drawn.grip,restoredLocalChanges:f.localChanges,restoredDirty:f.restored.skeletonDirty}));
    const lengths=c.metrics.flatMap(m=>m.armLengths??[]);c.armLengthDeviation=lengths.length?Math.max(...[-1,1].map(i=>{const a=lengths.filter(z=>z.side===i);return Math.max(...['upper','lower'].map(k=>Math.max(...a.map(z=>z[k]))-Math.min(...a.map(z=>z[k]))));})):null;
    c.gates.armLengthsStable=Number.isFinite(c.armLengthDeviation)&&c.armLengthDeviation<.25;
   }catch(e){c.errors.push(e.stack||e.message);}save(r);
  }
  r.prior={run:53287124268,artifact:18461910881,zipSHA256:'914930311b9f05b1128a139656547ccef05ac9e23ba1d4660ed444541259e475',status:'HOLD original afterRender grip and incomplete movement; earlier actual turn/strike/damage all four preserved, no regrade',lifecycle:'ID6 actual stock pair independently verified, ID5/0/1 unobserved HOLD',camera:'all 7 actual trusted drag gates pass, no repeat'};
  const pass=c=>!c.errors.length&&Object.values(c.gates).length>0&&Object.values(c.gates).every(Boolean);
  r.status=r.gait.length===4&&r.gait.every(pass)&&r.grip.length===2&&r.grip.every(pass)?'DRAW_PHASE_GRIP_AND_MISSING_GAIT_PASS_ART_LIFECYCLE_PENDING':'HOLD';
 }catch(e){r.errors.push(e.stack||e.message);r.status='HOLD';}
 finally{if(setup)await p.evaluate(()=>window.__motionQA?.finish()).catch(()=>{});save(r);}
 return r;
}
