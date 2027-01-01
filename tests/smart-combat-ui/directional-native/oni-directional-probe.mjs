// Actual controlled Oni native touch pilot, reuses existing Playwright/CDP runner.
// Source candidate a2b39b7e04fb32db5b70200d3991f55ccbc605db4a477826a548a1641e6e10fb.
// Require Chromium --enable-features=SyntheticPointerActions: a touchMove list
// releases only omitted touch ID, unlike touchEnd([]) which releases ALL.
// No HP, cooldown, simulation time, pending event, shop/economy or ability injection.
import assert from 'node:assert/strict';
import fs from 'node:fs';import path from 'node:path';import {createHash} from 'node:crypto';
const U='[data-skill=ult]',S='#stick',X='#ultimateAimCancel',EPS=1e-5;
const near=(a,b,e=EPS)=>Number.isFinite(a)&&Number.isFinite(b)&&Math.abs(a-b)<=e;
const angleNear=(a,b)=>Number.isFinite(a)&&Number.isFinite(b)&&Math.abs(Math.atan2(Math.sin(a-b),Math.cos(a-b)))<1e-5;
const point=(q,id)=>({x:q.x,y:q.y,id,radiusX:5,radiusY:5,force:.5});
const digest=b=>createHash('sha256').update(b).digest('hex');
async function center(p,selector){const b=await p.locator(selector).boundingBox();if(!b||b.width<1||b.height<1)throw Error('actual button not visible '+selector);return {x:b.x+b.width/2,y:b.y+b.height/2,w:b.width,h:b.height}}
async function saveFrame(p,d,name){const b=await p.screenshot({path:path.join(d,name+'.png')});return {name:name+'.png',sha256:digest(b),bytes:b.length,resolution:[b.readUInt32BE(16),b.readUInt32BE(20)]}}
const inspect=p=>p.evaluate(()=>{
 const q=ultimateAimGesture,t=$('ultimateAimCancel'),targets=window.__oniProbe?.targets||[],last=window.__oniProbe?.lastPreview;
 const a=ULTIMATES[player.team*5+player.i],p=heroEvolutionPreview(player,tacticsEnabled()?player.heroEvolution:'normal');
 return {time,actual:{lab:CLASSIC_LAB_BUILD,valid,idx,inMatch,over,backend:modernRenderer?.info()?.api,rigs:modernRenderer?.info()?.riggedHeroes,mode:modernRenderer?.info()?.cameraMode,hero:player.i,team:player.team,paused,kickoff:kickoffActive(),alive:alive(player),ready:ultimateAimReady()},
 player:{x:player.x,y:player.y,angle:player.angle,ult:player.ult,castUntil:player.castUntil??0,hp:player.hp},ability:{name:a.name,cone:a.cone,stockReach:a.r,stockDamage:a.damage,...p},
 camera:{yaw,thirdYaw,thirdPoseYaw:thirdPose?.yaw??null,pitch:pv.sin,zoom:cameraZoom},joy:{...joy},stickPointer,attackPointer,aim:q?{id:q.id,owner:q.owner===player,directional:q.directional,cancelled:q.cancelled,dragged:q.dragged,sx:q.sx,sy:q.sy,x:q.x,y:q.y,angle:ultimateAimDirection(q),expected:Math.hypot(q.x-q.sx,q.y-q.sy)>=10?(()=>{const v=moveVector(q.x-q.sx,q.y-q.sy);return Math.atan2(v.y,v.x)})():player.angle}:null,
 x:t?{hidden:t.hidden,latched:t.classList.contains('cancelled'),text:t.textContent,rect:(()=>{const b=t.getBoundingClientRect();return {x:b.x,y:b.y,w:b.width,h:b.height}})()}:null,preview:last||null,
 targets:targets.map(({role,hero:h})=>({role,id:h.i,x:h.x,y:h.y,hp:h.hp,range:D(player,h),visible:visibleTarget(h),hidden:hidden(h),line:lineClear(player,h),shield:h.shield??0})),
 pending:pendingHits.filter(h=>h.a===player&&h.ultimateCast?.index===3).map(h=>({team:h.b.team,id:h.b.i??null,kind:h.b.kind,amount:h.amount,range:h.range,at:h.at})),
 readiness:fx.filter(f=>f.readability?.casterId===3).map(f=>({...f.readability})),
 ultimateFx:fx.filter(f=>f.mode==='ultimate'&&f.style===3).map(f=>({a:f.a,angle:f.angle,reach:f.reach,cone:f.cone,windup:f.windup,life:f.life,max:f.max}))};
});
async function waitState(p,fn,ms=20000){let q;const end=Date.now()+ms;do{q=await inspect(p);if(fn(q))return q;await p.waitForTimeout(60)}while(Date.now()<end);throw Error('actual directional witness timeout: '+JSON.stringify(q).slice(0,1600))}
async function installObserver(p){return p.evaluate(()=>{
 if(window.__oniProbe)throw Error('duplicate native probe');const events=[],methods={},path=[];let lastPreview=null;
 const probe={events,targets:[],get lastPreview(){return lastPreview},clearPreview(){lastPreview=null}};
 // Observe actual Canvas2D path and fill after stock draw; same methods/args/returns.
 for(const name of ['beginPath','moveTo','lineTo','fill']){const original=g[name];methods[name]=original;g[name]=function(...a){
  const out=original.apply(this,a);
  if(name==='beginPath')path.length=0;
  if(name==='moveTo'||name==='lineTo')path.push([a[0],a[1]]);
  if(name==='fill'){
   const color=String(g.fillStyle).replace(/\s/g,''),q=ultimateAimGesture;
   if(q?.directional&&!q.cancelled&&q.dragged&&color.startsWith('rgba(82,224,220,')&&Math.abs(Number(color.slice(16,-1))-.075)<.006){
    const p=heroEvolutionPreview(player,tacticsEnabled()?player.heroEvolution:'normal'),v=moveVector(q.x-q.sx,q.y-q.sy),angle=Math.atan2(v.y,v.x);
    const expected=ClassicCombatReadability.sectorPoints({x:player.x,y:player.y,angle,reach:p.reach,cone:true},24),polygon=thirdPose?ClassicThirdCamera.clipPolygon(thirdPose,expected.map(z=>({x:z.x,y:z.y,z:(modernRenderer?.height?.(z.x,z.y)||0)+1})),CW,CH):expected.map(readabilityGroundPoint);
    const actual=path.map(a=>a.slice()),err=actual.length===polygon.length?Math.max(...actual.map((a,i)=>Math.hypot(a[0]-polygon[i].x,a[1]-polygon[i].y))):Infinity;
    lastPreview={pointer:q.id,mode:modernRenderer.info().cameraMode,angle,reach:p.reach,dx:q.x-q.sx,dy:q.y-q.sy,actual,expected:polygon.map(z=>[z.x,z.y]),maxProjectionError:err,fill:color,time,origin:{x:player.x,y:player.y},observed:performance.now()};
   }
  }
  return out;
 }}
 const types=['pointerdown','pointermove','pointerup','pointercancel','lostpointercapture','click'];
 const event=e=>{const a=e.target.closest?.('[data-skill=ult],#stick');if(a&&events.length<1000)events.push({type:e.type,id:e.pointerId??null,pointerType:e.pointerType??null,trusted:e.isTrusted,target:a.id||a.dataset.skill,x:e.clientX,y:e.clientY,wall:performance.now(),time,ult:player.ult,stickPointer,joy:{...joy}})};
 for(const t of types)document.addEventListener(t,event,true);
 probe.stop=()=>{for(const [k,f] of Object.entries(methods))g[k]=f;for(const t of types)document.removeEventListener(t,event,true);return events.slice()};window.__oniProbe=probe;return true;
})}
async function setCamera(p,third){await p.evaluate(third=>{cameraFree=false;overview=false;setThirdPerson(third);thirdYaw=thirdYawGoal=0;thirdPitch=8;thirdPose=null;cameraZoom=cameraGoal=.78;yaw=orbit=homeYaw;ca=Math.cos(yaw);sa=Math.sin(yaw);tilt=tiltGoal=0;pitchChoice=0;cam.x=player.x;cam.y=player.y;rememberPose(cam);window.__oniProbe.clearPreview();},third);
 await p.waitForFunction(third=>modernRenderer.info().cameraMode===(third?0:1)&&(!third||thirdPose&&Math.abs(thirdPose.yaw)<.001),third,{timeout:90000});}
