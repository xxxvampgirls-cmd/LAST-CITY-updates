const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const assert=require('node:assert/strict');
(async()=>{const args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader'];
if(process.env.CHROMIUM_PATH)args.push('--no-zygote','--single-process');
const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args});
try{
 const configs=[['desktop',{width:960,height:640}],['mobile',{width:393,height:760}]];
 for(const [name,viewport] of configs){
  if(process.env.EVO_PROFILE&&name!==process.env.EVO_PROFILE)continue;
  const mobile=name==='mobile',page=await b.newPage({viewport,hasTouch:mobile,isMobile:mobile,ignoreHTTPSErrors:true});
  let errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,300));});page.on('requestfailed',r=>errors.push(r.url()+': '+r.failure()?.errorText));
  const url=process.env.EVO_URL||'http://localhost:8238/evolution.html?evo-qa';
  await page.goto(url,{waitUntil:'domcontentloaded',timeout:60000});await page.waitForFunction(()=>window.EVOLUTION_QA?.snapshot().frame>=2,undefined,{timeout:45000}).catch(async e=>{console.log(errors,await page.locator('#bootNote').textContent());throw e;});
  console.log(name,'boot',errors,await page.evaluate(()=>EVOLUTION_QA.snapshot()));
  if(!mobile){const replay=await page.evaluate(()=>EVOLUTION_QA.replay());console.log('Full match on production world',replay);assert.notEqual(replay.winner,null,'a full bot match resolves with the baked map collision');assert.equal(replay.towerLoss[1-replay.winner],3);assert.ok(Math.abs(replay.firstWave-30)<.11);}
  await page.screenshot({path:'/tmp/evo-'+name+'-menu.png',timeout:45000});
  await page.locator('[data-role=YUKI]').click();await page.locator('#start').click();await page.waitForTimeout(1400);
  const initial=await page.evaluate(()=>EVOLUTION_QA.snapshot());
  if(mobile){const r=await page.locator('#stick').boundingBox(), c=await page.context().newCDPSession(page),x=r.x+r.width/2,y=r.y+16;
   await c.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y,id:1}]});await page.waitForTimeout(1400);await c.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
   const z0=(await page.evaluate(()=>EVOLUTION_QA.snapshot())).zoom;
   await c.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:130,y:360,id:2},{x:220,y:360,id:3}]});await c.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:94,y:360,id:2},{x:260,y:360,id:3}]});await c.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await page.waitForTimeout(1400);
   assert.ok((await page.evaluate(()=>EVOLUTION_QA.snapshot())).zoom<z0-.5,'pinch changed zoom');
  }else{await page.keyboard.down('KeyW');await page.waitForTimeout(1300);await page.keyboard.up('KeyW');}
  const cur=await page.evaluate(()=>EVOLUTION_QA.snapshot());assert.equal(cur.player.role,'YUKI');assert.ok(cur.robotMeshes>0);assert.ok(Math.hypot(cur.player.x-initial.player.x,cur.player.z-initial.player.z)>.3,'movement');assert.equal(cur.units,10);
  for(const [key,dy,dx] of [['KeyW',-32,0],['KeyA',0,-32],['KeyS',32,0],['KeyD',0,32],['KeyW',-32,0]]){if((await page.evaluate(()=>EVOLUTION_QA.snapshot())).canFence)break;
   if(mobile){const r=await page.locator('#stick').boundingBox(), c=await page.context().newCDPSession(page);await c.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:r.x+r.width/2+dx,y:r.y+r.height/2+dy,id:1}]});await page.waitForTimeout(900);await c.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});}
   else{await page.keyboard.down(key);await page.waitForTimeout(900);await page.keyboard.up(key);}
  }
  assert.ok((await page.evaluate(()=>EVOLUTION_QA.snapshot())).canFence,'found a valid build cell');
  await page.locator('#buildMenu').click();await page.locator('[data-build=fence]').click();assert.equal(await page.locator('#interact span').textContent(),'Поставить');await page.locator('#interact').click();
  const buildings=await page.evaluate(()=>EVOLUTION_QA.snapshot());assert.equal(buildings.structures,9,'player placed a fence');
  await page.locator('#buildMenu').click();await page.locator('#ability').click();assert.ok(await page.locator('#ability').isDisabled());await page.screenshot({path:'/tmp/evo-'+name+'-play.png',timeout:45000});
  await page.locator('#overview').click();await page.waitForTimeout(2200);await page.screenshot({path:'/tmp/evo-'+name+'-map.png',timeout:45000});assert.ok((await page.evaluate(()=>EVOLUTION_QA.snapshot())).over);
  await page.locator('#settings').click();const paused=(await page.evaluate(()=>EVOLUTION_QA.snapshot())).time;await page.waitForTimeout(800);assert.equal((await page.evaluate(()=>EVOLUTION_QA.snapshot())).time,paused);await page.locator('#resume').click();
  await page.locator('#buildMenu').click();await page.locator('[data-build=wave]').click();await page.waitForTimeout(650);assert.equal((await page.evaluate(()=>EVOLUTION_QA.snapshot())).units,15,'extra wave spawned the five Classic robots');
  console.log(name,'passed',await page.evaluate(()=>EVOLUTION_QA.snapshot()),errors);assert.deepEqual(errors,[]);
  if(!process.env.CHROMIUM_PATH)await page.close();
 }
}finally{await b.close();}})().catch(e=>{console.error(e);process.exitCode=1});
