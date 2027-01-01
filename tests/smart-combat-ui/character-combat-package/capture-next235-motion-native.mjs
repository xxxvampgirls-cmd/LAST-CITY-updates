// Controlled initial placement, real trusted stick movement and attack on current game rigs.
// Record actual rendered joints and matrices, never mutate the skin or animation. No artistic acceptance.
import {captureClassic} from './capture-classic.mjs';
export async function captureNext235Motion(p,output,head,hero){
 const r={scope:'Actual hero-specific mobile touch movement, turn, attack and native bone observations; joint heights are not sole contact proof',hero,frames:[],gates:{},errors:[]};
 let cdp;
 try{
  r.setup=await p.evaluate((hero)=>{
   if(!inMatch||over||paused||!alive(player)||player.i!==hero||kickoffActive())throw Error('actual player profile unavailable');
   const scene=BABYLON.Engine.Instances.flatMap(e=>e.scenes).find(s=>!s.isDisposed&&s.getEngine().getRenderingCanvas()===$('artScene'));
   const root=scene?.getTransformNodeByName('custom-hero-'+hero),meshes=root?.getChildMeshes()?.filter(m=>m.skeleton&&m.getTotalVertices()>0)??[];
   if(!root||!meshes.length)throw Error('original native hero rig absent');
   const sk=meshes[0].skeleton,bones=sk.bones.filter(b=>/foot|ankle|toe|knee|calf|shin|lower.?leg|thigh|upper.?leg/i.test(b.name));
   const s=window.__nextMotion={scene,root,meshes,sk,bones,samples:[],events:[],hits:[],stage:'right',oldHit:hit};
   s.listener=e=>{if(e.target.closest?.('#stick,[data-skill="hit"]'))s.events.push({target:e.target.closest('#stick')?'stick':'hit',trusted:e.isTrusted,type:e.type,pointer:e.pointerType});};
   for(const n of ['pointerdown','pointermove','pointerup'])document.addEventListener(n,s.listener,true);
   hit=function(a,b,...args){const hp=b.hp,out=s.oldHit(a,b,...args);if(a===player&&b.hp<hp)s.hits.push({time,before:hp,after:b.hp});return out};
   s.observer=scene.onAfterRenderObservable.add(()=>{
    if(s.samples.length>=240||s.samples.at(-1)?.time===time&&s.samples.at(-1)?.stage===s.stage||!root.isEnabled())return;
    const m=meshes[0];m.computeWorldMatrix(true);
    const joints=bones.map(b=>{const node=b.getTransformNode?.();node?.computeWorldMatrix(true);const p=node?.getAbsolutePosition?.()??b.getAbsolutePosition(m);return {name:b.name,xyz:p.asArray(),terrain:modernRenderer.height(p.x,p.z)};});
    const q={stage:s.stage,time,x:player.x,y:player.y,angle:player.angle,walk:!!player.walk,strike:player.strike??0,attack:player.attack??0,joints,root:root.getAbsolutePosition().asArray(),mesh:m.name,skinMatrices:sk.getTransformMatrices(m).length};
    if(joints.every(j=>j.xyz.every(Number.isFinite)&&Number.isFinite(j.terrain)))s.samples.push(q);
   });
   clearAttack();route=[];cameraFree=false;setThirdPerson(true);thirdPose=null;cameraZoom=cameraGoal=.78;
   return {hero,root:root.name,meshes:meshes.map(m=>({name:m.name,vertices:m.getTotalVertices()})),allBones:sk.bones.map(b=>b.name),observedBones:bones.map(b=>b.name),time};
  },hero);
  await p.waitForFunction(()=>modernRenderer.info().cameraMode===0&&!paused,null,{timeout:90000});
  const box=await p.locator('#stick').boundingBox();if(!box)throw Error('live touch stick missing');const x=box.x+box.width/2,y=box.y+box.height/2;cdp=await p.context().newCDPSession(p);
  const touch=(type,points)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:points});
  const point=(x,y)=>({x,y,id:1,radiusX:4,radiusY:4,force:1});
  let t=await p.evaluate(()=>time);await touch('touchStart',[point(x+box.width*.29,y)]);
  await p.waitForFunction(t=>time>=t+.65,t,{timeout:90000});
  r.frames.push(await captureClassic(p,output,'hero'+hero+'-right',{scenario:'REAL_TOUCH_WALK_RIGHT',hero},head));
  t=await p.evaluate(()=>{window.__nextMotion.stage='turn';return time});await touch('touchMove',[point(x,y-box.height*.29)]);
  await p.waitForFunction(t=>time>=t+.65,t,{timeout:90000});
  r.frames.push(await captureClassic(p,output,'hero'+hero+'-turn',{scenario:'REAL_TOUCH_TURN',hero},head));await touch('touchEnd',[]);
  r.strikeSite=await p.evaluate(()=>{
   const s=window.__nextMotion;s.stage='strike';let site,target;
   for(const z of camps.filter(z=>alive(z)&&!z.returning).sort((a,b)=>D(player,a)-D(player,b))){for(const d of [65,80,95]){for(let i=0;i<16;i++){const a=i*Math.PI/8,x=z.x+Math.cos(a)*d,y=z.y+Math.sin(a)*d;if(free(x,y,heroRadius(player))&&!inCover({x,y})&&lineClear({x,y},z)&&heroes.every(h=>h===player||!alive(h)||D(h,z)>210)){site={x,y,yaw:Math.atan2(z.y-y,z.x-x)};target=z;break}}if(site)break}if(site)break}
   if(!site)throw Error('no legal stock attack target');
   clearAttack();route=[];player.x=site.x;player.y=site.y;player.angle=site.yaw;rememberPose(player);cam.x=site.x;cam.y=site.y;rememberPose(cam);cameraFree=false;thirdYaw=thirdYawGoal=site.yaw;thirdPitch=8;thirdPose=null;return {site,target:target.name,hp:target.hp,time};
  });
  await p.locator('.skills [data-skill="hit"]').tap({timeout:45000});
  await p.waitForFunction(()=>window.__nextMotion?.samples.some(q=>q.stage==='strike'&&(q.strike>0||q.attack>0))||window.__nextMotion?.hits.length>0,null,{timeout:90000});
  r.frames.push(await captureClassic(p,output,'hero'+hero+'-strike',{scenario:'REAL_TOUCH_ATTACK',hero},head));
 }catch(e){r.errors.push(String(e.stack||e))}
 finally{
  if(cdp){try{await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})}catch{}try{await cdp.detach()}catch{}}
  try{r.observed=await p.evaluate(()=>{const s=window.__nextMotion;if(!s)return null;s.scene.onAfterRenderObservable.remove(s.observer);for(const n of ['pointerdown','pointermove','pointerup'])document.removeEventListener(n,s.listener,true);hit=s.oldHit;delete window.__nextMotion;return {samples:s.samples,events:s.events,hits:s.hits}})}catch(e){r.errors.push(String(e.message||e))}
 }
 const samples=r.observed?.samples??[], events=r.observed?.events??[], stage=name=>samples.filter(s=>s.stage===name);
 const travel=a=>a.length>1?Math.hypot(a.at(-1).x-a[0].x,a.at(-1).y-a[0].y):0;
 const turn=stage('turn'),right=stage('right'),strike=stage('strike');const angleDelta=right.length&&turn.length?Math.abs(Math.atan2(Math.sin(turn.at(-1).angle-right.at(-1).angle),Math.cos(turn.at(-1).angle-right.at(-1).angle))):0;
 r.summary={jointNames:r.setup?.observedBones??[],right:{count:right.length,travel:travel(right)},turn:{count:turn.length,travel:travel(turn),angleDelta},strike:{count:strike.length,active:strike.filter(s=>s.strike>0||s.attack>0).length,actualHits:r.observed?.hits??[]},nativeFrames:r.frames.length};
 r.gates={originalRig:r.setup?.root==='custom-hero-'+hero&&r.setup?.meshes.length>0,actualFootObservations:samples.length>=8&&r.setup?.observedBones.some(n=>/foot|ankle|toe/i.test(n))&&samples.every(s=>s.joints.length===r.setup.observedBones.length&&s.skinMatrices>0),trustedStick:events.some(e=>e.target==='stick'&&e.type==='pointerdown'&&e.trusted&&e.pointer==='touch')&&events.some(e=>e.target==='stick'&&e.type==='pointermove'&&e.trusted&&e.pointer==='touch'),realWalk:travel(right)>5,realTurn:travel(turn)>5&&angleDelta>.15,actualAttack:events.some(e=>e.target==='hit'&&e.type==='pointerup'&&e.trusted&&e.pointer==='touch')&&(r.summary.strike.active>0||r.summary.strike.actualHits.length>0),originalFrames:r.frames.length===3&&r.frames.every(f=>f.native&&f.backend==='WebGL'),noErrors:r.errors.length===0};
 return r;
}

