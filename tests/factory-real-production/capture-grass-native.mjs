const sites=[{id:'central-grass-allied',x:1242.389321881345,y:1757.610678118655,yaw:-Math.PI/4,pitch:8,zoom:.78},{id:'central-grass-enemy',x:1757.610678118655,y:1242.389321881345,yaw:3*Math.PI/4,pitch:8,zoom:.78},{id:'west-grass',x:396.44372901713496,y:834.432249502499,yaw:0,pitch:8,zoom:.78}];
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
export async function captureGrassNative(page,dir,commit,capture,captureCheckpoints,onGroup=()=>{}){
 const info=await page.evaluate(()=>window.__denseGrassAuditInfo?.()),input=await page.evaluate(()=>window.__denseGrassAuditInput?.());
 if(!info?.some(x=>x.indexed&&x.items>=512)||!input?.length)throw Error('actual indexed dense grass unavailable');
 const groups=[];
 for(const [i,site] of sites.entries())for(const third of [false,true]){
   const lanes=[['A','legacy'],['B','candidate'],['A2','legacy']].map(([id,mode])=>({id,apply:async page=>{const token=await page.evaluate(m=>window.__denseGrassAuditArm(m),mode);await page.waitForFunction(t=>window.__denseGrassAuditRead()?.id===t&&window.__denseGrassAuditRead()?.done,token,{timeout:25000});}}));
   const wrapped=async(...args)=>{const image=await capture(...args),audit=await page.evaluate(()=>window.__denseGrassAuditRead());return {...image,audit};};
   const frames=await captureCheckpoints(page,dir,commit,wrapped,{sites:[site],modes:[third],phases:[i===2?['night',390]:['day',150]],lanes});
   const [A,B,A2]=frames,records=frames.flatMap(x=>x.audit?.records||[]);
   const exact=records.length>0&&records.every(x=>x.acceptedSame&&x.shownSame&&x.nearSame&&x.fadedSame&&x.ghostSame);
   const reductions=B.audit.records.filter(x=>x.used).map(x=>({items:x.items,cells:x.cells,coarse:x.coarseChecks,narrow:x.candidateChecks,legacy:x.legacyChecks,net:x.legacyChecks-x.candidateChecks-x.coarseChecks}));
   const context=[B,A2].every(x=>same(x.actor,A.actor)&&same(x.camera,A.camera)&&same(x.light,A.light)&&same(x.resolution,A.resolution)&&x.time===A.time&&x.phase===A.phase&&x.draws===A.draws&&x.indices===A.indices);
   const fingerprint=x=>x.audit.records.map(r=>({items:r.items,accepted:r.accepted,shown:r.shown,ghosts:r.ghosts,view:r.view,hero:r.hero}));
   const sameVisible=same(fingerprint(A),fingerprint(B))&&same(fingerprint(A),fingerprint(A2)); 
   const gates={exact,sameVisible,context,pixels:A.sha256===B.sha256&&A.sha256===A2.sha256};
   groups.push({site:site.id,third,frames,gates,reductions});await onGroup(groups.slice());
 }
 const inputAfter=await page.evaluate(()=>window.__denseGrassAuditInput());
 const usedGroups=groups.filter(g=>g.reductions.some(r=>r.net>0)).length;
 return {info,input,inputUnchanged:same(input,inputAfter),groups,usedGroups,allParity:groups.every(g=>Object.values(g.gates).every(Boolean))&&usedGroups>=2,scope:'Actual final grass visibility ordered parity; audit deliberately adds shadow loop, cannot measure CPU-time or FPS gain.'};
}
