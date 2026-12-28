const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('playwright-core');
const mode=process.env.BACKEND||'webgl', exp=process.env.EXPERIMENT||'atmosphere';
const origin=process.env.ORIGIN||'https://last-city-classic.pages.dev';
const out=process.env.OUT||path.resolve('engine2-lab',mode+'-'+exp);
fs.mkdirSync(out,{recursive:true});
(async()=>{const browser=await chromium.launch({executablePath:process.env.CHROMIUM||path.resolve('.local-browsers/chrome-linux/headless_shell'),headless:true,args:['--no-sandbox','--enable-unsafe-swiftshader','--enable-unsafe-webgpu','--disable-dev-shm-usage'],proxy:process.env.HTTPS_PROXY?{server:process.env.HTTPS_PROXY}:undefined});
try{
 const page=await browser.newPage({viewport:{width:Number(process.env.WIDTH||1280),height:Number(process.env.HEIGHT||720)},deviceScaleFactor:1,ignoreHTTPSErrors:true});const errors=[];page.on('pageerror',e=>{errors.push(e.message);console.error('PAGEERROR',e.message)});page.on('console',m=>{if(['error','warning'].includes(m.type()))console.log('BROWSER',m.type(),m.text().slice(0,350));});
 await page.addInitScript(quality=>{let seed=0x1c2026;Math.random=()=>{seed=(seed+0x6D2B79F5)|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296};Element.prototype.requestFullscreen=async()=>{};localStorage.setItem('last-city-profile-v03',JSON.stringify({hero:1,map:0,tutorial:'complete'}));localStorage.setItem('last-city.classic.quality',quality);localStorage.setItem('classic.fps','60');localStorage.setItem('classic.dayNight','dynamic')},process.env.QUALITY||'Ultra');
 if(exp==='perspective')await page.route('**/classic-world.mjs*',r=>r.fulfill({path:process.env.PERSPECTIVE_WORLD||path.resolve('engine2-lab/classic-world-perspective.mjs'),contentType:'text/javascript'}));
 const start=Date.now();
 await page.goto(origin+'/?native=1&gpu='+(mode==='webgl'?'0':'1'),{waitUntil:'domcontentloaded',timeout:90000});
 await page.waitForFunction(()=>window.BABYLON&&!!document.querySelector('#lobby [data-action=play]'),null,{timeout:90000});
 await page.locator('#lobby [data-action="play"]:visible').first().click();
 try{await page.waitForFunction(()=>inMatch&&!assetLoading&&active3D&&modernRenderer?.info().customHeroAssets===10&&time>3,null,{timeout:Number(process.env.BOOT_TIMEOUT||120000)});}catch(error){const state=await page.evaluate(()=>({inMatch,assetLoading,active3D,backend:modernBackend,babylonFailed,webgpuFailed,time,rigs:modernRenderer?.info()?.customHeroAssets,body:document.body.innerText.slice(-1200)})).catch(e=>({error:String(e)}));console.log('BOOT FAILURE',JSON.stringify(state));await page.screenshot({path:path.join(out,'boot-failure.png')}).catch(()=>{});throw error;}
 const bootMs=Date.now()-start;
 const initial=await page.evaluate(()=>{const B=BABYLON,s=B.EngineStore.LastCreatedScene,e=s.getEngine();return {backend:e.isWebGPU?'webgpu':'webgl',version:B.Engine.Version,caps:{timerQuery:!!e.getCaps().timerQuery},camera:s.activeCamera?.name,meshes:s.meshes.length,materials:s.materials.length,textures:s.textures.length,aoSupported:B.SSAO2RenderingPipeline?.IsSupported??null,webgpu:!!navigator.gpu,renderer:(()=>{try{return e.getGlInfo?.()}catch{return null}})(),rigs:modernRenderer.info().customHeroAssets,quality:classicHUD.quality}});
 console.log('boot',JSON.stringify({bootMs,initial}));
 assert.equal(initial.backend,mode,'actual backend, not assumed');assert.equal(initial.rigs,10);
 await page.evaluate(()=>{freezeUntil=Number.MAX_SAFE_INTEGER;accumulator=0;cameraFree=true;cameraFocus={x:1500,y:1500};cam.x=1500;cam.y=1500;cameraZoom=cameraGoal=.78;rememberPose(cam);time=150;});
 const results=[];
 async function measure(label){
  await page.waitForTimeout(1700);
  const result=await page.evaluate(async()=>{const B=BABYLON,s=B.EngineStore.LastCreatedScene,e=s.getEngine();let inst,engineI;try{if(B.SceneInstrumentation){inst=new B.SceneInstrumentation(s);inst.captureFrameTime=true;inst.captureRenderTime=true;}if(B.EngineInstrumentation){engineI=new B.EngineInstrumentation(e);engineI.captureGPUFrameTime=true}}catch{}
   let previous=null,interval=[],scene=[],gpu=[],lastGPUCount=null,draws=[],triangles=[],begin=0;let p=performance.now();
   const a=s.onBeforeRenderObservable.add(()=>{begin=performance.now()});
   const b=s.onAfterRenderObservable.add(()=>{let now=performance.now();if(previous!==null)interval.push(now-previous);previous=now;scene.push(now-begin);let g=engineI?.gpuFrameTimeCounter||e.getGPUFrameTimeCounter?.();if(g?.count>0&&g.count!==lastGPUCount&&g.current>0){gpu.push(g.current/1e6);lastGPUCount=g.count}draws.push(engineI?.drawCallsCounter?.current??e._drawCalls?.current??null);triangles.push(s.getActiveIndices()/3)});
   while(scene.length<12&&performance.now()-p<22000)await new Promise(r=>setTimeout(r,100));
   s.onBeforeRenderObservable.remove(a);s.onAfterRenderObservable.remove(b);inst?.dispose();engineI?.dispose();
   const math=a=>{if(!a.length)return null;let b=[...a].sort((x,y)=>x-y);return {n:b.length,mean:b.reduce((x,y)=>x+y,0)/b.length,p95:b[Math.min(b.length-1,Math.floor(b.length*.95))],max:b.at(-1)}};
   return {time,camera:{position:s.activeCamera.position.asArray(),target:s.activeCamera.target?.asArray(),mode:s.activeCamera.mode},viewport:[innerWidth,innerHeight],render:[e.getRenderWidth(),e.getRenderHeight()],backend:e.isWebGPU?'webgpu':'webgl',frameIntervalMs:math(interval),sceneSubmitMs:math(scene),gpuQueryMs:math(gpu),draws:math(draws.filter(Number.isFinite)),triangles:math(triangles),resources:{meshes:s.meshes.length,materials:s.materials.length,textures:s.textures.length,heap:performance.memory?.usedJSHeapSize??null},rigs:modernRenderer.info().customHeroAssets,heroes:heroes.map(h=>[h.id,Math.round(h.x*10)/10,Math.round(h.y*10)/10])};
  });
  await page.screenshot({path:path.join(out,label+'.png')});results.push({label,...result});console.log(label,JSON.stringify(result));
 }
 if(!['perspective','material','soft','selective','architecture','fortress','atmosphere'].includes(exp))await measure('day-baseline');
 if(exp==='ao'){
  const hadGeometry=await page.evaluate(()=>Boolean(BABYLON.EngineStore.LastCreatedScene.geometryBufferRenderer));
  const a=await page.evaluate(()=>{const B=BABYLON,s=B.EngineStore.LastCreatedScene;if(!B.SSAO2RenderingPipeline?.IsSupported)return {enabled:false,error:'not supported'};try{const ao=new B.SSAO2RenderingPipeline('engine2-experiment-ao',s,{ssaoRatio:.5,blurRatio:.5},[s.activeCamera],true);ao.radius=12;ao.totalStrength=.7;ao.base=.12;ao.samples=8;ao.maxZ=9000;window.engine2AO=ao;return {enabled:true,radius:ao.radius,samples:ao.samples}}catch(e){return{enabled:false,error:String(e)}}});console.log('ao',JSON.stringify(a));assert.ok(a.enabled,'AO actually enabled');await measure('day-ao');await page.evaluate(had=>{window.engine2AO.dispose();if(!had)BABYLON.EngineStore.LastCreatedScene.disableGeometryBufferRenderer();},hadGeometry);
 }
 if(exp==='water'){
  const w=await page.evaluate(()=>{const B=BABYLON,s=B.EngineStore.LastCreatedScene,w=s.getMaterialByName('jade river');if(!w||!B.MirrorTexture)return {enabled:false};const selected=s.meshes.filter(m=>m.name==='vermilion stone crossing'&&m.isEnabled()&&m.getTotalVertices()>0);if(!selected.length)return{enabled:false,error:'no true bridges'};
   const old={reflection:w.reflectionTexture,bump:w.bumpTexture,fresnel:w.reflectionFresnelParameters};const m=new B.MirrorTexture('engine2-local-river-mirror',{width:512,height:288},s,true);m.mirrorPlane=new B.Plane(0,-1,0,-.85);m.renderList=selected;m.renderParticles=false;m.renderSprites=false;m.refreshRate=2;m.level=.28;m.clearColor=new B.Color4(.10,.24,.28,1);m.blurKernel=4;
   const size=128,tex=new B.DynamicTexture('engine2-river-wave-normal',{width:size,height:size},s,true),c=tex.getContext(),id=c.createImageData(size,size);
   for(let y=0;y<size;y++)for(let x=0;x<size;x++){let u=x/size*2*Math.PI,v=y/size*2*Math.PI;let a=2*u+9*v,b=3*u-5*v,d=u+3*v;let du=.10*Math.cos(a)+.09*Math.cos(b)+.035*Math.cos(d),dv=.45*Math.cos(a)-.15*Math.cos(b)+.105*Math.cos(d);let n=Math.hypot(du,dv,1),i=4*(x+y*size);id.data[i]=128-127*du/n;id.data[i+1]=128-127*dv/n;id.data[i+2]=128+127/n;id.data[i+3]=255}
   c.putImageData(id,0,0);tex.update(false);tex.wrapU=tex.wrapV=B.Texture.WRAP_ADDRESSMODE;tex.gammaSpace=false;tex.uScale=2;tex.vScale=1;tex.level=.35;
   w.bumpTexture=tex;w.reflectionTexture=m;const fresnel=new B.FresnelParameters();fresnel.bias=.08;fresnel.power=2;fresnel.leftColor=B.Color3.White();fresnel.rightColor=B.Color3.Black();w.reflectionFresnelParameters=fresnel;w.markDirty();
   window.engine2Water={restore(){w.reflectionTexture=old.reflection;w.bumpTexture=old.bump;w.reflectionFresnelParameters=old.fresnel;w.markDirty();m.dispose();tex.dispose()}};
   return{enabled:true,material:w.name,selected:selected.length,mirror:[512,288],normal:[128,128],refresh:m.refreshRate}});console.log('water',JSON.stringify(w));assert.ok(w.enabled,'water reflection actually enabled');await measure('day-water');await page.evaluate(()=>window.engine2Water.restore());
 }
 if(!['perspective','material','soft','selective','architecture','fortress','atmosphere'].includes(exp)){await page.evaluate(()=>{time=390;});await measure('night-baseline');}
 await page.evaluate(()=>{cameraFree=false;if(window.engine2PerspectiveCull===undefined)window.engine2PerspectiveCull=false;setThirdPerson(true);});await page.waitForFunction(()=>thirdPerson&&thirdPose&&modernRenderer.info().cameraMode===0,null,{timeout:30000});await page.evaluate(()=>{time=150;});
 if(exp==='fortress'||exp==='atmosphere'){
  const view=await page.evaluate(()=>{const B=BABYLON,s=B.EngineStore.LastCreatedScene,root=s.transformNodes.find(m=>/^base:0:/.test(m.name)&&m.getChildMeshes().some(x=>x.name.includes('section 0')));if(!root)throw Error('original base root not found');let q=root.getAbsolutePosition(),dx=1500-q.x,dz=1500-q.z,L=Math.hypot(dx,dz);dx/=L;dz/=L;
   player.x=q.x+dx*220;player.y=q.z+dz*220;cam.x=player.x;cam.y=player.y;thirdYaw=thirdYawGoal=Math.atan2(-dz,-dx);thirdPose=null;thirdPitch=0;rememberPose(cam);return {root:root.name,base:[q.x,q.y,q.z],player:[player.x,player.y],yaw:thirdYaw};});console.log('fortress view',JSON.stringify(view));await page.waitForTimeout(1500);
 }
 await measure('third-baseline');
 if(exp==='perspective'){await page.evaluate(()=>{window.engine2PerspectiveCull=true});await measure('third-perspective');await page.evaluate(()=>{window.engine2PerspectiveCull=false});await measure('third-restored');}
 if(exp==='soft'||exp==='selective'){
  const arch=await page.evaluate(()=>{const B=BABYLON,s=B.EngineStore.LastCreatedScene;return s.meshes.filter(m=>/^classic \/ (house|merchant|inn|villa|forge|castle|shrine|wall|gate|lantern)$/.test(m.name)).map(m=>({name:m.name,vertices:m.getTotalVertices(),indices:m.getTotalIndices(),uv:m.isVerticesDataPresent(B.VertexBuffer.UVKind),color:m.isVerticesDataPresent(B.VertexBuffer.ColorKind),material:m.material?.name,instances:m.thinInstanceCount}));});console.log('architecture inventory',JSON.stringify(arch));fs.writeFileSync(path.join(out,'architecture.json'),JSON.stringify(arch,null,2));
  const encoded=name=>'data:image/png;base64,'+fs.readFileSync(path.resolve('engine2-lab/materials',name+'-detail.png')).toString('base64');
  const shape=await page.evaluate(require(exp==='selective'?'./soft-world-selective.cjs':'./soft-world.cjs'));console.log('soft scenery',JSON.stringify(shape));
  const material=await page.evaluate(require(exp==='selective'?'./material-detail-compact.cjs':'./material-detail-soft.cjs'),{forest:encoded('forest_leaves_02'),stone:encoded('stone_pathway')});console.log('applied',JSON.stringify(material));
  await measure('third-soft-day');await page.evaluate(()=>{time=390;window.engine2SoftWorld.updateSky()});await measure('third-soft-night');
  await page.evaluate(()=>{window.engine2Material.restore();window.engine2SoftWorld.restore()});await measure('third-baseline-night');
 }else if(exp==='fortress'){
  const {fortressPlan}=await import(require('node:url').pathToFileURL(path.resolve(process.env.FORTRESS_UV_SCRIPT||path.join(__dirname,'engine2-fortress-uv.mjs'))).href),plans=[0,1].map(team=>fortressPlan(team).forms.map(({positions,indices,uvs,anchor})=>({positions,indices,uvs,anchor}))),url='data:image/jpeg;base64,'+fs.readFileSync(path.resolve(process.env.MATERIAL_DIR||path.join(__dirname,'engine2-materials'),'sakura-fortress-trim.jpg')).toString('base64');
  const emissiveURL='data:image/png;base64,'+fs.readFileSync(path.resolve(process.env.MATERIAL_DIR||path.join(__dirname,'engine2-materials'),'sakura-fortress-emission.png')).toString('base64');
  const a=await page.evaluate(require('./engine2-fortress-material.cjs'),{plans,url,emissiveURL});console.log('fortress detail',JSON.stringify(a));fs.writeFileSync(path.join(out,'fortress.json'),JSON.stringify(a,null,2));
  await measure('third-fortress-day');
  await page.evaluate(()=>{time=390;window.engine2Fortress.updateSky()});await measure('third-fortress-night');
  await page.evaluate(()=>window.engine2Fortress.restore());await measure('third-baseline-night');
 }else if(exp==='atmosphere'){
  const {fortressPlan}=await import(require('node:url').pathToFileURL(path.resolve(process.env.FORTRESS_UV_SCRIPT||path.join(__dirname,'engine2-fortress-uv.mjs'))).href),plans=[0,1].map(team=>fortressPlan(team).forms.map(({positions,indices,uvs,anchor})=>({positions,indices,uvs,anchor}))),url='data:image/jpeg;base64,'+fs.readFileSync(path.resolve(process.env.MATERIAL_DIR||path.join(__dirname,'engine2-materials'),'sakura-fortress-trim.jpg')).toString('base64');
  const emissiveURL='data:image/png;base64,'+fs.readFileSync(path.resolve(process.env.MATERIAL_DIR||path.join(__dirname,'engine2-materials'),'sakura-fortress-emission.png')).toString('base64');
  const a=await page.evaluate(require('./engine2-fortress-material.cjs'),{plans,url,emissiveURL});console.log('fortress detail',JSON.stringify(a));
  await measure('third-material-day');
  const b=await page.evaluate(require('./engine2-atmospheric-depth.cjs'));console.log('atmosphere',JSON.stringify(b));fs.writeFileSync(path.join(out,'atmosphere.json'),JSON.stringify(b,null,2));
  const matteURL='data:image/jpeg;base64,'+fs.readFileSync(path.resolve(process.env.MATERIAL_DIR||path.join(__dirname,'engine2-materials'),'sakura-horizon-painted.jpg')).toString('base64');const painted=await page.evaluate(require('./engine2-painted-horizon.cjs'),{url:matteURL,raise:.018});console.log('painted horizon',JSON.stringify(painted));assert.equal(painted.seamMax,0);
  const dof=await page.evaluate(require('./engine2-sunset-shadow-volume-lowres.cjs'));console.log('sun rays setup',JSON.stringify(dof));await page.waitForFunction(()=>window.engine2ReuseDepth.info().observed>=4,null,{timeout:30000});
  await page.evaluate(()=>{time=300;window.engine2Fortress.updateSky();const q=window.ClassicDayNight.sample(time,'dynamic');thirdYaw=thirdYawGoal=Math.atan2(-q.sunDirection[2],-q.sunDirection[0]);thirdPitch=-20;thirdPose=null;rememberPose(cam);window.engine2ReuseDepth.rays(false)});await page.waitForTimeout(1000);
  const candidates=await page.evaluate(()=>{
   const B=BABYLON,s=B.EngineStore.LastCreatedScene,q=window.ClassicDayNight.sample(time,'dynamic'),n=Math.hypot(...q.sunDirection),u=q.sunDirection.map(v=>-v/n),yaw=Math.atan2(u[2],u[0]),horizontal=Math.hypot(u[0],u[2]),hx=u[0]/horizontal,hz=u[2]/horizontal;
   const result=[],ox=player.x,oy=player.y,counts=[];
   for(const m of s.meshes.filter(m=>/^classic \/ (pine|maple|sakura|bamboo|cedar)$/.test(m.name))){
    const p=m.getVerticesData(B.VertexBuffer.PositionKind),data=m._thinInstanceDataStorage?.matrixData,count=m.thinInstanceCount;if(!p||!data||!count)continue;
    counts.push([m.name,count]);
    let lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];for(let k=0;k<p.length;k+=3)for(let c=0;c<3;c++){lo[c]=Math.min(lo[c],p[k+c]);hi[c]=Math.max(hi[c],p[k+c])}
    for(let i=0;i<count;i++){
     const M=B.Matrix.FromArray(data,i*16);
     for(const high of [.60,.82,.95]){
      const center=B.Vector3.TransformCoordinates(new B.Vector3((lo[0]+hi[0])*.5,lo[1]+(hi[1]-lo[1])*high,(lo[2]+hi[2])*.5),M);
      if(center.x<350||center.z<350||center.x>S-350||center.z>S-350||center.y<87)continue;
      for(let dist=35;dist<=205;dist+=20)for(const pitch of [-20,-10])for(const side of [-12,0,12]){
       let x=center.x+hx*(172-dist)-hz*side,y=center.z+hz*(172-dist)+hx*side;if(x<25||y<25||x>S-25||y>S-25||!thirdCameraClear(x,y))continue;
       player.x=x;player.y=y;
       const pose=ClassicThirdCamera.pose(player,yaw,pitch,(a,b)=>modernRenderer.height(a,b),thirdCameraClear,S,172,null,1/60);
       const arm=Math.hypot(pose.eye.x-x,pose.eye.y-y);if(arm<95)continue;
       const vx=center.x-pose.eye.x,vy=center.y-pose.eye.z,vz=center.z-pose.eye.y,L=Math.hypot(vx,vy,vz);if(L<35||L>260)continue;
       const angle=Math.acos(Math.max(-1,Math.min(1,(vx*u[0]+vy*u[1]+vz*u[2])/L)));
       const front=pose.forward.x*u[0]+pose.forward.y*u[2]+pose.forward.z*u[1];if(front<.8)continue;
       const score=Math.abs(angle-.035)+Math.abs(L-145)*.00012;
       result.push({name:m.name,index:i,high,x,y,yaw,pitch,angle,score,center:[center.x,center.y,center.z],eye:[pose.eye.x,pose.eye.z,pose.eye.y],distance:L,arm,front});
      }
     }
    }
   }
   player.x=ox;player.y=oy;
   result.sort((a,b)=>a.score-b.score);let picked=[];for(const v of result){if(picked.every(q=>q.name!==v.name||q.index!==v.index))picked.push(v);if(picked.length===3)break;}
   console.log('tree census',JSON.stringify(counts),'candidates',result.length);return picked;
  });console.log('actual architectural occluder candidates',JSON.stringify(candidates));fs.writeFileSync(path.join(out,'candidates.json'),JSON.stringify(candidates,null,2));
  if(!candidates.length)throw Error('no actual occluder candidate');
  for(let i=0;i<Math.min(2,candidates.length);i++){
   const q=candidates[i];await page.evaluate(q=>{player.x=q.x;player.y=q.y;cam.x=q.x;cam.y=q.y;thirdYaw=thirdYawGoal=q.yaw;thirdPitch=q.pitch;thirdPose=null;rememberPose(cam);window.engine2ReuseDepth.rays(false)},q);await page.waitForTimeout(900);
   await page.evaluate(()=>window.engine2ReuseDepth.debug(true));await page.waitForTimeout(800);await page.screenshot({path:path.join(out,'occluder-'+i+'-depth.png')});await page.evaluate(()=>window.engine2ReuseDepth.debug(false));await measure('occluder-'+i+'-baseline');
   await page.evaluate(()=>window.engine2ReuseDepth.rays(true));await measure('occluder-'+i+'-rays');await page.evaluate(()=>window.engine2ReuseDepth.debug(2));await page.waitForTimeout(800);await page.screenshot({path:path.join(out,'occluder-'+i+'-volume.png')});await page.evaluate(()=>window.engine2ReuseDepth.debug(false));console.log('occluder actual',i,JSON.stringify(await page.evaluate(()=>window.engine2ReuseDepth.info())));
  }
  await page.evaluate(()=>{window.engine2ReuseDepth.rays(true);thirdYaw=thirdYawGoal=thirdYaw+Math.PI*.5;thirdPose=null;rememberPose(cam)});await measure('tree-pan-away');console.log('tree pan',JSON.stringify(await page.evaluate(()=>engine2ReuseDepth.info())));
  await page.evaluate(()=>{time=390;window.engine2Fortress.updateSky();thirdYaw=thirdYawGoal=thirdYaw-Math.PI*.5;thirdPose=null;rememberPose(cam)});await measure('tree-night');console.log('tree night',JSON.stringify(await page.evaluate(()=>engine2ReuseDepth.info())));
  await page.evaluate(()=>{window.engine2ReuseDepth.restore();window.engine2Atmosphere.restore();window.engine2Fortress.restore()});
  const meshCensus=await page.evaluate(()=>{const s=BABYLON.EngineStore.LastCreatedScene;let a=s.getActiveMeshes().data.slice(0,s.getActiveMeshes().length);return a.map(m=>({name:m.name,indices:m.getTotalIndices?.()||0,thin:m.thinInstanceCount||0,instances:m.instances?.length||0})).sort((a,b)=>b.indices*Math.max(1,b.thin)-a.indices*Math.max(1,a.thin)).slice(0,24)});
  fs.writeFileSync(path.join(out,'active-meshes.json'),JSON.stringify(meshCensus,null,2));
 }else if(exp==='architecture'){
  const encoded=n=>'data:image/jpeg;base64,'+fs.readFileSync(path.resolve('engine2-lab/materials',n+'-arch.jpg')).toString('base64');
  const a=await page.evaluate(require('./architecture.cjs'),{roofURL:encoded('grey_roof_tiles'),woodURL:encoded('fine_grained_wood')}); console.log('architecture',JSON.stringify(a));fs.writeFileSync(path.join(out,'architecture.json'),JSON.stringify(a,null,2));
  await measure('third-architecture-day');await page.evaluate(()=>{time=390});await measure('third-architecture-night');await page.evaluate(()=>window.engine2Architecture.restore());await measure('third-baseline-night');
 }else if(exp==='material'){
  const encoded=name=>'data:image/png;base64,'+fs.readFileSync(path.resolve('engine2-lab/materials',name+'-detail.png')).toString('base64');
  const material=await page.evaluate(require('./material-detail.cjs'),{forest:encoded('forest_leaves_02'),stone:encoded('stone_pathway')});console.log('applied',JSON.stringify(material));assert.equal(material.verticesChanged,0);
  await measure('third-material');await page.evaluate(()=>window.engine2Material.restore());await measure('third-restored');
 }
 const report={origin,mode,experiment:exp,bootMs,initial,results,errors,warning:'Local headless software rendering; not physical device FPS or GPU hardware performance. Frozen scene, no match simulation comparison.'};
 fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2));
 assert.deepEqual(errors,[]);console.log('PASS real renderer baseline and controlled captures');
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});


