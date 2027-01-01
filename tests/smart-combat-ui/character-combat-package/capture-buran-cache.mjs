import {captureClassic} from './capture-classic.mjs';
export async function captureBuranCache(p,dir,report,save){
 const r=report.buran={scope:'Controlled native Buran parsed-template reuse, same already loaded ten-hero scene, five independent stock parses vs five cloned rigs. No physical device / overall startup claim.',captures:[],errors:[],gates:{}};
 const count=()=>Object.entries(report.sourceRows).filter(([k])=>k.split('?')[0]==='/classic/companions/buran.glb').reduce((n,[,v])=>n+v.served,0);
 const state=()=>p.evaluate(()=>({time,score:score.slice(),base:bases.map(b=>b.hp),heroes:heroes.map(h=>[h.x,h.y,h.hp,h.gold]),nav:Array.from({length:841},(_,i)=>{const x=100+(i/29|0)*100,y=100+i%29*100;return [free(x,y,heroRadius(player)),!!inCover({x,y})]})}));
 let saved;
 try{
  saved=await p.evaluate(()=>{const s={paused,freezeUntil,accumulator};paused=true;freezeUntil=Number.MAX_SAFE_INTEGER;accumulator=0;return s});
  const before=await state();r.beforeRequests=count();r.before=before;save();
  r.captures.push(await captureClassic(p,dir,'buran-cache-stock',{scenario:'NATIVE_STOCK_MATCH'},report.integratedHead));
  r.load=await p.evaluate(async()=>{const B=BABYLON,s=B.Engine.Instances.flatMap(e=>e.scenes).find(s=>!s.isDisposed&&s.getEngine().getRenderingCanvas()===$('artScene'));if(!s)throw Error('actual match scene absent');const {loadCompanionRig}=await import('/classic-companion-rig.mjs?v=ore1795');
   const q=window.__buranCacheQA={rigs:[],all:[],rows:[]};
   const base=nearestFree({x:player.x+42,y:player.y+22},10),origURL=location.href,loader=B.SceneLoader.LoadAssetContainerAsync;
   const counts={stock:0,parsed:0},times={stock:[],parsed:[]};let phase='stock';const beforeTextureCount=s.textures.length;
   // Observe the genuine Babylon parser entry. Forward every invocation unchanged.
   // No resource substitution or synthetic model/event, and restore in finally.
   B.SceneLoader.LoadAssetContainerAsync=function(...args){counts[phase]++;return loader.apply(this,args)};
   const model=r=>r.root.getChildMeshes(false).filter(m=>m.getTotalVertices());
   const snapshot=r=>model(r).map(m=>({name:m.name,enabled:m.isEnabled(false),geometry:m.getTotalVertices(),indices:m.getTotalIndices(),pose:Array.from(m.skeleton.getTransformMatrices(m)),morph:Array.from({length:m.morphTargetManager?.numTargets||0},(_,i)=>m.morphTargetManager.getTarget(i).influence),scale:r.root.scaling.asArray(),position:r.root.position.asArray()}));
   const sample=(r,clip,t)=>{r.update({x:base.x,y:base.y,angle:.4,scale:1,speed:0,testClip:clip},t,(x,y)=>modernRenderer.height(x,y),true);r.root.computeWorldMatrix(true);for(const m of model(r)){m.computeWorldMatrix(true);m.skeleton.prepare(true)}return snapshot(r)};
   const inspect=r=>{const snapshots=[];for(const c of ['idle','walk','run','attack','death','howl']){sample(r,c,1);snapshots.push(sample(r,c,1.1))}return snapshots;};
   let reference;
   try{
    const stockURL=new URL(origURL);stockURL.searchParams.delete('companionParsedCache');history.replaceState(history.state,'',stockURL);
    for(let i=0;i<5;i++){const started=performance.now(),rig=await loadCompanionRig(B,s,'buran',{lod1:true});times.stock.push(performance.now()-started);if(i===0)reference=inspect(rig);rig.dispose();}
    phase='parsed';const parsedURL=new URL(origURL);parsedURL.searchParams.set('companionParsedCache','1');history.replaceState(history.state,'',parsedURL);
    let poseExact=true;const allResources=[];
    for(let i=0;i<5;i++){const started=performance.now(),rig=await loadCompanionRig(B,s,'buran',{lod1:true});times.parsed.push(performance.now()-started);q.all.push(rig);
     const meshes=model(rig),targets=[...new Set([...rig.clips.values()].flatMap(g=>g.targetedAnimations.map(a=>a.target)))];
     const row={loadMs:times.parsed[i],id:rig.root.uniqueId,triangles:rig.triangles,clips:[...rig.clips.keys()].sort(),skeletons:[...new Set(meshes.map(m=>m.skeleton))].map(x=>x.uniqueId),targets:targets.map(x=>x.uniqueId).filter(Number.isFinite),targetCount:targets.length};
     allResources.push(meshes.map(m=>({geometry:m.geometry.uniqueId,material:m.material.uniqueId,morph:m.morphTargetManager.uniqueId,textures:m.material.getActiveTextures().map(t=>[t.uniqueId,t.getInternalTexture()?.uniqueId])})));
     poseExact&&=JSON.stringify(inspect(rig))===JSON.stringify(reference);
     rig.hide();
     if(i<2){q.rigs.push(rig);const pt=nearestFree({x:base.x+i*28,y:base.y+i*18},10);rig.update({x:pt.x,y:pt.y,angle:0,scale:1,speed:i?42:0,testClip:i?'walk':'idle'},0,(x,y)=>modernRenderer.height(x,y),true);row.action=rig.action;row.position=rig.root.position.asArray();row.enabled=rig.root.isEnabled();row.legal=free(pt.x,pt.y,10);}
     else {rig.dispose();row.disposed=rig.root.isDisposed();}
     q.rows.push(row);
    }
    const [a,b]=q.rigs,as=new Set(model(a).map(m=>m.skeleton)),bs=model(b).map(m=>m.skeleton),at=new Set([...a.clips.values()].flatMap(g=>g.targetedAnimations.map(v=>v.target))),bt=[...b.clips.values()].flatMap(g=>g.targetedAnimations.map(v=>v.target));
    const resourceExact=allResources.every((r,i)=>r.every((m,k)=>m.geometry===allResources[0][k].geometry&&allResources.every((o,j)=>j===i||m.material!==o[k].material&&m.morph!==o[k].morph&&m.textures.length===o[k].textures.length&&m.textures.every((t,q)=>t[0]!==o[k].textures[q][0]&&t[1]===o[k].textures[q][1]))));
    return {rows:q.rows,independentSkeletons:as.size>0&&bs.length>0&&bs.every(x=>!as.has(x)),independentTargets:at.size>0&&bt.length>0&&bt.every(x=>!at.has(x)),rigs:modernRenderer.info().riggedHeroes,counts,times,poseExact,resourceExact,resources:allResources,beforeTextureCount};
   }finally{B.SceneLoader.LoadAssetContainerAsync=loader;history.replaceState(history.state,'',origURL);}
  });
  await p.waitForFunction(()=>{const s=BABYLON.Engine.Instances.flatMap(e=>e.scenes).find(s=>!s.isDisposed&&s.getEngine().getRenderingCanvas()===$('artScene'));return s?.isReady()&&window.__buranCacheQA?.rigs.every(r=>r.root.isEnabled());},null,{timeout:90000});
  r.captures.push(await captureClassic(p,dir,'buran-cache-two-independent-rigs',{scenario:'CONTROLLED_NATIVE_VISUAL_RIGS',actions:['idle','walk']},report.integratedHead));
  r.afterRequests=count();r.requestDelta=r.afterRequests-r.beforeRequests;
  r.cleanup=await p.evaluate(()=>{const q=window.__buranCacheQA;const s=BABYLON.Engine.Instances.flatMap(e=>e.scenes).find(s=>!s.isDisposed&&s.getEngine().getRenderingCanvas()===$('artScene'));for(const x of q.rigs)x.dispose();return {disposed:q.all.every(x=>x.root.isDisposed()),count:q.all.length,textureIds:s.textures.map(t=>t.uniqueId)}});
  r.after=await state();const rows=r.load.rows,first=rows[0];
  r.gates={native:r.captures.length===2&&r.captures.every(f=>f.native)&&r.load.rigs===10,requestSharing:r.afterRequests>=1&&r.requestDelta>=0&&r.requestDelta<=1,allFive:rows.length===5&&new Set(rows.map(x=>x.id)).size===5&&rows.every(x=>x.triangles===first.triangles&&x.triangles>0&&x.clips.length===35&&JSON.stringify(x.clips)===JSON.stringify(first.clips)&&x.skeletons.length>0&&x.targetCount>0),independent:r.load.independentSkeletons&&r.load.independentTargets,actions:rows[0].action==='idle'&&rows[1].action==='walk'&&rows.slice(0,2).every(x=>x.enabled&&x.legal),cleanup:r.cleanup.disposed&&r.cleanup.count===5&&r.load.resources.flatMap(r=>r.flatMap(m=>m.textures.map(t=>t[0]))).every(id=>!r.cleanup.textureIds.includes(id)),authority:JSON.stringify(r.before)===JSON.stringify(r.after)&&r.before.nav.length===841,actualVisual:r.captures[0].sha256!==r.captures[1].sha256,parseReduction:r.load.counts.stock===5&&r.load.counts.parsed===1,exactPose:r.load.poseExact,sharedImmutable:r.load.resourceExact};save();
 }catch(e){r.errors.push(String(e.stack||e))}
 finally{if(saved)try{await p.evaluate(s=>{for(const x of window.__buranCacheQA?.all||[])if(!x.root.isDisposed())x.dispose();delete window.__buranCacheQA;paused=s.paused;freezeUntil=s.freezeUntil;accumulator=s.accumulator},saved)}catch(e){r.errors.push(String(e.stack||e))}}
 r.status=Object.values(r.gates).length===11&&Object.values(r.gates).every(Boolean)&&!r.errors.length?'BURAN_PARSED_TECH_PASS_NO_DEVICE_CLAIM':'HOLD';save();return r;
}
