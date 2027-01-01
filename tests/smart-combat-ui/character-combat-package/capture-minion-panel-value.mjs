// One frozen live scene per checkpoint, one JS task per A/B/A2:
 // do not let separate requestAnimationFrame captures change poses between lanes.
import {writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
const hash=b=>createHash('sha256').update(b).digest('hex');
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
export async function captureMinionPanelValue(p,output,report,save){
 const r=report.panelValue={scope:'Actual game scene; only shared lacquer texture updated, frozen exact A/B/A2, existing game/camera and native WebGL',groups:[],errors:[]};
 let saved;
 try{
  await p.waitForFunction(()=>minions.some(m=>m.team===0&&alive(m))&&minions.some(m=>m.team===1&&alive(m)),null,{timeout:90000});
  saved=await p.evaluate(()=>{
   const old={time,paused,freezeUntil,accumulator,player:{x:player.x,y:player.y,angle:player.angle},cam:{x:cam.x,y:cam.y},cameraFree,thirdYaw,thirdYawGoal,thirdPitch,thirdPose,cameraZoom,cameraGoal,third:modernRenderer.info().cameraMode===0};
   paused=true;freezeUntil=Number.MAX_SAFE_INTEGER;accumulator=0;
   const sites=[0,1].map(team=>{const targets=minions.filter(m=>m.team===team&&alive(m)).sort((a,b)=>D(player,a)-D(player,b));for(const m of targets)for(const rr of [70,95,120])for(let i=0;i<12;i++){const q=i*Math.PI/6,x=m.x+Math.cos(q)*rr,y=m.y+Math.sin(q)*rr;if(free(x,y,heroRadius(player))&&!inCover({x,y})&&lineClear({x,y},m))return{team,x,y,yaw:Math.atan2(m.y-y,m.x-x),target:[m.x,m.y]};}throw Error('no legal minion camera station '+team)});
   return {old,sites};
  });
  for(const site of saved.sites)for(const [phase,clock,third] of [['day',150,false],['night',390,false],['night',390,true]]){
   await p.evaluate(({site,clock,third})=>{time=clock;player.x=site.x;player.y=site.y;player.angle=site.yaw;rememberPose(player);cam.x=site.x;cam.y=site.y;rememberPose(cam);cameraFree=false;setThirdPerson(third);thirdYaw=thirdYawGoal=site.yaw;thirdPitch=8;thirdPose=null;cameraZoom=cameraGoal=.78;},{site,clock,third});
   await p.waitForFunction(({phase,third})=>modernRenderer.info().dayNight?.phase===phase&&modernRenderer.info().cameraMode===(third?0:1),{phase,third},{timeout:90000});
   const group={team:site.team,phase,third,frames:[]};r.groups.push(group);
   const rows=await p.evaluate(({site,phase,clock,third})=>{
    const B=BABYLON,canvas=$('artScene'),s=B.Engine.Instances.flatMap(e=>e.scenes).find(s=>!s.isDisposed&&s.getEngine().getRenderingCanvas()===canvas),engine=s?.getEngine(),c=s?.activeCamera;
    const info=()=>modernRenderer.info(),q=window.inspectMinionPanelPreview?.();if(!s||!engine||engine.isWebGPU||!c||!s.isReady()||!q?.ok||q.poseCount!==110||time!==clock||info().dayNight.phase!==phase||c.mode!==(third?0:1))throw Error('actual native scene/panel/checkpoint not ready');
    const state=()=>({time,player:[player.x,player.y,player.hp,player.gold],score:[...score],bases:bases.map(b=>[b.x,b.y,b.hp]),towers:towers.map(t=>[t.x,t.y,t.hp]),minions:minions.filter(alive).map(m=>[m.team,m.x,m.y,m.hp,m.max,m.kind]),nav:Array.from({length:841},(_,i)=>{const x=100+Math.floor(i/29)*100,y=100+(i%29)*100;return [free(x,y,heroRadius(player)),!!inCover({x,y})]}),camera:[c.mode,c.position.asArray(),Array.from(c.getViewMatrix().m),Array.from(c.getProjectionMatrix().m)],lights:s.lights.map(l=>[l.name,l.intensity,l.diffuse?.asArray(),l.position?.asArray(),l.direction?.asArray()]),fog:[s.fogDensity,s.fogColor.asArray(),s.environmentIntensity],resources:[s.meshes.length,s.materials.length,s.textures.length,s.lights.length],pose:s.meshes.filter(m=>m.skeleton&&m.isEnabled()&&m.isVisible&&m.getTotalVertices()>0).map(m=>[m.uniqueId,Array.from(m.getWorldMatrix().m),Array.from(m.skeleton.getTransformMatrices(m))]).sort((a,b)=>a[0]-b[0])});
    function draw(on){if(!window.setMinionPanelPreview(on))throw Error('same shared atlas update failed');engine.beginFrame();s.render(false,true);const a=s.getActiveMeshes(),m=[],sh=[];for(let i=0;i<a.length;i++){const x=a.data[i];if(/^cached-m[01]:/.test(x.name)&&x.thinInstanceCount>0){m.push([x.name,x.thinInstanceCount,x.getTotalIndices(),x.material?.uniqueId,Array.from(x._thinInstanceDataStorage.matrixData.slice(0,x.thinInstanceCount*16))]);}for(const sub of x.subMeshes||[]){const e=sub.effect||sub._drawWrapper?.effect;if(e?.key)sh.push([x.name,e.key,e.defines]);}}
     const row={image:canvas.toDataURL('image/png').split(',')[1],context:state(),minionMeshes:m.sort((a,b)=>a[0].localeCompare(b[0])),shaderKeys:sh.sort((a,b)=>JSON.stringify(a).localeCompare(JSON.stringify(b))),draws:engine._drawCalls?.current??null,indices:s.getActiveIndices(),resolution:[canvas.width,canvas.height],texture:window.inspectMinionPanelPreview()};engine.endFrame();return row;}
    const old=s.animationsEnabled;s.animationsEnabled=false;try{draw(false);return [draw(false),draw(true),draw(false)];}finally{window.setMinionPanelPreview(false);s.animationsEnabled=old;}
   },{site,phase,clock,third});
   for(let i=0;i<rows.length;i++){
    const {image,...row}=rows[i],name='team'+site.team+'-'+phase+'-'+(third?'third':'overhead')+'-'+['A','B','A2'][i]+'.png',raw=Buffer.from(image,'base64');writeFileSync(join(output,name),raw,{flag:'wx'});
    group.frames.push({...row,name,sha256:hash(raw)});
   }
   const [a,b,c]=group.frames,ids=x=>{const {active,...rest}=x.texture;return rest;};group.gates={exactContext:same(a.context,b.context)&&same(a.context,c.context)&&a.context.nav.length===841,actualTarget:a.minionMeshes.some(m=>m[0].startsWith('cached-m'+site.team+':')),activeMeshes:same(a.minionMeshes,b.minionMeshes)&&same(a.minionMeshes,c.minionMeshes),sameShaders:same(a.shaderKeys,b.shaderKeys)&&same(a.shaderKeys,c.shaderKeys),sameBudget:a.draws!==null&&a.draws===b.draws&&a.draws===c.draws&&a.indices===b.indices&&a.indices===c.indices,sameAtlas:same(ids(a),ids(b))&&same(ids(a),ids(c))&&!a.texture.active&&b.texture.active&&!c.texture.active,changed:a.sha256!==b.sha256,restore:a.sha256===c.sha256};
   // Compact large exact witnesses after comparison, keeping their hashes.
   for(const f of group.frames){for(const k of ['context','minionMeshes','shaderKeys']){f[k+'Sha256']=hash(Buffer.from(JSON.stringify(f[k])));if(k==='context')f.context={time:f.context.time,camera:f.context.camera,resources:f.context.resources,navCount:f.context.nav.length};else if(k==='minionMeshes')f.minionMeshes=f.minionMeshes.map(x=>x.slice(0,4));else delete f[k];}}
   save();
  }
 }catch(e){r.errors.push(String(e.stack||e))}
 finally{if(saved)try{await p.evaluate(({old})=>{window.setMinionPanelPreview?.(false);time=old.time;Object.assign(player,old.player);rememberPose(player);Object.assign(cam,old.cam);rememberPose(cam);setThirdPerson(old.third);cameraFree=old.cameraFree;thirdYaw=old.thirdYaw;thirdYawGoal=old.thirdYawGoal;thirdPitch=old.thirdPitch;thirdPose=old.thirdPose;cameraZoom=old.cameraZoom;cameraGoal=old.cameraGoal;freezeUntil=old.freezeUntil;accumulator=old.accumulator;paused=old.paused;},saved)}catch(e){r.errors.push(String(e.stack||e))}}
 // Observe ordinary moving minions with candidate active, without altering their gameplay.
 if(!r.errors.length)try{await p.evaluate(()=>{if(!window.setMinionPanelPreview(true))throw Error('motion atlas activation failed');});const begin=await p.evaluate(()=>({time,minions:minions.filter(alive).map(m=>[m,m.x,m.y]).map(([m,x,y])=>[m.id??null,m.team,x,y])}));await p.waitForFunction(t=>time>t+1,begin.time,{timeout:30000});const end=await p.evaluate(()=>({time,minions:minions.filter(alive).map(m=>[m.id??null,m.team,m.x,m.y]),texture:window.inspectMinionPanelPreview()}));r.motion={begin,end,passed:end.time>begin.time+1&&end.texture.active&&!same(begin.minions,end.minions)};await p.evaluate(()=>window.setMinionPanelPreview(false));}catch(e){r.errors.push(String(e.stack||e))}
 r.gates={coverage:r.groups.length===6&&r.groups.every(g=>g.frames.length===3),context:r.groups.every(g=>g.gates&&Object.values(g.gates).every(Boolean)),motion:r.motion?.passed===true,noError:r.errors.length===0};r.status=Object.values(r.gates).every(Boolean)?'PANEL_NATIVE_PASS_ART_PENDING':'HOLD';save();return r;
}
