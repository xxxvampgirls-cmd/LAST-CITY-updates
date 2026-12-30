// Attach to a running Classic Playwright test. Caller controls the exact match checkpoint.
import {writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {createHash} from 'node:crypto';

export async function captureClassic(page,dir,label,checkpoint,commit){
  if(!/^[a-zA-Z0-9_-]+$/.test(label)||!(/^[a-f0-9]{40}$/.test(commit))||!checkpoint)
    throw Error('label, checkpoint and commit required');
  const {image,...meta}=await page.evaluate(async()=>{
    const B=window.BABYLON,scene=B?.EngineStore?.LastCreatedScene;
    if(!scene||scene.isDisposed||!scene.activeCamera||!scene.isReady())throw Error('scene not ready');
    const engine=scene.getEngine(),canvas=engine.getRenderingCanvas();
    return new Promise((resolve,reject)=>{
      const timer=setTimeout(()=>{scene.onAfterRenderObservable.remove(observer);reject(Error('no rendered frame'))},10000);
      const observer=scene.onAfterRenderObservable.addOnce(()=>{
        clearTimeout(timer);
        try{
          const cam=scene.activeCamera;
          const lights=scene.lights.map(l=>[l.name,l.isEnabled(),l.intensity,l.diffuse?.asArray(),
            l.specular?.asArray(),l.direction?.asArray(),l.position?.asArray(),l.range,l.radius]);
          if(!lights.length||!canvas.width||!canvas.height)throw Error('missing lighting or canvas');
          resolve({image:canvas.toDataURL('image/png').split(',')[1],native:true,
            camera:{mode:cam.mode,view:Array.from(cam.getViewMatrix().m),projection:Array.from(cam.getProjectionMatrix().m)},
            light:{lights,environment:scene.environmentIntensity,fog:[scene.fogMode,scene.fogDensity,scene.fogColor.asArray()],
              exposure:scene.imageProcessingConfiguration.exposure},
            backend:engine.isWebGPU?'WebGPU':'WebGL',resolution:[canvas.width,canvas.height],
            draws:engine._drawCalls?.current??null,indices:scene.getActiveIndices()});
        }catch(error){reject(error)}
      });
    });
  });
  const raw=Buffer.from(image,'base64'),name=label+'.png';
  const entry={...meta,name,checkpoint,commit,sha256:createHash('sha256').update(raw).digest('hex')};
  writeFileSync(join(dir,name),raw,{flag:'wx'});
  writeFileSync(join(dir,label+'.json'),JSON.stringify(entry,null,2),{flag:'wx'});
  return entry;
}
