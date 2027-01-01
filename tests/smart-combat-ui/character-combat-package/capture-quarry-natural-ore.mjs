import {captureClassic} from './capture-classic.mjs';
import {captureWestCheckpoints} from './capture-west-checkpoints.mjs';
import {createHash} from 'node:crypto';
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const inspect=async(p,site)=>p.evaluate(site=>{
 const rows=window.quarryNaturalOreInspect?.();if(rows?.length!==2)throw Error('real quarry trim pair missing');
 const nav=[];for(let x=100;x<=2900;x+=100)for(let y=100;y<=2900;y+=100)nav.push([free(x,y,heroRadius(player)),!!inCover({x,y})]);
 const authority={time,player:[player.x,player.y,player.hp,player.gold],score:[...score],camps:camps.map(z=>[z.name,z.x,z.y,z.hp,z.owner]),bases:bases.map(z=>z.hp),towers:towers.map(z=>z.hp)};
 const row=rows[site.index],pos=project3(row.anchor[0],row.anchor[1],5);
 return {rows,nav,authority,target:{x:pos.x,y:pos.y,view:[CW,CH],visible:row.enabled&&pos.x>=0&&pos.x<=CW&&pos.y>=0&&pos.y<=CH}};
},site);
const setLane=async(p,lane)=>p.evaluate(async lane=>{
 if(!window.setQuarryNaturalOreQA(lane))throw Error('real quarry lane switch failed');
 const s=BABYLON.Engine.Instances.flatMap(e=>e.scenes).find(s=>!s.isDisposed&&s.getEngine().getRenderingCanvas()===$('artScene'));
 await new Promise((res,rej)=>{let n=0;const t=setTimeout(()=>{s.onAfterRenderObservable.remove(o);rej(Error('settle timeout'))},90000),o=s.onAfterRenderObservable.add(()=>{if(++n>=4&&s.isReady()){clearTimeout(t);s.onAfterRenderObservable.remove(o);res();}})});
},lane);
const anim=(p,on)=>p.evaluate(on=>{const s=BABYLON.Engine.Instances.flatMap(e=>e.scenes).find(s=>!s.isDisposed&&s.getEngine().getRenderingCanvas()===$('artScene'));const was=s.animationsEnabled;s.animationsEnabled=on;return was},on);
// Existing A/B/A2 strict comparison was HOLD because first-lane camera/shader
// state and offscreen pose transforms had not settled. Do not weaken that gate:
// warm both lanes and require consecutive identical actual render witnesses.
const digest=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
const probe=async p=>{
 const x=await p.evaluate(()=>{const s=BABYLON.Engine.Instances.flatMap(e=>e.scenes).find(s=>!s.isDisposed&&s.getEngine().getRenderingCanvas()===$('artScene'));
 return new Promise((res,rej)=>{const timer=setTimeout(()=>{s.onAfterRenderObservable.remove(o);rej(Error('quarry context frame timeout'))},10000),o=s.onAfterRenderObservable.addOnce(()=>{clearTimeout(timer);const c=s.activeCamera;
 const poses=s.meshes.filter(m=>m.skeleton&&m.isEnabled()&&m.isVisible&&m.getTotalVertices()>0).map(m=>[m.name,Array.from(m.getWorldMatrix().m),Array.from(m.skeleton.getTransformMatrices(m))]).sort((a,b)=>JSON.stringify(a).localeCompare(JSON.stringify(b)));
 const shaders=[],active=s.getActiveMeshes();let count=0;for(let i=0;i<active.length;i++){const m=active.data[i];for(const sub of m.subMeshes||[]){const e=sub.effect||sub._drawWrapper?.effect;if(!e||typeof e.defines!=='string')continue;count++;shaders.push(JSON.stringify([m.material?.getClassName()||null,e.name||null,e.defines]))}}
 res({pose:poses,camera:[c.position.asArray(),Array.from(c.getViewMatrix().m),Array.from(c.getProjectionMatrix().m)],shaders:[count,[...new Set(shaders)].sort()]});})})});
 return {pose:digest(x.pose),camera:digest(x.camera),shaders:digest(x.shaders)};
};
const settleContext=async(p,label,reference=null)=>{
 let prev=null,stable=0,last=null;
 for(let i=0;i<32;i++){last=await probe(p);stable=prev&&same(last,prev)?stable+1:0;prev=last;if(stable>=2&&(!reference||same(last,reference)))return {label,frames:i+1,witness:last};}
 throw Error('Quarry context not stable without relaxing exact gate: '+JSON.stringify({label,last,reference}));
};
const context=(a,b)=>a.native&&b.native&&['time','phase','backend','quality','dpr','zoom','poseMeshCount','poseSemanticSha256','shaderCount','shaderVariants','shaderKeysSha256'].every(k=>a[k]===b[k])&&['actor','camera','light','resolution','viewport'].every(k=>same(a[k],b[k]));
const identity=(a,b)=>a.rows.every((r,i)=>{const q=b.rows[i];return r.id===q.id&&r.floorId===q.floorId&&r.floorIndices===q.floorIndices&&r.materialId===q.materialId&&r.retainedTriangles===q.retainedTriangles&&r.rockTriangles===q.rockTriangles&&same(r.anchor,q.anchor)&&r.exact&&q.exact&&!r.pickable&&!q.pickable&&!r.collision&&!q.collision&&r.lit&&q.lit});
export async function captureQuarryNaturalOre(p,dir,report,save){
 const r=report.quarry={scope:'Existing decorative quarry ore prop on real camp trim, controlled game camera A/B/A2; not full match or artistic verdict.',captures:[],groups:[],errors:[]};let old;
 try{
  const sites=await p.evaluate(()=>{
   const rows=window.quarryNaturalOreInspect(),out=[];
   for(let index=0;index<rows.length;index++){
    const [tx,ty,rad]=rows[index].anchor;let site;
    for(const d of [rad+90,rad+115,rad+145]){for(let i=0;i<16;i++){const a=i*Math.PI/8,x=tx+Math.cos(a)*d,y=ty+Math.sin(a)*d;if(free(x,y,heroRadius(player))&&!inCover({x,y})&&x>70&&x<S-70&&y>70&&y<S-70){site={id:'quarry-'+index,index,x,y,yaw:Math.atan2(ty-y,tx-x),pitch:8,zoom:.9,target:[tx,ty]};break}}if(site)break}
    if(site)out.push(site);
   }return out;
  });
  if(sites.length!==2)throw Error('native quarry camera stations missing');r.sites=sites;old=await anim(p,false);
  for(const site of sites)for(const [phase,time] of [['day',150],['night',390]])for(const third of (site.index===0?[false,true]:[false])){
   const g={site:site.id,phase,third,frames:[]};r.groups.push(g);
   g.settle=[];let reference=null;
   const lanes=['A','B','A2'].map(id=>({id,apply:async p=>{if(id==='A'){await setLane(p,'A');await setLane(p,'B');await setLane(p,'A');}else await setLane(p,id==='A2'?'A':id);const q=await settleContext(p,id,reference);if(id==='A')reference=q.witness;g.settle.push(q);save()}}));
   await captureWestCheckpoints(p,dir,report.integratedHead,async(...args)=>{const f=await captureClassic(...args);f.source=await inspect(p,site);g.frames.push(f);r.captures.push(f);save();return f},{sites:[site],phases:[[phase,time]],modes:[third],lanes});
   const [a,b,c]=g.frames,A=a.source,B=b.source,C=c.source;
   g.gates={context:context(a,b)&&context(a,c),authority:same(A.nav,B.nav)&&same(A.nav,C.nav)&&same(A.authority,B.authority)&&same(A.authority,C.authority)&&A.nav.length===841,
    geometry:identity(A,B)&&identity(A,C)&&A.rows.every(x=>x.lane==='A'&&x.indices===x.baselineIndices)&&B.rows.every(x=>x.lane==='B'&&x.indices===x.candidateIndices&&x.candidateIndices<x.baselineIndices&&x.report.shards===3&&x.report.facets===5&&x.report.flatPedestals===0)&&C.rows.every(x=>x.lane==='A'&&x.indices===x.baselineIndices),
    visible:A.target.visible&&B.target.visible&&C.target.visible,counts:b.draws<=a.draws&&a.draws===c.draws&&b.indices<=a.indices&&a.indices===c.indices,restore:a.sha256===c.sha256,changed:a.sha256!==b.sha256};save();
  }
 }catch(e){r.errors.push(String(e.stack||e))}
 finally{try{await setLane(p,'A');if(old!=null)await anim(p,old)}catch(e){r.errors.push(String(e.stack||e))}}
 r.gates={coverage:r.groups.length===6&&r.captures.length===18,context:r.groups.every(g=>g.gates?.context),authority:r.groups.every(g=>g.gates?.authority),geometry:r.groups.every(g=>g.gates?.geometry),targetVisible:r.groups.every(g=>g.gates?.visible),counts:r.groups.every(g=>g.gates?.counts),restore:r.groups.every(g=>g.gates?.restore),changed:r.groups.every(g=>g.gates?.changed),noError:r.errors.length===0};
 r.status=Object.values(r.gates).every(Boolean)?'QUARRY_NATURAL_ORE_TECH_PASS_ART_PENDING':'HOLD';save();return r;
}
