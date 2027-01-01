// A read-only material ownership / night clipping diagnostic around the actual
// archived player position. Clock and angle are fixture-controlled (not a
// natural replay). No game-source or asset override, no production changes.
import {writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
export async function captureOniNightOwner(p,output,head){
 const r={scope:'Actual native Oni at archived night location and eight view orientations; diagnostic only, no natural replay, artist acceptance or phone FPS',head,frames:[],gates:{},errors:[]};
 try{
  const data=await p.evaluate(()=>{
   const canvas=$('artScene'),scene=BABYLON.Engine.Instances.flatMap(e=>e.scenes).find(s=>!s.isDisposed&&s.getEngine().getRenderingCanvas()===canvas);
   if(!scene||!active3D||player.i!==3||player.team!==0||kickoffActive()||!alive(player))throw Error('actual native Oni not available');
   const root=scene.getTransformNodeByName('custom-hero-3');
   if(!root)throw Error('actual native hero root missing');
   const site={x:1662.564080803029,y:2546.746190251444,t:353.5166666666738};
   if(!free(site.x,site.y,heroRadius(player)))throw Error('archived site not legal in current scene');
   const old={time,paused,freezeUntil,accumulator,animations:scene.animationsEnabled},frames=[],probes=[];
   const q=document.createElement('canvas'),cx=q.getContext('2d',{willReadFrequently:true});
   const ownerMeshes=()=>root.getChildMeshes().filter(m=>m.getTotalVertices()>0&&m.material&&m.isEnabled()&&m.isVisible);
   const color=c=>c?.asArray?.()??null;
   const mats=()=>ownerMeshes().map(m=>{const a=m.material;return {mesh:m.name,meshId:m.uniqueId,mat:a.name,matId:a.uniqueId,cls:a.getClassName(),unlit:a.unlit??null,alpha:a.alpha,visibility:m.visibility,emissive:color(a.emissiveColor),emissiveIntensity:a.emissiveIntensity??null,emissiveTexture:a.emissiveTexture?.name??null,albedo:color(a.albedoColor),albedoTexture:a.albedoTexture?.name??null,specularIntensity:a.specularIntensity??null,environmentIntensity:a.environmentIntensity??null,metallic:a.metallic??null,roughness:a.roughness??null,renderOverlay:m.renderOverlay??null,overlayAlpha:m.overlayAlpha??null}});
   const snapshot=()=>({time,hero:player.i,health:player.hp,angle:player.angle,x:player.x,y:player.y,ult:player.ult,gold:player.gold,fx:fx.length,hidden:hidden(player),phase:modernRenderer.info().dayNight?.phase});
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
    for(let i=0;i<8;i++){player.angle=i*Math.PI/4;rememberPose(player);capture('night-yaw-'+i,'stock',draw)}
    const max=frames.reduce((a,b)=>a.white>b.white?a:b);
    // Only diagnose an actually reproduced bright region. No speculative edit.
    // 100 pixels at the archived 1198x552 size (archived hero crop = 588).
    if(max.white>=100){
     player.angle=max.authority.angle;rememberPose(player);draw();scene.animationsEnabled=false;
     const unique=[...new Set(ownerMeshes().map(m=>m.material))];
     for(const property of ['specularIntensity','emissiveIntensity']){
      const selected=unique.filter(m=>m.getClassName()==='PBRMaterial'&&Number.isFinite(m[property])&&m[property]>0);
      if(!selected.length)continue;
      const A=capture(property+'-A','stock',drawNative);
      if(A.white<100)break;
      const saved=selected.map(m=>[m,m[property]]);let B,A2;
      try{for(const [m] of saved)m[property]=0;B=capture(property+'-B','diagnostic-only',drawNative)}
      finally{for(const [m,v] of saved)m[property]=v;A2=capture(property+'-A2','restored',drawNative)}
      probes.push({property,owners:saved.map(([m,v])=>[m.uniqueId,m.name,v]),A:A.name,B:B.name,A2:A2.name,restored:saved.every(([m,v])=>m[property]===v)});
     }
    }
    return {archived:site,frames,probes,peak:{name:max.name,white:max.white},ownedRoot:root.name};
   }finally{time=old.time;paused=old.paused;freezeUntil=old.freezeUntil;accumulator=old.accumulator;scene.animationsEnabled=old.animations}
  });
  const {frames,...rest}=data;Object.assign(r,rest);
  for(const f of frames){const {image,...meta}=f,b=Buffer.from(image,'base64'),name=f.name+'.png';writeFileSync(join(output,name),b,{flag:'wx'});r.frames.push({...meta,name,native:true,backend:'WebGL',sha256:createHash('sha256').update(b).digest('hex')})}
  const stock=r.frames.filter(f=>f.tag==='stock'&&f.name.startsWith('night-yaw-')),eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
  const by=n=>r.frames.find(f=>f.name===n+'.png');
  r.probes=r.probes.map(p=>{const A=by(p.A),B=by(p.B),A2=by(p.A2);return {...p,white:[A.white,B.white,A2.white],authority:eq(A.authority,B.authority)&&eq(A.authority,A2.authority),context:eq(A.view,B.view)&&eq(A.view,A2.view)&&eq(A.projection,B.projection)&&eq(A.projection,A2.projection)&&eq(A.light,B.light)&&eq(A.light,A2.light)&&A.exposure===B.exposure&&A.exposure===A2.exposure,budget:eq(A.resources,B.resources)&&eq(A.resources,A2.resources)&&A.indices===B.indices&&A.indices===A2.indices&&A.draws===B.draws&&A.draws===A2.draws,exactRestore:A.sha256===A2.sha256}});
  r.gates={actualStock:stock.length===8&&stock.every(f=>f.authority.hero===3&&f.authority.phase==='night'&&f.materials.length>0&&f.authority.x===r.archived.x&&f.authority.y===r.archived.y),actualClipping:r.peak.white>=100,controlledDiagnostic:r.probes.some(p=>p.restored&&p.authority&&p.context&&p.budget&&p.exactRestore&&p.white[0]>=100&&p.white[1]<p.white[0]*.5&&p.white[2]===p.white[0])};
 }catch(e){r.errors.push(String(e.stack||e))}
 return r;
}
