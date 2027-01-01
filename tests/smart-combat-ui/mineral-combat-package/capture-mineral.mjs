// Existing native game, one session. Whole precinct terrain+rock A/B/A2 at
// the two actual reviewed camera stations; prior combat feature not rerun.
import {captureClassic} from './capture-classic.mjs';
import {captureWestCheckpoints} from './capture-west-checkpoints.mjs';
const sites=[
{id:'plasma-west',x:892.370,y:825.219,yaw:-2.071237139942191,pitch:8,zoom:.78},
{id:'plasma-east',x:2107.630,y:2174.781,yaw:1.0703555136476028,pitch:8,zoom:.78}];
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const animation=(p,on)=>p.evaluate(on=>{const ss=BABYLON.Engine.Instances.flatMap(e=>e.scenes).filter(s=>!s.isDisposed&&s.activeCamera&&s.getEngine().getRenderingCanvas()===$('artScene'));if(ss.length!==1)throw Error('scene ambiguous');const s=ss[0],before=s.animationsEnabled;if(on!==null)s.animationsEnabled=on;return before},on);
const inspect=p=>p.evaluate(()=>{
 const a=window.inspectMineralPrecinctPreview?.(),b=window.inspectMineralBasePreview?.(),c=window.inspectRootedMineralPreview?.();if(!a?.result?.ok||!b?.ok||b.rows.length!==2||!c?.ok||c.triangles!==180)throw Error('exact real world terrain/bedrock/rooted crystal owner markers absent');
 const near=[[830,712],[2170,2288]].map(([x,y])=>c.rows.filter(r=>r.r===11&&r.height===19&&Math.abs(Math.hypot(r.x-x,r.y-y)-68)<1e-5));
 if(near.some(g=>g.length!==3))throw Error('three original per-camp decorative Amethyst instances not verified');
 const nav=[];for(let x=100;x<=2900;x+=100)for(let y=100;y<=2900;y+=100)nav.push([free(x,y,heroRadius(player)),!!inCover({x,y})]);
 const w=worldForRender(),camps=w.camps.map(c=>[c.owner,c.name,c.kind,c.type,c.x,c.y,c.r,c.hp,c.max]),rocks=w.rocks.map(c=>[c.x,c.y,c.r,c.zone]);
 return {active:a.active,baseActive:b.active,rootActive:c.active,rootIdentity:[c.mesh,c.geometry,c.material,c.triangles,c.instances,c.rows],near,patches:a.result.patches,texture:a.textureId,width:a.width,rows:b.rows,resources:[a.meshes,a.materials,a.textures],nav,camps,rocks,heroRadius:heroRadius(player),factory:window.premiumEffectFactoryInspect?.()?.ready===true,hud:!!document.querySelector('[data-skill=ult]')?.dataset.ultState};
});
const apply=(p,on)=>p.evaluate(on=>{
 const a=window.inspectMineralPrecinctPreview?.(),b=window.inspectMineralBasePreview?.(),c=window.inspectRootedMineralPreview?.();if(!a?.result?.ok||!b?.ok||!c?.ok)throw Error('exact native world preview unavailable');
 if(a.active!==on&&!window.setMineralPrecinctPreview(on))throw Error('existing atlas toggle rejected');
 if(b.active!==on&&!window.setMineralBasePreview(on)){window.setMineralPrecinctPreview(false);throw Error('existing geometry toggle rejected');}
 if(c.active!==on&&!window.setRootedMineralPreview(on)){window.setMineralBasePreview(false);window.setMineralPrecinctPreview(false);throw Error('existing amethyst geometry toggle rejected');}
 const s=BABYLON.Engine.Instances.flatMap(e=>e.scenes).find(s=>!s.isDisposed&&s.getEngine().getRenderingCanvas()===$('artScene'));return new Promise((res,rej)=>{let n=0;const t=setTimeout(()=>{s.onAfterRenderObservable.remove(o);rej(Error('native settle timeout'))},90000),o=s.onAfterRenderObservable.add(()=>{if(++n>=4&&s.isReady()){clearTimeout(t);s.onAfterRenderObservable.remove(o);res();}});});
},on);
const frameContext=(a,b)=>a.native&&b.native&&['time','phase','backend','quality','dpr','zoom','poseMeshCount','poseSemanticSha256','shaderCount','shaderVariants','shaderKeysSha256'].every(k=>a[k]===b[k])&&a.animationsEnabled===false&&b.animationsEnabled===false&&['actor','camera','light','resolution','viewport'].every(k=>same(a[k],b[k]));
const exactInvariant=(a,b)=>['patches','texture','width','rows','rootIdentity','near','resources','nav','camps','rocks','heroRadius'].every(k=>same(a[k],b[k]));
export async function captureMineral(page,output,report,save){
 const r=report.mineral={scope:'actual same loaded Sakura scene with existing premium UI/FX smoke; organic bedrock + baked terrain in both original plasma precincts',groups:[],errors:[],captures:[]};
 let old=null;
 try{
  r.before=await inspect(page);if(r.before.active||r.before.baseActive||r.before.rootActive||r.before.nav.length!==841||!r.before.factory||!r.before.hud)throw Error('native first actual source gate');old=await animation(page,false);await apply(page,false);
  for(const site of sites)for(const [phase,time] of [['day',150],['night',390]])for(const third of [false,true]){
   // Camera/lighting warmup before any first measurement for each group.
   const group={site:site.id,phase,third,frames:[]};r.groups.push(group);
   const lanes=[['A',false],['B',true],['A2',false]].map(([id,on])=>({id,apply:p=>apply(p,on)}));
   const cap=async(...args)=>{const f=await captureClassic(...args);f.source=await inspect(page);group.frames.push(f);r.captures.push(f);save();return f};
   await captureWestCheckpoints(page,output,report.base,cap,{sites:[site],modes:[third],phases:[[phase,time]],lanes});
   const [a,b,c]=group.frames;group.gates={context:frameContext(a,b)&&frameContext(a,c),authority:exactInvariant(a.source,b.source)&&exactInvariant(a.source,c.source)&&a.source.nav.length===841,switched:!a.source.active&&!a.source.baseActive&&!a.source.rootActive&&b.source.active&&b.source.baseActive&&b.source.rootActive&&!c.source.active&&!c.source.baseActive&&!c.source.rootActive,counts:a.draws===b.draws&&a.draws===c.draws&&a.indices===b.indices&&a.indices===c.indices,restore:a.sha256===c.sha256,changed:a.sha256!==b.sha256};save();
  }
 }catch(e){r.errors.push(String(e.stack||e))}
 finally{try{await apply(page,false);if(old!==null)await animation(page,old);r.after=await inspect(page)}catch(e){r.errors.push(String(e.stack||e))}}
 r.gates={coverage:r.groups.length===8&&r.captures.length===24,context:r.groups.every(g=>g.gates?.context===true),authority:r.groups.every(g=>g.gates?.authority===true),switched:r.groups.every(g=>g.gates?.switched===true),counts:r.groups.every(g=>g.gates?.counts===true),restore:r.groups.every(g=>g.gates?.restore===true),changed:r.groups.every(g=>g.gates?.changed===true),final:r.after?.active===false&&r.after?.baseActive===false&&r.after?.rootActive===false&&r.before?.patches.length===r.after?.patches.length&&!r.errors.length};r.status=Object.values(r.gates).every(Boolean)?'PRECINCT_ACTUAL_FUNCTIONAL_PASS_ART_DEVICE_PENDING':'HOLD';save();return r;
}
