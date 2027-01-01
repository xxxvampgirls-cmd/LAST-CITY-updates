// Existing production preview: trusted CDP contact events on the actual loaded match.
// Uses observed DOM pointer witnesses to distinguish a device/fixture mismatch from a gameplay regression.
import {createHash} from 'node:crypto';import {join} from 'node:path';
const state=p=>p.evaluate(()=>({ult:player.ult,angle:player.angle,joy:{...joy},stick:stickPointer,aim:ultimateAimGesture?{directional:ultimateAimGesture.directional,cancelled:ultimateAimGesture.cancelled,dragged:ultimateAimGesture.dragged,id:ultimateAimGesture.id}:null,fx:fx.filter(f=>f.mode==='ultimate'&&f.style===3).length,ready:ultimateAimReady(),directional:ultimateAimDirectional()}));
async function frame(p,dir,name){const b=await p.screenshot({path:join(dir,name+'.png'),animations:'disabled'});return {name:name+'.png',sha256:createHash('sha256').update(b).digest('hex'),resolution:[b.readUInt32BE(16),b.readUInt32BE(20)]}}
export async function captureAimMultitouch(p,dir,head){
 const r={scope:'Exact replay of already-validated terrain; real Oni match, trusted multi-touch, freeze elapsed match (no HP/input injection), exact actual cancelled/current ability',head,gates:{},frames:[],errors:[]};let old,cdp;
 try{old=await p.evaluate(()=>{const f=freezeUntil;freezeUntil=Number.MAX_SAFE_INTEGER;window.__aimPointerWitness=[];window.__aimPointerFn=e=>window.__aimPointerWitness.push([e.type,e.pointerId,e.pointerType,e.target?.id??'',e.isTrusted]);for(const name of ['pointerdown','pointerup','pointercancel'])document.addEventListener(name,window.__aimPointerFn,{capture:true,passive:true});return f;});
  cdp=await p.context().newCDPSession(p);const skill=await p.locator('[data-skill="ult"]').boundingBox(),stick=await p.locator('#stick').boundingBox();
  const point=(x,y,id)=>({x,y,id,radiusX:3,radiusY:3,force:1}),a=point(stick.x+.7*stick.width,stick.y+.5*stick.height,11),b=point(skill.x+.5*skill.width,skill.y+.5*skill.height,12);
  const send=(type,touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints});
  const before=await state(p);r.before=before;if(!before.ready||!before.directional)throw Error('legal actual Oni aim not ready');
  await send('touchStart',[a]);await send('touchStart',[a,b]);r.armed=await state(p);
  const cancel=await p.locator('#ultimateAimCancel').boundingBox();if(!cancel)throw Error('actual cancel target absent');
  const c=point(cancel.x+cancel.width/2,cancel.y+cancel.height/2,12);await send('touchMove',[a,c]);r.cancelPreview=await state(p);r.frames.push(await frame(p,dir,'unified-multitouch-cancel'));
  // The previous fixture ended the listed stick contact rather than aim.
  // Release the actual listed aim contact; confirm real pointerup ID from DOM.
  await send('touchEnd',[c]);r.afterCancel=await state(p);
  r.gates.simultaneous=r.armed.aim?.directional===true&&r.armed.stick!==null&&Math.hypot(r.armed.joy.x,r.armed.joy.y)>.05;
  r.gates.cancel=r.cancelPreview.aim?.cancelled===true&&r.afterCancel.aim===null&&r.afterCancel.ult===before.ult&&r.afterCancel.angle===before.angle&&r.afterCancel.fx===before.fx;
  r.gates.movementRetained=r.afterCancel.stick===r.armed.stick&&Math.hypot(r.afterCancel.joy.x,r.afterCancel.joy.y)>.05;
  if(r.gates.cancel&&r.gates.movementRetained){
   await send('touchStart',[a,b]);
   const freshCancel=await p.locator('#ultimateAimCancel').boundingBox();if(!freshCancel)throw Error('actual cancel rectangle absent on second contact');
   const viewport=p.viewportSize(),dx=b.x>=110?-90:90;
   const d=point(b.x+dx,b.y,12);r.castPath={from:b,to:d,cancelRect:freshCancel,viewport};
   if(d.x<10||d.x>viewport.width-10||d.y<10||d.y>viewport.height-10||((d.y>=freshCancel.y&&d.y<=freshCancel.y+freshCancel.height)&&Math.max(d.x,b.x)>=freshCancel.x&&Math.min(d.x,b.x)<=freshCancel.x+freshCancel.width))throw Error('planned drag intersects actual cancel area');
   await send('touchMove',[a,d]);r.releasePreview=await state(p);r.frames.push(await frame(p,dir,'unified-multitouch-aim'));
   await send('touchEnd',[d]);r.afterCast=await state(p);
   r.gates.cast=r.releasePreview.aim?.dragged===true&&!r.releasePreview.aim.cancelled&&r.afterCast.aim===null&&r.afterCast.ult>before.ult&&r.afterCast.fx>before.fx&&r.afterCast.stick===r.armed.stick;
  }else r.gates.cast=false;
  await send('touchEnd',[a]);r.afterAll=await state(p);r.gates.releaseClean=r.afterAll.stick===null&&r.afterAll.aim===null&&Math.hypot(r.afterAll.joy.x,r.afterAll.joy.y)<1e-6;
 }catch(e){r.errors.push(String(e.stack||e));}
 finally{if(cdp){await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]}).catch(()=>{});await cdp.detach().catch(()=>{});}if(old!==undefined)try{r.pointerWitness=await p.evaluate(f=>{const x=window.__aimPointerWitness;for(const name of ['pointerdown','pointerup','pointercancel'])document.removeEventListener(name,window.__aimPointerFn,true);delete window.__aimPointerFn;delete window.__aimPointerWitness;freezeUntil=f;return x;},old);}catch(e){r.errors.push(String(e.message||e));}}
 return r;
}
