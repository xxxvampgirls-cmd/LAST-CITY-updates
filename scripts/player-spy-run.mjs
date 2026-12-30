import {readFileSync,writeFileSync,renameSync} from 'node:fs'
import {join} from 'node:path'
import assert from 'node:assert/strict'
import {pin,verify,plan,sha} from './player-spy.mjs'
import {captureClassic} from './capture-classic.mjs'
const [dir,commit,tree,digest]=process.argv.slice(2)
assert(process.env.STUDIO_RENDERER_LEASE)
const raw=readFileSync(join(dir,'manifest.json'))
const config=JSON.parse(raw)
const report={status:'HOLD',commit,tree,digest,run:dir.split(/[\\/]/).slice(-2).join('-'),
  errors:[],sources:[],shots:[],match:[],limitations:['physical FPS, motion, full UI and world traversal NOT_OBSERVED']}
const save=name=>{
  const path=join(dir,name+'.json')
  writeFileSync(path+'.tmp',JSON.stringify(report,null,2))
  renameSync(path+'.tmp',path)
}
const pending=[]
let browser
try{
  assert.equal(sha(raw),digest)
  pin(config,commit,tree)
  const {chromium}=await import('playwright-core').catch(()=>import('playwright'))
  browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
  const page=await browser.newPage({viewport:{width:1280,height:720},hasTouch:true,serviceWorkers:'block'})
  const origin=new URL(config.url).origin
  page.on('pageerror',e=>report.errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')report.errors.push(m.text())})
  page.on('requestfailed',r=>report.errors.push(r.failure()?.errorText))
  page.on('response',r=>{
    const u=new URL(r.url()),path=u.pathname+u.search
    if(!['http:','https:'].includes(u.protocol))return
    if(!r.ok())report.errors.push('HTTP '+r.status()+' '+u.pathname)
    if(u.origin!==origin){report.errors.push('unverified origin '+u.origin);return}
    if(!Object.hasOwn(config.sources,path)&&!['document','script','stylesheet','image','font','media','fetch','xhr'].includes(r.request().resourceType()))return
    pending.push(r.body().then(b=>report.sources.push({path,bytes:b.length,sha256:sha(b)}))
      .catch(()=>report.errors.push('response unreadable '+u.pathname)))
  })
  await page.addInitScript(seed=>{let n=seed; Math.random=()=> (n=n*16807%2147483647)/2147483647},config.seed)
  await page.goto(config.url,{waitUntil:'domcontentloaded',timeout:90000})
  assert.equal(page.url(),config.url)
  const play=page.locator('#lobby [data-action=play]:visible').first()
  await play.waitFor()
  assert((await page.locator('body').innerText()).includes(config.version),'visible LAB version')
  report.ui=sha(await page.screenshot({path:join(dir,'lobby.png')}))
  const started=Date.now()
  await play.tap()
  await page.waitForFunction(()=>window.LAST_CITY_TEST?.state().heroes.length===10&&
    window.LAST_CITY_TEST.performance().stats?.riggedHeroes>=10&&!document.getElementById('artScene').hidden,
    null,{timeout:300000})
  report.readyMs=Date.now()-started
  report.strictReady=report.readyMs<=90000
  await Promise.all(pending)
  verify(config,report.sources)
  assert.equal(await page.evaluate(()=>LAST_CITY_TEST.state().map),config.map)
  save('preflight')
  await page.waitForFunction(()=>!LAST_CITY_TEST.state().kickoff)
  const sample=()=>page.evaluate(()=>({x:player.x,y:player.y,time:LAST_CITY_TEST.state().time,
    camera:LAST_CITY_TEST.performance().stats.cameraMode,attack:player.cd}))
  const before=await sample()
  const stick=await page.locator('#stick').boundingBox()
  const hit=await page.locator('[data-skill=hit]').first().boundingBox()
  assert(stick&&hit,'touch controls absent')
  const dev=await page.context().newCDPSession(page)
  const touch=(type,touchPoints)=>dev.send('Input.dispatchTouchEvent',{type,touchPoints})
  const points=[stick,hit].map((r,id)=>({id,x:r.x+r.width/2,y:r.y+r.height/2}))
  await touch('touchStart',points.slice(0,1))
  await touch('touchStart',points)
  points[0].x+=stick.width*.4
  await touch('touchMove',points)
  await page.waitForTimeout(850)
  await touch('touchEnd',[])
  const after=await sample()
  report.input={scenario:'NATURAL_UI',before,after,distance:Math.hypot(after.x-before.x,after.y-before.y)}
  if(report.input.distance<1)report.errors.push('movement candidate')
  report.shots.push(await captureClassic(page,dir,'overhead',after,commit))
  await page.locator('#cameraAngle').tap()
  await page.waitForFunction(m=>LAST_CITY_TEST.performance().stats.cameraMode!==m,after.camera)
  report.shots.push(await captureClassic(page,dir,'perspective',await sample(),commit))
  await page.locator('#cameraAngle').tap()
  report.grid=await page.evaluate('('+plan.toString()+')({free,direct,route:findRoute},player,heroRadius(player),S,'+
    '[towers,camps,bosses,river.bridges,bush].flatMap((list,k)=>list.map((p,i)=>({x:p.x,y:p.y,id:["tower","camp","boss","bridge","cover"][k]+"-"+i}))))')
  save('coverage')
  report.scenario='NATURAL_ACCELERATED'
  for(let i=0;i<480;i++){
    const row=await page.evaluate(()=>{
      for(let j=0;j<100&&!over;j++){bot(player,.05);update(.05)}
      const s=LAST_CITY_TEST.state()
      const base=s.towers.find(t=>t.kind==='base'&&t.hp<=0)
      return {over,winner:base?1-base.team:null,time:s.time,score:s.score,minions:s.minions,
        camps:s.camps.map(t=>t.hp),bosses:s.bosses.map(t=>t.hp),recall:s.recall,
        heroes:s.heroes.map(h=>[h.x,h.y,h.hp,h.dead]),phase:LAST_CITY_TEST.performance().stats?.dayNight?.phase}
    })
    report.match.push(row)
    if(i%20===0)save('progress')
    if(row.over)break
    if(i>2&&row.time<=report.match[i-2].time)throw Error('simulation stalled')
  }
  const last=report.match.at(-1)
  assert(last.over&&[0,1].includes(last.winner),'match timeout or unknown winner')
  await page.close()
  await Promise.all(pending)
  verify(config,report.sources)
  if(report.strictReady&&!report.errors.length)report.status='OBSERVED'
}catch(e){report.reason=e.message}
finally{
  await browser?.close().catch(()=>{})
  save('receipt')
  console.log(report.status,report.reason||report.errors.length)
  process.exitCode=report.status==='OBSERVED'?0:2
}
