import {writeFileSync,readFileSync} from 'node:fs';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
const sha=b=>createHash('sha256').update(b).digest('hex');
export async function capturePhase9Water(p,output,head,scale,stationPin=null){
 const r={scope:'Paired legal dry-bank stock Oni cast; water-only instance scale, no runtime source override, no physical device claim',head,frames:[],errors:[],gates:{}};
 try{
 await p.exposeBinding('__qaWaterHud',async (_source,name)=>{if(!/^river-(warning|early|mid|late)$/.test(name))throw Error('unexpected HUD frame');await p.screenshot({path:join(output,name+'-hud.png')});return true});
 const data=await p.evaluate(async ({scale,stationPin})=>{
  const B=BABYLON,canvas=$('artScene'),scene=B.Engine.Instances.flatMap(e=>e.scenes).find(s=>!s.isDisposed&&s.getEngine().getRenderingCanvas()===canvas);
  if(!scene||!active3D||player.i!==3||player.team!==0||kickoffActive()||paused||player.ult>time||!window.premiumEffectFactoryInspect)throw Error('actual 190 Oni unavailable');
  const engine=scene.getEngine(),frames=[],nav=()=>{const q=[];for(let x=100;x<=2900;x+=100)for(let y=100;y<=2900;y+=100)q.push([free(x,y,heroRadius(player)),!!inCover({x,y})]);return q};
  let station=null;const candidates=[];
  for(let x=250;x<=2750;x+=35)for(let y=250;y<=2750;y+=35){
   if(!free(x,y,heroRadius(player))||inCover({x,y})||river.blocked(x,y))continue;
   const p=river.stream((x+y)*.5),d=Math.hypot(p.x-x,p.y-y);
   if(d<70||d>155||!river.blocked(p.x,p.y)||river.bridges.some(b=>Math.hypot(b.x-p.x,b.y-p.y)<175)||heroes.some(h=>h!==player&&alive(h)&&D(h,{x,y})<320))continue;
   candidates.push({x,y,p:[p.x,p.y],d,yaw:Math.atan2(p.y-y,p.x-x),dist:Math.hypot(player.x-x,player.y-y)});
  }
  candidates.sort((a,b)=>a.dist-b.dist);station=stationPin?candidates.find(q=>q.x===stationPin.x&&q.y===stationPin.y):candidates[0];if(!station)throw Error('no legal dry bank with isolated channel');
  const old={paused,freezeUntil,accumulator,animations:scene.animationsEnabled,orbit,yaw,ca,sa,tilt,tiltGoal};
  const step=()=>{for(const h of heroes)rememberPose(h);for(const m of minions)rememberPose(m);for(const b of camps.concat(bosses))if(b.species){rememberPose(b);b.lastTravel=b.travel}rememberPose(cam);if(pet.summoned)rememberPose(pet);update(tickDuration)};
  const witness=f=>{
   const mesh=scene.getMeshByName('river of lanterns'),effect=mesh?.subMeshes?.[0]?.effect??mesh?.subMeshes?.[0]?._drawWrapper?.effect;
   const defs=effect?.defines||'',fragment=effect?.getFragmentShaderSource?.()||effect?._fragmentSourceCode||'';
   const water={active:!!mesh?.isEnabled(),tide:mesh?.metadata?.nextTide===true,rich:/#define LC_SMART_RIVER_RICH(?:\s|$)/.test(defs),focal:/#define LC_FOCAL_DEPTH(?:\s|$)/.test(defs),reflection:fragment.includes('lcReflection'),field:mesh?.isVerticesDataPresent('lcRiverField')===true,ready:effect?._isReady===true};
   const vertices=mesh?.getVerticesData('position')||[],indices=mesh?.getIndices()||[],world=mesh?.getWorldMatrix(),v=[];
   for(let n=0;n<vertices.length;n+=3){const p=B.Vector3.TransformCoordinates(new B.Vector3(...vertices.slice(n,n+3)),world);v.push([p.x,p.y,p.z])}
   const levelAt=(x,z)=>{for(let j=0;j<indices.length;j+=3){const [a,b,c]=indices.slice(j,j+3).map(k=>v[k]);if(!a||!b||!c)continue;const d=(b[2]-c[2])*(a[0]-c[0])+(c[0]-b[0])*(a[2]-c[2]);if(Math.abs(d)<1e-9)continue;const u=((b[2]-c[2])*(x-c[0])+(c[0]-b[0])*(z-c[2]))/d,w=((c[2]-a[2])*(x-c[0])+(a[0]-c[0])*(z-c[2]))/d,t=1-u-w;if(Math.min(u,w,t)>=-1e-6)return a[1]*u+b[1]*w+c[1]*t}return null};
   const blue=scene.meshes.find(m=>m.material?.name==='blue-bolts'),n=blue?.thinInstanceCount||0,rows=[];
   for(let i=0;i<n;i++){const q=blue._thinInstanceDataStorage.matrixData.slice(i*16,i*16+16);rows.push({x:q[12],y:q[13],z:q[14],sx:Math.hypot(...q.slice(0,3)),sy:Math.hypot(...q.slice(4,7)),sz:Math.hypot(...q.slice(8,11)),wet:river.blocked(q[12],q[14]),bridge:river.bridges.some(b=>Math.hypot(b.x-q[12],b.y-q[14])<90)})}
   const waves=[],sprays=[],age=f.max-f.life-f.windup,p=river.stream((f.a.x+f.a.y)*.5);
   const dx=p.x-f.a.x,dz=p.y-f.a.y,d=Math.hypot(dx,dz);
   if(age>0&&age<.5&&d<f.reach&&(!f.cone||dx*Math.cos(f.angle)+dz*Math.sin(f.angle)>=.2*d)){
    const u=age*2,r=3+24*Math.sqrt(u);
    for(let i=0;i<10;i++){const a=i*Math.PI*.2,inner=i%2===1,rad=inner?r*(.42+.32*u):r,x=p.x+rad*Math.cos(a)+u*6,z=p.y+rad*Math.sin(a)+u*6,level=levelAt(x,z);if(level===null||!river.blocked(x,z)||river.bridges.some(b=>Math.hypot(b.x-x,b.y-z)<90))continue;
     const rise=4*u*(1-u),height=inner?.45+(6+5*Math.sin(i*2.2)**2)*rise:.6+Math.sin(Math.PI*u)*1.2,sx=(inner?.65:.8)*(1-u)*scale,sy=inner?.45+1.75*rise:.4,sz=inner?.65*(1-u):rad*.45;
     const row=rows.find(q=>Math.hypot(q.x-x,q.z-z)<.15&&Math.abs(q.y-level-height)<.15&&Math.abs(q.sx-sx)<.03&&Math.abs(q.sy-sy)<.03&&Math.abs(q.sz-sz)<.03);
     if(row)(inner?sprays:waves).push({...row,level,age,angle:a,source:[f.a.x,f.a.y]});
    }
   }
   return {water,waves,sprays,age,phase:window.ClassicDayNight?.sample(time,window.classicHUD?.dayNight||'dynamic')?.audioNight??null,view:{zoom:cameraZoom,cam:[cam.x,cam.y],angle:yaw,tilt,player:[player.x,player.y],resolution:[canvas.width,canvas.height]},source:[f.a.x,f.a.y],waterPoint:[p.x,p.y],reach:f.reach,blue:{id:blue?.uniqueId,material:blue?.material?.uniqueId,n,materialName:blue?.material?.name,alpha:blue?.material?.alpha,rows},draws:engine._drawCalls.current,indices:scene.getActiveIndices(),pool:modernRenderer.info().jungleDebrisPool};
  };
  const capture=async (name,f)=>{paused=true;scene.animationsEnabled=false;let got;const obs=scene.onAfterRenderObservable.addOnce(()=>{got={name,image:canvas.toDataURL('image/png').split(',')[1],time,clock:renderClock,resolution:[canvas.width,canvas.height],native:true,backend:modernRenderer.info().api,...witness(f)}});try{drawFrame({})}finally{scene.onAfterRenderObservable.remove(obs);scene.animationsEnabled=old.animations}if(!got||got.clock!==got.time)throw Error('no actual stock river frame');await window.__qaWaterHud(name);if(time!==got.time||renderClock!==got.clock)throw Error('HUD advanced underlying stock clock');paused=false;frames.push(got)};
  try{
   freezeUntil=Number.MAX_SAFE_INTEGER;accumulator=0;if(time>2+tickDuration)throw Error('initial stock time exceeded paired 2s anchor');while(time<2-1e-8)step();if(!free(station.x,station.y,heroRadius(player))||inCover(station)||river.blocked(station.x,station.y)||heroes.some(h=>h!==player&&alive(h)&&D(h,station)<320))throw Error('station no longer legal at paired clock anchor');
   clearAttack();route=[];Object.assign(player,{x:station.x,y:station.y,angle:station.yaw});rememberPose(player);Object.assign(cam,{x:station.x,y:station.y});rememberPose(cam);cameraFree=false;setThirdPerson(false);cameraZoom=cameraGoal=.78;thirdPose=null;freezeUntil=Number.MAX_SAFE_INTEGER;accumulator=0;yaw=orbit;ca=Math.cos(yaw);sa=Math.sin(yaw);tilt=tiltGoal=clamp(tiltGoal,29-pitches[pitchChoice],73-pitches[pitchChoice]);
   const before=nav(),pool=modernRenderer.info().jungleDebrisPool,prior=new Set(fx);act('ult',station.yaw);
   const f=fx.find(f=>!prior.has(f)&&f.mode==='ultimate'&&f.style===3&&f.cone===true);if(!f||f.reach!==290||f.windup!==.18||f.max!==.75)throw Error('actual cast missing');
   const ability={cooldown:player.ult,castTime:time,actorState:heroes.map(h=>[h.i,h.team,h.x,h.y,h.hp,alive(h)]),reach:f.reach,windup:f.windup,max:f.max,legal:free(player.x,player.y,heroRadius(player)),warning:fx.find(q=>q.readability?.casterId===3)?.readability};
   await capture('river-warning',f);for(let i=0;i<18;i++)step();await capture('river-early',f);for(let i=0;i<8;i++)step();await capture('river-mid',f);for(let i=0;i<8;i++)step();await capture('river-late',f);
   return {station,ability,pool,navBefore:before,navAfter:nav(),frames};
  }finally{paused=old.paused;freezeUntil=old.freezeUntil;accumulator=old.accumulator;scene.animationsEnabled=old.animations;orbit=old.orbit;yaw=old.yaw;ca=old.ca;sa=old.sa;tilt=old.tilt;tiltGoal=old.tiltGoal}
 },{scale,stationPin});
 const {frames,...rest}=data;Object.assign(r,rest);
 for(const f of frames){const {image,...meta}=f,b=Buffer.from(image,'base64'),name=f.name+'.png';writeFileSync(join(output,name),b,{flag:'wx'});const hud=readFileSync(join(output,f.name+'-hud.png'));r.frames.push({...meta,name,sha256:sha(b),hud:{name:f.name+'-hud.png',sha256:sha(hud),resolution:[hud.readUInt32BE(16),hud.readUInt32BE(20)]}})}
 r.gates={poolEnabled:r.pool!=null&&Number.isInteger(r.pool.active)&&r.frames.every(f=>f.pool!=null&&Number.isInteger(f.pool.active)),
  actualCast:r.ability.legal&&r.ability.cooldown>r.ability.castTime&&r.ability.reach===290&&r.ability.warning?.reach===290,
  nav:r.navBefore.length===841&&JSON.stringify(r.navBefore)===JSON.stringify(r.navAfter),
  native:r.frames.length===4&&r.frames.every(f=>f.native&&f.backend==='WebGL'&&f.clock===f.time&&Object.values(f.water).every(Boolean)),
  actualWaves:r.frames.slice(1).every(f=>f.waves.length>0&&f.waves.every(q=>q.wet&&!q.bridge)),
  actualSprays:r.frames.slice(1).every(f=>f.sprays.length>0&&f.sprays.every(q=>q.wet&&!q.bridge)),
  sameBatch:r.frames.every(f=>f.blue.id===r.frames[0].blue.id&&f.blue.material===r.frames[0].blue.material),
  motion:r.frames.every((f,i)=>i===0||f.age>r.frames[i-1].age)};
 }catch(e){r.errors.push(String(e.stack||e))}
 r.status=Object.values(r.gates).length===8&&Object.values(r.gates).every(Boolean)&&!r.errors.length?'POOL_WATER_NATIVE_PASS':'HOLD';return r;
}
