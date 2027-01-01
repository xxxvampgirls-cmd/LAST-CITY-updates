import {captureClassic} from './capture-classic.mjs';
// Controlled isolated real gameplay bridge functions, actual current native
// renderer. No phase/repair assignment, screenshot synthesis, or FPS claim.
export async function captureNativeBridge(p,dir,report,save){
 const r=report.bridge={scope:'Controlled stock hit, evacuation, minion wait and enemy repair; actual scene renders each stage. Not a natural match.',captures:[],errors:[],gates:{}};
 const read=()=>p.evaluate(()=>{const b=river.bridgeState.bridges[1],v=modernRenderer.info().bridgeVisuals.find(q=>q.id===1),z=window.__bridgeNative;
 const scene=BABYLON.Engine.Instances.flatMap(e=>e.scenes).find(s=>!s.isDisposed&&s.getEngine().getRenderingCanvas()===$('artScene')),m=scene?.getMeshByName('bridge-current-fragments');
 const actor=u=>u?{x:u.x,y:u.y,job:u.bridgeJob?.id??null,working:!!u.bridgeWorking,walk:u.walk,legal:free(u.x,u.y,u.kind==='hero'?heroRadius(u):10),deck:river.bridgeState.onDeck(b,u)}:null;
 return {time,phase:b.phase,hp:b.hp,max:b.max,repair:b.repair,owner:b.destroyedByTeam,emergency:b.emergencyRestoration??false,closedAt:b.closedAt,available:river.bridgeState.bridges.filter(river.bridgeState.available).length,walkable:free(b.x,b.y),visual:v,fragmentCount:m?.isEnabled()?m.thinInstanceCount:0,own:actor(z.own),enemy:actor(z.enemy),wait:z.wait,ownAssigned:z.ownAssigned,enemyAssigned:z.enemyAssigned,enemyWorked:z.enemyWorked,illegal:z.illegal,stats:{gold:player.gold,xp:player.xp,score:score.slice(),bases:bases.map(b=>b.hp)},rigs:modernRenderer.info().riggedHeroes}});
 const frame=async(label,variant)=>{
  // 'repairing' is unchanged while repair increases. Wait actual newly
  // rendered frames after each stock step before reading the visual witness.
  const renderedBefore=await p.evaluate(()=>modernRenderer.info().renderedFrames);
  await p.waitForFunction(({v,n})=>{const info=modernRenderer.info(),b=info.bridgeVisuals?.find(q=>q.id===1);return info.renderedFrames>=n+2&&b?.variant===v&&b.assemblyActive&&info.cameraMode===0},{v:variant,n:renderedBefore},{timeout:90000});
  const a=await read();const f=await captureClassic(p,dir,'bridge-'+label,{scenario:'CONTROLLED_BRIDGE_NATIVE',...a},report.integratedHead);const after=await read();
  if(JSON.stringify(a)!==JSON.stringify(after)||f.time!==a.time)throw Error('bridge witness changed during native capture '+label);
  f.bridge=after;f.renderedBefore=renderedBefore;r.captures.push(f);save();return after;
 };
 const step=(n,until)=>p.evaluate(({n,until})=>{const z=window.__bridgeNative,b=river.bridgeState.bridges[1],dt=1/60;
 for(let i=0;i<n;i++){time+=dt;advanceBridges(dt);if(z.own){z.wait+=Number(bridgeWaitStep(z.own,dt));z.ownAssigned||=!!z.own.bridgeJob;z.illegal+=Number(!free(z.own.x,z.own.y,10)||river.bridgeState.onDeck(b,z.own));}
 if(z.enemy){z.enemyAssigned||=z.enemy.bridgeJob?.id===b.id;if(z.enemy.bridgeJob)bridgeBuilderStep(z.enemy,dt);z.enemyWorked||=!!z.enemy.bridgeWorking;z.illegal+=Number(!free(z.enemy.x,z.enemy.y,10)||river.bridgeState.onDeck(b,z.enemy));}
 // Account for the stock simulation FX lifetime (index.html update) during these controlled game ticks; no artificial fresh effect.
 let e=0;for(const f of fx)if((f.life-=dt)>0)fx[e++]=f;fx.length=e;
 if(until==='closed'&&b.phase==='closed'||until==='open'&&river.bridgeState.available(b)||typeof until==='number'&&b.repair>=until)break;}
 return {time,phase:b.phase,repair:b.repair};},{n,until});
 try{
  r.setup=await p.evaluate(()=>{if(!inMatch||over||!alive(player)||!river?.bridgeState)throw Error('live bridge match unavailable');
   paused=true;freezeUntil=Number.MAX_SAFE_INTEGER;accumulator=0;time=181;const b=river.bridgeState.bridges[1],team=player.team;
   for(const h of heroes)Object.assign(h,nearestFree(along(paths[0],h.team?.95:.05),heroRadius(h)));
   minions=[];pet.summoned=false;target=null;route=[];
   const site=bridgeNearBank(b,team,182),pos=nearestFree(site,heroRadius(player)),yaw=Math.atan2(b.y-pos.y,b.x-pos.x);Object.assign(player,pos,{angle:yaw});rememberPose(player);Object.assign(cam,pos);rememberPose(cam);
   if(!free(pos.x,pos.y,heroRadius(player))||river.bridgeState.onDeck(b,player))throw Error('camera station not legal');
   cameraFree=false;setThirdPerson(true);thirdYaw=thirdYawGoal=yaw;thirdPitch=9;thirdPose=null;cameraZoom=cameraGoal=.78;
   window.__bridgeNative={own:null,enemy:null,wait:0,ownAssigned:false,enemyAssigned:false,enemyWorked:false,illegal:0};
   return {team,site:pos,bridge:[b.x,b.y],hp:b.hp,max:b.max};});
  const intact=await frame('00-intact','intact');r.intact=intact;
  await p.evaluate(()=>{const b=river.bridgeState.bridges[1];hit(player,b,b.max*.55);});
  await p.waitForFunction(()=>modernRenderer.info().bridgeVisuals?.find(q=>q.id===1)?.variant==='damaged',null,{timeout:90000});await step(15,null);const damaged=await frame('01-damaged','damaged');
  await p.evaluate(()=>{const b=river.bridgeState.bridges[1];hit(player,b,b.hp);});
  r.closing=await read();await step(660,'closed');const closed=await frame('02-closed','closed');
  await p.evaluate(()=>{const z=window.__bridgeNative,b=river.bridgeState.bridges[1],team=player.team;z.own=obj(bridgeNearBank(b,team,140),'minion',team,72,{lane:b.id,f:.4,speed:86});minions=[z.own];});
  await step(60,null);const waiting=await frame('03-own-wait','closed');
  await p.evaluate(()=>{const z=window.__bridgeNative,b=river.bridgeState.bridges[1],team=1-player.team;z.enemy=obj(bridgeNearBank(b,team,130),'minion',team,72,{lane:b.id,f:.4,speed:86});minions.push(z.enemy);});
  const repairs=[];for(const progress of [.25,.55,.85]){await step(1800,progress);repairs.push(await frame('repair-'+Math.round(progress*100),'repairing'));}
  await step(1800,'open');const finished=await frame('07-restored','intact');r.final=finished;
  const stages=[closed,...repairs,finished].map(x=>x.visual.assemblyPieces);
  r.gates={actualNative:r.captures.length===8&&r.captures.every(f=>f.native&&f.bridge.rigs===10),initial:intact.phase==='open'&&intact.hp===intact.max&&intact.visual.assemblyActive&&intact.visual.assemblyPieces>100,
   damage:damaged.hp<intact.hp&&damaged.hp>0&&damaged.visual.assemblyPieces<intact.visual.assemblyPieces&&r.closing.phase==='closing',closed:closed.phase==='closed'&&!closed.walkable&&closed.owner===r.setup.team&&closed.available===2&&closed.visual.water,
   ownWait:waiting.wait===60&&!waiting.ownAssigned&&waiting.repair===0&&waiting.own?.legal&&!waiting.own.deck&&waiting.own.job===null,
   enemyOnly:repairs.every(q=>q.enemyAssigned&&q.enemyWorked&&!q.ownAssigned&&q.own.job===null&&q.phase==='repairing'&&!q.walkable&&q.available===2),
   progressive:repairs.every((q,i)=>q.repair>=[.25,.55,.85][i])&&stages.every((v,i)=>i===0||v>stages[i-1])&&new Set(r.captures.map(f=>f.sha256)).size>=7,
   finished:finished.phase==='immune'&&finished.repair===1&&finished.hp===finished.max&&finished.owner===null&&!finished.emergency&&finished.available===3&&finished.walkable&&finished.visual.assemblyPieces===intact.visual.assemblyPieces,
   debris:damaged.fragmentCount>0&&damaged.fragmentCount<=72&&finished.fragmentCount===0,noEconomy:JSON.stringify(finished.stats)===JSON.stringify(intact.stats),noIllegal:finished.illegal===0};
 }catch(e){r.errors.push(String(e.stack||e))}
 r.status=Object.values(r.gates).length===11&&Object.values(r.gates).every(Boolean)&&!r.errors.length?'BRIDGE_NATIVE_PASS_ART_DEVICE_PENDING':'HOLD';save();return r;
}
