// Controlled WebGL fixture. Not a gameplay or art acceptance capture.
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const {chromium}=await import('playwright-core').catch(()=>import('playwright'))
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage()
 await page.route('http://localhost/**',route=>{
   const file=new URL(route.request().url()).pathname.slice(1)
   if(!file)return route.fulfill({contentType:'text/html',body:'<canvas width="480" height="270"></canvas>'})
   if(!/^[a-z0-9-]+\.mjs$/.test(file))return route.abort()
   return route.fulfill({contentType:'text/javascript',body:readFileSync('arena/'+file)})
 })
 await page.goto('http://localhost/?livingNightWest=1')
 await page.addScriptTag({path:process.argv[2]||'node_modules/babylonjs/babylon.js'})
 const result=await page.evaluate(async atmosphereOnly=>{
   const B=BABYLON,engine=new B.Engine(document.querySelector('canvas')),scene=new B.Scene(engine)
   const {createAtmosphere}=await import('/atmosphere.mjs')
   const {dayNightAt}=await import('/classic-day-night.mjs')
   const {createWestBridgeLampPilot}=await import('/west-bridge-lamp.mjs')
   const {createMinionLighting}=await import('/minion-lit.mjs')
   const camera=new B.FreeCamera('MOBA camera',new B.Vector3(525,160,300),scene)
   camera.setTarget(new B.Vector3(525,0,455))
   camera.orthoLeft=-180;camera.orthoRight=180;camera.orthoTop=110;camera.orthoBottom=-110
   const sky=new B.HemisphericLight('sky',B.Vector3.Up(),scene)
   const sun=new B.DirectionalLight('sun',new B.Vector3(.1,-1,.2),scene)
   new B.PointLight('ability-light',B.Vector3.Zero(),scene).intensity=0
   const source=new B.PBRMaterial('painted-battle',scene)
   source.unlit=true
   const poses=new Map()
   for(const team of [0,1])for(const action of ['idle','walk','run','attack']){
     const key='m'+team+':'+action+':0',mesh=B.MeshBuilder.CreateBox('cached-'+key,{size:12},scene)
     mesh.material=source;mesh.hasVertexAlpha=false;mesh.useVertexColors=true
     mesh.setVerticesData('color',new Float32Array(mesh.getTotalVertices()*4).fill(.7))
     mesh.thinInstanceSetBuffer('matrix',new Float32Array(B.Matrix.Translation(525,8,455).m),16,false)
     mesh.alwaysSelectAsActiveMesh=true
     poses.set(key,{mesh})
   }
   const anchor={position:[525,25,455],source:'night panels / lantern'}
   const lamp=atmosphereOnly?null:createWestBridgeLampPilot(B,scene,poses,anchor)
   if(!atmosphereOnly&&!lamp)throw Error('pilot unavailable')
   const lighting=createMinionLighting(B,scene,camera,source)
   if(lamp){
   const prepared=await lighting.prepare(poses,true,{lampPilot:lamp})
   if(!prepared.active)throw Error(prepared.reason)
   lamp.seal()
   }
   const atmosphere=createAtmosphere(B,scene,true,false)
   await atmosphere.prepare(true)
   const cam={x:525.83496,y:455.33203},w={index:0,size:3000,groves:[],
     // West approach coordinates from the existing Classic citadelPlan fixture.
     bush:[{x:516.443729017135,y:834.432249502499,r:49,zone:'cover'},
       {x:639.1768708114333,y:838.730995071065,r:45,zone:'cover'},
       {x:955,y:638,r:45,zone:'cover'},{x:590,y:514,r:46,zone:'decoration'}],
     river:{bridges:[cam],stream:q=>({x:q+35,y:q-35})}}
   const height=()=>0
   function draw(time,mode,occupied=false){
     const sample=dayNightAt(time)
     camera.mode=mode;camera.getProjectionMatrix(true);lighting.syncCameraMode()
     sky.intensity=sample.hemiIntensity;sun.intensity=sample.sunIntensity
     lamp?.update(sample)
     w.bush[0].occupied=occupied
     atmosphere.update({time,cam,cw:640,scale:1,combatFx:[]},w,height,sample)
     let i=0
     for(const {mesh} of poses.values()){
       mesh.thinInstanceSetMatrixAt(0,B.Matrix.Translation(525+110*Math.sin(time*.04+i++),8,455+i*5))
     }
     scene.render()
     return [sample.phase,atmosphere.westCount(),atmosphere.mistCount(),lamp?.info().intensity]
   }
   for(const mode of [0,1]){
     draw(390,mode);await scene.whenReadyAsync();draw(390,mode)
   }
   let compiled=0
   engine.onBeforeShaderCompilationObservable.add(()=>compiled++)
   const cycle=[100,300,390,470,580].map((t,i)=>draw(t,i%2))
   const fingerprint=()=>{
     const mesh=scene.getMeshByName('tower dust sprites')
     return JSON.stringify([Array.from(mesh._thinInstanceDataStorage.matrixData),
       Array.from(Object.values(mesh._userThinInstanceBuffersStorage.data)[0])])
   }
   draw(390,0);const empty=fingerprint();draw(390,0,true)
   if(empty!==fingerprint())throw Error('occupancy leak')
   for(let i=0;i<48;i++)draw(i*10,i%2)
   const out={version:B.Engine.Version,cycle,compiled,targets:lamp?.info().includedMeshes,hold:lighting.info().cameraSync?.holdReason}
   atmosphere.dispose();lighting.dispose();lamp?.dispose();scene.dispose();engine.dispose()
   return out
 },process.argv.includes('--atmosphere-only'))
 console.log(result)

 assert.equal(result.compiled,0)
 assert.deepEqual(result.cycle.map(r=>r[0]),['day','sunset','night','dawn','day'])
 assert.deepEqual(result.cycle.map(r=>r[1]),[0,8,8,8,0])
 assert(result.cycle[2][2]>0)
 if(!process.argv.includes('--atmosphere-only')){
   assert.equal(result.targets,8)
   assert.equal(result.hold,null)
   assert.equal(result.cycle[2][3],180)
   assert.equal(result.cycle[0][3],0)
 }
}finally{await browser.close()}
