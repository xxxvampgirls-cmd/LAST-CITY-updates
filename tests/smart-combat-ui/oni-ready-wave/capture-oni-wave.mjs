// Shared one-boot Oni UI/combat witness: use genuine existing R record only.
// Caller owns actual cast, legal match and controlled freeze/aging. This
// capture module never changes combat time, HP, targets, FX or controls.
import fs from 'node:fs';import path from 'node:path';import {createHash} from 'node:crypto';
const sha=b=>createHash('sha256').update(b).digest('hex'),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const snapshot=()=>{
 const F=Number.isFinite;
 const ev=fx.filter(f=>f.mode==='ultimate'&&f.style===3&&f.cone===true&&[290,290*1.1].includes(f.reach)&&f.windup===.18&&f.max===.75&&F(f.life)&&f.life>0&&f.life<=f.max);
 if(ev.length!==1)throw Error('exact one actual Oni R required');
 const f=ev[0],age=f.max-f.life;
 if(age<.23||age>.60)throw Error('capture exact post-impact age .23-.60; caller must use real existing event');
 if(player.team!==0||player.i!==3||!inMatch||over||!active3D||assetLoading||kickoffActive()||freezeUntil<performance.now()+4000)throw Error('exact live Oni and held render witness required');
 const B=window.BABYLON,canvas=$('artScene'),scenes=(B.Engine.Instances||B.EngineStore.Instances).flatMap(e=>e.scenes).filter(s=>!s.isDisposed&&s.activeCamera&&s.getEngine().getRenderingCanvas()===canvas);
 if(scenes.length!==1)throw Error('actual native scene not unique');const scene=scenes[0];
 const pool=scene.meshes.filter(m=>m.isEnabled()&&m.thinInstanceCount>0&&m.material?.name==='fx 3'&&(m.name==='shard'||m.name==='cut')).map(m=>({name:m.name,material:m.material.name,count:m.thinInstanceCount,indices:m.getTotalIndices(),matrices:Array.from(m._thinInstanceDataStorage?.matrixData?.slice(0,m.thinInstanceCount*16)||[])})).sort((a,b)=>a.name.localeCompare(b.name));
 return{event:{a:{...f.a},style:f.style,mode:f.mode,cone:f.cone,angle:f.angle,reach:f.reach,windup:f.windup,life:f.life,max:f.max,age},time,player:{x:player.x,y:player.y,hp:player.hp,angle:player.angle,ult:player.ult,cd:player.cd,castUntil:player.castUntil},warning:fx.filter(f=>f.readability&&f.readability.casterId===3).map(f=>({...f.readability})),pending:pendingHits.map(f=>({a:heroStyle(f.a),b:heroStyle(f.b),at:f.at,amount:f.amount,range:f.range})),factory:window.premiumEffectFactoryInspect?.(),pool,resources:{materials:scene.materials.length,textures:scene.textures.length,meshes:scene.meshes.length,lights:scene.lights.length},camera:{mode:scene.activeCamera.mode,position:scene.activeCamera.position.asArray(),target:scene.activeCamera.target?.asArray()??null},native:modernRenderer?.info()?.riggedHeroes===10&&modernRenderer.info().api==='WebGL'&&!canvas.hidden,sceneFrame:scene.getFrameId()};
};
async function toggleFrames(p,on){return p.evaluate(on=>{
 const B=window.BABYLON,canvas=$('artScene'),scenes=(B.Engine.Instances||B.EngineStore.Instances).flatMap(e=>e.scenes).filter(s=>!s.isDisposed&&s.activeCamera&&s.getEngine().getRenderingCanvas()===canvas);if(scenes.length!==1)throw Error('actual native scene not unique');
 const f=window.premiumEffectFactoryInspect?.();if(!f?.ready||f.enabled!==true||!f.oniWaveRequested||typeof window.setPremiumOniWavePreview!=='function')throw Error('exact existing prepared factory/QA gate required');
 window.setPremiumOniWavePreview(on);const scene=scenes[0];
 return new Promise((resolve,reject)=>{let n=0,h;const timeout=setTimeout(()=>{scene.onAfterRenderObservable.remove(h);reject(Error('native frame timeout'))},30000);h=scene.onAfterRenderObservable.add(()=>{if(++n<2)return;scene.onAfterRenderObservable.remove(h);clearTimeout(timeout);resolve(scene.getFrameId())})});
 },on);}
