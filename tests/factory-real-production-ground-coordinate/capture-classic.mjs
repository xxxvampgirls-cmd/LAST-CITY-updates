// Attach to a running Classic Playwright test. Caller controls the exact match checkpoint.
import {writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {createHash} from 'node:crypto';

export async function captureClassic(page,dir,label,checkpoint,commit){
  if(!/^[a-zA-Z0-9_-]+$/.test(label)||!(/^[a-f0-9]{40}$/.test(commit))||!checkpoint)
    throw Error('label, checkpoint and commit required');
  const {image,...meta}=await page.evaluate(async(scope)=>{
    const B=window.BABYLON, stats=window.LAST_CITY_TEST?.performance()?.stats;
    const target=document.getElementById('artScene');
    const scenes=(B?.Engine?.Instances||B?.EngineStore?.Instances||[]).flatMap(e=>e.scenes).filter(s=>{
      const c=s.activeCamera,p=stats?.cameraPosition;
      return target&&!target.hidden&&!s.isDisposed&&s.getEngine().getRenderingCanvas()===target&&
        c&&p&&c.mode===stats.cameraMode&&['x','y','z'].every(k=>Math.abs(c.position[k]-p[k])<.01);
    });
    if(scenes.length!==1)throw Error('missing or ambiguous match scene');
    const scene=scenes[0];
    const {vertexKinds}=await import('/native-geometry-witness.mjs');
    const plan=scope?.kind==='citadel'?(await import('/nature-fortress-uv.mjs')).fortressPlan(scope.team,{premiumKeep:scope.active}):null;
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
          let citadel=null;
          if(plan){
            const active=scene.getActiveMeshes(),visible=m=>{for(let i=0;i<active.length;i++)if(active.data[i]===m)return m.isEnabled()&&m.isVisible;return false;};
            const sameArray=(got,want,float=true)=>!!got&&got.length===want.length&&Array.from(got).every((v,i)=>v===want[i]||(float&&v===Math.fround(want[i])));
            const describe=(m,data,near)=>({name:m.name,visible:visible(m),enabled:m.isEnabled(),world:Array.from(m.getWorldMatrix().m),vertices:m.getTotalVertices(),indices:m.getTotalIndices(),material:m.material?.name,materialType:m.material?.getClassName(),texture:m.material?.diffuseTexture?.name??null,emission:m.material?.emissiveTexture?.name??null,attrs:vertexKinds(m),positions:sameArray(m.getVerticesData(B.VertexBuffer.PositionKind),data.positions),colors:sameArray(m.getVerticesData(B.VertexBuffer.ColorKind),data.colors),uv:!near||sameArray(m.getVerticesData(B.VertexBuffer.UVKind),data.uvs),indicesExact:sameArray(m.getIndices(),data.indices,false),normals:(()=>{let v=m.getVerticesData(B.VertexBuffer.NormalKind);return !!v&&v.length===data.positions.length&&Array.from(v).every(Number.isFinite);})(),collision:m.checkCollisions,pickable:m.isPickable});
            if(scope.near){
              const root=scene.transformNodes.filter(n=>{const a=/^base:(\d+):([\d.]+):([\d.]+)$/.exec(n.name);return a&&+a[1]===scope.team&&Math.hypot(+a[2]-scope.anchor[0],+a[3]-scope.anchor[1])<.001;});
              const parts=root.length===1?plan.forms.map((f,i)=>{const meshes=root[0].getChildMeshes(true).filter(m=>m.name===root[0].name+' section '+i);return meshes.length===1?describe(meshes[0],f,true):{missing:i};}):[];
              citadel={team:scope.team,near:true,root:root[0]?.name??null,rootMatrix:root[0]?Array.from(root[0].getWorldMatrix().m):null,parts,crest:plan.crest,banner:plan.banner,planName:plan.name,ok:root.length===1&&parts.length===5&&parts.every(q=>q.positions&&q.colors&&q.uv&&q.indicesExact&&q.normals&&!q.pickable&&!q.collision)&&parts.some(q=>q.visible)};
            }else{
              const ms=scene.meshes.filter(m=>m.name==='static far citadel '+scope.team);const data={positions:[],colors:[],indices:[]};for(const f of plan.forms){const o=data.positions.length/3;for(let i=0;i<f.positions.length;i++)data.positions.push(f.positions[i]+f.anchor[i%3]);data.colors.push(...f.colors);data.indices.push(...f.indices.map(v=>v+o));}
              const part=ms.length===1?describe(ms[0],data,false):null;
              citadel={team:scope.team,near:false,root:null,rootMatrix:null,parts:[part],crest:plan.crest,banner:plan.banner,planName:plan.name,ok:!!part&&part.visible&&part.positions&&part.colors&&part.indicesExact&&part.normals&&!part.pickable&&!part.collision};
            }
          }
          resolve({image:canvas.toDataURL('image/png').split(',')[1],native:true,citadel,shaderCount:shaderRows.length,shaderSet,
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
  },checkpoint.citadelScope||null);
  const raw=Buffer.from(image,'base64'),name=label+'.png';
  const {poseRows,shaderSet,...witness}=meta;const entry={...witness,shaderVariants:shaderSet.length,shaderKeysSha256:createHash('sha256').update(JSON.stringify(shaderSet)).digest('hex'),poseMeshCount:poseRows.length,poseSha256:createHash('sha256').update(JSON.stringify(poseRows)).digest('hex'),poseSemanticSha256:createHash('sha256').update(JSON.stringify(poseRows.map(r=>r.slice(1)).sort((a,b)=>JSON.stringify(a).localeCompare(JSON.stringify(b))))).digest('hex'),name,checkpoint,commit,sha256:createHash('sha256').update(raw).digest('hex')};
  writeFileSync(join(dir,name),raw,{flag:'wx'});
  writeFileSync(join(dir,label+'.json'),JSON.stringify(entry,null,2),{flag:'wx'});
  return entry;
}
