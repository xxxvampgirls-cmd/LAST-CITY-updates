import {captureClassic} from './capture-classic.mjs';
import {captureWestCheckpoints} from './capture-west-checkpoints.mjs';
import {createHash} from 'node:crypto';
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const inspect=async p=>{
 const r=await p.evaluate(()=>{const groups=window.mineralOutcropInspect?.(),s=BABYLON.Engine.Instances.flatMap(e=>e.scenes).find(s=>!s.isDisposed&&s.getEngine().getRenderingCanvas()===$('artScene'));
  if(!s||groups?.length!==2)throw Error('two real mineral batches unavailable');
  const nav=[];for(let x=100;x<=2900;x+=100)for(let y=100;y<=2900;y+=100)nav.push([free(x,y,heroRadius(player)),!!inCover({x,y})]);
  const geometry=groups.map(g=>{const m=s.meshes.find(m=>m.uniqueId===g.meshId);return {key:g.key,positions:Array.from(m.getVerticesData(BABYLON.VertexBuffer.PositionKind)),normals:Array.from(m.getVerticesData(BABYLON.VertexBuffer.NormalKind)),colors:Array.from(m.getVerticesData(BABYLON.VertexBuffer.ColorKind)),indices:Array.from(m.getIndices())}});
  return {groups,nav,geometry,resources:[s.meshes.length,s.materials.length,s.textures.length,s.lights.length],authority:{time,bases:bases.map(t=>t.hp),towers:towers.map(t=>t.hp),score:score.slice(),camps:camps.map(c=>[c.name,c.x,c.y,c.hp]),bosses:bosses.map(c=>[c.name,c.x,c.y,c.hp]),heroes:heroes.map(h=>[h.team,h.i,h.x,h.y,h.hp]),minions:minions.map(h=>[h.team,h.x,h.y,h.hp])}};});
 r.geometry=r.geometry.map(g=>({key:g.key,hash:createHash('sha256').update(JSON.stringify(g)).digest('hex')}));return r;
};
const toggle=(p,on)=>p.evaluate(on=>{if(window.setMineralOutcropQA?.(on)!==2)throw Error('two live batch toggle failed');const s=BABYLON.Engine.Instances.flatMap(e=>e.scenes).find(s=>!s.isDisposed&&s.getEngine().getRenderingCanvas()===$('artScene'));return new Promise((res,rej)=>{let n=0;const t=setTimeout(()=>{s.onAfterRenderObservable.remove(o);rej(Error('settle timeout'))},90000),o=s.onAfterRenderObservable.add(()=>{if(++n>=4&&s.isReady()){clearTimeout(t);s.onAfterRenderObservable.remove(o);res();}})})},on);
const sceneAnim=(p,on)=>p.evaluate(on=>{const s=BABYLON.Engine.Instances.flatMap(e=>e.scenes).find(s=>!s.isDisposed&&s.getEngine().getRenderingCanvas()===$('artScene'));const was=s.animationsEnabled;s.animationsEnabled=on;return was},on);
const sameCore=(a,b)=>same(a.nav,b.nav)&&same(a.resources,b.resources)&&same(a.authority,b.authority)&&a.groups.every(g=>{const h=b.groups.find(q=>q.key===g.key);return h&&g.meshId===h.meshId&&g.material===h.material&&same(g.items,h.items)&&g.instances===h.instances});
const context=(a,b)=>a.native&&b.native&&['time','phase','backend','quality','dpr','zoom','poseMeshCount','poseSemanticSha256','shaderCount','shaderVariants','shaderKeysSha256'].every(k=>a[k]===b[k])&&['actor','camera','light','resolution','viewport'].every(k=>same(a[k],b[k]));
export async function captureMineralOutcrop(p,dir,report,save){
 const r=report.outcrops={scope:'Two existing real decorative rock-crystal batches, native same-scene A/B/A2. Controlled visual checkpoint, not a natural match or artistic verdict.',captures:[],groups:[],errors:[]};let old;
 try{
  r.initial=await inspect(p);if(!r.initial.groups.every(g=>g.active&&g.report?.rocks===3&&g.report?.shards===4&&g.indices===g.report.triangles*3&&g.report.sourceTriangles===180&&g.items.length>0))throw Error('candidate initial actual mesh witness missing');
  const sites=await p.evaluate(()=>{const groups=window.mineralOutcropInspect(),out=[];
   for(const key of ['jade','amethyst']){
    const g=groups.find(g=>g.key===key);let site;
    for(const t of g.items.slice().sort((a,b)=>Math.hypot(a.x-1500,a.y-1500)-Math.hypot(b.x-1500,b.y-1500))){
     for(const d of [t.r+50,t.r+70,t.r+90]){for(let i=0;i<16;i++){const a=i*Math.PI/8,x=t.x+Math.cos(a)*d,y=t.y+Math.sin(a)*d;if(free(x,y,heroRadius(player))&&!inCover({x,y})&&x>70&&x<S-70&&y>70&&y<S-70){site={id:'mineral-'+key,x,y,yaw:Math.atan2(t.y-y,t.x-x),pitch:8,zoom:.78,target:[t.x,t.y],kind:key};break}}if(site)break}if(site)break}
    if(site)out.push(site);
   }return out;
  });
  if(sites.length!==2)throw Error('actual two mineral camera stations unavailable');r.sites=sites;old=await sceneAnim(p,false);
  for(const site of sites)for(const [phase,time] of [['day',150],['night',390]])for(const third of [false,true]){
   const g={site:site.id,phase,third,frames:[]};r.groups.push(g);
   const lanes=[['A',false],['B',true],['A2',false]].map(([id,on])=>({id,apply:p=>toggle(p,on)}));
   await captureWestCheckpoints(p,dir,report.integratedHead,async(...args)=>{const f=await captureClassic(...args);f.source=await inspect(p);g.frames.push(f);r.captures.push(f);save();return f},{sites:[site],phases:[[phase,time]],modes:[third],lanes});
   const [a,b,c]=g.frames;const wanted=b.source.groups.find(q=>q.key===site.kind);
   g.gates={context:context(a,b)&&context(a,c),authority:sameCore(a.source,b.source)&&sameCore(a.source,c.source)&&a.source.nav.length===841,active:a.source.groups.every(q=>!q.active)&&b.source.groups.every(q=>q.active)&&c.source.groups.every(q=>!q.active),shapeChanged:b.source.groups.every(q=>q.indices<q.report.sourceTriangles*3)&&!same(a.source.geometry,b.source.geometry),targetVisible:wanted?.instances>0,counts:b.draws<=a.draws&&a.draws===c.draws&&b.indices<=a.indices&&a.indices===c.indices,restore:same(a.source.geometry,c.source.geometry)&&a.sha256===c.sha256,changed:a.sha256!==b.sha256};save();
  }
 }catch(e){r.errors.push(String(e.stack||e))}
 finally{try{await toggle(p,true);if(old!=null)await sceneAnim(p,old);r.final=await inspect(p)}catch(e){r.errors.push(String(e.stack||e))}}
 r.gates={groundContact:r.initial?.groups?.every(g=>g.contact?.length===g.items.length&&g.contact.every(c=>c.samples>=9&&c.missing===0&&c.max<=1.5&&c.min>=-10))===true,coverage:r.groups.length===8&&r.captures.length===24,context:r.groups.every(g=>g.gates?.context),authority:r.groups.every(g=>g.gates?.authority),active:r.groups.every(g=>g.gates?.active),shapeChanged:r.groups.every(g=>g.gates?.shapeChanged),targetVisible:r.groups.every(g=>g.gates?.targetVisible),counts:r.groups.every(g=>g.gates?.counts),restore:r.groups.every(g=>g.gates?.restore),changed:r.groups.every(g=>g.gates?.changed),final:r.final?.groups?.every(g=>g.active)===true,noError:r.errors.length===0};
 r.status=Object.values(r.gates).every(Boolean)?'MINERAL_NATIVE_TECH_PASS_ART_DEVICE_PENDING':'HOLD';save();return r;
}
