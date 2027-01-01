// Real combined game, inspect actual Babylon socket/mesh buffers; no production instrumentation.
import {captureClassic} from './capture-classic.mjs';
export async function captureFinalSakuraLive(p,output,head){
 const r={scope:'Actual current Sakura hero, original weapon sockets, legal neutral target, trusted touch, real damage and active Babylon buffer; no A/B or physical FPS claims',head,gates:{},errors:[],frames:[]};
 try{
  r.station=await p.evaluate(()=>{
   if(!inMatch||over||paused||!alive(player)||player.i!==0||player.team!==0||player.ult>time)throw Error('legal Sakura ultimate unavailable');
   $('speed').value='1';let site,target;
   const candidates=camps.filter(z=>alive(z)&&!z.returning).sort((a,b)=>D(player,a)-D(player,b));
   for(const z of candidates){for(const d of [75,90,108,120]){for(let i=0;i<16;i++){const a=i*Math.PI/8,x=z.x+Math.cos(a)*d,y=z.y+Math.sin(a)*d;if(free(x,y,heroRadius(player))&&!inCover({x,y})&&lineClear({x,y},z)&&heroes.every(h=>h===player||!alive(h)||D(h,z)>210)){target=z;site={x,y,yaw:Math.atan2(z.y-y,z.x-x)};break}}if(site)break}if(site)break}
   if(!site)throw Error('no legal isolated camp station');
   clearAttack();route=[];player.x=site.x;player.y=site.y;player.angle=site.yaw;rememberPose(player);cam.x=site.x;cam.y=site.y;rememberPose(cam);cameraFree=false;setThirdPerson(true);thirdYaw=thirdYawGoal=site.yaw;thirdPitch=8;thirdPose=null;cameraZoom=cameraGoal=.78;
   const scene=BABYLON.Engine.Instances.flatMap(e=>e.scenes).find(s=>!s.isDisposed&&s.getEngine().getRenderingCanvas()===$('artScene'));
   if(!scene)throw Error('real native scene absent');
   const root=scene.getTransformNodeByName('custom-hero-0'),nodes=root?.getDescendants().filter(n=>n instanceof BABYLON.TransformNode)??[];
   const base=nodes.find(n=>n.name==='GlaiveHeel'),top=nodes.find(n=>n.name==='GlaiveTip');
   const initial=scene.meshes.filter(m=>m.name==='edge-sakura');
   if(!base||!top||initial.length!==1)throw Error('actual original Sakura socket/trail absent');
   const st=window.__finalSakura={scene,target,base,top,initialHP:target.hp,events:[],hits:[],samples:[],prior:{paused,freezeUntil,accumulator,animations:scene.animationsEnabled},oldHit:hit,held:false};
   st.listener=e=>{if(e.target.closest?.('[data-skill="ult"]'))st.events.push({type:e.type,trusted:e.isTrusted,pointerType:e.pointerType})};
   for(const n of ['pointerdown','pointerup'])document.addEventListener(n,st.listener,true);
   hit=function(a,b,...args){const hp=b.hp,out=st.oldHit(a,b,...args);if(a===player&&b===target&&b.hp<hp)st.hits.push({time,before:hp,after:b.hp});return out};
   const distance=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
   st.observer=scene.onAfterRenderObservable.add(()=>{
    if(!st.events.some(e=>e.trusted&&e.type==='pointerup')||player.ult<=time)return;
    const mesh=scene.meshes.filter(m=>m.name==='edge-sakura');
    if(mesh.length!==1||!mesh[0].isEnabled())return;
    const m=mesh[0],pos=Array.from(m.getVerticesData('position')??[]),col=Array.from(m.getVerticesData('color')??[]);
    if(pos.length!==54||col.length!==72||!pos.every(Number.isFinite)||!col.every(Number.isFinite))return;
    base.computeWorldMatrix(true);top.computeWorldMatrix(true);
    const a=base.getAbsolutePosition().asArray(),b=top.getAbsolutePosition().asArray();
    const movement=distance(pos.slice(0,3),pos.slice(9,12))+distance(pos.slice(6,9),pos.slice(15,18));
    const q={time,indices:m.getTotalIndices(),vertices:m.getTotalVertices(),movement,baseError:distance(a,pos.slice(0,3)),topError:distance(b,pos.slice(6,9)),positions:pos,colors:col,base:a,top:b,material:m.material?.name,resources:[scene.meshes.length,scene.materials.length,scene.textures.length,scene.lights.length]};
    if(st.samples.length<12)st.samples.push(q);
    if(q.indices!==60||q.movement<.05||q.baseError>.25||q.topError>.25)return;
    st.active=q;st.held=true;paused=true;freezeUntil=Number.MAX_SAFE_INTEGER;accumulator=0;scene.animationsEnabled=false;
    scene.onAfterRenderObservable.remove(st.observer);st.observer=null;
   });
   return {...site,target:target.name,hp:target.hp,time,readyAt:player.ult,initialMeshCount:initial.length,originalSockets:[base.name,top.name]};
  });
  await p.waitForFunction(()=>modernRenderer.info().cameraMode===0&&!kickoffActive()&&!paused,null,{timeout:90000});
  await p.locator('.skills [data-skill="ult"]').tap({timeout:45000});
  await p.waitForFunction(()=>window.__finalSakura?.held===true,null,{timeout:90000});
  r.active=await p.evaluate(()=>({time,ult:player.ult,events:window.__finalSakura.events,active:window.__finalSakura.active,samples:window.__finalSakura.samples}));
  r.frames.push(await captureClassic(p,output,'final-sakura-actual-live-trail',{scenario:'ACTUAL_NATIVE_MOVING_PREMIUM_BLADE',time:r.active.time},head));
  await p.evaluate(()=>{const s=window.__finalSakura;paused=s.prior.paused;freezeUntil=s.prior.freezeUntil;accumulator=s.prior.accumulator;s.scene.animationsEnabled=s.prior.animations});
  await p.waitForFunction(t=>time>=t+.85||over,r.active.time,{timeout:60000});
  r.final=await p.evaluate(()=>{const s=window.__finalSakura;return {time,hit:s.hits,initialHP:s.initialHP,targetHP:s.target.hp,active:s.scene.meshes.filter(m=>m.name==='edge-sakura').map(m=>({enabled:m.isEnabled(),indices:m.getTotalIndices()}))}});
 }catch(e){r.errors.push(String(e.stack||e));}
 finally{try{r.cleanup=await p.evaluate(()=>{const s=window.__finalSakura;if(!s)return null;const d={samples:s.samples,events:s.events,hit:s.hits};if(s.observer)s.scene.onAfterRenderObservable.remove(s.observer);for(const n of ['pointerdown','pointerup'])document.removeEventListener(n,s.listener,true);hit=s.oldHit;paused=s.prior.paused;freezeUntil=s.prior.freezeUntil;accumulator=s.prior.accumulator;s.scene.animationsEnabled=s.prior.animations;delete window.__finalSakura;return d})}catch(e){r.errors.push(String(e.message||e))}}
 const a=r.active?.active;
 r.gates={originalSockets:r.station?.originalSockets?.join(',')==='GlaiveHeel,GlaiveTip'&&r.station?.initialMeshCount===1,actualTrustedTouch:r.active?.events?.some(e=>e.type==='pointerup'&&e.trusted&&e.pointerType==='touch')===true,actualCast:r.active?.ult>r.active?.time,actualMovingRibbon:a?.indices===60&&a.vertices===18&&a.movement>.05,actualSocketContact:a?.baseError<=.25&&a?.topError<=.25,actualStockHit:r.final?.hit?.some(h=>h.after<h.before)===true,oneNativeFrame:r.frames.length===1&&r.frames[0].native&&r.frames[0].backend==='WebGL',noErrors:!r.errors.length};
 return r;
}