const previewGate=q=>q.aim?.directional&&q.aim.dragged&&!q.aim.cancelled&&q.preview?.pointer===q.aim.id&&q.preview.mode===q.actual.mode&&q.preview.actual.length>=3&&q.preview.actual.length===q.preview.expected.length&&q.preview.maxProjectionError<.001&&angleNear(q.preview.angle,q.aim.angle)&&angleNear(q.aim.angle,q.aim.expected)&&near(q.preview.reach,q.ability.stockReach)&&near(q.preview.origin.x,q.player.x)&&near(q.preview.origin.y,q.player.y);
const noCast=(a,b)=>near(a.player.ult,b.player.ult)&&near(a.player.castUntil,b.player.castUntil)&&near(a.time,b.time)&&angleNear(a.player.angle,b.player.angle)&&b.pending.length===0&&b.readiness.length===a.readiness.length;
export async function probeOniDirectional(p,output,{candidate,readinessMs}={}){
 if(!/^[a-f0-9]{64}$/.test(candidate||''))throw Error('exact full route SHA required');fs.mkdirSync(output,{recursive:true});
 const r={scope:'Controlled actual .11.6 Oni native touch; no synthetic DOM events, no simulated damage/time. Existing simulation freeze only for geometric preview/queued cast witness, then ordinary natural update while remaining real finger moves.',candidate,readinessMs,checks:{},frames:[],observations:{},errors:[]};
 const save=()=>fs.writeFileSync(path.join(output,'oni-directional-receipt.json'),JSON.stringify(r,null,2));
 let c,held=false,savedFreeze=null;const shot=async name=>r.frames.push(await saveFrame(p,output,name));
 try{
  await p.waitForFunction(()=>!kickoffActive()&&inMatch&&!over&&!paused&&alive(player)&&player.ult<=time&&!assetLoading&&player.lv===1&&pendingHits.length===0, null,{timeout:90000});
  savedFreeze=await p.evaluate(()=>{if(idx!==0||player.i!==3||player.team!==0||!smartCombatAim||!smartCombatUI||player.lv!==1||pendingHits.length)throw Error('exact initial native Oni level1 scope');const f={freezeUntil,accumulator};freezeUntil=Number.MAX_SAFE_INTEGER;accumulator=0;return f});
  await installObserver(p);
  c=await p.context().newCDPSession(p);const send=(type,points)=>c.send('Input.dispatchTouchEvent',{type,touchPoints:points}),start=q=>send('touchStart',q),move=q=>send('touchMove',q),end=()=>send('touchEnd',[]),cancel=()=>send('touchCancel',[]);
  await setCamera(p,true);
  const u=await center(p,U),drag={x:u.x-80,y:u.y-20};
  assert.ok(drag.x>10&&drag.y>10);
  // Derive real legal controlled target positions along actual third camera
  // vector. Nonselected actor/camp/strategic units remain where game placed them.
  const placement=await p.evaluate(({dx,dy})=>{
   const v=moveVector(dx,dy),a=Math.atan2(v.y,v.x),dir={x:Math.cos(a),y:Math.sin(a)},enemy=heroes.filter(h=>h.team===1&&alive(h)&&h.hp>156&&!(h.shield>time)&&!(h.petBattleLevel>=5)).sort((a,b)=>a.i-b.i).slice(0,3);
   if(enemy.length!==3)throw Error('three actual healthy opponents missing');
   const rest=heroes.filter(h=>h!==player&&!enemy.includes(h)&&alive(h)).concat(minions.filter(alive));
   const strategic=towers.concat(bases,camps,bosses);
   const legal=(p,h)=>free(p.x,p.y,heroRadius(h))&&!inCover(p);
   const away=(p,rows,r)=>rows.every(z=>Math.hypot(z.x-p.x,z.y-p.y)>r);
   for(let x=480;x<=2520;x+=40)for(let y=480;y<=2520;y+=40){const from={x,y};if(!legal(from,player)||!away(from,rest,345)||!away(from,strategic,320))continue;
    const points=[170,-170,330].map(k=>({x:x+dir.x*k,y:y+dir.y*k}));
    if(points.some((p,i)=>!legal(p,enemy[i])||!lineClear(from,p)||!away(p,rest,180)||!away(p,strategic,130)))continue;
    Object.assign(player,from,{angle:0});rememberPose(player);cam.x=x;cam.y=y;rememberPose(cam);
    const roles=['inside','behind','beyond'];enemy.forEach((h,i)=>{Object.assign(h,points[i]);rememberPose(h);});window.__oniProbe.targets=enemy.map((hero,i)=>({role:roles[i],hero}));
    if(enemy.some(h=>!visibleTarget(h)||hidden(h)||!targetLegal(h)))throw Error('actual target witness no longer legal');
    return {origin:from,angle:a,targets:enemy.map((h,i)=>({role:roles[i],id:h.i,x:h.x,y:h.y,hp:h.hp}))};
   }throw Error('no exact legal controlled open site');
  },{dx:drag.x-u.x,dy:drag.y-u.y});r.observations.placement=placement;save();
  await setCamera(p,false);const base=await inspect(p);r.observations.base=base;assert.equal(base.actual.lab,'046.11.6');assert.equal(base.actual.rigs,10);assert.equal(base.actual.backend,'WebGL');assert.equal(base.ability.stockReach,290);assert.equal(base.ability.stockDamage,156);assert.equal(base.ability.damage,156);assert.equal(base.ability.reach,290);assert.ok(base.actual.ready&&base.ability.cone&&base.actual.mode===1);
  const o=await center(p,U),od={x:o.x-80,y:o.y-20};
  await start([point(o,31)]);held=true;await move([point(od,31)]);
  const overhead=await waitState(p,q=>previewGate(q)&&q.actual.mode===1);r.observations.overhead=overhead;r.checks.overheadPreview=previewGate(overhead)&&noCast(base,overhead);await shot('oni-overhead-directional-preview');
  const x=await center(p,X);assert.ok(overhead.x&&!overhead.x.hidden&&overhead.x.text==='×'&&near(x.w,48)&&near(x.h,48));
  await move([point(x,31)]);const red=await waitState(p,q=>q.aim?.cancelled&&q.x?.latched);await shot('oni-red-cross-latched');await move([point(od,31)]);const returned=await inspect(p);await end();held=false;const abort=await waitState(p,q=>!q.aim);
  r.checks.cancelLatch=!!red&&returned.aim?.cancelled===true&&abort.x?.hidden&&noCast(base,abort);r.observations.cancel={red,returned,abort};
  // Native third-person preview, actual independent joystick pointer, selective
  // aim release by remaining active touch list with SyntheticPointerActions.
  await setCamera(p,true);const st=await center(p,S),ut=await center(p,U),sd={x:st.x+st.w*.23,y:st.y+st.h*.10},ud={x:ut.x-80,y:ut.y-20},before=await inspect(p);
  await start([point(st,41)]);held=true;await move([point(sd,41)]);await move([point(sd,41),point(ut,42)]);await move([point(sd,41),point(ud,42)]);
  const third=await waitState(p,q=>previewGate(q)&&q.actual.mode===0&&q.stickPointer!==null&&q.stickPointer!==q.aim?.id&&Math.hypot(q.joy.x,q.joy.y)>.15);
  r.observations.third=third;r.checks.thirdPreview=previewGate(third)&&noCast(before,third)&&!angleNear(third.preview.angle,overhead.preview.angle)&&angleNear(third.preview.angle,placement.angle);await shot('oni-third-directional-preview-moving');
  await move([point(sd,41)]);const cast=await waitState(p,q=>!q.aim&&q.stickPointer===third.stickPointer&&q.player.ult>before.player.ult&&q.pending.length>0);
  r.observations.cast=cast;await shot('oni-third-selective-release-cast');
  const inside=placement.targets.find(z=>z.role==='inside'),behind=placement.targets.find(z=>z.role==='behind'),beyond=placement.targets.find(z=>z.role==='beyond'),queued=cast.pending;
  const read=cast.readiness.filter(f=>near(f.born,cast.time));
  r.checks.exactAuthority=near(cast.time,before.time)&&near(cast.player.ult,cast.time+cast.ability.cooldown)&&near(cast.player.castUntil,cast.time+.5)&&angleNear(cast.player.angle,third.preview.angle)&&queued.length===1&&queued[0].id===inside.id&&queued[0].team===1&&queued[0].kind==='hero'&&queued[0].amount===156&&queued[0].range===290&&near(queued[0].at,cast.time+.18)&&read.length===1&&read[0].cone===true&&read[0].reach===290&&angleNear(read[0].angle,third.preview.angle)&&near(read[0].impact,queued[0].at)&&cast.x.hidden;
  const coneDot=z=>((z.x-cast.player.x)*Math.cos(third.preview.angle)+(z.y-cast.player.y)*Math.sin(third.preview.angle))/z.range;
  r.checks.stockTargets=cast.targets.every(z=>z.visible&&!z.hidden&&z.line&&(z.role==='inside'?z.range<290&&coneDot(z)>.99:z.role==='behind'?z.range<290&&coneDot(z)<-.99:z.range>290&&coneDot(z)>.99));
  // Restore ordinary simulation; no clock/cooldown/HP writes. Remaining real
  // joystick finger must move in game while the existing queued event resolves.
  await p.evaluate(f=>{freezeUntil=f.freezeUntil;accumulator=0},savedFreeze);savedFreeze=null;
  const impact=await waitState(p,q=>q.time>=queued[0].at&&q.pending.length===0&&Math.hypot(q.player.x-cast.player.x,q.player.y-cast.player.y)>1,20000);
  r.observations.impact=impact;await shot('oni-normal-impact-movement');await end();held=false;
  r.checks.realMovement=impact.stickPointer===third.stickPointer&&Math.hypot(impact.joy.x,impact.joy.y)>.15&&Math.hypot(impact.player.x-cast.player.x,impact.player.y-cast.player.y)>1;
  r.checks.realDamage=near(inside.hp-impact.targets.find(z=>z.role==='inside').hp,156)&&near(behind.hp,impact.targets.find(z=>z.role==='behind').hp)&&near(beyond.hp,impact.targets.find(z=>z.role==='beyond').hp);
  const cool=await inspect(p);assert.ok(cool.player.ult>cool.time);
  const button=await center(p,U);await start([point(button,44)]);held=true;await end();held=false;const after=await inspect(p);r.observations.cooldown={before:cool,after};r.checks.cooldown=near(after.player.ult,cool.player.ult)&&!after.aim&&after.stickPointer===null;
 }catch(e){r.errors.push(String(e.stack||e))}
 finally{
  if(c&&held)try{await c.send('Input.dispatchTouchEvent',{type:'touchCancel',touchPoints:[]})}catch{}
  if(savedFreeze)try{await p.evaluate(f=>{freezeUntil=f.freezeUntil;accumulator=f.accumulator},savedFreeze)}catch{}
  try{r.events=await p.evaluate(()=>{const p=window.__oniProbe,rows=p?.stop()||[];delete window.__oniProbe;return rows})}catch{r.events=[]}
  if(c)await c.detach();
 }
 const e=r.events.filter(q=>q.trusted&&q.pointerType==='touch'),a=r.observations.third,cast=r.observations.cast;
 const aimUp=e.find(q=>q.target==='ult'&&q.type==='pointerup'&&q.id===a?.aim?.id),stickDown=e.find(q=>q.target==='stick'&&q.type==='pointerdown'&&q.id===a?.stickPointer),stickUp=e.find(q=>q.target==='stick'&&q.type==='pointerup'&&q.id===a?.stickPointer);
 r.checks.trustedSelectiveRelease=!!aimUp&&!!stickDown&&!!stickUp&&aimUp.wall>stickDown.wall&&aimUp.wall<stickUp.wall&&cast?.stickPointer===a?.stickPointer;
 const required=['overheadPreview','cancelLatch','thirdPreview','exactAuthority','stockTargets','realMovement','realDamage','cooldown','trustedSelectiveRelease'];r.gates={required,passed:required.filter(k=>r.checks[k]===true),failed:required.filter(k=>r.checks[k]!==true)};r.status=!r.errors.length&&!r.gates.failed.length?'CONTROLLED_NATIVE_DIRECTIONAL_PASS_ART_DEVICE_PENDING':'HOLD';save();return r;
}
