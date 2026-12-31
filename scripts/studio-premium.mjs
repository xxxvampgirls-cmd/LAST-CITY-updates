// Existing Studio browser renderer. Offline fixtures only.
import fs from 'node:fs'
import path from 'node:path'
import {createRequire} from 'node:module'
import {createHash} from 'node:crypto'
import {fileURLToPath} from 'node:url'
const require=createRequire(import.meta.url)
const [arena,models,out]=process.argv.slice(2)
const here=path.dirname(fileURLToPath(import.meta.url))
const sha=b=>createHash('sha256').update(b).digest('hex')
const {chromium}=await import('playwright-core').catch(()=>import('playwright'))
fs.mkdirSync(out,{recursive:true})
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage({viewport:{width:1120,height:700}})
 page.on('pageerror',e=>console.error(e.message.slice(0,300)))
 page.on('console',m=>{if(m.type()==='error')console.error(m.text().slice(0,200))})
 await page.setContent('<style>body{margin:0}</style><canvas width="1120" height="700"></canvas>')
 for(const n of ['babylonjs','babylonjs-loaders'])await page.addScriptTag({path:require.resolve(n)})
 for(const file of ['premium-materials.mjs','premium-effects.mjs','retro-personality.mjs','../arena/classic-day-night.mjs']){
   await page.addScriptTag({content:fs.readFileSync(path.join(here,file),'utf8').replaceAll('export ','')})
 }
 const fullUpload=process.argv.includes('--full-fx-upload')
 const report={scenario:'STUDIO_OFFLINE',fullUpload,sources:{},frames:[]}
 await page.evaluate(fullUpload=>{
   const B=BABYLON,V=B.Vector3
   const engine=new B.Engine(document.querySelector('canvas'),true,{preserveDrawingBuffer:true})
   const scene=new B.Scene(engine),camera=new B.FreeCamera('Studio',new V(2.3,1.52,-4.65),scene)
   camera.minZ=.045;camera.maxZ=65;camera.fov=.64;camera.setTarget(new V(0,.99,0))
   const kit=premiumMaterials(B,scene),fx=premiumEffects(B,scene)
   if(fullUpload)for(const key of ['position','uv','color']){
     const vb=fx.mesh.getVertexBuffer(key),update=vb.updateDirectly.bind(vb)
     vb.updateDirectly=(view,offset)=>update(new Float32Array(view.buffer),offset)
   }
   kit.light(dayNightAt(390))
   const stage=window.st={scene,camera,kit,fx,engine,fullUpload,items:{},start:performance.now(),compiles:0}
   engine.onBeforeShaderCompilationObservable.add(()=>stage.compiles++)
   window.loadAsset=async([name,blob,kind,scale,x,z,angle])=>{
     const obj=await B.SceneLoader.ImportMeshAsync('','','data:base64,'+blob,scene,null,'.glb')
     obj.animationGroups.forEach(a=>a.stop())
     for(const mesh of obj.meshes)kit.prepare(mesh,kind)
     const root=obj.meshes[0]
     root.computeWorldMatrix(true)
     const bb=root.getHierarchyBoundingVectors(),s=scale/(bb.max.y-bb.min.y)
     root.scaling.scaleInPlace(s)
     root.rotate(V.Up(),angle,B.Space.WORLD)
     root.position.copyFromFloats(x,-bb.min.y*s,z)
     root.getChildMeshes().forEach(m=>m.computeWorldMatrix(true))
     stage.items[name]=obj
     return {height:bb.max.y-bb.min.y,scale:s,materials:obj.meshes.length}
   }
 },fullUpload)
 const assets=[
   ['Ronin','hero',2,0,0,Math.PI-.22],['Retro','robot',.96,-1.43,.18,Math.PI-.15],['Lantern','wood',1.87,1.75,.25,0],
   ['Temple1','wood',4.2,-1,7.5,Math.PI],['Tower1','wood',4.1,4,7,Math.PI],
   ['Sakura1','leaf',5.7,3.3,4,0],['Sakura4','leaf',5.3,-4.5,3.5,1],
   ['Crag1','stone',1.2,-3,1.8,.7],['Peak2','stone',1.65,2.6,2.4,.3]]
 for(const [name,...params] of assets){
   const data=fs.readFileSync(name==='Lantern'?path.join(arena,'assets/world/Props/Lantern.glb'):name==='Ronin'?path.join(arena,'classic/Ronin_LVL1_v109_Lite.glb'):path.join(models,name+'.glb'))
   report.sources[name]={hash:sha(data),bytes:data.length,...await page.evaluate(args=>loadAsset(args),[name,data.toString('base64'),...params])}
 }
 report.preflight=await page.evaluate(async()=>{
   const {scene,camera,kit,fx,engine,items}=st,B=BABYLON,V=B.Vector3
   const post=items.Lantern.meshes.find(m=>m.getTotalVertices())
   const lanterns=[[1.75,.25,1],[-2.52,.46,.77],[1.65,3.65,.84],[-2.55,4.1,.9]]
   kit.lamp.position.set(1.75,1.36,.25)
   const paper=new B.StandardMaterial('lit washi',scene)
   paper.disableLighting=true;paper.backFaceCulling=false
   const shadeGeo=new B.VertexData(),p=post.getVerticesData('position'),colors=post.getVerticesData('color')
   const stride=colors.length/post.getTotalVertices(),ix=post.getIndices(),pos=[]
   for(let j=0;j<ix.length;j+=3)if(colors[ix[j]*stride]>.75){
     for(let k=0;k<3;k++){
       const i=ix[j+k]*3
       pos.push(p[i]*1.015,p[i+1],p[i+2]*1.015)
     }
   }
   const panel=new B.Mesh('lantern paper',scene);panel.parent=post
   shadeGeo.positions=pos;shadeGeo.indices=pos.map((_,i)=>i).slice(0,pos.length/3)
   shadeGeo.normals=[];B.VertexData.ComputeNormals(pos,shadeGeo.indices,shadeGeo.normals)
   shadeGeo.applyToMesh(panel);panel.material=paper
   for(const [x,z,f] of lanterns.slice(1)){
     const r=items.Lantern.meshes[0].clone('path')
     r.scaling.scaleInPlace(f);r.position.set(x,0,z)
   }
   fx.lanterns=lanterns
   // Temple1's original slats stand proud of the glazing at local Z 1.63.
   const screens=new B.Mesh('shoji inserts',scene),glass=new B.VertexData()
   const vertices=[],indices=[]
   for(const sign of [-1,1])for(const y of [1.31,4.373]){
     const i=vertices.length/3
     for(const [u,v] of [[.78,0],[1.59,0],[1.59,.92],[.78,.92]])vertices.push(sign*(y>4?.613+(u-.78)*.855:u),y+v,y>4?1.358:1.637)
     indices.push(i,i+1,i+2,i,i+2,i+3)
   }
   glass.positions=vertices;glass.indices=indices;glass.normals=[]
   B.VertexData.ComputeNormals(vertices,indices,glass.normals);glass.applyToMesh(screens)
   screens.parent=items.Temple1.meshes[0]
   const windows=new B.StandardMaterial('washi behind lattice',scene)
   windows.disableLighting=true;windows.backFaceCulling=false;screens.material=windows
   const floor=B.MeshBuilder.CreateGround('flagstone',{width:108,height:108,subdivisions:1},scene)
   const ground=new B.PBRMaterial('rain stone',scene);ground.albedoColor=new B.Color3(.17,.21,.245)
   ground.metallic=.12;ground.roughness=.43;floor.material=ground
   const tex=new B.DynamicTexture('stone joints',512,scene,true)
   const ctx=tex.getContext('2d');ctx.fillStyle='#323b44';ctx.fillRect(0,0,512,512)
   for(let j=0;j<6;j++)for(let i=-1;i<4;i++){
     const x=(i+(j%2)*.5)*128,y=j*512/6
     const l=131+Math.round(12*Math.sin(i*7+j*13))
     ctx.fillStyle='rgb('+l+','+(l+6)+','+(l+8)+')';ctx.fillRect(x+1,y+1,126,83)
     ctx.fillStyle='#aab3b7';ctx.fillRect(x+2,y+1,124,1)
   }
   // Shallow rain film breaks up specular highlights between flagstones.
   const rain=new B.DynamicTexture('puddles',256,scene,true),rc=rain.getContext('2d')
   const pixels=rc.createImageData(256,256)
   for(let i=0;i<65536;i++){
     const x=(i%256)*Math.PI/128,z=(i>>8)*Math.PI/128
     const v=Math.sin(3*x+Math.sin(4*z))+.6*Math.cos(5*z+x)+.25*Math.sin(12*x-7*z)
     const t=Math.min(1,Math.max(0,(v-.43)*2.2)),wet=t*t*(3-2*t)
     pixels.data.set([255,180-132*wet,255,255],4*i)
   }
   rc.putImageData(pixels,0,0);rain.update();rain.uScale=rain.vScale=9;rain.gammaSpace=false
   ground.metallicTexture=rain;ground.useRoughnessFromMetallicTextureAlpha=false
   ground.useRoughnessFromMetallicTextureGreen=true;ground.roughness=1
   tex.update();tex.uScale=tex.vScale=27;ground.albedoTexture=tex;ground.bumpTexture=kit.stone();ground.albedoColor.set(.42,.47,.52);ground.roughness=.32;ground.bumpTexture.uScale=ground.bumpTexture.vScale=23;ground.bumpTexture.level=.35
   const shadow=new B.DynamicTexture('foot contact',128,scene,false),sc=shadow.getContext('2d')
   const g=sc.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'rgba(0,0,0,.92)');g.addColorStop(1,'rgba(0,0,0,0)')
   sc.fillStyle=g;sc.fillRect(0,0,128,128);shadow.hasAlpha=true;shadow.update()
   const shade=new B.StandardMaterial('contact',scene);shade.disableLighting=true;shade.opacityTexture=shadow;shade.diffuseColor=B.Color3.Black()
   for(const [id,o] of Object.entries(items)){
     const root=o.meshes[0],width=id==='Ronin'?1.38:id==='Retro'?.75:3
     const m=B.MeshBuilder.CreateGround('contact '+id,{width,height:width*.75},scene)
     m.material=shade;m.position.set(root.position.x,.007,root.position.z)
   }
   const shadowSun=kit.sun
   shadowSun.shadowMinZ=1;shadowSun.shadowMaxZ=30;shadowSun.shadowFrustumSize=10
   const generator=new B.ShadowGenerator(1024,shadowSun)
   generator.usePercentageCloserFiltering=true;generator.bias=.0006;generator.normalBias=.018
   generator.setDarkness(.24)
   for(const id of ['Ronin','Retro','Lantern']){
     for(const mesh of items[id].meshes)if(mesh.getTotalVertices())generator.addShadowCaster(mesh,false)
   }
   floor.receiveShadows=true
   const hero=items.Ronin,blade=hero.transformNodes.concat(hero.meshes)
   const anchor=n=>blade.find(x=>x.name===n)
   const tip=anchor('FX_BladeTip'),base=anchor('FX_BladeBase')
   if(!tip||!base)throw Error('required sword sockets absent')
   const face=bindFace(new Map(items.Retro.meshes.map(m=>[m.name,m])))
   const clips=Object.fromEntries(hero.animationGroups.map(g=>[g.name,g]))
   const robot=items.Retro.animationGroups.find(g=>g.name.endsWith('Idle'))
   robot.start(true);robot.pause()
   scene.animationsEnabled=false
   const hit=new V(),impact=new V()
   window.pose=(clip,t,clock,attack=false,block=false,wind=t,age=.105)=>{
     const anim=clips[clip]
     if(!anim)throw Error(clip)
     if(st.current!==anim){st.current?.stop();anim.start(false);anim.pause();st.current=anim}
     fx.reset()
     const steps=attack?17:0
     for(let i=0;i<=steps;i++){
       const v=Math.max(0,t-(steps-i)*.014)
       anim.goToFrame(anim.from+v*(anim.to-anim.from))
       for(const node of [base,tip])node.computeWorldMatrix(true)
       if(attack)fx.sample(base.absolutePosition,tip.absolutePosition,v)
     }
     robot.goToFrame(robot.from+(wind%2)/2*(robot.to-robot.from))
     for(let k=0;k<12;k++)face({hp:10,max:10,attacking:attack},t,.016)
     const sky=dayNightAt(clock)
     hit.copyFrom(tip.absolutePosition)
     if(attack&&age<=0)impact.copyFrom(hit)
     if(attack&&age>0&&wind!==t)hit.copyFrom(impact)
     kit.magic.position.copyFrom(hit)
     kit.light(sky,attack&&age>=0?1.4*Math.exp(-age*7):0)
     paper.emissiveColor.set(.68+sky.lamp*.75,.16+sky.lamp*.27,.036+sky.lamp*.08)
     windows.emissiveColor.set(.07+sky.lamp*1.07,.045+sky.lamp*.42,.032+sky.lamp*.13)
     const triangles=fx.draw(t,hit,attack?age:-1,block?Math.min(1,Math.sin(Math.PI*t)*3):0,sky.lamp,wind)
     scene.render()
     return {clip,t,clock,phase:sky.phase,triangles,fxUploadBytes:st.fullUpload&&triangles?4096*36:fx.uploadBytes,blade:hit.asArray(),span:V.Distance(tip.absolutePosition,base.absolutePosition)}
   }
   pose('Block',.5,390,false,true)
   await scene.whenReadyAsync()
   pose('Attack01',.45,390,true)
   await scene.whenReadyAsync()
   pose('CombatIdle',.5,110)
   await scene.whenReadyAsync()
   return {version:B.Engine.Version,loadMs:performance.now()-st.start,compiles:st.compiles,fxBuffer:fx.bytes,...kit.stats()}
 })
 for(const [name,...opts] of [['day','CombatIdle',.5,110],['sunset','CombatIdle',.5,300],['night','CombatIdle',.5,390],['guard','Block',.5,390,false,true],['slash','Attack01',.56,390,true],['dawn','CombatIdle',.5,470]]){
   const record=await page.evaluate(([args,verifyFx])=>{
     const m=pose(...args)
     const before=st.engine._drawCalls.current
     st.scene.render()
     const gl=st.engine._gl,streams=[]
     const last=gl.getParameter(gl.COPY_READ_BUFFER_BINDING)
     if(verifyFx)try{
       for(const key of ['position','uv','color']){
         const vb=st.fx.mesh.getVertexBuffer(key)
         const bytes=new Uint8Array(m.triangles*2*vb.getSize()*4)
         gl.bindBuffer(gl.COPY_READ_BUFFER,vb.getBuffer().underlyingResource)
         if(bytes.length)gl.getBufferSubData(gl.COPY_READ_BUFFER,0,bytes)
         if(gl.getError()!==gl.NO_ERROR)throw Error('FX readback '+key)
         streams.push(Array.from(bytes))
       }
     }finally{gl.bindBuffer(gl.COPY_READ_BUFFER,last)}
     return {...m,streams,drawCalls:st.engine._drawCalls.current-before,activeIndices:st.scene.getActiveIndices(),compiled:st.compiles}
   },[opts,process.argv.includes('--verify-fx')])
   record.fxHashes=record.streams.map(bytes=>sha(Buffer.from(bytes)))
   delete record.streams
   const png=await page.locator('canvas').screenshot({path:path.join(out,name+'.png')})
   report.frames.push({name:name+'.png',sha256:sha(png),...record})
   console.log(name,record.drawCalls,record.compiled,record.span)
 }
 report.afterWarmup=await page.evaluate(()=>{
   const initial=st.compiles,distances=[]
   for(let i=0;i<16;i++){
     const f=pose('Attack01',.12+i*.045,390,true)
     distances.push(f.span)
   }
   return {newCompiles:st.compiles-initial,min:Math.min(...distances),max:Math.max(...distances)}
 })
 if(process.argv.includes('--movie')){
   const frames=path.join(out,'movie')
   fs.mkdirSync(frames,{recursive:true})
   for(let i=0;i<144;i++){
     const jpeg=await page.evaluate(i=>{
       const wind=i/24
       if(i<72)pose('CombatIdle',i/72,110+280*i/71,false,false,wind)
       else if(i<102)pose('Block',(i-72)/30,390,false,true,wind)
       else pose('Attack01',(i-102)/42,390,true,false,wind,(i-126)/24)
       return document.querySelector('canvas').toDataURL('image/jpeg',.95).split(',')[1]
     },i)
     fs.writeFileSync(path.join(frames,String(i).padStart(3,'0')+'.jpg'),Buffer.from(jpeg,'base64'))
   }
   report.movieCompiles=await page.evaluate(()=>st.compiles)-report.preflight.compiles
 }
 fs.writeFileSync(path.join(out,'metrics.json'),JSON.stringify(report,null,2))
 fs.writeFileSync(path.join(out,'frames.json'),JSON.stringify(report.frames,null,2))
 console.log(report.afterWarmup)
 if(process.argv.includes('--world')){
   const results=[]
   await page.evaluate(()=>{
     st.scene.dispose()
     const B=BABYLON,scene=new B.Scene(st.engine)
     const cam=new B.FreeCamera('World QA',new B.Vector3(2.1,1.65,-4),scene)
     cam.minZ=.04;cam.setTarget(new B.Vector3(0,1,0))
     const kit=premiumMaterials(B,scene)
     window.worldQA=async([name,kind,data])=>{
       const group=await B.SceneLoader.LoadAssetContainerAsync('','data:base64,'+data,scene,null,'.glb')
       group.addAllToScene()
       const root=group.meshes[0],bounds=root.getHierarchyBoundingVectors()
       const extra=kind==='ruin'||kind==='water'
       const size=bounds.max.subtract(bounds.min)
       const scale=extra?2.6/Math.max(size.x,size.y,size.z):2/size.y
       root.scaling.scaleInPlace(scale);root.rotate(B.Axis.Y,Math.PI,B.Space.WORLD)
       if(extra){
         root.position.copyFrom(bounds.min.add(bounds.max).scale(.5*scale))
         root.position.y=1-root.position.y
       }
       let uvBytes=0,triangles=0,changed=0
       const meshes=group.meshes.filter(m=>m.getTotalVertices())
       for(const m of meshes){
         const before=m.getTotalIndices()
         const src=m.getVerticesData('color').slice(),stride=src.length/m.getTotalVertices()
         kit.prepare(m,kind)
         const colors=m.getVerticesData('color')
         if(stride===4&&colors.some((c,i)=>i%4===3&&c!==src[i]))throw Error('alpha '+name)
         changed+=kit.changed(m)
         const uv=m.getVerticesData('uv')
         if(uv.length!==2*m.getTotalVertices()||!uv.every(Number.isFinite)||before!==m.getTotalIndices())throw Error(name)
         uvBytes+=uv.byteLength;triangles+=before/3
       }
       kit.light(dayNightAt(120))
       await scene.whenReadyAsync()
       scene.render()
       const preview=extra?st.engine.getRenderingCanvas().toDataURL():null
       const start=st.compiles,draw=st.engine._drawCalls.current
       kit.light(dayNightAt(390))
       scene.render()
       const calls=st.engine._drawCalls.current-draw
       if(!calls||!scene.getActiveIndices())throw Error('unrendered '+name)
       const change=st.compiles-start
       group.removeAllFromScene();group.dispose()
       if(!changed)throw Error('empty patina '+name)
       return {name,kind,preview,changed,triangles,uvBytes,calls,nightCompiles:change,...kit.stats()}
     }
   })
   const manifest=JSON.parse(fs.readFileSync(path.join(models,'assets.json')))
   for(const row of manifest.filter(r=>r.kind!=='retro')){
     if(!/^[A-Za-z0-9_-]+$/.test(row.id))throw Error('invalid model ID')
     const data=fs.readFileSync(path.join(models,row.id+'.glb'))
     if(sha(data)!==row.sha256)throw Error('asset drift '+row.id)
     const kind=({tree:'leaf',rock:'stone',foundation:'wood',pedestal:'stone'})[row.kind]
     if(!kind)throw Error('recipe '+row.kind)
     results.push(await page.evaluate(args=>worldQA(args),[row.id,kind,data.toString('base64')]))
   }
   if(process.env.LC_WORLD_GLB){
     for(const id of ['House1_Ruin','House2_Ruin','House3_Ruin','House4_Ruin','Falls','River','Pond']){
       const ruin=id.endsWith('_Ruin'),kind=ruin?'ruin':'water'
       const data=fs.readFileSync(path.join(process.env.LC_WORLD_GLB,ruin?'Ruins':'Water',id+'.glb'))
       const {preview,...row}=await page.evaluate(args=>worldQA(args),[id,kind,data.toString('base64')])
       const png=Buffer.from(preview.split(',')[1],'base64')
       fs.writeFileSync(path.join(out,id+'.png'),png)
       results.push({...row,source:sha(data),image:sha(png)})
     }
   }
   fs.writeFileSync(path.join(out,'world.json'),JSON.stringify(results,null,2))
   console.log('world',results.length)
 }
 if(process.env.LC_CHARACTER_MANIFEST){
   const {characters}=await import('./premium-characters.mjs')
   await characters(page,path.join(here,'../arena'),out,process.env.LC_CHARACTER_MANIFEST)
 }
}finally{await browser.close()}
