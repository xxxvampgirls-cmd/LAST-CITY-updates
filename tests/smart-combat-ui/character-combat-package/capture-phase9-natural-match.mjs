import {captureClassic} from './capture-next6-classic.mjs';
import {createHash} from 'node:crypto';import {join} from 'node:path';
const observe=p=>p.evaluate(()=>{const scene=BABYLON.Engine.Instances.flatMap(e=>e.scenes).find(x=>!x.isDisposed&&x.getEngine().getRenderingCanvas()===$('artScene')),info=modernRenderer?.info(),scar=scene?.meshes.find(m=>m.name==='Living combat / terrain history'),blade=scene?.meshes.find(m=>m.name==='edge-sakura'),glow=window.mineralGlowInspect?.();const lit=info?.minionLighting,mode=info?.cameraMode===0?'third-person':'overhead',warm=lit?.rows?.find(r=>r.camera===mode&&r.ready),active=scene?.getActiveMeshes(),observed=[];for(let i=0;i<(active?.length??0);i++){const mesh=active.data[i];if(!/^cached-m[01]:/.test(mesh.name)||!(mesh.thinInstanceCount>0))continue;const material=mesh.material,effect=mesh.subMeshes?.[0]?.effect??mesh.subMeshes?.[0]?._drawWrapper?.effect;observed.push({name:mesh.name,actual:material?.name==='painted-battle-minion-lit'&&material.unlit===false&&material.albedoTexture?.name==='minion-lacquer-atlas'&&material.emissiveTexture?.name==='minion-eye-only-atlas'&&mesh.useVertexColors===false&&mesh.isVerticesDataPresent(BABYLON.VertexBuffer.UVKind),warm:!!warm&&effect?.defines===warm.defines});}const minionWitness={active:lit?.active===true&&lit?.count===110&&lit?.texture?.active===true,mode,observed};return {time,over,minionWitness,settled,heroes:heroes.length,teams:[0,1].map(t=>heroes.filter(h=>h.team===t).length),baseHp:bases.map(b=>b.hp),score:score.slice(),minions:minions.length,fx:window.premiumEffectFactoryInspect?.()??null,rigs:info?.riggedHeroes,phase:info?.dayNight?.phase,drawCalls:info?.drawCalls,triangles:info?.triangles,petSpecies:player.companionSpecies,petSummoned:pet.summoned,petRigs:scene?.meshes.filter(m=>/Buran_LOD|Kitsune|fox/i.test(m.name)&&m.skeleton&&m.isEnabled()).length??0,heroSkinned:scene?.meshes.filter(m=>m.skeleton&&m.isEnabled()&&m.getTotalVertices()>0).length??0,scarCount:battleScars.length,scarTriangles:scar?.isEnabled()?scar.getTotalIndices()/3:0,bladeIndices:blade?.getTotalIndices()??0,bladeActive:blade?.isEnabled()??false,glow:glow?{active:glow.active,level:glow.level,groups:glow.groups?.length}:null,bridge:(river.bridgeState?.bridges??[]).map(b=>[b.id,b.phase,b.hp]),lights:scene?.lights.map(l=>[l.name,l.intensity]),player:{gold:player.gold,level:player.lv,inventory:inventory.length,ult:player.ult},renderedFrames:modernRenderer?.renderedFrames};});
async function captureHUD(p,out,name){const raw=await p.screenshot({path:join(out,name+'.png'),animations:'disabled'});return {name:name+'.png',sha256:createHash('sha256').update(raw).digest('hex'),resolution:[raw.readUInt32BE(16),raw.readUInt32BE(20)]};}
const uiState=p=>p.evaluate(()=>({gold:player.gold,inventory:inventory.map(x=>ITEMS.indexOf(x)),hp:player.hp,max:player.max,atk:player.atk,ult:player.ult,angle:player.angle,profile:profile.coins,evolution:player.heroEvolution??null,offer:$('classicQuickOffer')?.dataset?.offer??null,upgrade:$('classicQuickEvolution')?.hidden===false,shop:$('shop').hidden,joy:{...joy},stick:stickPointer,aim:ultimateAimGesture?{directional:ultimateAimGesture.directional,cancelled:ultimateAimGesture.cancelled}:null}));
async function frozen(p,fn){const old=await p.evaluate(()=>{const f=freezeUntil;freezeUntil=Number.MAX_SAFE_INTEGER;return f});try{return await fn()}finally{await p.evaluate(f=>{freezeUntil=f},old);}}
async function checkUI(p,output,report,save,r){
 r.controls={gates:{},errors:[]};
 try{await frozen(p,async()=>{
  const state=await uiState(p);await p.locator('#quickShop').tap();
  const shop=await p.evaluate(()=>{const panel=$('shop'),rect=panel.getBoundingClientRect(),stage=$('stage').getBoundingClientRect();return {hidden:panel.hidden,height:rect.height,stage:stage.height,rows:[...panel.querySelectorAll('[data-buy]')].map(x=>({name:x.querySelector('.lc-shop-item-name')?.textContent,stats:x.querySelector('.lc-shop-item-stats')?.textContent,price:x.querySelector('.lc-shop-price')?.textContent,icon:!!x.querySelector('.lc-shop-item-icon')}))}});
  r.controls.shop=shop;r.controls.gates.shop=!shop.hidden&&shop.height<=shop.stage*.57&&shop.rows.length>=3&&shop.rows.every(x=>x.name&&x.stats&&x.price&&x.icon);
  r.controls.shopFrame=await captureHUD(p,output,'preview-shop');
  await p.locator('#shop [data-action="closeShop"]').tap();
  const after=await uiState(p);r.controls.gates.shopClose=after.shop&&after.gold===state.gold&&JSON.stringify(after.inventory)===JSON.stringify(state.inventory);
  const cam=await p.evaluate(()=>modernRenderer.info().cameraMode);const cb=p.locator('#thirdPersonCamera');
  if(await cb.isVisible()){
   await cb.tap();await p.waitForFunction(old=>modernRenderer.info().cameraMode!==old,cam,{timeout:10000});
   r.controls.cameraThird=await captureClassic(p,output,'preview-camera-third',{scenario:'actual camera switch'},report.integratedHead);
   await cb.tap();await p.waitForFunction(old=>modernRenderer.info().cameraMode===old,cam,{timeout:10000});r.controls.gates.camera=true;
  }else r.controls.gates.camera=false;
  if(await p.evaluate(()=>ultimateAimReady()&&ultimateAimDirectional())){
   const cdp=await p.context().newCDPSession(p),box=await p.locator('[data-skill="ult"]').boundingBox(),stick=await p.locator('#stick').boundingBox();
   const point=(x,y,id)=>({x,y,id,radiusX:3,radiusY:3,force:1});
   const a=point(stick.x+stick.width*.7,stick.y+stick.height*.5,11),b=point(box.x+box.width*.5,box.y+box.height*.5,12),before=await uiState(p);
   try{
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[a]});await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[a,b]});
    const armed=await uiState(p),cancel=await p.locator('#ultimateAimCancel').boundingBox();r.controls.aimArmed=armed;
    if(!cancel)throw Error('actual cancel button unavailable');
    const c=point(cancel.x+cancel.width/2,cancel.y+cancel.height/2,12);
    await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[a,c]});
    r.controls.aimFrame=await captureHUD(p,output,'preview-aim-cancel');
    await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[c]});const released=await uiState(p);r.controls.aimReleased=released;
    r.controls.gates.aimCancel=armed.aim?.directional===true&&armed.stick!==null&&released.ult===before.ult&&released.angle===before.angle&&released.stick===armed.stick&&released.aim===null&&Math.hypot(released.joy.x,released.joy.y)>.05;
   }finally{await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]}).catch(()=>{});await cdp.detach();}
  }else r.controls.gates.aimCancel=false;
 });}catch(e){r.controls.errors.push(String(e.stack||e));}
 save();
}
async function tryBuy(p,r,output,report){
 if(r.controls?.purchase||!await p.locator('#classicQuickOffer').isVisible())return;
 try{await frozen(p,async()=>{
   const before=await uiState(p);if(before.offer===null)return;const item=await p.evaluate(id=>{const q=ITEMS[Number(id)];return q?{id:Number(id),price:q.price,name:q.name}:null;},before.offer);if(!item||before.gold<item.price)return;
   await p.locator('#classicQuickOffer').tap();const after=await uiState(p);r.controls.purchase={before,after,item};
   r.controls.gates.purchase=after.gold===before.gold-item.price&&after.inventory.length===before.inventory.length+1&&after.inventory.at(-1)===item.id&&after.profile===before.profile;
   r.controls.buyFrame=await captureHUD(p,output,'preview-quick-buy');
 });}catch(e){r.controls.errors.push('purchase:'+String(e.message||e));}
}
async function tryUpgrade(p,r,output,report){
 if(r.controls?.upgradeResult||!await p.locator('#classicQuickEvolution').isVisible())return;
 try{await frozen(p,async()=>{
  const before=await uiState(p);await p.locator('#classicQuickEvolution').tap();
  const choice=p.locator('#quickBranches button:nth-of-type(4)');
  if(!await choice.isVisible())throw Error('actual signature choice unavailable');
  r.controls.compact=await p.evaluate(()=>{const p=$('quickBranches'),rect=p.getBoundingClientRect(),overlap=(a,b)=>Math.max(0,Math.min(a.right,b.right)-Math.max(a.left,b.left))*Math.max(0,Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top));return {compact:p.classList.contains('compact'),four:p.querySelectorAll('button').length===4,shopHidden:$('shop').hidden,overlap:['lcStatus','classicQuickOffer'].map(id=>{const el=$(id);return el&&!el.hidden?overlap(rect,el.getBoundingClientRect()):0})}});
  r.controls.compactFrame=await captureHUD(p,output,'phase3-compact-open');await choice.tap();const after=await uiState(p);r.controls.upgradeResult={before,after};
  r.controls.gates.upgrade=after.evolution==='signature'&&after.gold===before.gold&&after.profile===before.profile&&after.shop&&r.controls.compact.compact&&r.controls.compact.four&&r.controls.compact.shopHidden&&r.controls.compact.overlap.every(n=>n===0);
  r.controls.upgradeFrame=await captureHUD(p,output,'preview-skill-upgrade');
 });}catch(e){r.controls.errors.push('upgrade:'+String(e.message||e));if(await p.locator('#shop [data-action="closeShop"]').isVisible())await p.locator('#shop [data-action="closeShop"]').tap().catch(()=>{});}
}

