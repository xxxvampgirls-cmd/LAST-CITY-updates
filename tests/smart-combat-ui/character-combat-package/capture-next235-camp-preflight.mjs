// Actual source pilot: cover entry/exit and both camera shaders. No test-side
// material/visibility mutations. Placement and phase are fixture-controlled;
// all presentation uses the game's existing draw and hidden/stealth rules.
import {writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
export async function captureNext235CampPreflight(p,output,head,baseline){
 const r={scope:'Candidate existing resetCampLifecycle=1, compare archived exact shader owner baseline; no runtime overrides or phone FPS claim',head,frames:[],gates:{},errors:[]};
 try{
 const q=await p.evaluate((campKeys)=>{
  const canvas=$('artScene'),B=BABYLON,scene=B.Engine.Instances.flatMap(e=>e.scenes).find(s=>!s.isDisposed&&s.getEngine().getRenderingCanvas()===canvas),engine=scene?.getEngine();
  if(!scene||!active3D||player.i!==3||player.team!==0||!alive(player)||kickoffActive())throw Error('actual native Oni unavailable');
  const root=scene.getTransformNodeByName('custom-hero-3'),mesh=root?.getChildMeshes()?.find(m=>m.name==='node0'&&m.getTotalVertices()>0),mat=mesh?.material;
  if(!mesh||!mat||mat.getClassName()!=='PBRMaterial')throw Error('actual exact body missing');
  const info=()=>modernRenderer.info().oniCoverBinding??null,initial=info();
  const keys=[...(initial?.rows??[]),...(initial?.coverAlpha?.rows??[])];
  const cache=()=>keys.map(k=>{const e=engine._compiledEffects?.[k.key];return {key:k.key,camera:k.camera,ready:e?._isReady===true&&e.key===k.key&&e.defines===k.key.slice('pbr+pbr@'.length)}});
  const pre=cache(),timing=window.__lcMobileTerrainTiming?.engineStages??[],ready=initial?.active===true&&initial.coverAlpha?.active===true&&keys.length===4&&new Set(keys.map(k=>k.key)).size===4&&pre.every(x=>x.ready);
  if(!ready)return {initial,pre,timing,frames:[],ready:false};
  const inside={x:1662.564080803029,y:2546.746190251444};
  if(!free(inside.x,inside.y,heroRadius(player))||!inCover(inside))throw Error('archived cover not legal');
  let outside=null;
  for(const distance of [45,65,90,120,150])for(let i=0;i<16&&!outside;i++){const x=inside.x+distance*Math.cos(i*Math.PI/8),y=inside.y+distance*Math.sin(i*Math.PI/8);if(!inCover({x,y})&&free(x,y,heroRadius(player))&&lineClear(inside,{x,y}))outside={x,y}}
  if(!outside)throw Error('no adjacent legal outside point');
  const old={time,renderClock,paused,freezeUntil,accumulator,animations:scene.animationsEnabled};
  const worldKey=x=>String(x??'').match(/^(tower|base):[01]:-?\d+(?:\.\d+)?:-?\d+(?:\.\d+)?/)?.[0]??null;
  const ancestry=m=>{const a=[];for(let n=m;n&&a.length<30;n=n.parent)a.push(n.name);return a};
  const snapshotResources=()=>{
   const rows=[],matOwners=new Map(),texOwners=new Map();
   for(const m of scene.meshes){const chain=ancestry(m);rows.push({type:'mesh',id:m.uniqueId,name:m.name,owner:chain.map(worldKey).find(Boolean)??null,heroOwner:chain.includes('custom-hero-3')});if(m.material){const a=matOwners.get(m.material)??[];a.push(...chain);matOwners.set(m.material,a)}}
   for(const m of scene.materials){const owners=matOwners.get(m)??[];rows.push({type:'material',id:m.uniqueId,name:m.name,owner:worldKey(m.name)??owners.map(worldKey).find(Boolean)??null,heroOwner:owners.includes('custom-hero-3')});for(const t of m.getActiveTextures?.()??[]){const a=texOwners.get(t)??[];a.push(m.name,...owners);texOwners.set(t,a)}}
   for(const t of scene.textures){const owners=texOwners.get(t)??[];rows.push({type:'texture',id:t.uniqueId,name:t.name,owner:worldKey(t.name)??owners.map(worldKey).find(Boolean)??null,heroOwner:t===mat.albedoTexture||t===mat.emissiveTexture||owners.includes('custom-hero-3')})}
   for(const l of scene.lights)rows.push({type:'light',id:l.uniqueId,name:l.name,owner:null,heroOwner:false});
   const map=new Map(rows.map(x=>[x.type+':'+x.id,x]));if(rows.some(x=>!Number.isFinite(x.id))||map.size!==rows.length)throw Error('actual resource identity not unique');return map;
  };
  let priorResources=snapshotResources();const starting=[...priorResources.keys()].sort(),heroStarting=[...priorResources].filter(([,x])=>x.heroOwner).map(([k])=>k).sort();
  const frames=[];let globalBefore=0,globalAfter=0;
  const before=engine.onBeforeShaderCompilationObservable.add(()=>globalBefore++),after=engine.onAfterShaderCompilationObservable.add(()=>globalAfter++);
  const hash=x=>{if(typeof x!=='string')return null;let h=2166136261;for(let i=0;i<x.length;i++)h=Math.imul(h^x.charCodeAt(i),16777619);return(h>>>0).toString(16).padStart(8,'0')};
  const campBefore=campKeys.map(k=>{const e=engine._compiledEffects?.[k.key];return {keyHash:k.keyHash,mesh:k.owner,ready:e?._isReady===true&&e.key===k.key&&e.defines===k.defines,ownerPresent:scene.meshes.some(m=>m.name===k.owner&&m.material?.name===k.material)}});
  const capture=(name,at,third,clock)=>{
   const compileBefore=globalBefore,compileAfter=globalAfter;time=renderClock=clock;Object.assign(player,{...at,angle:7*Math.PI/4});rememberPose(player);Object.assign(cam,at);rememberPose(cam);cameraFree=false;setThirdPerson(third);cameraZoom=cameraGoal=.78;thirdPose=null;
   const expectedHidden=at===inside;
   if(hidden(player)!==expectedHidden)throw Error('actual cover rule did not match location');
   let got;const detail={};const observer=scene.onAfterRenderObservable.addOnce(()=>{
    const sub=mesh.subMeshes?.[0],effect=sub?.effect??sub?._drawWrapper?.effect,cam=scene.activeCamera,mode=cam.mode===B.Camera.PERSPECTIVE_CAMERA?'third-person':'overhead',status=info(),row=(expectedHidden?status?.coverAlpha?.rows:status?.rows)?.find(x=>x.camera===mode);
    const current=snapshotResources(),added=[...current].filter(([k])=>!priorResources.has(k)).map(([,v])=>v),removed=[...priorResources].filter(([k])=>!current.has(k)).map(([,v])=>v);
    const identities=[...current.keys()].sort(),heroIdentities=[...current].filter(([,x])=>x.heroOwner).map(([k])=>k).sort();priorResources=current;
    const keepImage=['warm-night-cover-overhead','warm-night-cover-third','steady-night-cover-overhead','steady-night-cover-third'].includes(name);
    got={name,image:keepImage?canvas.toDataURL('image/png').split(',')[1]:null,added,removed,identities,heroIdentities,compileDelta:[globalBefore-compileBefore,globalAfter-compileAfter],resolution:[canvas.width,canvas.height],phase:modernRenderer.info().dayNight?.phase,mode,third,hidden:hidden(player),expectedHidden,stealthAlpha:stealthVisual(player).alpha,visibility:mesh.visibility,materialAlpha:mat.alpha,transparency:mat.transparencyMode,needsBlend:mat.needAlphaBlendingForMesh(mesh),expectedKey:row?.key??null,actualKey:effect?.key??null,actualDefines:effect?.defines??null,cacheReady:effect?._isReady===true&&engine._compiledEffects?.[effect.key]===effect,live:status?.coverAlpha?.live??false,holdReason:status?.coverAlpha?.holdReason??status?.holdReason??null,hp:player.hp,gold:player.gold,ult:player.ult,location:[player.x,player.y],resources:[scene.meshes.length,scene.materials.length,scene.textures.length,scene.lights.length],draws:engine._drawCalls?.current??null,indices:scene.getActiveIndices()};
   });try{draw(detail)}finally{scene.onAfterRenderObservable.remove(observer)}if(!got)throw Error('native game frame absent '+name);
   const trace=detail.phoneShaderOwners??null;
   const effects=Object.entries(engine._compiledEffects??{});
   const rows=(trace?.rows??[]).map(row=>{const matches=effects.filter(([key,e])=>hash(key)===row.effectKeyHash&&hash(e?.defines)===row.definesHash);return {...row,matches:matches.length,actualKey:matches.length===1?matches[0][0]:null,actualDefines:matches.length===1?matches[0][1].defines:null}});
   got.shaderTrace={supported:trace?.supported===true,complete:trace?.complete===true,matchedObserver:trace?.matchedObserver===true,before:trace?.before,after:trace?.after,overflow:trace?.overflow,orphans:trace?.orphans,pending:trace?.pending,errors:trace?.errors,rows,global:[globalBefore-compileBefore,globalAfter-compileAfter],observed:detail.shaderCompiles??null};
   frames.push(got);
  };
  try{
   clearAttack();route=[];cameraFree=false;freezeUntil=Number.MAX_SAFE_INTEGER;accumulator=0;paused=true;scene.animationsEnabled=false;
   for(const cycle of ['warm','steady']){
    capture(cycle+'-night-outside-overhead',outside,false,353.5166666666738);
    capture(cycle+'-night-cover-overhead',inside,false,353.5166666666738);
    capture(cycle+'-night-cover-third',inside,true,353.5166666666738);
    capture(cycle+'-night-outside-third',outside,true,353.5166666666738);
    capture(cycle+'-day-cover-third',inside,true,120);
    capture(cycle+'-day-cover-overhead',inside,false,120);
    capture(cycle+'-day-outside-overhead',outside,false,120);
   }
   return {initial,pre,timing,frames,ready,globalBefore,globalAfter,post:cache(),inside,outside,final:info(),starting,heroStarting,campBefore};
  }finally{engine.onBeforeShaderCompilationObservable.remove(before);engine.onAfterShaderCompilationObservable.remove(after);time=old.time;renderClock=old.renderClock;paused=old.paused;freezeUntil=old.freezeUntil;accumulator=old.accumulator;scene.animationsEnabled=old.animations}
 },baseline.keys);
 const {frames,...meta}=q;Object.assign(r,meta);
 for(const f of frames){const {image,...m}=f,name=m.name+'.png';if(image){const b=Buffer.from(image,'base64');writeFileSync(join(output,name),b,{flag:'wx'});r.frames.push({...m,name,native:true,backend:'WebGL',sha256:createHash('sha256').update(b).digest('hex')})}else r.frames.push({...m,name,native:true,backend:'WebGL',sha256:null})}
 const first=r.frames[0],warm=r.frames.slice(0,7),steady=r.frames.slice(7),added=warm.flatMap(f=>f.added),removed=warm.flatMap(f=>f.removed),eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
 const groups={};for(const x of added){const k=x.owner??'UNKNOWN';const q=groups[k]??={mesh:0,material:0,texture:0,light:0};q[x.type]++}
 r.resourceWitness={groups,addedCount:added.length,removedCount:removed.length,firstTraversalDrift:warm.some(f=>!eq(f.resources,first.resources)),warmEnd:warm.at(-1)?.resources,steadyEnd:steady.at(-1)?.resources,warmCompiles:warm.reduce((n,f)=>n+f.compileDelta[0],0),steadyCompiles:steady.reduce((n,f)=>n+f.compileDelta[0],0)};
 const allRows=r.frames.flatMap(f=>(f.shaderTrace?.rows??[]).map(row=>({...row,frame:f.name})));
 r.ownerSummary={total:allRows.length,uniqueOwners:[...new Set(allRows.map(x=>x.owner?.mesh+' / '+x.owner?.material))],exactResolved:allRows.filter(x=>x.matches===1).length,unresolved:allRows.filter(x=>x.matches!==1).map(x=>({frame:x.frame,owner:x.owner,hash:x.effectKeyHash})),rows:allRows.map(x=>({frame:x.frame,owner:x.owner,camera:x.cameraDefine,pass:x.passName,compileWallMs:x.compileWallMs,matches:x.matches,keyHash:x.effectKeyHash}))};
 r.gates={fourPrepared:r.ready===true,cachedBeforeAfter:r.pre.length===4&&r.pre.every(x=>x.ready)&&r.post?.length===4&&r.post.every(x=>x.ready),nativeTransitions:r.frames.length===14&&r.frames.every(f=>f.phase===f.name.split('-')[1]&&f.mode===(f.third?'third-person':'overhead')&&f.hidden===f.expectedHidden),actualVisibility:r.frames.length===14&&r.frames.every(f=>Math.abs(f.visibility-(f.expectedHidden ? .45 : 1))<1e-6&&Math.abs(f.stealthAlpha-(f.expectedHidden ? .45 : 1))<1e-6&&f.materialAlpha===1&&f.needsBlend===f.expectedHidden&&f.transparency===(f.expectedHidden?2:0)&&f.live===f.expectedHidden),exactLiveShaders:r.frames.length===14&&r.frames.every(f=>f.cacheReady&&f.actualKey===f.expectedKey&&f.actualDefines===f.expectedKey?.slice('pbr+pbr@'.length)&&!f.holdReason),preservedAuthority:r.frames.length===14&&r.frames.every(f=>f.hp===first.hp&&f.gold===first.gold&&f.ult===first.ult),traceComplete:r.frames.every(f=>{const t=f.shaderTrace;return t?.supported&&t.complete&&t.matchedObserver&&t.before===t.after&&t.after===t.observed&&t.after===t.global[0]&&t.after===t.global[1]&&t.after===t.rows.length}),actualOwners:allRows.every(x=>x.owner?.mesh&&x.owner?.material&&x.owner?.meshId!=null&&x.ownership!=='unscoped'),exactKeys:allRows.every(x=>x.matches===1&&x.actualKey&&x.actualDefines),steadyNoCompile:steady.length===7&&steady.every(f=>f.shaderTrace?.after===0),heroOwnershipStable:r.frames.length===14&&r.frames.every(f=>eq(f.heroIdentities,r.heroStarting)),warmedResourceIdentityStable:steady.length===7&&steady.every(f=>f.added.length===0&&f.removed.length===0&&eq(f.identities,warm.at(-1).identities))};
 const relevant=baseline.keys.map(k=>k.keyHash);
 const compareFields=['name','location','phase','mode','resources','draws','indices','hidden','visibility','materialAlpha','hp','gold','ult'];
 const comparisons=r.frames.map((frame,i)=>({name:frame.name,fields:compareFields.filter(k=>!eq(frame[k],baseline.frames[i]?.[k]))}));
 r.campCandidate={baselineRun:baseline.source,before:r.campBefore,coldHashes:allRows.map(x=>x.effectKeyHash),targetColdRows:allRows.filter(x=>relevant.includes(x.effectKeyHash)||baseline.keys.some(k=>k.owner===x.owner?.mesh&&x.cameraDefine==='CAMERA_ORTHOGRAPHIC')).length,comparisons,baselineCompiles:baseline.warmCompiles,candidateCompiles:r.resourceWitness.warmCompiles};
 Object.assign(r.gates,{exactCampKeysReadyAtCaptureStart:r.campBefore?.length===2&&r.campBefore.every(x=>x.ready&&x.ownerPresent),noColdTargetCampKeys:r.campCandidate.targetColdRows===0,atLeastTwoFewerFirstTraversalCompiles:r.resourceWitness.warmCompiles<=baseline.warmCompiles-2,sameNativeFrameContextAndResources:comparisons.length===14&&comparisons.every(x=>x.fields.length===0)});
 }catch(e){r.errors.push(String(e.stack||e))}
 return r;
}

