import {captureClassic} from './capture-classic.mjs';
export async function captureBuranCache(p,dir,report,save){
 const r=report.buran={scope:'Controlled native asset-loading and independent rig lifecycle inside the actual 10-hero match; no simulated performance/FPS claim. Five separate real loadCompanionRig calls.',captures:[],errors:[],gates:{}};
 const count=()=>Object.entries(report.sourceRows).filter(([k])=>k.split('?')[0]==='/classic/companions/buran.glb').reduce((n,[,v])=>n+v.served,0);
 const state=()=>p.evaluate(()=>({time,score:score.slice(),base:bases.map(b=>b.hp),heroes:heroes.map(h=>[h.x,h.y,h.hp,h.gold]),nav:Array.from({length:841},(_,i)=>{const x=100+(i/29|0)*100,y=100+i%29*100;return [free(x,y,heroRadius(player)),!!inCover({x,y})]})}));
 let saved;
 try{
  saved=await p.evaluate(()=>{const s={paused,freezeUntil,accumulator};paused=true;freezeUntil=Number.MAX_SAFE_INTEGER;accumulator=0;return s});
  const before=await state();r.beforeRequests=count();r.before=before;save();
  r.captures.push(await captureClassic(p,dir,'buran-cache-stock',{scenario:'NATIVE_STOCK_MATCH'},report.integratedHead));
  r.load=await p.evaluate(async()=>{const B=BABYLON,s=B.Engine.Instances.flatMap(e=>e.scenes).find(s=>!s.isDisposed&&s.getEngine().getRenderingCanvas()===$('artScene'));if(!s)throw Error('actual match scene absent');const {loadCompanionRig}=await import('/classic-companion-rig.mjs?v=ore1795');
   const q=window.__buranCacheQA={rigs:[],all:[],rows:[]};const base=nearestFree({x:player.x+42,y:player.y+22},10);
   for(let i=0;i<5;i++){const started=performance.now(),rig=await loadCompanionRig(B,s,'buran',{lod1:true});q.all.push(rig);
    const skeletons=rig.root.getChildMeshes(false).map(m=>m.skeleton).filter(Boolean),targets=[...new Set([...rig.clips.values()].flatMap(g=>g.targetedAnimations.map(a=>a.target)))];
    const row={loadMs:performance.now()-started,id:rig.root.uniqueId,triangles:rig.triangles,clips:[...rig.clips.keys()].sort(),skeletons:[...new Set(skeletons)].map(x=>x.uniqueId),targets:targets.map(x=>x.uniqueId).filter(Number.isFinite),targetCount:targets.length};
    if(i<2){q.rigs.push(rig);const pt=nearestFree({x:base.x+i*28,y:base.y+i*18},10);rig.update({x:pt.x,y:pt.y,angle:0,scale:1,speed:i?42:0,testClip:i?'walk':'idle'},0,(x,y)=>modernRenderer.height(x,y),true);row.action=rig.action;row.position=rig.root.position.asArray();row.enabled=rig.root.isEnabled();row.legal=free(pt.x,pt.y,10);}
    else {rig.hide();rig.dispose();row.disposed=rig.root.isDisposed();}
    q.rows.push(row);
   }
   const [a,b]=q.rigs,as=new Set(a.root.getChildMeshes(false).map(m=>m.skeleton).filter(Boolean)),bs=b.root.getChildMeshes(false).map(m=>m.skeleton).filter(Boolean),at=new Set([...a.clips.values()].flatMap(g=>g.targetedAnimations.map(v=>v.target))),bt=[...b.clips.values()].flatMap(g=>g.targetedAnimations.map(v=>v.target));
   return {rows:q.rows,independentSkeletons:as.size>0&&bs.length>0&&bs.every(x=>!as.has(x)),independentTargets:at.size>0&&bt.length>0&&bt.every(x=>!at.has(x)),rigs:modernRenderer.info().riggedHeroes};
  });
  await p.waitForFunction(()=>{const s=BABYLON.Engine.Instances.flatMap(e=>e.scenes).find(s=>!s.isDisposed&&s.getEngine().getRenderingCanvas()===$('artScene'));return s?.isReady()&&window.__buranCacheQA?.rigs.every(r=>r.root.isEnabled());},null,{timeout:90000});
  r.captures.push(await captureClassic(p,dir,'buran-cache-two-independent-rigs',{scenario:'CONTROLLED_NATIVE_VISUAL_RIGS',actions:['idle','walk']},report.integratedHead));
  r.afterRequests=count();r.requestDelta=r.afterRequests-r.beforeRequests;
  r.cleanup=await p.evaluate(()=>{const q=window.__buranCacheQA;for(const x of q.rigs)x.dispose();return {disposed:q.all.every(x=>x.root.isDisposed()),count:q.all.length}});
  r.after=await state();const rows=r.load.rows,first=rows[0];
  r.gates={native:r.captures.length===2&&r.captures.every(f=>f.native)&&r.load.rigs===10,requestSharing:r.afterRequests>=1&&r.requestDelta>=0&&r.requestDelta<=1,allFive:rows.length===5&&new Set(rows.map(x=>x.id)).size===5&&rows.every(x=>x.triangles===first.triangles&&x.triangles>0&&x.clips.length===35&&JSON.stringify(x.clips)===JSON.stringify(first.clips)&&x.skeletons.length>0&&x.targetCount>0),independent:r.load.independentSkeletons&&r.load.independentTargets,actions:rows[0].action==='idle'&&rows[1].action==='walk'&&rows.slice(0,2).every(x=>x.enabled&&x.legal),cleanup:r.cleanup.disposed&&r.cleanup.count===5,authority:JSON.stringify(r.before)===JSON.stringify(r.after)&&r.before.nav.length===841,actualVisual:r.captures[0].sha256!==r.captures[1].sha256};save();
 }catch(e){r.errors.push(String(e.stack||e))}
 finally{if(saved)try{await p.evaluate(s=>{for(const x of window.__buranCacheQA?.all||[])if(!x.root.isDisposed())x.dispose();delete window.__buranCacheQA;paused=s.paused;freezeUntil=s.freezeUntil;accumulator=s.accumulator},saved)}catch(e){r.errors.push(String(e.stack||e))}}
 r.status=Object.values(r.gates).length===8&&Object.values(r.gates).every(Boolean)&&!r.errors.length?'BURAN_NATIVE_TECH_PASS_NO_DEVICE_CLAIM':'HOLD';save();return r;
}
