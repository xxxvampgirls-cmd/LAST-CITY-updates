// Native controlled pose only; use existing captureWestCheckpoints and captureClassic.
export const WEST_DRIFT_SITES=[{id:'west-drift-site0',x:396.44372901713496,y:834.432249502499,yaw:0,pitch:8,zoom:.78},{id:'west-drift-site1',x:519.1768708114333,y:838.730995071065,yaw:0,pitch:8,zoom:.78}];
const same=(x,y)=>JSON.stringify(x)===JSON.stringify(y);
export async function captureWestDrift(page,dir,commit,capture,captureCheckpoints,{sites=WEST_DRIFT_SITES,modes=[true,false],onGroup=()=>{}}={}){
 const results=[];const flags=await page.evaluate(()=>window.westDriftInspect?.());if(!flags?.ok||!flags.requested)throw Error('west drift plan unavailable');
 for(const site of sites)for(const third of modes){
  const cases=[{id:'A',on:false,time:390},{id:'B0',on:true,time:390},...Array.from({length:4},(_,i)=>({id:'B'+(i+1),on:true,time:390+(i+1)*1.35})),{id:'A2',on:false,time:390},{id:'day',on:true,time:150}],rows=[];
  for(const c of cases){const phase=c.id==='day'?'day':'night';const wrapped=async(...args)=>{const frame=await capture(...args),witness=await page.evaluate(()=>({west:window.westDriftInspect(),actors:heroes.filter(h=>h!==player).map(h=>[h.id,h.team,h.x,h.y,!!inCover(h),h.hp])}));return {...frame,witness};};
   const frames=await captureCheckpoints(page,dir,commit,wrapped,{sites:[site],modes:[third],phases:[[phase,c.time]],lanes:[{id:c.id,apply:async page=>page.evaluate(on=>window.setWestDriftPreview(on),c.on)}]});if(frames.length!==1)throw Error('missing single actual west frame');rows.push({...frames[0],case:c.id});
  }
  results.push({site:site.id,third,rows,verdict:compareWestDrift(rows,third)});await onGroup(results.slice());
 }
 await page.evaluate(()=>window.setWestDriftPreview(true));return results;
}
export function compareWestDrift(rows,third){
 const [A,B0,B1,B2,B3,B4,A2,day]=rows||[];if(!day||!rows.every(x=>x.native&&x.witness?.west?.ok))return {status:'HOLD',reason:'missing actual native witness'};
 const W=x=>x.witness.west,frame=x=>W(x).frame;
 const motion=[B0,B1,B2,B3,B4];
 const budget=[A,...motion,A2].every(x=>frame(x).westCount===8&&W(x).rows.length===8&&frame(x).after-frame(x).preceding===8&&frame(x).after<=frame(x).capacity);
 const dayAbsent=frame(day).westCount===0&&!frame(day).active&&W(day).rows.length===0;
 const track=x=>W(x).rows.filter(r=>r.j>0),haze=x=>W(x).rows.filter(r=>r.j===0);
 const stage=motion.every(x=>frame(x).active&&track(x).every(p=>p.variant==='edge-drift')&&haze(x).every(p=>third?p.variant==='depth-haze'&&p.depth>0&&p.sx===26&&p.sy===6:p.variant==='legacy'));
 const spans=track(B0).map((p,i)=>Math.max(...motion.flatMap(x=>motion.map(y=>Math.hypot(track(x)[i].x-track(y)[i].x,track(x)[i].z-track(y)[i].z)))));
 const movement=spans.length===6&&spans.every(n=>n>15);
 const alphaParity=same(W(A).rows.map(r=>r.alpha),W(B0).rows.map(r=>r.alpha))&&same(W(A).rows,W(A2).rows);
 const context=[B0,A2].every(x=>x.time===A.time&&x.phase===A.phase&&same(x.actor,A.actor)&&same(x.camera,A.camera)&&same(x.light,A.light)&&same(x.resolution,A.resolution)&&x.draws===A.draws&&x.indices===A.indices);
 const occupancy=rows.every(x=>same(x.witness.actors,A.witness.actors));
 const restored=A.sha256===A2.sha256,changed=A.sha256!==B0.sha256;
 const gates={budget,dayAbsent,stage,movement,alphaParity,context,occupancy,restored,changed};return {status:Object.values(gates).every(Boolean)?'TECHNICAL_PASS_ART_PENDING':'HOLD',gates,spans,limits:'Actual sampled normal-scale frames, not continuous video or independent art approval; enemy pixel concealment requires separate native visual gate.'};
}
