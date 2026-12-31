import {readFileSync,writeFileSync,renameSync} from 'node:fs'
import {join} from 'node:path'
import assert from 'node:assert/strict'
import {pin,verify,plan,sha,issue,observe} from './player-spy.mjs'
import {captureClassic} from './capture-classic.mjs'
import {installPinnedRoutes} from './pinned-origin.mjs'
const [dir,commit,tree,digest]=process.argv.slice(2)
assert(process.env.STUDIO_RENDERER_LEASE)
const raw=readFileSync(join(dir,'manifest.json'))
const config=JSON.parse(raw)
const report={status:'HOLD',commit,tree,digest,run:dir.split(/[\\/]/).slice(-2).join('-'),
  errors:[],candidates:[],sources:[],shots:[],match:[],limitations:['physical FPS, motion, full UI and world traversal NOT_OBSERVED']}
const save=name=>{
  const path=join(dir,name+'.json')
  writeFileSync(path+'.tmp',JSON.stringify(report,null,2))
  renameSync(path+'.tmp',path)
}
const pending=[]
report.sourceMode='VERIFIED_PINNED_GIT_TREE_NOT_DEPLOYED';report.blockedMedia=[];report.limitations.push('protected audio deliberately not retrieved or played; audio toggle only, audio playback NOT_OBSERVED; route grid is planned reachability, not full physical traversal');
const ledger=new Map()
function candidate(site,subject,rule,evidence){
  const key=issue({map:config.map,site,subject,rule})
  const observation={run:report.run,commit,digest:sha(JSON.stringify(evidence))}
  if(observe(ledger,key,key,observation,commit))report.candidates.push({key,observation,evidence})
}
let browser
try{
  assert.equal(sha(raw),digest)
  pin(config,commit,tree)
  const {chromium}=await import('playwright-core').catch(()=>import('playwright'))
  browser=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']})
  const page=await browser.newPage({viewport:{width:832,height:384},deviceScaleFactor:1.44,isMobile:true,hasTouch:true,serviceWorkers:'block'})
  assert(process.env.STUDIO_PINNED_REPO&&process.env.STUDIO_ROUTE_BLOBS,'pinned local source authority required');
  const blocked=await installPinnedRoutes(page,config,JSON.parse(readFileSync(process.env.STUDIO_ROUTE_BLOBS)),process.env.STUDIO_PINNED_REPO,report);
  const origin=new URL(config.url).origin
  page.on('pageerror',e=>report.errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error'&&!blocked.has(m.location()?.url))report.errors.push(m.text())})
  page.on('requestfailed',r=>{if(!blocked.has(r.url()))report.errors.push(r.failure()?.errorText+' '+r.url())})
  page.on('response',r=>{
    const u=new URL(r.url()),path=u.origin===origin?u.pathname+u.search:u.href
    if(!['http:','https:'].includes(u.protocol))return
    if(!r.ok())report.errors.push('HTTP '+r.status()+' '+u.pathname)
    if(u.origin!==origin&&!Object.hasOwn(config.sources,path)){report.errors.push('unverified origin '+u.origin);return}
    if(!Object.hasOwn(config.sources,path)&&!['document','script','stylesheet','image','font','media','fetch','xhr'].includes(r.request().resourceType()))return
    pending.push(r.body().then(b=>report.sources.push({path,bytes:b.length,sha256:sha(b)}))
      .catch(()=>report.errors.push('response unreadable '+u.pathname)))
  })
  await page.addInitScript(seed=>{let n=seed; Math.random=()=> (n=n*16807%2147483647)/2147483647;Element.prototype.requestFullscreen=async()=>{};if(!localStorage.getItem('last-city-profile-v03'))localStorage.setItem('last-city-profile-v03',JSON.stringify({hero:0,map:0,tutorial:'complete'}));localStorage.setItem('last-city.classic.quality','Ultra');localStorage.setItem('classic.fps','0')},config.seed)
  await page.goto(config.url,{waitUntil:'domcontentloaded',timeout:90000})
  assert.equal(page.url(),config.url)
  const play=page.locator('#lobby [data-action=play]:visible').first()
  await page.waitForFunction(()=>window.BABYLON&&window.LAST_CITY_TEST,null,{timeout:90000});if(await page.locator('#skipIntro').isVisible())await page.locator('#skipIntro').tap();
  await play.waitFor()
  assert((await page.locator('body').innerText()).includes(config.version),'visible LAB version')
  report.ui=sha(await page.screenshot({path:join(dir,'lobby.png')}))
  const tap=selector=>page.locator(selector+':visible').first().tap({timeout:5000})
  const lobby=()=>page.evaluate(()=>({hero:selected,pet:companionFor(selected).id,sound:soundOn,page}))
  report.lobby=[await lobby()]
  await tap('#lobby [data-page=settings]')
  await tap('#lobbyAudio')
  report.lobby.push(await lobby())
  await tap('#lobbyAudio')
  await tap('#lobby [data-page=home]')
  report.lobby.push(await lobby())
  if(report.lobby[0].sound===report.lobby[1].sound||report.lobby[0].sound!==report.lobby[2].sound)
    report.errors.push('audio toggle candidate')
  const swap=async attr=>{
    const choice='#lobby [data-'+attr+']'
    const current=await page.locator(choice+'[aria-pressed=true]:visible').first().getAttribute('data-'+attr)
    await tap(choice+'[aria-pressed=false]')
    report.lobby.push(await lobby())
    assert(/^[a-z0-9_-]+$/i.test(current))
    await tap(choice+'[data-'+attr+'="'+current+'"]')
    report.lobby.push(await lobby())
  }
  await swap('hero')
  await tap('#lobby .lc-v2-companion')
  await swap('companion')
  await tap('#lobby [data-page=home]')
  if(report.lobby[3].hero===report.lobby[0].hero||report.lobby[5].pet===report.lobby[0].pet)
    report.errors.push('selection candidate')
  assert.deepEqual(await lobby(),report.lobby[0])
  const startMatch=async()=>{
  const started=Date.now()
  await play.tap()
  await page.waitForFunction(()=>inMatch&&!assetLoading&&window.LAST_CITY_TEST?.state().heroes.length===10&&
    window.LAST_CITY_TEST.performance().stats?.riggedHeroes===10&&!document.getElementById('artScene').hidden,
    null,{timeout:300000})
  return Date.now()-started
  }
  report.readyMs=await startMatch()
  report.strictReady=report.readyMs<=90000
  await Promise.all(pending)
  verify(config,report.sources,false)
  assert(report.sources.some(r=>r.path===new URL(config.url).pathname+new URL(config.url).search))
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
  if(report.input.distance<1)candidate('spawn','stick','no-displacement',report.input)
  report.shots.push(await captureClassic(page,dir,'overhead',after,commit))
  await page.locator('#thirdPersonCamera').tap()
  await page.waitForFunction(m=>LAST_CITY_TEST.performance().stats.cameraMode!==m,after.camera)
  report.shots.push(await captureClassic(page,dir,'perspective',await sample(),commit))
  await page.locator('#thirdPersonCamera').tap()
  await page.waitForFunction(m=>LAST_CITY_TEST.performance().stats.cameraMode===m,after.camera)
  report.controls=[]
  for(const id of ['zoom','view','home']){
    const read=()=>page.evaluate(()=>({zoom:cameraGoal,overview,recall:LAST_CITY_TEST.state().recall}))
    const button=page.locator('#'+id)
    if(!await button.isVisible()){report.controls.push({id,status:'NOT_OBSERVED'});continue}
    const initial=await read()
    await button.tap()
    await page.waitForTimeout(250)
    const actual=await read()
    report.controls.push({id,initial,actual})
    if(id==='view'&&actual.overview)await button.tap()
  }
  await tap('#matchClose')
  await tap('#confirmLeave')
  await play.waitFor()
  save('ui')
  report.restartMs=await startMatch()
  report.strictReady=report.strictReady&&report.restartMs<=90000
  await page.waitForFunction(()=>!LAST_CITY_TEST.state().kickoff)
  assert.equal(await page.evaluate(()=>LAST_CITY_TEST.state().map),config.map)
  report.grid=await page.evaluate('('+plan.toString()+')({free,direct,route:findRoute},player,heroRadius(player),S,'+
    '[towers,camps,bosses,river.bridges,bush,bases].flatMap((list,k)=>list.map((p,i)=>({x:p.x,y:p.y,id:["tower","camp","boss","bridge","cover","base"][k]+"-"+i}))))')
  report.coverage={}
  for(const point of report.grid){
    report.coverage[point.status]=(report.coverage[point.status]||0)+1
    if(point.status==='missed'&&!point.id.startsWith('grid-'))candidate(point.id,'navigation','blocked-route',point)
  }
  save('coverage')
  report.scenario='NATURAL_ACCELERATED'
  for(let i=0;i<480;i++){
    const row=await page.evaluate(()=>{
      const events=[]
      for(let j=0;j<100&&!over;j++){
        const hp=heroes.map(h=>alive(h))
        if(alive(player))bot(player,.05)
        update(.05)
        for(let k=0;k<heroes.length;k++){
          const h=heroes[k]
          if(!Number.isFinite(h.x+h.y+h.hp))throw Error('invalid actor state')
          if(alive(h)!==hp[k])events.push({time,hero:k,type:alive(h)?'respawn':'death'})
        }
      }
      const s=LAST_CITY_TEST.state()
      const base=bases.find(t=>t.hp<=0)
      return {over,events,bases:bases.map(t=>t.hp),bridges:river?.bridgeState?.bridges.map(b=>b.phase),
        petActive:!!pet?.summoned,winner:base?1-base.team:null,time:s.time,score:s.score,minions:s.minions,
        camps:s.camps.map(t=>t.hp),bosses:s.bosses.map(t=>t.hp),recall:s.recall,
        heroes:s.heroes.map(h=>[h.x,h.y,h.hp,h.hp<=0]),phase:LAST_CITY_TEST.performance().stats?.dayNight?.phase}
    })
    report.match.push(row)
    if(i%20===0)save('progress')
    // Actual rendered camera capture at first natural observation of each phase;
    // no repositioning, no fake image, no protected media. Existing full-match gate unchanged.
    if(!row.over&&row.phase&&!report.shots.some(s=>s.checkpoint?.scenario==='NATURAL_ACCELERATED'&&s.phase===row.phase)){
      try{report.shots.push(await captureClassic(page,dir,'match-phase-'+row.phase,{scenario:'NATURAL_ACCELERATED',time:row.time,actor:row.heroes[0]},commit));save('progress')}catch(e){report.errors.push('native match phase capture '+e.message)}
    }
    if(row.over)break
    if(i>2&&row.time<=report.match[i-2].time)throw Error('simulation stalled')
  }
  const last=report.match.at(-1)
  assert(last.over&&[0,1].includes(last.winner),'match timeout or unknown winner')
  await Promise.all(pending)
  await page.close()
  await Promise.all(pending)
  verify(config,report.sources)
  if(!report.strictReady)candidate('startup','renderer','readiness-90s',{first:report.readyMs,restart:report.restartMs})
  if(report.strictReady&&!report.errors.length&&!report.candidates.length)report.status='OBSERVED'
}catch(e){report.reason=e.message}
finally{
  await browser?.close().catch(()=>{})
  save('receipt')
  console.log(report.status,report.reason||report.errors.length)
  process.exitCode=report.status==='OBSERVED'?0:2
}
