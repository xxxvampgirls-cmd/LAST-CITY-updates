// Real .11.5 normal-scale controlled A/B/A2; no match-time advancement.
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
export const PLASMA_SITES=Object.freeze([
 {id:'plasma-west',center:[830,712],x:892.370,y:825.219,yaw:-2.071237139942191,pitch:8,zoom:.78},
 {id:'plasma-east',center:[2170,2288],x:2107.630,y:2174.781,yaw:1.0703555136476028,pitch:8,zoom:.78}
]);
const phases=[['day',150],['night',390]];
const toggleClock=(page,enabled)=>page.evaluate(value=>{
 const B=window.BABYLON,canvas=document.getElementById('artScene'),matches=(B.Engine.Instances||B.EngineStore.Instances).flatMap(e=>e.scenes).filter(s=>!s.isDisposed&&s.activeCamera&&s.getEngine().getRenderingCanvas()===canvas);
 if(matches.length!==1||typeof matches[0].animationsEnabled!=='boolean')throw Error('actual animation scene not unique');
 const s=matches[0],before=s.animationsEnabled;if(value!==null)s.animationsEnabled=value;return {before,after:s.animationsEnabled,animatables:s.animatables.length};
},enabled);
const collect=page=>page.evaluate(()=>{
 if(!inMatch||over||assetLoading||!alive(player)||!window.plasmaSocketQAInspect||!window.plasmaSocketQASource||!window.plasmaSocketQASet)throw Error('exact native plasma witness missing');
 const nav=[];for(let x=100;x<=2900;x+=100)for(let y=100;y<=2900;y+=100)nav.push([free(x,y,heroRadius(player)),!!inCover({x,y})]);
 const actors=camps.filter(c=>c.species==='plasmabeast'||c.name==='Плазмозверь').map(c=>({owner:c.owner,team:c.team,kind:c.kind,type:c.type,species:c.species,name:c.name,home:c.home?{x:c.home.x,y:c.home.y}:{x:c.x,y:c.y},radius:c.r??c.radius??null})).sort((a,b)=>a.owner-b.owner);
 return {inspect:window.plasmaSocketQAInspect(),source:window.plasmaSocketQASource(),nav,heroRadius:heroRadius(player),actors};
});
const exactLane=async(page,lane)=>page.evaluate(x=>{
 const old=window.plasmaSocketQAInspect();if(!old||old.rows.length!==2||!window.plasmaSocketQASet(x))throw Error('exact same-buffer lane switch rejected');
 const now=window.plasmaSocketQAInspect();if(now.rows.some(r=>r.lane!==x||!r.identity||!r.exactCurrent))throw Error('native source mismatch after switch');return true
},lane);
export async function capturePlasma(page,dir,commit,capture,checkpoints,{readyMs,onProgress=()=>{}}={}){
 const clock=await toggleClock(page,null);if(!clock.before||!clock.animatables)throw Error('base animation clock unavailable');
 const before=await collect(page);if(before.inspect.rows.length!==2||before.inspect.rows.some(r=>!r.identity||!r.exactCurrent||r.lane!=='A')||before.actors.length!==2||before.nav.length!==841)throw Error('native plasma exact source preflight failed');
 const groups=[];
 try{
  for(const site of PLASMA_SITES)for(const [phase,time] of phases)for(const third of [false,true]){
   const lanes=['A','B','A2'].map(id=>({id,apply:async page=>{await toggleClock(page,false);await exactLane(page,id==='A2'?'A':id);}}));
   try{const frames=await checkpoints(page,dir,commit,capture,{sites:[site],modes:[third],phases:[[phase,time]],lanes});
    if(frames.length!==3||frames.some(x=>x.animationsEnabled!==false||!x.poseMeshCount||!x.plasma))throw Error('complete frozen native triple missing');
    groups.push({site:site.id,center:site.center,third,phase,frames});await onProgress({groups:groups.slice(),complete:false});
   }finally{await exactLane(page,'A');await toggleClock(page,true);}
  }
 }finally{await exactLane(page,'A');await toggleClock(page,clock.before);}
 const final=await toggleClock(page,null),after=await collect(page);
 return {before,after,groups,readyMs,restored:final.before===clock.before,comparison:comparePlasma({before,after,groups,readyMs,restored:final.before===clock.before})};
}
const canonical=x=>x.slice().sort((a,b)=>a.center[0]-b.center[0]);
const materialContext=r=>[r.material,r.world,r.trimWorld,r.floor.name,r.floor.vertices,r.floor.triangles,r.floor.pickable,r.floor.collision,r.trim.name,r.trim.vertices,r.trim.triangles,r.trim.pickable,r.trim.collision];
const frameContext=(a,b)=>a.native&&b.native&&a.commit===b.commit&&a.time===b.time&&a.phase===b.phase&&a.backend===b.backend&&a.quality===b.quality&&a.dpr===b.dpr&&a.zoom===b.zoom&&['actor','camera','light','resolution','viewport','dayNight'].every(k=>same(a[k],b[k]));
function materialAndCueContext(a,b,center){
 const A=canonical(a.plasma.rows),B=canonical(b.plasma.rows);
 if(A.length!==2||B.length!==2||!same(a.plasma.resources,b.plasma.resources))return false;
 return A.every((r,i)=>{const q=B[i],target=same(r.center,center);return r.identity&&q.identity&&r.exactCurrent&&q.exactCurrent&&same(r.center,q.center)&&same(materialContext(r),materialContext(q))&&r.innerProtected===252&&q.innerProtected===252&&r.retractedOuterSamples===6&&q.retractedOuterSamples===6&&r.floor.enabled===q.floor.enabled&&r.trim.enabled===q.trim.enabled&&r.floor.visibility===q.floor.visibility&&r.trim.visibility===q.trim.visibility&&(!target||r.floor.enabled&&r.trim.enabled&&!r.floor.pickable&&!r.trim.pickable&&!r.floor.collision&&!r.trim.collision)});
}
export function comparePlasma(result){
 const {before:a,after:b,groups,readyMs,restored}=result;
 if(!a||!b||!Array.isArray(groups))return {status:'HOLD',reason:'missing native groups'};
 const coverage=groups.length===8&&new Set(groups.map(g=>g.site+'/'+g.phase+'/'+g.third)).size===8&&PLASMA_SITES.every(s=>groups.filter(g=>g.site===s.id&&same(g.center,s.center)).length===4)&&groups.every(g=>g.frames.length===3);
 const nav=a.nav.length===841&&b.nav.length===841&&a.heroRadius===b.heroRadius&&same(a.nav,b.nav)&&same(a.actors,b.actors);
 const inputs=canonical(a.source),out=canonical(b.source);
 const authority=inputs.length===2&&out.length===2&&same(inputs,out)&&inputs.every(r=>r.summary.floorVertices===540&&r.summary.floorTriangles===252&&r.summary.trimVertices===780&&r.summary.trimTriangles===314&&r.summary.retractedOuterSamples===6&&r.summary.changedAnnulusVertices>100&&same(r.A.indices,r.B.indices)&&same(r.A.normals,r.B.normals)&&same(r.actualFloor.indices,r.A.indices)&&same(r.actualTrim.indices,r.trim.indices));
 const context=coverage&&groups.every(g=>{const [x,y,z]=g.frames;return frameContext(x,y)&&frameContext(x,z)&&x.animationsEnabled===false&&y.animationsEnabled===false&&z.animationsEnabled===false&&x.poseMeshCount===y.poseMeshCount&&x.poseMeshCount===z.poseMeshCount&&x.poseSha256===y.poseSha256&&x.poseSha256===z.poseSha256&&x.plasma.rows.every(r=>r.lane==='A')&&y.plasma.rows.every(r=>r.lane==='B')&&z.plasma.rows.every(r=>r.lane==='A')&&materialAndCueContext(x,y,g.center)&&materialAndCueContext(x,z,g.center)});
 const counters=coverage&&groups.every(g=>{const [a,b,c]=g.frames;return Number.isFinite(a.draws)&&a.draws===b.draws&&a.draws===c.draws&&Number.isFinite(a.indices)&&a.indices===b.indices&&a.indices===c.indices});
 const noOp=coverage&&groups.every(g=>g.frames[0].sha256===g.frames[2].sha256);
 const changed=coverage&&groups.every(g=>g.frames[0].sha256!==g.frames[1].sha256);
 const gates={coverage,nav,authority,context,counters,noOp,changed,clockRestored:restored===true,strictReady:Number.isFinite(readyMs)&&readyMs<=90000};
 return {status:Object.values(gates).every(Boolean)?'TECHNICAL_PASS_ART_PENDING':'HOLD',gates,limits:'Controlled native A/B/A2 same scene. Not natural traversal, art acceptance, or phone FPS. Any whole-frame no-op/context drift is HOLD; no inferred pixel attribution.'};
}
