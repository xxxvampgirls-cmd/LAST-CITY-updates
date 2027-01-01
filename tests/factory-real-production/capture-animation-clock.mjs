const cases=[{site:{id:'qa-anim-central',x:1242.389321881345,y:1757.610678118655,yaw:-Math.PI/4,pitch:8,zoom:.78},third:true,phase:['day',150]},{site:{id:'qa-anim-west',x:396.44372901713496,y:834.432249502499,yaw:0,pitch:8,zoom:.78},third:false,phase:['night',390]}];
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const sceneToggle=(page,enabled)=>page.evaluate(value=>{
 const B=window.BABYLON, canvas=document.getElementById('artScene'),matches=(B.Engine.Instances||B.EngineStore.Instances).flatMap(e=>e.scenes).filter(s=>!s.isDisposed&&s.activeCamera&&s.getEngine().getRenderingCanvas()===canvas);
 if(matches.length!==1||typeof matches[0].animationsEnabled!=='boolean')throw Error('actual active Babylon animation scene not unique');
 const s=matches[0],before=s.animationsEnabled;if(value!==null)s.animationsEnabled=value;
 return {before,after:s.animationsEnabled,animatables:s.animatables.length};
},enabled);
export async function captureAnimationClock(page,dir,commit,capture,checkpoints,onGroup=()=>{}){
 const start=await sceneToggle(page,null);
 if(start.before!==true||!start.animatables)throw Error('animation clock not active');
 const result=[];
 try{
  for(const {site,third,phase} of cases){
   await sceneToggle(page,true);
   const lanes=[['U0','legacy',true],['U1','legacy',true],['A','legacy',false],['B','candidate',false],['A2','legacy',false]].map(([id,mode,animations])=>({id,apply:async page=>{
    await sceneToggle(page,animations);
    const token=await page.evaluate(m=>window.__denseGrassAuditArm(m),mode);
    await page.waitForFunction(t=>window.__denseGrassAuditRead()?.id===t&&window.__denseGrassAuditRead()?.done,token,{timeout:25000});
   }}));
   const wrapped=async(...args)=>{const f=await capture(...args),audit=await page.evaluate(()=>window.__denseGrassAuditRead());return {...f,audit};};
   try{
    const frames=await checkpoints(page,dir,commit,wrapped,{sites:[site],modes:[third],phases:[phase],lanes});
    result.push({site:site.id,third,frames,...compareAnimationClock(frames)});
    await onGroup(result.slice());
   }finally{await sceneToggle(page,true);}
  }
 }finally{await sceneToggle(page,start.before);}
 const end=await sceneToggle(page,null);
 return {groups:result,restored:end.before===start.before,initial:start,final:end,scope:'Calibration of test-only Babylon animation freeze with exact real game frame/pose witnesses. No natural-match motion or performance claim.'};
}

export function compareAnimationClock(frames){
 if(frames?.length!==5||!frames.every(f=>f.native&&f.poseMeshCount>0&&typeof f.poseSha256==='string'&&f.audit?.records?.length))throw Error('actual five rendered frame witnesses required');
 const [U0,U1,A,B,A2]=frames;
    const context=[U1,A,B,A2].every(x=>same(x.actor,U0.actor)&&same(x.camera,U0.camera)&&same(x.light,U0.light)&&same(x.resolution,U0.resolution)&&x.time===U0.time&&x.phase===U0.phase&&x.draws===U0.draws&&x.indices===U0.indices);
    const observedDrift=U0.animationsEnabled&&U1.animationsEnabled&&(U0.poseSha256!==U1.poseSha256)&&U0.sha256!==U1.sha256;
    const frozen=[A,B,A2].every(x=>x.animationsEnabled===false&&x.poseMeshCount>0&&x.poseSha256===A.poseSha256&&same(x.animatables,A.animatables));
    const auditExact=frames.flatMap(f=>f.audit.records).every(x=>x.acceptedSame&&x.shownSame&&x.nearSame&&x.fadedSame&&x.ghostSame);
    const pixels=A.sha256===B.sha256&&A.sha256===A2.sha256;
    const noOpRollback=A.sha256===A2.sha256;
    const reductions=B.audit.records.filter(x=>x.used).map(x=>({items:x.items,cells:x.cells,coarse:x.coarseChecks,narrow:x.candidateChecks,legacy:x.legacyChecks,net:x.legacyChecks-x.candidateChecks-x.coarseChecks}));
 return {gates:{context,observedDrift,frozen,auditExact,pixels,noOpRollback,used:reductions.some(x=>x.net>0)},reductions};
}