function matrixRows(p){return Array.from({length:p.count},(_,i)=>p.matrices.slice(i*16,i*16+16))}
function outer(f){const p=f.pool.find(x=>x.name==='shard'),e=f.event;if(!p)return[];const k=(e.age-e.windup)/.57,R=e.reach*(1+.04*k);return matrixRows(p).filter(m=>m.length===16&&Math.abs(Math.hypot(m[12]-e.a.x,m[14]-e.a.y)-R)<.05)}
const invariant=f=>({event:f.event,time:f.time,player:f.player,warning:f.warning,pending:f.pending});
function cameraSame(a,b){const near=(x,y)=>Array.isArray(x)&&Array.isArray(y)&&x.length===3&&y.length===3&&x.every((v,i)=>Number.isFinite(v)&&Number.isFinite(y[i])&&Math.abs(v-y[i])<=1);return a?.mode===b?.mode&&near(a.position,b.position)&&(a.target===null&&b.target===null||near(a.target,b.target))}
export function validateOniWaveFrames(frames){
 if(frames.length!==3||!frames.every(f=>f.native&&f.pool.length===2&&f.pool.every(p=>p.count>0&&p.matrices.length===p.count*16&&p.matrices.every(Number.isFinite))))return false;
 const [a,b,c]=frames,signature=f=>f.pool.map(({name,material,count,indices})=>({name,material,count,indices})),f=(x,n)=>x.factory?.oniWavePreview===n&&x.factory.oniWaves===(n?1:0);
 const oa=outer(a),ob=outer(b),oc=outer(c);
 return a.warning.length>0&&f(a,false)&&f(b,true)&&f(c,false)&&[a,b,c].every(x=>x.factory?.enabled===true)&&a.factory.expectedInstances===b.factory.expectedInstances&&a.factory.expectedInstances===c.factory.expectedInstances&&
 same(invariant(a),invariant(b))&&same(invariant(a),invariant(c))&&cameraSame(a.camera,b.camera)&&cameraSame(a.camera,c.camera)&&same(a.resources,b.resources)&&same(a.resources,c.resources)&&same(signature(a),signature(b))&&same(signature(a),signature(c))&&same(a.pool,c.pool)&&!same(a.pool,b.pool)&&oa.length>=23&&same(oa,ob)&&same(oa,oc);
}
// Invoke after actual R committed, resolved if caller's authority check
// requires it, and held at existing .23-.60 age. No second scene/boot. Keep
// the original UI timing/witness distinct; this is purely visual.
export async function captureOniWaveSameEvent(page,output,{onProgress=()=>{}}={}){
 const r={status:'HOLD',scope:'same already-authorized actual local Oni R; frozen event A/B/A, one existing PR229 factory; no combat mutation',frames:[],errors:[]};
 try{
  const initial=await page.evaluate(snapshot);r.initial=initial;
  if(!initial.factory?.ready||!initial.factory?.oniWaveRequested)throw Error('existing factory not prepared with premiumOniWave flags');
  await page.evaluate(()=>{if(!window.setPremiumEffectFactory?.(true))throw Error('existing factory unavailable')});
  for(const [tag,on] of [['A',false],['B',true],['A2',false]]){
   const frameId=await toggleFrames(page,on),state=await page.evaluate(snapshot);
   const name='oni-premium-wave-'+tag+'.png',b=await page.screenshot({path:path.join(output,name)});
   r.frames.push({...state,frameId,name,sha256:sha(b),bytes:b.length,resolution:[b.readUInt32BE(16),b.readUInt32BE(20)]});await onProgress(r);
  }
  r.outerMatrixCounts=r.frames.map(x=>outer(x).length);r.functional=validateOniWaveFrames(r.frames);r.status=r.functional?'ONI_WAVE_ACTUAL_TECH_PASS_ART_PENDING':'HOLD';
 }catch(e){r.errors.push(String(e.stack||e));}
 finally{try{await page.evaluate(()=>window.setPremiumOniWavePreview?.(true))}catch{}fs.writeFileSync(path.join(output,'oni-wave-receipt.json'),JSON.stringify(r,null,2));}
 return r;
}
