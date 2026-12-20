const {chromium}=require('playwright-core'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const stage=process.argv[2]||'stall';
assert.ok(['stall','cancel','normal','fallback'].includes(stage),'use stall, cancel, normal or fallback');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--no-sandbox','--enable-unsafe-swiftshader','--disable-dev-shm-usage'],proxy:process.env.CLASSIC_PROXY?{server:process.env.CLASSIC_PROXY}:undefined});
 try{
  const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,ignoreHTTPSErrors:true});
  const errors=[],requests=[];page.on('pageerror',e=>errors.push(e.message));page.on('requestfailed',r=>{if(r.url().includes('LAST_CITY_anatomy_v2.zip'))requests.push([r.url(),r.failure()?.errorText]);});
  const origin=process.env.TEST_CLASSIC_URL||'http://127.0.0.1:8080';
  if(process.env.CLASSIC_VENDOR_DIR)await page.route(/^https:\/\/cdn\.jsdelivr\.net\/npm\/(?:babylonjs|babylonjs-loaders)@9\.39\.0\//,r=>{
   const f=path.resolve(process.env.CLASSIC_VENDOR_DIR,new URL(r.request().url()).pathname.split('/').pop());
   return fs.existsSync(f)?r.fulfill({path:f,contentType:'text/javascript',headers:{'access-control-allow-origin':'*'}}):r.continue();
  });
  let started=null,unhold=null,injected=false, archiveAttempt=0;
  const hold=new Promise(resolve=>unhold=resolve);
  await page.route('**/LAST_CITY_anatomy_v2.zip',async r=>{
    archiveAttempt++;
    if(stage==='normal')return r.continue();
    if(stage==='fallback')return r.request().headers().range?r.fulfill({status:416,body:'Range disabled in QA'}):r.continue();
    if(!injected){started=Date.now();injected=true;await hold;await r.abort().catch(()=>{});}
    else await r.continue().catch(()=>{});
  });
  await page.goto(origin+'/?v=archive-budget1&quality=low&gpu=0',{waitUntil:'domcontentloaded',timeout:50000});
  await page.locator('.lc-roster-strip [data-hero="1"]').tap({timeout:40000});
  await page.setViewportSize({width:844,height:390});await page.locator('#lobby [data-action="play"]').tap();
  await page.locator('#assetLoading').waitFor({state:'visible'});
  const regular=stage==='normal'||stage==='fallback';
  if(!regular){
   for(let i=0;!started&&i<300;i++)await new Promise(r=>setTimeout(r,100));
   assert.ok(started,'expected real archive fetch');console.log(stage,'real archive request is held');
  }
  async function state(){return page.evaluate(()=>({map:idx,assetLoading,inMatch,active3D,babylonFailed,stage:$('assetStep').textContent,progress:$('assetPct').textContent,frames:modernRenderer?.info().renderedFrames||0,rigs:modernRenderer?.info().riggedHeroes||0,native:modernRenderer?.info().classicJungleAssets??null,golems:modernRenderer?.info().energyGolemLoaded??null}));}
  if(regular){
   await page.waitForFunction(()=>inMatch&&!assetLoading&&active3D&&!babylonFailed&&modernRenderer?.info().riggedHeroes===10&&modernRenderer?.info().classicJungleAssets===3,null,{timeout:95000});
   assert.equal(archiveAttempt,stage==='normal'?1:2);assert.deepEqual(requests,[]);
   console.log(stage,'PASS',JSON.stringify(await state()),archiveAttempt); 
  }else if(stage==='cancel'){
   await page.locator('#assetExit').tap();await page.locator('#lobby').waitFor({state:'visible'});await page.evaluate(()=>{mapPick=1;renderHub();});
   await page.locator('#lobby [data-action="play"]').tap();
   await page.waitForFunction(()=>inMatch&&idx===1&&!assetLoading&&active3D&&modernRenderer?.info().riggedHeroes===10,null,{timeout:110000});
   assert.ok(requests.some(x=>x[1]?.includes('ABORTED')));assert.ok(archiveAttempt>=2);console.log(stage,'PASS',JSON.stringify(await state()),JSON.stringify(requests));
  }else{
   try{
    await page.waitForFunction(()=>inMatch&&!assetLoading&&active3D&&!babylonFailed&&modernRenderer?.info().riggedHeroes===10&&time>.2,null,{timeout:52000});
   }catch(e){console.log(stage,'STILL BLOCKED',JSON.stringify(await state()));throw e;}
   const s=await state();console.log(stage,'PASS',JSON.stringify(s),JSON.stringify(requests),Date.now()-started);
   assert.ok(requests.some(x=>x[1]?.includes('ABORTED')),'held archive actually aborted');
   assert.equal(s.golems,true,'native Energy Golem still loaded');
   assert.equal(s.native,0,'no stale legacy model reported');
   await page.locator('#matchClose').tap();await page.locator('#confirmLeave').tap();
   await page.locator('#lobby').waitFor({state:'visible'});
   await page.locator('#lobby [data-action="play"]').tap();
   await page.waitForFunction(()=>inMatch&&idx===0&&!assetLoading&&active3D&&modernRenderer?.info().classicJungleAssets===3,null,{timeout:100000});
   assert.equal(archiveAttempt,2);
   assert.equal(requests.length,1);
   console.log(stage,'RETRY PASS',JSON.stringify(await state()),archiveAttempt);
  }
  assert.deepEqual(errors,[]);
  unhold();
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
