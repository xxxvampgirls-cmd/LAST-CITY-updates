// Observe actual stock joystick movement across a valid cover boundary in the existing native game.
// Fixture positions actors once at legal starting locations; never forces concealment, shaders or movement.
import {captureClassic} from './capture-classic.mjs';
export async function captureNext235OniMovingCover(p,output,head){
 const r={scope:'Actual local Oni movement through cover and exit, both legal enemy authority and existing material/cache. No visual score.',head,frames:[],errors:[],gates:{}};
 let cdp;
 try{
  r.setup=await p.evaluate(()=>{
   const B=BABYLON,canvas=$('artScene'),scene=B.Engine.Instances.flatMap(e=>e.scenes).find(s=>!s.isDisposed&&s.getEngine().getRenderingCanvas()===canvas),engine=scene?.getEngine();
   if(!scene||!active3D||player.i!==3||player.team!==0||!alive(player)||kickoffActive())throw Error('legal actual Oni unavailable');
   const root=scene.getTransformNodeByName('custom-hero-3'),mesh=root?.getChildMeshes()?.find(m=>m.name==='node0'&&m.getTotalVertices()>0),mat=mesh?.material;
   if(!mesh||mat?.getClassName()!=='PBRMaterial')throw Error('actual original body absent');
   const inside={x:1662.564080803029,y:2546.746190251444},radius=heroRadius(player);
   if(!free(inside.x,inside.y,radius)||!inCover(inside))throw Error('archived cover no longer legal');
   let outside=null;
   for(const d of [45,65,90,120,150])for(let i=0;i<16&&!outside;i++){const x=inside.x+d*Math.cos(i*Math.PI/8),y=inside.y+d*Math.sin(i*Math.PI/8);if(!inCover({x,y})&&free(x,y,radius)&&lineClear(inside,{x,y}))outside={x,y}}
   if(!outside)throw Error('no legal cover crossing');
   // Actual enemy hidden in a separate, unobserved legal cover point; stock AI continues.
   const enemy=heroes.find(h=>h.team!==side&&alive(h)&&!(h.revealUntil>time));let enemySite=null;
   if(enemy)for(const b of bush){if(!Number.isFinite(b.x)||!Number.isFinite(b.y)||D(b,inside)<250||!free(b.x,b.y,heroRadius(enemy))||!inCover(b)||heroes.some(h=>h.team===side&&alive(h)&&D(h,b)<100))continue;enemySite={x:b.x,y:b.y};break}
   if(!enemySite)throw Error('no legal unobserved enemy cover fixture');
   clearAttack();route=[];Object.assign(player,outside);rememberPose(player);Object.assign(cam,outside);rememberPose(cam);cameraFree=false;setThirdPerson(false);cameraZoom=cameraGoal=.78;thirdPose=null;const night=$('classicDayNight');if(!night)throw Error('night selector absent');night.value='night';night.dispatchEvent(new Event('change'));
   Object.assign(enemy,enemySite);rememberPose(enemy);
   const state=window.__oniMove={scene,engine,root,mesh,mat,inside,outside,enemy,stage:'outside',events:[],samples:[],start:{time,player:outside}};
   state.listener=e=>{if(e.target.closest?.('#stick'))state.events.push({type:e.type,trusted:e.isTrusted,pointer:e.pointerType})};
   for(const n of ['pointerdown','pointermove','pointerup'])document.addEventListener(n,state.listener,true);
   state.observer=scene.onAfterRenderObservable.add(()=>{
    if(state.samples.length>=250)return;const st=modernRenderer.info().oniCoverBinding,sub=mesh.subMeshes?.[0],eff=sub?.effect??sub?._drawWrapper?.effect,expected=hidden(player),targetHidden=hidden(enemy),alliesFar=heroes.filter(h=>alive(h)&&h.team===side).every(h=>D(h,enemy)>=75);
    state.samples.push({stage:state.stage,time,phase:modernRenderer.info().dayNight?.phase,x:player.x,y:player.y,hidden:expected,vis:mesh.visibility,alpha:mat.alpha,live:st?.coverAlpha?.live??false,ready:eff?._isReady===true&&engine._compiledEffects?.[eff.key]===eff,blend:eff?.defines?.includes('#define ALPHABLEND')??false,hiddenEnemy:targetHidden,enemyFar:alliesFar,visibleEnemy:visibleTarget(enemy),hp:player.hp,gold:player.gold,meshId:mesh.uniqueId,matId:mat.uniqueId});
   });
   return {inside,outside,enemySite,enemyInitialHidden:hidden(enemy),enemyInitialVisible:visibleTarget(enemy),scope:'controlled legal actor placement followed by actual touch movement'};
  });
  await p.waitForFunction(()=>modernRenderer.info().cameraMode===1&&modernRenderer.info().dayNight?.phase==='night'&&!paused&&window.__oniMove?.samples.length>=2,null,{timeout:30000});
  r.frames.push(await captureClassic(p,output,'oni-moving-cover-outside',{scenario:'ACTUAL_OUTSIDE_BEFORE_TOUCH'},head));
  cdp=await p.context().newCDPSession(p);const box=await p.locator('#stick').boundingBox();if(!box)throw Error('real stick missing');const center={x:box.x+box.width/2,y:box.y+box.height/2};
  async function steer(which,hide){
   const d=await p.evaluate(which=>{const s=window.__oniMove;s.stage=which;const a=moveVector(1,0),b=moveVector(0,1),dx=s[which].x-player.x,dy=s[which].y-player.y,det=a.x*b.y-a.y*b.x;if(!Number.isFinite(det)||Math.abs(det)<1e-6)throw Error('invalid touch/world mapping');const x=(dx*b.y-dy*b.x)/det,y=(dy*a.x-dx*a.y)/det*(Number.isFinite(pv.sin)?pv.sin:1),n=Math.hypot(x,y)||1;return{x:x/n,y:y/n};},which);
   await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:center.x+d.x*box.width*.32,y:center.y+d.y*box.height*.32,id:1,radiusX:4,radiusY:4,force:1}]});
   await p.waitForFunction(({which,hide})=>{const s=window.__oniMove,q=s[which];return Math.hypot(player.x-q.x,player.y-q.y)<20&&hidden(player)===hide},{which,hide},{timeout:30000});
   await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  }
  await steer('inside',true);r.frames.push(await captureClassic(p,output,'oni-moving-cover-inside',{scenario:'ACTUAL_MOVEMENT_ENTERED_COVER'},head));
  await steer('outside',false);r.frames.push(await captureClassic(p,output,'oni-moving-cover-exit',{scenario:'ACTUAL_MOVEMENT_EXITED_COVER'},head));
 }catch(e){r.errors.push(String(e.stack||e))}
 finally{
  if(cdp){try{await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})}catch{}try{await cdp.detach()}catch{}}
  try{r.observed=await p.evaluate(()=>{const s=window.__oniMove;if(!s)return null;s.scene.onAfterRenderObservable.remove(s.observer);for(const n of ['pointerdown','pointermove','pointerup'])document.removeEventListener(n,s.listener,true);delete window.__oniMove;return {samples:s.samples,events:s.events}})}catch(e){r.errors.push(String(e.message||e))}
 }
 const samples=(r.observed?.samples??[]).filter(s=>s.phase==='night'),events=r.observed?.events??[],inside=samples.filter(s=>s.hidden),outside=samples.filter(s=>!s.hidden),enemy=samples.filter(s=>s.hiddenEnemy&&s.enemyFar),move=samples.flatMap((s,i)=>i&&Math.hypot(s.x-samples[i-1].x,s.y-samples[i-1].y)>.1?[s]:[]);
 const transitions=samples.flatMap((s,i)=>i&&s.hidden!==samples[i-1].hidden?[{hidden:s.hidden,time:s.time,stage:s.stage}]:[]);
 r.summary={samples:samples.length,inside:inside.length,outside:outside.length,moving:move.length,movingHidden:move.filter(s=>s.hidden).length,transitions,enemyUnobserved:enemy.length,enemyVisible:enemy.filter(s=>s.visibleEnemy).length,ownerMismatch:samples.filter(s=>Math.abs(s.vis-(s.hidden?.45:1))>1e-6||s.alpha!==1||s.live!==s.hidden||!s.ready||s.blend!==s.hidden).length};
 r.gates={nativeActualRig:!!r.setup,actualNight:samples.length>5,actualTouch:events.filter(e=>e.type==='pointerdown'&&e.trusted&&e.pointer==='touch').length>=2,actualMovingConcealment:move.filter(s=>s.hidden).length>=2&&inside.length>=2&&outside.length>=2,enterAndExit:transitions.some(t=>t.hidden&&t.stage==='inside')&&transitions.some(t=>!t.hidden&&t.stage==='outside'),exactOwnerReadiness:samples.length>5&&r.summary.ownerMismatch===0&&new Set(samples.map(s=>s.meshId)).size===1&&new Set(samples.map(s=>s.matId)).size===1,enemyAuthority:enemy.length>0&&enemy.every(s=>!s.visibleEnemy),originalFrames:r.frames.length===3&&r.frames.every(f=>f.native&&f.backend==='WebGL'),noErrors:!r.errors.length};
 return r;
}