// Native witness for NEXT5. Inspect rendered thin matrices independently of the atmosphere helper.
// The capture must be actual stock combat, not injected battle scars or arbitrary sprites.
async function next5Witness(p){
 return p.evaluate(()=>{
  const scene=BABYLON.Engine.Instances.flatMap(e=>e.scenes).find(s=>!s.isDisposed&&s.getEngine().getRenderingCanvas()===$('artScene'));
  const mesh=scene?.getMeshByName('river of lanterns'),effect=mesh?.subMeshes?.[0]?.effect;
  const defs=effect?.defines||'',fragment=effect?.getFragmentShaderSource?.()||effect?._fragmentSourceCode||'';
  const water={active:!!mesh?.isEnabled(),tide:mesh?.metadata?.nextTide===true,rich:/#define LC_SMART_RIVER_RICH(?:\s|$)/.test(defs),focal:/#define LC_FOCAL_DEPTH(?:\s|$)/.test(defs),reflection:fragment.includes('lcReflection'),field:mesh?.isVerticesDataPresent('lcRiverField')===true,ready:effect?._isReady===true};
  const vertices=mesh?.getVerticesData('position')||[],indices=mesh?.getIndices()||[],world=mesh?.getWorldMatrix(),v=[];
  for(let n=0;n<vertices.length;n+=3){const p=BABYLON.Vector3.TransformCoordinates(new BABYLON.Vector3(...vertices.slice(n,n+3)),world);v.push([p.x,p.y,p.z]);}
  const levelAt=(x,z)=>{for(let j=0;j<indices.length;j+=3){const [a,b,c]=indices.slice(j,j+3).map(k=>v[k]);if(!a||!b||!c)continue;const d=(b[2]-c[2])*(a[0]-c[0])+(c[0]-b[0])*(a[2]-c[2]);if(Math.abs(d)<1e-9)continue;const u=((b[2]-c[2])*(x-c[0])+(c[0]-b[0])*(z-c[2]))/d,w=((c[2]-a[2])*(x-c[0])+(a[0]-c[0])*(z-c[2]))/d,t=1-u-w;if(Math.min(u,w,t)>=-1e-6)return a[1]*u+b[1]*w+c[1]*t;}return null;};
  const batch=name=>{const m=scene?.meshes.find(m=>m.material?.name===name),n=m?.thinInstanceCount||0,mat=m?.material,e=m?.subMeshes?.[0]?.effect??m?.subMeshes?.[0]?._drawWrapper?.effect,rows=[];for(let i=0;i<n;i++){const q=Array.from(m._thinInstanceDataStorage.matrixData.slice(i*16,i*16+16));rows.push({x:q[12],y:q[13],z:q[14],sx:Math.hypot(...q.slice(0,3)),sy:Math.hypot(...q.slice(4,7)),sz:Math.hypot(...q.slice(8,11)),wet:river.blocked(q[12],q[14]),bridge:river.bridges.some(b=>Math.hypot(b.x-q[12],b.y-q[14])<90)});}return {id:m?.uniqueId??null,material:mat?.uniqueId??null,lit:mat?.disableLighting===false,ready:e?._isReady===true,key:e?.key??null,enabled:m?.isEnabled()===true,n,rows};};
  const blue=batch('blue-bolts'),wood=batch('cedar posts'),roof=batch('slate eaves'),waves=[],sprays=[];
  for(const f of fx){if(f.mode!=='ultimate'||!f.a||!(f.reach>0))continue;const age=f.max-f.life-f.windup;if(!(age>0&&age<.5))continue;
   const p=river.stream((f.a.x+f.a.y)*.5),dx=p.x-f.a.x,dz=p.y-f.a.y,d=Math.hypot(dx,dz);if(d>=f.reach||f.cone&&dx*Math.cos(f.angle)+dz*Math.sin(f.angle)<.2*d)continue;
   const u=age*2,r=3+24*Math.sqrt(u);for(let i=0;i<10;i++){const a=i*Math.PI*.2,inner=i%2===1,rad=inner?r*(.42+.32*u):r,x=p.x+rad*Math.cos(a)+u*6,z=p.y+rad*Math.sin(a)+u*6,level=levelAt(x,z);if(level===null||!river.blocked(x,z)||river.bridges.some(b=>Math.hypot(b.x-x,b.y-z)<90))continue;
    const rise=4*u*(1-u),height=inner?.45+(6+5*Math.sin(i*2.2)**2)*rise:.6+Math.sin(Math.PI*u)*1.2,sx=(inner?.65:.8)*(1-u),sy=inner?.45+1.75*rise:.4,sz=inner?.65*(1-u):rad*.45;
    // The old phase3 absolute Y window is invalid for a rendered channel below zero.
    const row=blue.rows.find(q=>Math.hypot(q.x-x,q.z-z)<.15&&Math.abs(q.y-level-height)<.15&&Math.abs(q.sx-sx)<.03&&Math.abs(q.sy-sy)<.03&&Math.abs(q.sz-sz)<.03);
    if(row)(inner?sprays:waves).push({...row,level,age,angle:a,source:[f.a.x,f.a.y]});
   }
  }
  const scars=battleScars.filter(q=>q.structure&&q.kind==='rubble'&&Number.isFinite(q.born)).map(q=>({x:q.x,z:q.y,r:q.r,born:q.born,age:time-q.born,near:Math.hypot(q.x-cam.x,q.y-cam.y)}));
  const matched=pool=>pool.rows.map(row=>({row,scar:scars.find(q=>Math.hypot(row.x-q.x,row.z-q.z)<=q.r+1)})).filter(x=>x.scar);
  return {time,water,waves,sprays,programCacheKeys:Object.keys(scene?.getEngine()?._compiledEffects??{}),wood:{...wood,rows:undefined,matched:matched(wood)},roof:{...roof,rows:undefined,matched:matched(roof)},scars,counts:{meshes:scene?.meshes.length,materials:scene?.materials.length,textures:scene?.textures.length}};
 });
}

export async function captureIntegrated(p,output,report,save){
 const r=report.integrated={scope:'Exact Phase9 stock fixed-tick natural 5v5; AI controls local hero; genuine sampled native frames, real initial controls and economy, not continuous rendering/FPS',captures:[],samples:[],errors:[],acceptedMax:{},naturalEvents:{},jungleDebris:[],oniPigment:[],bridgeWorkers:[],bridgeFrames:[],phaseFrames:[],gates:{}};
 let previousPause,previousFreeze=null;
 try{
  r.initial=await observe(p);r.next5Initial=await next5Witness(p);
  if(!r.initial.fx?.ready||!r.initial.fx?.enabled||r.initial.fx.disposed)throw Error('opt-in shared premium factory did not auto-enable');
  if(r.initial.teams.join()!=='5,5')throw Error('actual 5v5 roster absent');
  await checkUI(p,output,report,save,r);
  previousFreeze=await p.evaluate(()=>{const old=freezeUntil;freezeUntil=Number.MAX_SAFE_INTEGER;return old});
  await p.evaluate(()=>{window.__integratedProbe={hits:0,protectedHits:0,ticks:0,fxKinds:{},bridgeEvents:[],bridgeWorkers:new Map(),bridgeLast:new Map(),jungleWindows:0,jungleBurst:null,jungleRows:[],junglePrevious:new Map(),pigments:new WeakSet(),pigmentAttempts:0,before:hit};hit=function(a,b,...args){const hp=b.hp, protectedBefore=(b.kind==='tower'||b.kind==='base')&&towerProtected(b);const result=window.__integratedProbe.before(a,b,...args);if(b.hp<hp){window.__integratedProbe.hits++;if(protectedBefore)window.__integratedProbe.protectedHits++}return result;};if(!pet.summoned)act('pet')});
  let eventCapture=new Set(),lastCapture=-90,lastPhase=null;
  for(let batch=0;batch<240&&!r.final?.over;batch++){
   const chunk=await p.evaluate(seen=>{
    const z=window.__integratedProbe,dt=tickDuration;let candidate=null,scarTarget=null,pigmentRecord=null;
    for(let i=0;i<900&&!over&&time<2400;i++){
     if(kickoffActive()){update(dt);continue}
     for(const h of heroes)rememberPose(h);for(const u of minions)rememberPose(u);for(const b of camps.concat(bosses))if(b.species){rememberPose(b);b.lastTravel=b.travel;}rememberPose(cam);
     if(pet.summoned)rememberPose(pet);
     if(alive(player)){bot(player,dt);if(z.ticks%15===0&&player.petCd<=time&&heroes.some(a=>a.team!==side&&alive(a)&&D(player,a)<200&&lineClear(player,a)))act('pet');if(z.ticks%15===0&&player.petBattleLevel===7&&!(pet.flameReadyAt>time))act('petUlt');}
     const previous=river.bridgeState?.bridges.map(b=>({phase:b.phase,destroyedByTeam:b.destroyedByTeam}))??[],canTrack=z.jungleWindows<3&&!z.jungleBurst,live=canTrack?camps.filter(c=>c.hp>0&&/Энергоголем|Рудный жук|Черепаха/i.test(c.name)):[];update(dt);freezeUntil=Number.MAX_SAFE_INTEGER;z.ticks++;
     if(canTrack){const dead=live.find(c=>c.hp<=0);if(dead){z.jungleWindows++;z.jungleBurst={born:time,name:dead.name,x:dead.x,y:dead.y};}}
     if(z.jungleBurst&&z.ticks%6===0){const old=paused;paused=true;try{drawFrame({});if(Math.abs(renderClock-time)>1e-6)throw Error('natural jungle render clock mismatch');const info=modernRenderer.info(),pool=info.jungleDebrisPool,scene=BABYLON.Engine.Instances.flatMap(e=>e.scenes).find(s=>!s.isDisposed&&s.getEngine().getRenderingCanvas()===$('artScene')),ms=scene?.meshes.filter(m=>m.name==='jungle-fragment'&&m.isEnabled())??[],geometries=new Set(ms.map(m=>m.geometry?.uniqueId)),materials=new Set(ms.map(m=>m.material?.uniqueId));if(pool){let grounded=0,stableGrounded=0,penetration=0;const contactRows=[],next=new Map();
 for(const m of ms){m.computeWorldMatrix(true);const matrix=m.getWorldMatrix(),pos=m.getVerticesData(BABYLON.VertexBuffer.PositionKind);if(!pos?.length)throw Error('natural contact vertex missing');let clearance=Infinity;for(let k=0;k<pos.length;k+=3){const q=BABYLON.Vector3.TransformCoordinates(new BABYLON.Vector3(pos[k],pos[k+1],pos[k+2]),matrix);clearance=Math.min(clearance,q.y-modernRenderer.height(q.x,q.z));}const row={id:m.uniqueId,x:m.position.x,z:m.position.z,rx:m.rotation.x,rz:m.rotation.z,clearance},old=z.junglePrevious.get(row.id);next.set(row.id,row);if(clearance<-.25)penetration++;if(Math.abs(clearance-.02)<.025){grounded++;if(old&&Math.abs(old.clearance-.02)<.025&&Math.hypot(row.x-old.x,row.z-old.z,row.rx-old.rx,row.rz-old.rz)<1e-5)stableGrounded++;}contactRows.push(row);}z.junglePrevious=next;
 z.jungleRows.push({name:z.jungleBurst.name,born:z.jungleBurst.born,time,...pool,geometries:geometries.size,visibleMaterials:materials.size,drawCalls:info.drawCalls,compiledKeys:Object.keys(scene.getEngine()._compiledEffects??{}).length,grounded,stableGrounded,penetration,...(pool.active>0&&grounded===pool.active?{contactRows}:{})});
 if(pool.active>0&&grounded===pool.active&&stableGrounded===pool.active&&penetration===0&&!seen.includes('jungleGround')&&!candidate){candidate='jungleGround';scarTarget={x:z.jungleBurst.x,y:z.jungleBurst.y,born:z.jungleBurst.born};}if(pool.active>0&&!seen.includes('jungleDebris')&&!candidate){candidate='jungleDebris';scarTarget={x:z.jungleBurst.x,y:z.jungleBurst.y,born:z.jungleBurst.born};}}}finally{paused=old;}if(time-z.jungleBurst.born>6)z.jungleBurst=null;}
     for(const b of river.bridgeState?.bridges??[]){
      const prior=previous[b.id];if(prior?.phase!==b.phase){
       const event={time,id:b.id,from:prior?.phase??null,to:b.phase,hp:b.hp,max:b.max,destroyedByTeam:b.destroyedByTeam??prior?.destroyedByTeam??null,emergency:b.emergencyRestoration===true,serial:b.serial,x:b.x,y:b.y};
       z.bridgeEvents.push(event);
       if(b.phase==='closing')z.bridgeLast.set(b.id,event);
       if(b.phase==='closed'&&!seen.includes('bridgeClosed-'+b.id)){candidate='bridgeClosed-'+b.id;scarTarget={x:b.x,y:b.y,bridgeId:b.id,transition:'closed',serial:b.serial};}
       if(b.phase==='immune'&&!seen.includes('bridgeRestored-'+b.id)){candidate='bridgeRestored-'+b.id;scarTarget={x:b.x,y:b.y,bridgeId:b.id,transition:'immune',serial:b.serial};}
      }
      // Actual minion workers observed during the stock repair state. Memoize
      // unique (break cycle, team) witness; do not log every identical tick.
      if(b.phase==='repairing'||b.phase==='closed'){
       const closing=z.bridgeLast.get(b.id);if(closing)for(const m of minions.filter(m=>alive(m)&&m.bridgeWorking&&m.bridgeJob?.id===b.id)){
        const key=[b.id,closing.serial,m.team].join(':');
        if(!z.bridgeWorkers.has(key))z.bridgeWorkers.set(key,{id:b.id,breakSerial:closing.serial,time,team:m.team,destroyedByTeam:closing.destroyedByTeam,canBuild:river.bridgeState.canBuild(b,m.team),x:m.x,y:m.y});
       }
      }
     }
     for(const f of fx){if(!(f.life>0))continue;
      if(f.mode==='ultimate'&&f.a&&Number.isInteger(f.style)&&f.style<10){
       const age=f.max-f.life-f.windup;
       if(f.style===3&&f.cone===true&&age<-.025&&age>-.14&&!seen.includes('oniWarning')&&!candidate){candidate='oniWarning';scarTarget={x:f.a.x,y:f.a.y};}
       if(age>.09&&age<.25){
        if(!seen.includes('phase3River')&&!candidate&&river?.stream){const p=river.stream((f.a.x+f.a.y)*.5),dx=p.x-f.a.x,dz=p.y-f.a.y,d=Math.hypot(dx,dz);if(d<f.reach&&(!f.cone||dx*Math.cos(f.angle)+dz*Math.sin(f.angle)>=.2*d)&&river.blocked(p.x,p.y)&&!river.bridges.some(b=>Math.hypot(b.x-p.x,b.y-p.y)<110)){candidate='phase3River';scarTarget={x:f.a.x,y:f.a.y};}}
        if(!seen.includes('oniPigment')&&!candidate&&f.style===3&&f.cone===true&&z.pigmentAttempts<3&&!z.pigments.has(f)){pigmentRecord=f;candidate='oniPigment';scarTarget={x:f.a.x,y:f.a.y};}
        if(!seen.includes('phase3Pulse')&&!candidate&&D(player,f.a)<380)candidate='phase3Pulse';
       }
      }
      const kind=f.projectile?'projectile':f.slash?'slash':f.mode||null;if(kind)z.fxKinds[kind]=(z.fxKinds[kind]||0)+1;if(kind&&['projectile','slash','ultimate','guard','crush','dash','recall','respawn'].includes(kind)&&!seen.includes(kind)&&!candidate)candidate=kind}
     for(const q of battleScars){if(!q.structure||q.kind!=='rubble'||!Number.isFinite(q.born))continue;const age=time-q.born;if(!seen.includes('next5Collapse')&&age>.32&&age<.63){candidate='next5Collapse';scarTarget={x:q.x,y:q.y,born:q.born};break}if(!seen.includes('next5Settled')&&age>1.3&&age<2.4){candidate='next5Settled';scarTarget={x:q.x,y:q.y,born:q.born};break}}
     const nativePhase=window.ClassicDayNight?.sample(time,window.classicHUD?.dayNight||'dynamic')?.phase;
     if(!candidate&&['day','night'].includes(nativePhase)&&!seen.includes('native-'+nativePhase))candidate='native-'+nativePhase;
     if(!candidate&&!seen.includes('oniCover')&&alive(player)&&hidden(player)&&window.ClassicDayNight?.sample(time,window.classicHUD?.dayNight||'dynamic')?.phase==='night')candidate='oniCover';
     if(candidate){if(candidate==='oniPigment'&&pigmentRecord){z.pigments.add(pigmentRecord);z.pigmentAttempts++}break;}
    }
    return {candidate,scarTarget,time,over,settled,ticks:z.ticks,protectedHits:z.protectedHits,hits:z.hits,naturalEvents:{...z.fxKinds},bridgeEvents:z.bridgeEvents.slice(),bridgeWorkers:[...z.bridgeWorkers.values()],jungleDebris:z.jungleRows.slice()};
   },[...eventCapture]);
   r.jungleDebris=chunk.jungleDebris;r.naturalEvents=chunk.naturalEvents;r.bridgeEvents=chunk.bridgeEvents;r.bridgeWorkers=chunk.bridgeWorkers;r.final=await observe(p);r.final.ticks=chunk.ticks;r.final.hits=chunk.hits;r.final.protectedHits=chunk.protectedHits;
   const stats=r.final.fx??{};for(const k of ['projectiles','respawns','impacts','dashes','recalls','guards','heavies','blooms','duelArrivals','oniWaves','heals','shields','solarGroundInstances','expectedInstances'])r.acceptedMax[k]=Math.max(r.acceptedMax[k]||0,stats[k]||0);
   r.samples.push(r.final);if(!chunk.over){await tryBuy(p,r,output,report);await tryUpgrade(p,r,output,report);}
   if(chunk.candidate&&!['oniPigment','oniWarning'].includes(chunk.candidate)&&!chunk.candidate.startsWith('bridge')&&!chunk.candidate.startsWith('native-'))eventCapture.add(chunk.candidate);
   if(!chunk.over&&(r.captures.length<14||['phase3Pulse','phase3River','oniCover','next5Collapse','next5Settled','jungleDebris','jungleGround','oniPigment','oniWarning'].includes(chunk.candidate)||chunk.candidate?.startsWith('bridge')||chunk.candidate?.startsWith('native-'))&&(chunk.candidate||chunk.time-lastCapture>=90||(r.final.phase&&r.final.phase!==lastPhase))){
    previousPause=await p.evaluate(()=>{const old=paused;paused=true;return old});
    let cameraRestore=null;
    try{
     if(chunk.scarTarget)cameraRestore=await p.evaluate(q=>{const old={third:thirdPerson,free:cameraFree,focus:{...cameraFocus},cam:{x:cam.x,y:cam.y},zoom:cameraZoom,goal:cameraGoal,yaw:thirdYaw,yawGoal:thirdYawGoal,pitch:thirdPitch};setThirdPerson(false);cameraFree=true;cameraFocus.x=q.x;cameraFocus.y=q.y;Object.assign(cam,{x:q.x,y:q.y});rememberPose(cam);cameraZoom=cameraGoal=.78;drawFrame({});if(Math.abs(renderClock-time)>1e-6)throw Error('stock collapse camera clock drift');return old},chunk.scarTarget);
     const frame=await captureClassic(p,output,'integrated-'+String(r.captures.length+1).padStart(2,'0'),{time:chunk.time,naturalEvent:chunk.candidate??'periodic'},report.integratedHead);frame.factory=await p.evaluate(()=>window.premiumEffectFactoryInspect?.()??null);
     if(chunk.candidate==='oniPigment'||chunk.candidate==='oniWarning'){frame.ome=await p.evaluate(()=>{const B=BABYLON,s=B.Engine.Instances.flatMap(e=>e.scenes).find(s=>!s.isDisposed&&s.getEngine().getRenderingCanvas()===$('artScene')),m=s?.meshes.find(m=>m.name==='shard'&&m.material?.name==='fx 3'&&m.thinInstanceCount>0),cut=s?.meshes.find(m=>m.name==='cut'&&m.material?.name==='fx 3'&&m.thinInstanceCount>0);return {id:m?.uniqueId,material:m?.material?.uniqueId,mode:m?.material?.alphaMode,combine:B.Engine.ALPHA_COMBINE,count:m?.thinInstanceCount,ribbon:cut?.material?.alphaMode,add:B.Engine.ALPHA_ADD,waves:window.premiumEffectFactoryInspect?.()?.oniWaves,charging:fx.filter(f=>f.style===3&&f.mode==='ultimate'&&f.cone===true&&f.life>0&&f.max-f.life<f.windup).length,postImpact:fx.filter(f=>f.style===3&&f.mode==='ultimate'&&f.cone===true&&f.life>0&&f.max-f.life>=f.windup).length}});r.oniPigment.push({...frame.ome,time:frame.time,name:frame.name,kind:chunk.candidate});
      if(chunk.candidate==='oniWarning'&&frame.ome.charging>0&&frame.ome.mode===frame.ome.add&&frame.ome.count>0&&(frame.ome.ribbon==null||frame.ome.ribbon===frame.ome.add))eventCapture.add('oniWarning');
      if(chunk.candidate==='oniPigment'&&frame.ome.postImpact>0&&[frame.ome.add,frame.ome.combine].includes(frame.ome.mode)&&frame.ome.count>0&&frame.ome.ribbon===frame.ome.add&&frame.ome.waves>0)eventCapture.add('oniPigment');}
     if(chunk.candidate?.startsWith('bridge')){
      const q=chunk.scarTarget,bridge=await p.evaluate(id=>{const b=river.bridgeState.bridges[id];return {id:b.id,x:b.x,y:b.y,phase:b.phase,hp:b.hp,max:b.max,serial:b.serial,emergency:b.emergencyRestoration===true,passable:river.bridgeState.isPassable(b)}} ,q.bridgeId);
      frame.bridgeWitness=bridge;r.bridgeFrames.push({name:frame.name,checkpoint:frame.checkpoint,...bridge});if(bridge.phase===q.transition&&bridge.serial===q.serial)eventCapture.add(chunk.candidate);
      frame.hud=await captureHUD(p,output,'phase9-'+chunk.candidate+'-'+String(r.captures.length+1));
     }
     if(chunk.candidate?.startsWith('native-')&&chunk.candidate==='native-'+frame.phase){
      eventCapture.add(chunk.candidate);frame.hud=await captureHUD(p,output,'phase9-'+frame.phase+'-hud');r.phaseFrames.push({name:frame.name,phase:frame.phase,hud:frame.hud});
     }

     frame.towerRubble=await p.evaluate(()=>{const s=BABYLON.Engine.Instances.flatMap(e=>e.scenes).find(x=>!x.isDisposed&&x.getEngine().getRenderingCanvas()===$('artScene')),info=modernRenderer.info().towerRubbleLighting,active=s?.getActiveMeshes(),rows=[];for(let j=0;j<(active?.length??0);j++){const m=active.data[j];if(!/^cached-tower:[01]:0:0$/.test(m.name)||!m.thinInstanceCount)continue;const fx=m.subMeshes[0]?._drawWrappers?.[s.activeCamera.renderPassId]?.effect;rows.push({mesh:m.name,count:m.thinInstanceCount,actual:m.material?.name==='painted-battle-tower-rubble-lit'&&m.material.unlit===false,warm:fx?._isReady===true&&info?.rows?.some(q=>q.key===fx.key)})}return{active:info?.active===true,rows}});
     frame.oniCover=await p.evaluate(()=>{const scene=BABYLON.Engine.Instances.flatMap(e=>e.scenes).find(x=>!x.isDisposed&&x.getEngine().getRenderingCanvas()===$('artScene')),info=modernRenderer?.info(),b=info?.oniCoverBinding,root=scene?.getTransformNodeByName('custom-hero-3'),mesh=root?.getChildMeshes()?.find(m=>m.name==='node0'&&m.getTotalVertices()>0),mat=mesh?.material,hiddenNow=hidden(player),mode=info?.cameraMode===0?'third-person':'overhead',expected=(hiddenNow?b?.coverAlpha?.rows:b?.rows)?.find(r=>r.camera===mode),effect=mesh?.subMeshes?.[0]?.effect??mesh?.subMeshes?.[0]?._drawWrapper?.effect;return {actual:!!mesh&&mesh.isEnabled()&&mat?.name==='material0',phase:info?.dayNight?.phase,hidden:hiddenNow,visibility:mesh?.visibility,alpha:mat?.alpha,needsBlend:mesh?mat?.needAlphaBlendingForMesh?.(mesh):null,ownerReady:b?.active===true&&b?.coverAlpha?.active===true,live:b?.coverAlpha?.live??false,exact:!!expected&&effect?.key===expected.key&&effect?.defines===expected.key.slice('pbr+pbr@'.length)&&effect?._isReady===true&&scene.getEngine()._compiledEffects?.[expected.key]===effect};});

     if(['phase3Pulse','phase3River'].includes(chunk.candidate))frame.phase3=await p.evaluate(()=>{const s=BABYLON.Engine.Instances.flatMap(e=>e.scenes).find(x=>!x.isDisposed&&x.getEngine().getRenderingCanvas()===$('artScene'));const light=s?.lights.find(l=>l.name==='ability-light'),m=s?.meshes.find(m=>m.material?.name==='blue-bolts'),n=m?.thinInstanceCount??0,d=m?Array.from(m._thinInstanceDataStorage.matrixData.slice(0,n*16)):[];const ripples=[];for(let i=0;i<n;i++){const q=d.slice(i*16,i*16+16),sx=Math.hypot(...q.slice(0,3)),sy=Math.hypot(...q.slice(4,7)),sz=Math.hypot(...q.slice(8,11));if(sx>0&&sx<.81&&Math.abs(sy-.4)<.001&&sz>.8&&sz<8&&q[13]>.5&&q[13]<2)ripples.push({at:q.slice(12,15),scale:[sx,sy,sz],wet:river.blocked(q[12],q[14]),bridge:river.bridges.some(b=>Math.hypot(b.x-q[12],b.y-q[14])<90)})}return {light:light?{intensity:light.intensity,color:light.diffuse.asArray(),position:light.position.asArray(),count:s.lights.filter(l=>l.name==='ability-light').length}:null,ripples};});
     if(['phase3Pulse','phase3River','next5Collapse','next5Settled'].includes(chunk.candidate))frame.next5=await next5Witness(p);
     r.captures.push(frame);for(const [k,v] of Object.entries(frame.factory||{}))if(k in r.acceptedMax&&typeof v==='number')r.acceptedMax[k]=Math.max(r.acceptedMax[k],v);lastCapture=chunk.time;lastPhase=r.final.phase;}
    catch(e){r.errors.push('capture:'+String(e.message||e))}
    finally{await p.evaluate(({old,c})=>{if(c){setThirdPerson(c.third);cameraFree=c.free;Object.assign(cameraFocus,c.focus);Object.assign(cam,c.cam);rememberPose(cam);cameraZoom=c.zoom;cameraGoal=c.goal;thirdYaw=c.yaw;thirdYawGoal=c.yawGoal;thirdPitch=c.pitch;thirdPose=null;}paused=old},{old:previousPause,c:cameraRestore});previousPause=undefined;}
   }
   save();if(chunk.over||chunk.time>=2400)break;
  }
  r.gates={autoEnabled:r.initial.fx?.ready===true&&r.initial.fx?.enabled===true,roster:r.initial.teams.join()==='5,5'&&r.final?.teams.join()==='5,5'&&r.final.rigs===10,naturalVictory:r.final?.over===true&&r.final.settled===true&&r.final.baseHp.filter(x=>x<=0).length===1,protectedStructures:r.final?.protectedHits===0,actualCombat:r.final?.hits>0,nativeSamples:r.captures.length>=3&&r.captures.every(f=>f.native&&f.backend==='WebGL'),factorySurvived:r.samples.every(s=>s.fx?.ready===true&&s.fx?.enabled===true&&!s.fx?.disposed),realAcceptedEffect:Object.entries(r.acceptedMax).some(([k,v])=>k!=='expectedInstances'&&v>0),noError:r.errors.length===0};
  r.phase3Gates={light:r.captures.some(f=>f.phase3?.light?.count===1&&f.phase3.light.intensity>0&&f.phase3.light.color.some((v,i)=>Math.abs(v-[.4,.7,1][i])>.01)),river:r.captures.some(f=>f.next5?.waves?.length>0&&f.next5.waves.every(q=>q.wet&&!q.bridge))};
  r.next5Gates={riverShader:r.captures.some(f=>f.next5&&Object.values(f.next5.water).every(Boolean)),waterSpray:r.captures.some(f=>f.next5?.sprays.length>0&&f.next5.sprays.every(q=>q.wet&&!q.bridge)),preparedWreck:r.next5Initial?.wood.id!=null&&r.next5Initial?.roof.id!=null&&r.next5Initial?.wood.lit&&r.next5Initial?.roof.lit,collapse:r.captures.some(f=>f.next5?.wood.matched.some(q=>q.scar.age<.85)&&f.next5?.roof.matched.some(q=>q.scar.age<.85)),rest:r.captures.some(f=>f.next5?.wood.matched.some(q=>q.scar.age>=1.3)&&f.next5?.roof.matched.some(q=>q.scar.age>=1.3)),precompiledWreck:r.captures.some(f=>f.next5?.wood.matched.length>0&&f.next5.roof.matched.length>0&&f.next5.wood.ready&&f.next5.roof.ready&&f.next5.wood.key&&f.next5.roof.key&&r.next5Initial.programCacheKeys.includes(f.next5.wood.key)&&r.next5Initial.programCacheKeys.includes(f.next5.roof.key)),dryWreck:r.captures.filter(f=>f.next5).every(f=>[...f.next5.wood.matched,...f.next5.roof.matched].every(q=>!q.row.wet)),samePools:r.captures.filter(f=>f.next5).every(f=>f.next5.wood.id===r.next5Initial.wood.id&&f.next5.roof.id===r.next5Initial.roof.id&&f.next5.wood.material===r.next5Initial.wood.material&&f.next5.roof.material===r.next5Initial.roof.material)};
  // Require a real paired bridge break/restore from the very same serial
  // cycle. A same-team worker or emergency restore is NOT a normal repair.
  const bridgeCycles=[];
  for(const c of r.bridgeEvents.filter(e=>e.to==='closing')){
   const later=r.bridgeEvents.filter(e=>e.id===c.id&&e.serial>c.serial),closed=later.find(e=>e.from==='closing'&&e.to==='closed'&&e.serial===c.serial+1),repair=later.find(e=>e.from==='closed'&&e.to==='repairing'&&e.serial===c.serial+2),restored=later.find(e=>e.from==='repairing'&&e.to==='immune'&&e.serial===c.serial+3);
   const workers=r.bridgeWorkers.filter(w=>w.id===c.id&&w.breakSerial===c.serial);
   const framesClosed=r.bridgeFrames.filter(f=>f.id===c.id&&f.serial===closed?.serial&&f.phase==='closed'&&f.hp===0&&!f.passable);
   const framesRestored=r.bridgeFrames.filter(f=>f.id===c.id&&f.serial===restored?.serial&&f.phase==='immune'&&f.hp===f.max&&f.passable&&!f.emergency);
   const valid=[0,1].includes(c.destroyedByTeam)&&!!closed&&!!repair&&!!restored&&restored.hp===restored.max&&!restored.emergency&&workers.length>0&&workers.every(w=>w.team===1-c.destroyedByTeam&&w.canBuild)&&framesClosed.length>0&&framesRestored.length>0;
   bridgeCycles.push({id:c.id,breakSerial:c.serial,destroyedByTeam:c.destroyedByTeam,closed,repair,restored,workers,framesClosed,framesRestored,valid});
  }
  r.bridgeCycles=bridgeCycles;
  r.phase9Gates={bridgeBreakRestore:bridgeCycles.some(c=>c.valid),dayAndNight:['day','night'].every(phase=>r.phaseFrames.some(f=>f.phase===phase&&f.hud.name)),oniWarning:r.oniPigment.some(f=>f.kind==='oniWarning'&&f.charging>0&&f.mode===f.add&&f.count>0&&(f.ribbon==null||f.ribbon===f.add)),oniImpact:r.oniPigment.some(f=>f.kind==='oniPigment'&&f.postImpact>0&&[f.add,f.combine].includes(f.mode)&&f.count>0&&f.ribbon===f.add&&f.waves>0)};
  r.componentGates={shop:r.controls?.gates.shop===true&&r.controls.gates.shopClose===true,aim:r.controls?.gates.aimCancel===true,quickBuy:r.controls?.gates.purchase===true,upgrade:r.controls?.gates.upgrade===true,pet:r.samples.some(s=>s.petSummoned&&s.petRigs>0),scar:r.samples.some(s=>s.scarCount>0&&s.scarTriangles>0),phase:new Set(r.samples.map(s=>s.phase).filter(Boolean)).size>=2,glow:r.samples.some(s=>s.glow?.active&&s.glow.level>0),blade:r.samples.some(s=>s.bladeIndices>=60&&s.bladeActive),bridgeNatural:r.bridgeEvents?.length>0,minionTexture:r.samples.some(s=>s.minionWitness?.observed.length>0&&s.minionWitness.active&&s.minionWitness.observed.every(m=>m.actual&&m.warm))&&r.samples.every(s=>s.minionWitness?.active===true&&s.minionWitness.observed.every(m=>m.actual&&m.warm))};
 }catch(e){r.errors.push(String(e.stack||e))}
 finally{await p.evaluate(({old,f})=>{if(old!==null)paused=old;if(f!==null)freezeUntil=f;if(window.__integratedProbe){hit=window.__integratedProbe.before;delete window.__integratedProbe}},{old:previousPause??null,f:previousFreeze}).catch(e=>r.errors.push(String(e.message||e)))}
 r.status=Object.values(r.gates).length===9&&Object.values(r.gates).every(Boolean)&&r.errors.length===0?'INTEGRATED_NATURAL_MATCH_PASS_ART_DEVICE_PENDING':'HOLD';save();return r;
}

