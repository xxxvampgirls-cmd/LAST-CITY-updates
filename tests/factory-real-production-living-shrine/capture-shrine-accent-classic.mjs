// Attach to a running Classic Playwright test. Caller controls the exact match checkpoint.
import {writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {createHash} from 'node:crypto';

export async function captureClassic(page,dir,label,checkpoint,commit){
  if(!/^[a-zA-Z0-9_-]+$/.test(label)||!(/^[a-f0-9]{40}$/.test(commit))||!checkpoint)
    throw Error('label, checkpoint and commit required');
  const {image,...meta}=await page.evaluate(async()=>{
    const {planSolarGroundTrace}=await import('/solar-ground-trace.mjs');const {planShrineFractureAccent}=await import('/classic-combat.mjs');const B=window.BABYLON, stats=window.LAST_CITY_TEST?.performance()?.stats;
    const target=document.getElementById('artScene');
    const scenes=(B?.Engine?.Instances||B?.EngineStore?.Instances||[]).flatMap(e=>e.scenes).filter(s=>{
      const c=s.activeCamera,p=stats?.cameraPosition;
      return target&&!target.hidden&&!s.isDisposed&&s.getEngine().getRenderingCanvas()===target&&
        c&&p&&c.mode===stats.cameraMode&&['x','y','z'].every(k=>Math.abs(c.position[k]-p[k])<.01);
    });
    if(scenes.length!==1)throw Error('missing or ambiguous match scene');
    const scene=scenes[0];

    if(!scene||scene.isDisposed||!scene.activeCamera||!scene.isReady())throw Error('scene not ready');
    const engine=scene.getEngine(),canvas=engine.getRenderingCanvas();
    const poseWitness=()=>scene.meshes.filter(m=>m.skeleton&&m.isEnabled()&&m.isVisible&&m.getTotalVertices()>0).map(m=>[m.uniqueId,m.name,Array.from(m.getWorldMatrix().m),Array.from(m.skeleton.getTransformMatrices(m))]).sort((a,b)=>a[0]-b[0]);
    return new Promise((resolve,reject)=>{
      const timer=setTimeout(()=>{scene.onAfterRenderObservable.remove(observer);reject(Error('no rendered frame'))},10000);
      const observer=scene.onAfterRenderObservable.addOnce(()=>{
        clearTimeout(timer);
        try{
          const cam=scene.activeCamera, actual=window.LAST_CITY_TEST.performance().stats;
          if(!scene.isReady()||canvas.hidden||!actual.dayNight?.phase||cam.mode!==stats.cameraMode)
            throw Error('unstable frame');
          const lights=scene.lights.map(l=>[l.name,l.isEnabled(),l.intensity,l.diffuse?.asArray(),
            l.specular?.asArray(),l.direction?.asArray(),l.position?.asArray(),l.range,l.radius]);
          if(!lights.length||!canvas.width||!canvas.height)throw Error('missing lighting or canvas');
          const shaderRows=[];const active=scene.getActiveMeshes();for(let i=0;i<active.length;i++){const m=active.data[i];for(const sub of m.subMeshes||[]){const e=sub.effect||sub._drawWrapper?.effect;if(!e||typeof e.defines!=='string')continue;const d=e.defines;shaderRows.push([m.material?.getClassName()||null,e.name||null,d]);}}const shaderSet=[...new Set(shaderRows.map(r=>JSON.stringify(r)))].sort();
          const surface=fx.filter(f=>f.surfaceReaction==='tanuki-solar').map(f=>({...f,life:f.life/f.max}));
          const planned=planSolarGroundTrace({player,quietLight:window.classicHUD?.quietLight,combatFx:surface},modernWorld,(x,z)=>modernRenderer.height(x,z),{enabled:true});
          const streak=scene.meshes.find(m=>m.name==='LAST CITY / VFX /streak'),matrices=streak?._thinInstanceDataStorage?.matrixData??[],colors=streak?._userThinInstanceBuffersStorage?.data?.instanceColor??[];
          const trace=(planned?.samples??[]).map(q=>{const [X,Y,Z,sx,sy,sz,ang,alpha,r,g,b,dyX,dyZ]=q,c=Math.cos(ang),s=Math.sin(ang);
            const expected=[c*sx,dyX,-s*sx,0,0,sy,0,0,s*sz,dyZ,c*sz,0,X,Y,Z,1];let match=-1;
            for(let i=0;i<(streak?.thinInstanceCount??0);i++)if(expected.every((n,j)=>Math.abs(matrices[i*16+j]-n)<.006)&&[r,g,b,alpha].every((n,j)=>Math.abs(colors[i*4+j]-n)<.0002)){match=i;break;}
            let min=Infinity,max=-Infinity;if(match>=0){const m=matrices.slice(match*16,match*16+16);for(const u of [-.12,-.06,0,.06,.12])for(const t of [-1,-.5,0,.5,1]){const x=m[0]*u+m[8]*t+m[12],z=m[2]*u+m[10]*t+m[14],delta=m[1]*u+m[9]*t+m[13]-modernRenderer.height(x,z);min=Math.min(min,delta);max=Math.max(max,delta);}}
            return {match,min:Number.isFinite(min)?min:null,max:Number.isFinite(max)?max:null,dyX,dyZ,expected,expectedColor:[r,g,b,alpha],actualCount:streak?.thinInstanceCount??0,actualColors:Array.from(colors).slice(0,(streak?.thinInstanceCount??0)*4)};});
          const accentEvent=window.__shrineAccentQA?.actual,liveAccent=fx.filter(f=>f.mode==='shrine-fracture-accent'),poolRows=['ash','destruction-fragments'].map(name=>{const m=scene.meshes.find(q=>q.material?.name===name),data=m?._thinInstanceDataStorage?.matrixData??[];return {name,mesh:m?.name,enabled:m?.isEnabled(),count:m?.thinInstanceCount??0,matrices:Array.from(data).slice(0,(m?.thinInstanceCount??0)*16),id:m?.uniqueId};});
          const accentWitness=accentEvent?{event:accentEvent,liveCount:liveAccent.length,compiles:window.__shrineAccentQA.compiles,pools:poolRows,plans:[.385,.7].map(density=>({density,rows:(planShrineFractureAccent({...accentEvent,life:accentEvent.life/accentEvent.max},(x,z)=>modernRenderer.height(x,z),density)||[]).map(q=>{
           const [x,y,z,sx,sy,sz,rx=0,ry=0,rz=0]=q.values,m=B.Matrix.Compose(new B.Vector3(sx,sy,sz),B.Quaternion.RotationYawPitchRoll(ry,rx,rz),new B.Vector3(x,y,z)).m,pool=poolRows.find(a=>a.name===(q.kind==='smoke'?'ash':'destruction-fragments'));let match=-1;
           for(let i=0;i<pool.count;i++)if(Array.from(m).every((v,j)=>Math.abs(v-pool.matrices[i*16+j])<.004)){match=i;break;}
           return {kind:q.kind,world:[x,y,z],matrix:Array.from(m),match};
          })}))}:null;
          resolve({image:canvas.toDataURL('image/png').split(',')[1],native:true,shrine:{trace,accentWitness,

            authority:window.LAST_CITY_LIVING_SHRINE_PILOT?.snapshot(),
            visual:window.livingShrineVisualStatus?.(),integration:window.livingShrineVisualIntegrationStatus?.(),
            premium:window.premiumEffectFactoryInspect?.(),
            // Actual existing render-bound consumer may append only here,
            // after resolveHits; do not infer a mark from the authority receipt.
            sourceFx:fx.filter(f=>f.surfaceReaction==='tanuki-solar').map(f=>({a:{x:f.a?.x,y:f.a?.y},mode:f.mode,surfaceReaction:f.surfaceReaction,contactKind:f.contactKind,style:f.style,angle:f.angle,life:f.life,max:f.max})),
            meshes:scene.meshes.filter(m=>m.name==='classic / shrine:ordinary-ground-pair'||m.name==='canopy fade shrine'||m.name==='night panels / shrine'||m.name.startsWith('Living Shrine preview /')).map(m=>({name:m.name,enabled:m.isEnabled(),visible:m.isVisible,triangles:m.getTotalIndices()/3,material:m.material?.name??null,pickable:m.isPickable,collision:m.checkCollisions,thinCount:m.thinInstanceCount,matrices:Array.from(m._thinInstanceDataStorage?.matrixData??[]).slice(0,(m.thinInstanceCount||0)*16)})),
            resources:{meshes:scene.meshes.length,materials:scene.materials.length,textures:scene.textures.length,lights:scene.lights.length}
          },shaderCount:shaderRows.length,shaderSet,
            phase:actual.dayNight.phase,dayNight:actual.dayNight,dpr:devicePixelRatio,quality:actual.quality,
            time:window.LAST_CITY_TEST.state().time,
            actor:typeof player==='undefined'?null:{x:player.x,y:player.y,team:player.team},
            zoom:typeof cameraZoom==='undefined'?null:cameraZoom,
            viewport:[innerWidth,innerHeight],camera:{position:cam.position.asArray(),mode:cam.mode,view:Array.from(cam.getViewMatrix().m),projection:Array.from(cam.getProjectionMatrix().m)},
            light:{lights,environment:scene.environmentIntensity,fog:[scene.fogMode,scene.fogDensity,scene.fogColor.asArray()],
              exposure:scene.imageProcessingConfiguration.exposure},
            backend:engine.isWebGPU?'WebGPU':'WebGL',resolution:[canvas.width,canvas.height],
            draws:engine._drawCalls?.current??null,indices:scene.getActiveIndices(), poseRows:poseWitness(),animationsEnabled:scene.animationsEnabled,animatables:scene.animatables.map(a=>[a.masterFrame,a.paused??null])});
        }catch(error){reject(error)}
      });
    });
  });
  const raw=Buffer.from(image,'base64'),name=label+'.png';
  const {poseRows,shaderSet,...witness}=meta;const entry={...witness,shaderVariants:shaderSet.length,shaderKeysSha256:createHash('sha256').update(JSON.stringify(shaderSet)).digest('hex'),poseMeshCount:poseRows.length,poseSha256:createHash('sha256').update(JSON.stringify(poseRows)).digest('hex'),poseSemanticSha256:createHash('sha256').update(JSON.stringify(poseRows.map(r=>r.slice(1)).sort((a,b)=>JSON.stringify(a).localeCompare(JSON.stringify(b))))).digest('hex'),name,checkpoint,commit,sha256:createHash('sha256').update(raw).digest('hex')};
  writeFileSync(join(dir,name),raw,{flag:'wx'});
  writeFileSync(join(dir,label+'.json'),JSON.stringify(entry,null,2),{flag:'wx'});
  return entry;
}
