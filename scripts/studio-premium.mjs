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
 const report={scenario:'STUDIO_OFFLINE',sources:{},frames:[]}
 await page.evaluate(()=>{
   const B=BABYLON,V=B.Vector3
   const engine=new B.Engine(document.querySelector('canvas'),true,{preserveDrawingBuffer:true})
   const scene=new B.Scene(engine),camera=new B.FreeCamera('Studio',new V(2.3,1.52,-4.65),scene)
   camera.minZ=.045;camera.maxZ=65;camera.fov=.64;camera.setTarget(new V(0,.99,0))
   const kit=premiumMaterials(B,scene),fx=premiumEffects(B,scene)
   kit.light(dayNightAt(390))
   const stage=window.st={scene,camera,kit,fx,engine,items:{},start:performance.now(),compiles:0}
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
 })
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
   const floor=B.MeshBuilder.CreateGround('flagstone',{width:44,height:44,subdivisions:1},scene)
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
   tex.update();tex.uScale=tex.vScale=11;ground.albedoTexture=tex;ground.bumpTexture=kit.stone();ground.albedoColor.set(.42,.47,.52);ground.roughness=.32;ground.bumpTexture.uScale=ground.bumpTexture.vScale=12
   const shadow=new B.DynamicTexture('foot contact',128,scene,false),sc=shadow.getContext('2d')
   const g=sc.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'rgba(0,0,0,.92)');g.addColorStop(1,'rgba(0,0,0,0)')
   sc.fillStyle=g;sc.fillRect(0,0,128,128);shadow.hasAlpha=true;shadow.update()
   const shade=new B.StandardMaterial('contact',scene);shade.disableLighting=true;shade.opacityTexture=shadow;shade.diffuseColor=B.Color3.Black()
   for(const [id,o] of Object.entries(items)){
     const root=o.meshes[0],width=id==='Ronin'?1.38:id==='Retro'?.75:3
     const m=B.MeshBuilder.CreateGround('contact '+id,{width,height:width*.75},scene)
     m.material=shade;m.position.set(root.position.x,.007,root.position.z)
   }
   const hero=items.Ronin,blade=hero.transformNodes.concat(hero.meshes)
   const anchor=n=>blade.find(x=>x.name===n)
   const tip=anchor('FX_BladeTip'),base=anchor('FX_BladeBase')
   if(!tip||!base)throw Error('required sword sockets absent')
   const face=bindFace(new Map(items.Retro.meshes.map(m=>[m.name,m])))
   const clips=Object.fromEntries(hero.animationGroups.map(g=>[g.name,g]))
   const robot=items.Retro.animationGroups.find(g=>g.name.endsWith('Idle'))
   robot.start(true);robot.pause()
   scene.animationsEnabled=false
   const hit=new V()
   window.pose=(clip,t,clock,attack=false,block=false)=>{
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
     robot.goToFrame(robot.from+.3*(robot.to-robot.from))
     for(let k=0;k<12;k++)face({hp:10,max:10,attacking:attack},t,.016)
     const sky=dayNightAt(clock)
     hit.copyFrom(tip.absolutePosition)
     kit.magic.position.copyFrom(hit)
     kit.light(sky,attack?.68:0)
     paper.emissiveColor.set(.85+sky.lamp*1.25,.21+sky.lamp*.45,.036+sky.lamp*.12)
     const triangles=fx.draw(t,hit,attack?.105:-1,block?1:0,sky.lamp)
     scene.render()
     return {clip,t,clock,phase:sky.phase,triangles,blade:hit.asArray(),span:V.Distance(tip.absolutePosition,base.absolutePosition)}
   }
   pose('Block',.5,390,false,true)
   await scene.whenReadyAsync()
   pose('Attack01',.45,390,true)
   await scene.whenReadyAsync()
   pose('CombatIdle',.5,110)
   await scene.whenReadyAsync()
   return {version:B.Engine.Version,loadMs:performance.now()-st.start,compiles:st.compiles,fxBuffer:fx.bytes,...kit.stats()}
 })
 for(const [name,...opts] of [['day','CombatIdle',.5,110],['sunset','CombatIdle',.5,300],['night','CombatIdle',.5,390],['guard','Block',.5,390,false,true],['slash','Attack01',.62,390,true],['dawn','CombatIdle',.5,470]]){
   const record=await page.evaluate(args=>{
     const m=pose(...args)
     const before=st.engine._drawCalls.current
     st.scene.render()
     return {...m,drawCalls:st.engine._drawCalls.current-before,activeIndices:st.scene.getActiveIndices(),compiled:st.compiles}
   },opts)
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
 fs.writeFileSync(path.join(out,'metrics.json'),JSON.stringify(report,null,2))
 fs.writeFileSync(path.join(out,'frames.json'),JSON.stringify(report.frames,null,2))
 console.log(report.afterWarmup)
}finally{await browser.close()}
