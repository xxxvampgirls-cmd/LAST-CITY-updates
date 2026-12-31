// Local game witness only. Never enters the immutable LAB acceptance path.
import fs from 'node:fs'
import path from 'node:path'
import {createRequire} from 'node:module'
import {createHash} from 'node:crypto'
const require=createRequire(import.meta.url)
const [root,out]=process.argv.slice(2)
const premium=process.argv.includes('--combat-fx')
const arena=fs.realpathSync(root)
const sha=data=>createHash('sha256').update(data).digest('hex')
const {chromium}=await import('playwright-core').catch(()=>import('playwright'))
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--enable-unsafe-swiftshader']})
const report={scenario:'LOCAL_GAMEPLAY',acceptance:false,sources:{},events:[],errors:[],frames:[]}
fs.mkdirSync(out,{recursive:true})
try{
 const page=await browser.newPage({viewport:{width:1120,height:700},hasTouch:true,serviceWorkers:'block'})
 page.on('pageerror',e=>report.errors.push(e.message.slice(0,180)))
 const vendor={'/local-babylon.js':require.resolve('babylonjs'),'/local-loader.js':require.resolve('babylonjs-loaders')}
 if(premium)vendor['/premium-effects.mjs']=require.resolve('./premium-effects.mjs')
 await page.route('**/*',async route=>{
   const u=new URL(route.request().url())
   if(u.origin!=='http://localhost')return route.abort()
   try{
     const key=decodeURIComponent(u.pathname)
     const file=vendor[key]||fs.realpathSync(path.join(arena,key))
     if(!vendor[key]&&!file.startsWith(arena+path.sep))return route.abort()
     let body=fs.readFileSync(file)
     if(premium&&key==='/babylon-engine.mjs'){
       const anchor='updateRaw(data);engine.beginFrame();try{scene.render()}'
       const code=body.toString()
       if(code.split(anchor).length!==2)throw Error('renderer drift')
       report.originalRenderer=sha(body)
       body=Buffer.from("import {premiumEffects} from './premium-effects.mjs';\n"+code.replace(anchor,`updateRaw(data);engine.beginFrame();try{
         const batch=scene.__lcPremium??=premiumEffects(B,scene)
         const evidence=batch.live(v,customHeroes,(x,z)=>classic.height(x,z))
         if(!batch.trace){
           batch.trace={renders:0,flags:{},heroes:0,events:0}
           batch.mesh.onAfterRenderObservable.add(()=>batch.trace.renders++)
         }
         const trace=window.__lcTrace=batch.trace,prior=trace.renders
         trace.heroes=Math.max(trace.heroes,v.heroes?.length||0)
         trace.events=Math.max(trace.events,v.combatFx?.length||0)
         for(const flag of evidence.flags)trace.flags[flag]=(trace.flags[flag]||0)+1
         scene.render()
         trace.webgl=engine.webGLVersion
         if(evidence.flags.length&&trace.renders>prior){
           const seen=window.__lcWitness??={}
           for(const flag of evidence.flags)if(!seen[flag]){
             seen[flag]={...evidence,png:engine.getRenderingCanvas().toDataURL()}
           }
         }
       }`))
     }
     if(key==='/index.html'){
       report.originalHTML=sha(body)
       body=Buffer.from(body.toString().replace(/https:\/\/cdn\.jsdelivr\.net\/npm\/babylonjs@[\d.]+\/babylon.js/g,'/local-babylon.js')
         .replace(/https:\/\/cdn\.jsdelivr\.net\/npm\/babylonjs-loaders@[\d.]+\/babylonjs.loaders.min.js/g,'/local-loader.js'))
     }
     const ext=path.extname(key).slice(1)
     const contentType=({html:'text/html; charset=utf-8',mjs:'text/javascript',js:'text/javascript',css:'text/css',
       webp:'image/webp',svg:'image/svg+xml',json:'application/json',glb:'model/gltf-binary',png:'image/png'})[ext]||'application/octet-stream'
     report.sources[key]={sha256:sha(body),bytes:body.length}
     await route.fulfill({body,contentType})
   }catch{
     report.errors.push('unserved '+u.pathname);await route.abort().catch(()=>{})
   }
 })
 await page.goto('http://localhost/index.html'+(premium?'?gpu=0':''),{waitUntil:'domcontentloaded',timeout:60000})
 await page.locator('#lobby [data-action=play]:visible').first().click({timeout:20000})
 await page.waitForFunction(()=>window.LAST_CITY_TEST?.state().heroes.length===10&&
    !LAST_CITY_TEST.performance().assetLoading&&!document.getElementById('artScene').hidden&&
    LAST_CITY_TEST.performance().backend==='babylon'&&LAST_CITY_TEST.state().time>0,null,{timeout:145000})
 const state=()=>page.evaluate(()=>{
   const api=LAST_CITY_TEST,s=api.state(),p=api.performance(),canvas=document.getElementById('artScene')
   const scenes=BABYLON.Engine.Instances.flatMap(e=>e.scenes).filter(scene=>!scene.isDisposed&&scene.activeCamera&&scene.getEngine().getRenderingCanvas()===canvas)
   if(scenes.length!==1||canvas.hidden||p.babylonFailed||p.assetLoading)throw Error('ambiguous or hidden game scene')
   const c=scenes[0].activeCamera
   return {version:api.version,map:s.map,heroes:s.heroes.length,time:s.time,minions:s.minions,score:s.score,
     x:player.x,y:player.y,backend:p.backend,engine:BABYLON.Engine.Version,
     resolution:[canvas.width,canvas.height],camera:{view:Array.from(c.getViewMatrix().m),projection:Array.from(c.getProjectionMatrix().m)}}
 })
 async function shot(site){
   const before=await state()
   const name=site+'.png'
   const png=await page.screenshot({path:path.join(out,name),timeout:30000})
   const after=await state()
   report.frames.push({name,sha256:sha(png),before,after,scenario:report.scenario})
   console.log(site,before.version,before.time,before.x,before.y,before.heroes)
 }
 await shot('spawn')
 const stick=await page.locator('#stick').boundingBox()
 if(!stick)throw Error('missing joystick')
 const x=stick.x+stick.width/2,y=stick.y+stick.height/2
 const session=await page.context().newCDPSession(page)
 const touch=(type,touchPoints)=>session.send('Input.dispatchTouchEvent',{type,touchPoints})
 await touch('touchStart',[{x,y,id:1}])
 await touch('touchMove',[{x:x+stick.width*.31,y:y-stick.height*.31,id:1}])
 report.events.push('stick NE')
 await page.waitForTimeout(2200)
 await shot('move')
 await touch('touchEnd',[])
 const button=page.locator('[data-skill=hit]:visible').first()
 if(await button.count()){await button.tap();report.events.push('attack tap')}
 await shot('combat-ui')
 if(premium){
   for(const action of ['ult','pet','dash']){
     const control=page.locator('[data-skill='+action+']:visible').first()
     if(await control.count()){
       await control.tap({timeout:4500})
       report.events.push(action+' tap')
       await page.waitForTimeout(1350)
       await shot(action)
     }
   }
   report.trace=await page.evaluate(()=>window.__lcTrace)
   console.log(report.trace)
   const captures=await page.evaluate(()=>window.__lcWitness||{})
   report.combat={}
   for(const [flag,{png,...stats}] of Object.entries(captures)){
     if(!/^[a-z]+$/.test(flag)||!png.startsWith('data:image/png;base64,'))throw Error('invalid frame')
     const bytes=Buffer.from(png.split(',')[1],'base64')
     if(bytes.length<4096)throw Error('empty frame')
     fs.writeFileSync(path.join(out,'fx-'+flag+'.png'),bytes)
     report.combat[flag]={...stats,sha256:sha(bytes)}
   }
   if(report.trace?.webgl!==2||!report.originalRenderer||!report.combat.ultimate||!report.combat.dash||report.errors.length)throw Error('no rendered combat')
 }
 const a=report.frames[0].before,b=report.frames[1].after
 report.displacement=Math.hypot(a.x-b.x,a.y-b.y)
 if(!report.displacement||b.time<=a.time)throw Error('no observed movement')
 report.status='LOCAL_ONLY'
} catch(e){
 report.status='HOLD';report.errors.push(e.message.slice(0,300));console.error(report.errors.slice(-6));process.exitCode=2
}finally{
 await browser.close()
 fs.writeFileSync(path.join(out,'local-game.json'),JSON.stringify(report,null,2))
 if(report.status==='LOCAL_ONLY')fs.writeFileSync(path.join(out,'frames.json'),JSON.stringify(report.frames,null,2))
}
