// Retry only missed Player Spy camera input. Original 53283914438 lobby, art
// notice, and all traversal/control successes remain separate; no replay.
import {join} from 'node:path';
import {createHash} from 'node:crypto';
const sha=b=>createHash('sha256').update(b).digest('hex');
export async function captureCameraDrag(p,out,report,save){
 const q=report.camera={scope:'Trusted browser mouse pointer drag through stock radar pointer capture; actual stock toggle/return/zoom on ordinary landscape native HUD. Not physical multitouch.',frames:[],errors:[],gates:{}};
 const state=()=>p.evaluate(()=>({time,player:{x:player.x,y:player.y},world:S,free:cameraFree,focus:{...cameraFocus},cam:{x:cam.x,y:cam.y},goal:cameraGoal,zoom:cameraZoom,expanded:$('cameraControls').classList.contains('expanded'),aria:$('cameraToggle').getAttribute('aria-expanded'),text:$('cameraFollow').textContent,third:thirdPerson,ready:cameraInputAllowed(),rigs:modernRenderer.info().riggedHeroes,backend:modernRenderer.info().api}));
 async function capture(name){const b=await p.screenshot({path:join(out,name+'.png'),animations:'allow',timeout:45000});const f={name:name+'.png',sha256:sha(b),resolution:[b.readUInt32BE(16),b.readUInt32BE(20)]};q.frames.push(f);save();return f;}
 let oldFreeze=null;
 const tap=async id=>p.locator(id+':visible').first().tap({timeout:12000});
 async function tryStep(name,fn){try{await fn();}catch(e){q.errors.push({id:name,error:e.stack||e.message});}save();}
 try{
  oldFreeze=await p.evaluate(()=>{const f=freezeUntil;freezeUntil=Number.MAX_SAFE_INTEGER;accumulator=0;return f});
  q.before=await state();q.gates.initialCollapsed=q.before.ready&&!q.before.expanded&&q.before.aria==='false'&&await p.locator('#cameraToggle').isVisible()&&!await p.locator('#cameraFollow').isVisible()&&!await p.locator('#zoomIn').isVisible();
  // Observe real trusted events, never change stock camera behavior.
  await p.evaluate(()=>{const radar=$('lcRadar'),rows=[],observer=e=>{if(rows.length<32)rows.push({type:e.type,trust:e.isTrusted,pointer:e.pointerId,pointerType:e.pointerType,buttons:e.buttons,x:e.clientX,y:e.clientY,capture:radar.hasPointerCapture(e.pointerId)});};for(const k of ['pointerdown','pointermove','pointerup','pointercancel','lostpointercapture'])radar.addEventListener(k,observer);window.__qaRadar={rows,restore(){for(const k of ['pointerdown','pointermove','pointerup','pointercancel','lostpointercapture'])radar.removeEventListener(k,observer);delete window.__qaRadar;}}});
  await tryStep('radar-drag',async()=>{
   const b=await p.locator('#lcRadar').boundingBox();if(!b)throw Error('visible radar missing');q.radarBox=b;
   const a={x:b.x+b.width*.50,y:b.y+b.height*.50},norm={x:q.before.player.x>q.before.world/2?.20:.80,y:q.before.player.y>q.before.world/2?.20:.80},target={x:b.x+b.width*norm.x,y:b.y+b.height*norm.y};
   q.target={x:q.before.world*norm.x,y:q.before.world*norm.y};q.input={from:a,to:target,method:'Playwright mouse down/move/up; same stock pointer event/capture handlers, not touch'};
   await p.mouse.move(a.x,a.y);await p.mouse.down();try{await p.mouse.move(target.x,target.y,{steps:4});}finally{await p.mouse.up();}
   q.panned=await state();q.radarEvents=await p.evaluate(()=>window.__qaRadar.rows.slice());
   const down=q.radarEvents.find(e=>e.type==='pointerdown'&&e.trust&&e.buttons===1),move=q.radarEvents.find(e=>e.type==='pointermove'&&e.trust&&e.buttons===1&&e.capture),up=q.radarEvents.find(e=>e.type==='pointerup'&&e.trust);
   q.gates.radarDrag=!!down&&!!move&&!!up&&down.pointer===move.pointer&&move.pointer===up.pointer&&q.panned.free&&Math.hypot(q.panned.focus.x-q.target.x,q.panned.focus.y-q.target.y)<q.before.world*.035&&Math.hypot(q.panned.focus.x-q.before.player.x,q.panned.focus.y-q.before.player.y)>q.before.world*.20&&q.panned.time===q.before.time;
   q.dragFrame=await capture('camera-actual-pointer-drag');
  });
  if(!q.panned?.free){
   // A distinct documented stock UI action can establish follow precondition
   // without misrepresenting a failed radar drag as passed.
   await tryStep('lord-focus-fallback',async()=>{await tap('#lcLordObjective');q.fallback=await state();q.fallbackFrame=await capture('camera-actual-lord-focus');});
  }
  await tryStep('expand',async()=>{
   if(!(await state()).expanded)await tap('#cameraToggle');q.open=await state();q.gates.expand=q.open.expanded&&q.open.aria==='true'&&await p.locator('#cameraFollow').isVisible()&&await p.locator('#zoomIn').isVisible()&&await p.locator('#zoomOut').isVisible();q.openFrame=await capture('camera-actual-expanded');
  });
  await tryStep('follow',async()=>{
   q.followBefore=await state();if(!q.followBefore.expanded||!q.followBefore.free)throw Error('actual free camera follow precondition absent');
   await tap('#cameraFollow');q.follow=await state();q.gates.follow=!q.follow.free&&Math.hypot(q.follow.cam.x-q.follow.player.x,q.follow.cam.y-q.follow.player.y)<1&&q.follow.time===q.before.time;q.followFrame=await capture('camera-actual-follow');
  });
  await tryStep('zoom',async()=>{
   if(!(await state()).expanded)await tap('#cameraToggle');
   const s=await state(),z0=s.goal;await tap('#zoomIn');q.plus=await state();q.plusFrame=await capture('camera-actual-zoom-in');await tap('#zoomOut');q.minus=await state();q.minusFrame=await capture('camera-actual-zoom-out');
   q.gates.zoom=Math.abs(q.plus.goal-Math.min(1,z0+.20))<1e-6&&Math.abs(q.minus.goal-Math.max(0,q.plus.goal-.20))<1e-6&&Math.abs(q.minus.goal-z0)<1e-6&&q.plus.goal>z0&&q.plus.time===q.before.time&&q.minus.time===q.before.time;
  });
  await tryStep('collapse',async()=>{if((await state()).expanded)await tap('#cameraToggle');q.after=await state();q.gates.collapse=!q.after.expanded&&q.after.aria==='false'&&!await p.locator('#cameraFollow').isVisible()&&!await p.locator('#zoomIn').isVisible();q.afterFrame=await capture('camera-actual-collapsed');});
  q.gates.nativeMatch=[q.before,q.panned,q.open,q.follow,q.plus,q.minus,q.after].every(s=>s&&s.rigs===10&&s.backend==='WebGL'&&s.time===q.before.time&&Math.hypot(s.player.x-q.before.player.x,s.player.y-q.before.player.y)<1);
 }catch(e){q.errors.push({id:'setup',error:e.stack||e.message});}
 finally{if(!q.radarEvents)q.radarEvents=await p.evaluate(()=>window.__qaRadar?.rows?.slice()??[]).catch(()=>[]);await p.evaluate(()=>window.__qaRadar?.restore()).catch(()=>{});if(oldFreeze!==null)await p.evaluate(v=>{freezeUntil=v;accumulator=0},oldFreeze).catch(()=>{});save();}
 q.status=Object.values(q.gates).length===7&&Object.values(q.gates).every(Boolean)&&!q.errors.length?'OBSERVED_REMAINING_CAMERA_CONTROLS':'HOLD';save();
}
