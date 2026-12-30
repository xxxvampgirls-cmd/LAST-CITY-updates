// Private offline Babylon QA using the existing Studio summary and original GLBs.
import fs from 'node:fs'
import path from 'node:path'
import {createHash} from 'node:crypto'
import {createRequire} from 'node:module'
const require=createRequire(import.meta.url)
const [state,queue,target,selection]=process.argv.slice(2)
const read=p=>JSON.parse(fs.readFileSync(p,'utf8'))
const summary=read(path.join(state,'production','summary.json'))
const inputs=read(queue).packages
const {chromium}=await import('playwright-core').catch(()=>import('playwright'))
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--enable-unsafe-swiftshader']})
fs.mkdirSync(target,{recursive:true})
try{
 const page=await browser.newPage({viewport:{width:1320,height:1000}})
 await page.setContent('<style>body{margin:0;background:#122028}canvas{display:block}</style><canvas width="660" height="500"></canvas>')
 for(const name of ['babylonjs','babylonjs-loaders'])await page.addScriptTag({path:require.resolve(name)})
 await page.addScriptTag({content:fs.readFileSync(new URL('./retro-personality.mjs',import.meta.url),'utf8').replaceAll('export function','function')})
 await page.evaluate(()=>{
   const B=BABYLON
   window.engine=new B.Engine(document.querySelector('canvas'),true,{preserveDrawingBuffer:true})
   window.drawModel=async(data,mode)=>{
     window.lastScene?.dispose()
     const scene=window.lastScene=new B.Scene(engine)
     scene.clearColor=new B.Color4(.085,.14,.17,1)
     const light=new B.HemisphericLight('sky',B.Vector3.Up(),scene);light.intensity=1.05
     light.groundColor=new B.Color3(.44,.48,.55)
     const sun=new B.DirectionalLight('sun',new B.Vector3(.5,-.7,-.6),scene);sun.intensity=1.5
     const cam=new B.FreeCamera('inspection',B.Vector3.Zero(),scene)
     cam.minZ=.01;cam.maxZ=1000
     const model=await B.SceneLoader.ImportMeshAsync('','','data:base64,'+data,scene,null,'.glb')
     for(const clip of model.animationGroups)clip.stop()
     const root=model.meshes[0]
     for(const mesh of model.meshes)mesh.computeWorldMatrix(true)
     const bb=root.getHierarchyBoundingVectors(),size=bb.max.subtract(bb.min),mid=bb.max.add(bb.min).scale(.5)
     const face=model.meshes.find(m=>m.name==='LED1')
     if(face){
       const nodes=new Map(model.meshes.map(m=>[m.name,m]))
       const update=bindFace(nodes),state={hp:10,max:10,[mode]:true}
       for(let i=0;i<20;i++)update(state,1+i/60,1/60)
       const head=face.parent,world=head.computeWorldMatrix(true)
       const point=(x,y,z)=>B.Vector3.TransformCoordinates(new B.Vector3(x,y,z),world)
       cam.minZ=.001;cam.maxZ=1000
       cam.position=point(0,mode==='full'?-.113:-.043,mode==='full'?-.024:.001)
       cam.setTarget(point(0,0,mode==='full'?-.024:0))
       cam.upVector=point(0,0,1).subtract(point(0,0,0)).normalize()
     }else{
       if(mode==='before')window.reference={mid,span:Math.max(size.x,size.y,size.z)}
       const view=window.reference
       cam.position=view.mid.add(new B.Vector3(.59,.37,1).scale(view.span*1.48))
       cam.setTarget(view.mid)
     }
     await scene.whenReadyAsync()
     scene.render();scene.render()
     return {meshes:model.meshes.length,clips:model.animationGroups.length,size:size.asArray(),draws:engine._drawCalls.current}
   }
 })
 const shots=[]
 for(const row of summary){
   if(selection&&!selection.split(',').includes(row.id))continue
   if(!['PROCESSED','CACHED'].includes(row.status))continue
   const f=Object.keys(row.files).find(x=>x.endsWith('.glb'))
   if(!f)continue
   const candidate=fs.readFileSync(path.join(state,'production',row.key,f))
   const source=fs.readFileSync(path.resolve(path.dirname(queue),inputs.find(i=>i.id===row.id).input))
   const sha=b=>createHash('sha256').update(b).digest('hex')
   if(sha(source)!==row.source||sha(candidate)!==row.files[f])throw Error('input changed '+row.id)
   for(const mode of row.kind==='retro'?['full','idle','attacking','damaged']:['before','after']){
     const data=mode==='before'?source:candidate
     const stats=await page.evaluate(([blob,mode])=>window.drawModel(blob,mode),[data.toString('base64'),mode])
     const name=row.id+'-'+mode+'.png'
     const png=await page.locator('canvas').screenshot({path:path.join(target,name)})
     shots.push({name,...stats,sha256:createHash('sha256').update(png).digest('hex'),source:createHash('sha256').update(data).digest('hex')})
     console.log(name,stats.meshes,stats.clips)
   }
 }
 fs.writeFileSync(path.join(target,'frames.json'),JSON.stringify(shots,null,2))
}finally{await browser.close()}
