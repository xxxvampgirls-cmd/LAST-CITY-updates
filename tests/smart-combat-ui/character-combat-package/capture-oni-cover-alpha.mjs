// A read-only material ownership / night clipping diagnostic around the actual
// archived player position. Clock and angle are fixture-controlled (not a
// natural replay). No game-source or asset override, no production changes.
import {writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
export async function captureOniCoverAlpha(p,output,head){
 const r={scope:'Actual native Oni hidden owner at archived night position, exact visibility .45 and alpha-path A/B/A2; fixture-only, no natural replay or device claim',head,frames:[],gates:{},errors:[]};
 try{
  const data=await p.evaluate(()=>{
   const canvas=$('artScene'),scene=BABYLON.Engine.Instances.flatMap(e=>e.scenes).find(s=>!s.isDisposed&&s.getEngine().getRenderingCanvas()===canvas);
   if(!scene||!active3D||player.i!==3||player.team!==0||kickoffActive()||!alive(player))throw Error('actual native Oni not available');
   const root=scene.getTransformNodeByName('custom-hero-3');
   if(!root)throw Error('actual native hero root missing');
   const site={x:1662.564080803029,y:2546.746190251444,t:353.5166666666738};
   if(!free(site.x,site.y,heroRadius(player)))throw Error('archived site not legal in current scene');
   const old={time,renderClock,paused,freezeUntil,accumulator,animations:scene.animationsEnabled},frames=[],probes=[];
   const q=document.createElement('canvas'),cx=q.getContext('2d',{willReadFrequently:true});
   const ownerMeshes=()=>root.getChildMeshes().filter(m=>m.getTotalVertices()>0&&m.material&&m.isEnabled()&&m.isVisible);
   const color=c=>c?.asArray?.()??null;
   const mats=()=>ownerMeshes().map(m=>{const a=m.material;return {mesh:m.name,meshId:m.uniqueId,mat:a.name,matId:a.uniqueId,cls:a.getClassName(),unlit:a.unlit??null,alpha:a.alpha,visibility:m.visibility,emissive:color(a.emissiveColor),emissiveIntensity:a.emissiveIntensity??null,emissiveTexture:a.emissiveTexture?.name??null,albedo:color(a.albedoColor),albedoTexture:a.albedoTexture?.name??null,specularIntensity:a.specularIntensity??null,environmentIntensity:a.environmentIntensity??null,metallic:a.metallic??null,roughness:a.roughness??null,transparencyMode:a.transparencyMode??null,alphaMode:a.alphaMode??null,needsBlend:a.needAlphaBlendingForMesh?.(m)??null,defines:m.subMeshes?.[0]?.effect?.defines??m.subMeshes?.[0]?._drawWrapper?.effect?.defines??null,renderOverlay:m.renderOverlay??null,overlayAlpha:m.overlayAlpha??null}});
   const snapshot=()=>({time,renderClock,hero:player.i,health:player.hp,angle:player.angle,x:player.x,y:player.y,ult:player.ult,gold:player.gold,fx:fx.length,hidden:hidden(player),phase:modernRenderer.info().dayNight?.phase});
   const engine=scene.getEngine(),drawNative=()=>{engine.beginFrame();try{scene.render(false,true)}finally{engine.endFrame()}};
   const capture=(name,tag,run)=>{let got;const observer=scene.onAfterRenderObservable.addOnce(()=>{
    const cam=scene.activeCamera,base=BABYLON.Vector3.Project(root.getAbsolutePosition(),BABYLON.Matrix.Identity(),scene.getTransformMatrix(),cam.viewport.toGlobal(canvas.width,canvas.height));
    const scale=canvas.width/1198,rect=[Math.max(0,Math.floor(base.x-37*scale)),Math.max(0,Math.floor(base.y-85*scale)),Math.ceil(74*scale),Math.ceil(100*scale)];
    rect[2]=Math.min(rect[2],canvas.width-rect[0]);rect[3]=Math.min(rect[3],canvas.height-rect[1]);if(rect[2]<1||rect[3]<1)throw Error('hero offscreen');
    q.width=rect[2];q.height=rect[3];cx.drawImage(canvas,...rect,0,0,q.width,q.height);
    const pixels=cx.getImageData(0,0,q.width,q.height).data;let white=0,clip=0;for(let i=0;i<pixels.length;i+=4){if(Math.min(pixels[i],pixels[i+1],pixels[i+2])>=245)white++;if(Math.max(pixels[i],pixels[i+1],pixels[i+2])===255)clip++}
    got={name,tag,image:canvas.toDataURL('image/png').split(',')[1],resolution:[canvas.width,canvas.height],roi:rect,white,clip,authority:snapshot(),materials:mats(),light:scene.lights.map(l=>[l.name,l.intensity,color(l.diffuse)]),exposure:scene.imageProcessingConfiguration.exposure,view:Array.from(cam.getViewMatrix().m),projection:Array.from(cam.getProjectionMatrix().m),resources:[scene.meshes.length,scene.materials.length,scene.textures.length,scene.lights.length],indices:scene.getActiveIndices(),draws:engine._drawCalls?.current??null};
   });try{run()}finally{scene.onAfterRenderObservable.remove(observer)}if(!got)throw Error('native frame missing '+name);frames.push(got);return got};
   try{
    clearAttack();route=[];Object.assign(player,{x:site.x,y:site.y});rememberPose(player);Object.assign(cam,{x:site.x,y:site.y});rememberPose(cam);cameraFree=false;setThirdPerson(false);cameraZoom=cameraGoal=.78;thirdPose=null;freezeUntil=Number.MAX_SAFE_INTEGER;accumulator=0;paused=true;time=site.t;
    renderClock=site.t;
    player.angle=7*Math.PI/4;rememberPose(player);draw();scene.animationsEnabled=false;
    const owned=ownerMeshes().filter(m=>m.name==='node0'&&m.material?.getClassName()==='PBRMaterial');
    if(owned.length!==1)throw Error('exact unique node0 PBR body absent');
    const mesh=owned[0],mat=mesh.material,B=BABYLON;
    if(scene.meshes.some(m=>m!==mesh&&(m.material===mat||m.subMeshes?.some(s=>s.getMaterial?.()===mat))))throw Error('material not exclusively owned');
    if(!hidden(player)||Math.abs(mesh.visibility-.45)>1e-6||mat.alpha!==1||mat.transparencyMode!==B.Material.MATERIAL_OPAQUE||mat.alphaMode!==B.Engine.ALPHA_COMBINE)throw Error('actual hidden body opacity/mode differs');
    const A=capture('cover-alpha-A','stock',drawNative);
    if(A.authority.phase!=='night'||A.white<100)throw Error('archived night condition did not reproduce');
    const original=mat.transparencyMode,hot=mat.allowShaderHotSwapping;
    const prime=()=>{const sub=mesh.subMeshes[0];sub.resetDrawCache(scene.activeCamera.renderPassId,true);mat.markAsDirty(B.Material.MiscDirtyFlag);drawNative()};
    let Bframe,A2;
    try{mat.allowShaderHotSwapping=false;mat.transparencyMode=B.Material.MATERIAL_ALPHABLEND;prime();Bframe=capture('cover-alpha-B','diagnostic-only',drawNative)}
    finally{mat.transparencyMode=original;prime();A2=capture('cover-alpha-A2','restored',drawNative);mat.allowShaderHotSwapping=hot}
    probes.push({property:'transparencyMode',owners:[[mat.uniqueId,mat.name,original]],A:A.name,B:Bframe.name,A2:A2.name,restored:mat.transparencyMode===original,opaque:B.Material.MATERIAL_OPAQUE,blend:B.Material.MATERIAL_ALPHABLEND});
    return {archived:site,frames,probes,peak:{name:A.name,white:A.white},ownedRoot:root.name};
   }finally{time=old.time;renderClock=old.renderClock;paused=old.paused;freezeUntil=old.freezeUntil;accumulator=old.accumulator;scene.animationsEnabled=old.animations}
  });
  const {frames,...rest}=data;Object.assign(r,rest);
  for(const f of frames){const {image,...meta}=f,b=Buffer.from(image,'base64'),name=f.name+'.png';writeFileSync(join(output,name),b,{flag:'wx'});r.frames.push({...meta,name,native:true,backend:'WebGL',sha256:createHash('sha256').update(b).digest('hex')})}
  const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b),by=n=>r.frames.find(f=>f.name===n+'.png'),A=by('cover-alpha-A'),B=by('cover-alpha-B'),A2=by('cover-alpha-A2');
  r.probes=r.probes.map(p=>({...p,white:[A.white,B.white,A2.white],authority:eq(A.authority,B.authority)&&eq(A.authority,A2.authority),context:eq(A.view,B.view)&&eq(A.view,A2.view)&&eq(A.projection,B.projection)&&eq(A.projection,A2.projection)&&eq(A.light,B.light)&&eq(A.light,A2.light)&&A.exposure===B.exposure&&A.exposure===A2.exposure,budget:eq(A.resources,B.resources)&&eq(A.resources,A2.resources)&&A.indices===B.indices&&A.indices===A2.indices&&A.draws===B.draws&&A.draws===A2.draws,exactRestore:A.sha256===A2.sha256}));
  const a=A?.materials.find(m=>m.mesh==='node0'),b=B?.materials.find(m=>m.mesh==='node0'),a2=A2?.materials.find(m=>m.mesh==='node0'),probe=r.probes[0],blendDefine=m=>m?.defines?.split('\n').includes('#define ALPHABLEND')===true;
  r.gates={actualNight:A?.authority.phase==='night'&&A.authority.renderClock===r.archived.t&&A.authority.hidden===true&&A.authority.x===r.archived.x&&A.authority.y===r.archived.y,actualClipping:A?.white>=100,unchangedVisibility:[a,b,a2].every(m=>m&&Math.abs(m.visibility-.45)<1e-6&&m.alpha===1),exactOwner:a?.matId===b?.matId&&a?.matId===a2?.matId&&a?.transparencyMode===probe?.opaque&&b?.transparencyMode===probe?.blend&&a2?.transparencyMode===probe?.opaque,actualShader:!blendDefine(a)&&blendDefine(b)&&!blendDefine(a2),controlledDiagnostic:probe?.restored===true&&probe.authority&&probe.context&&probe.budget&&probe.exactRestore&&probe.white[1]<probe.white[0]*.5&&probe.white[2]===probe.white[0]};
 }catch(e){r.errors.push(String(e.stack||e))}
 return r;
}
