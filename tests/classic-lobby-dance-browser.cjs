/* Exercises the original track with real WebGL GLBs and Babylon animation targets. */
const assert=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright-core');
const root=path.resolve(__dirname,'../arena');
const mime={'.html':'text/html;charset=utf-8','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.glb':'model/gltf-binary','.mp3':'audio/mpeg','.svg':'image/svg+xml','.webp':'image/webp'};
const server=http.createServer((req,res)=>{
 const pathname=new URL(req.url,'http://localhost').pathname;
 const f=path.resolve(root,'.'+(pathname==='/'?'/index.html':pathname));
 if(!f.startsWith(root+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile()){res.writeHead(404);return res.end()}
 res.setHeader('content-type',mime[path.extname(f)]||'application/octet-stream');fs.createReadStream(f).pipe(res);
});
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const base='http://127.0.0.1:'+server.address().port;
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--no-sandbox','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
 try{
  for(const touch of [false,true]){
   const page=await browser.newPage({viewport:touch?{width:390,height:720}:{width:1280,height:720},isMobile:touch,hasTouch:touch});
   const errors=[],warnings=[];
   page.on('pageerror',e=>errors.push(e.message));
   page.on('console',e=>{if(e.type()==='warning'&&/Lobby (dance|idle)|Full-body preview/.test(e.text()))warnings.push(e.text())});
   if(process.env.CLASSIC_VENDOR)await page.route('https://**/*',r=>{
    const f=path.join(process.env.CLASSIC_VENDOR,new URL(r.request().url()).pathname.split('/').pop());
    return fs.existsSync(f)?r.fulfill({path:f,contentType:'text/javascript'}):r.abort();
   });
   await page.goto(base+'/?quality=low',{waitUntil:'domcontentloaded'});
   await page.locator('#lobby [data-page=settings]:visible').first().click({timeout:20000});
   assert.equal(await page.evaluate(()=>soundOn),true,'sound must be enabled by default');
   await page.waitForFunction(()=>quietAudio.menuTime()>.45);
   await page.locator('#lobbyMusic').fill('0.28');
   assert.equal(await page.evaluate(()=>classicVolume.music),.28);
   await page.locator('#lobby [data-page=home]:visible').first().click();
   const heroes=touch?[0,1]:[0,1,2,3,4,5,6,7,8,9];
   for(const id of heroes){
    const t=await page.evaluate(()=>quietAudio.menuTime());
    await page.locator('.lc-roster-strip [data-hero="'+id+'"]').click();
    await page.waitForFunction(x=>+document.querySelector('.model-ready .lc-model')?.dataset.heroId===x&&lobbyViewer[0]?.danceMix>=.9,id,{timeout:40000});
    const get=()=>page.evaluate(()=>{
     const v=lobbyViewer[0],bones=v.scene.skeletons[0].bones;
     const sample=bones.filter(b=>/^(chest|head|shoulder|hip)/i.test(b.name)).slice(0,8)
      .map(b=>(b.getTransformNode?.()||b).rotationQuaternion?.asArray());
     return [quietAudio.menuTime(),v.dance.phase,v.dance.tracks,sample,v.dance.seconds];
    });
    const a=await get();
    await page.waitForTimeout(170);
    const b=await get();
    assert.ok(b[0]>=a[0]&&a[0]>t,'song should continue at hero swap');
    assert.ok(a[2]>=16,'missing skeletal tracks: '+id+' '+a[2]);
    const want=((b[4]-.389)/(60/109.20))%8;
    const delta=Math.abs(b[1]-want);
    assert.ok(Math.min(delta,8-delta)<1e-8,'phase math drift: '+id);
    assert.ok(Math.abs(b[0]-b[4])<1.0,'last rendered frame is stale: '+id+' lag='+Math.abs(b[0]-b[4]));
    assert.notDeepEqual(a[3],b[3],'skeletal quaternion is static: '+id);
    if(process.env.DANCE_SHOTS&&[0,1].includes(id))await page.screenshot({path:process.env.DANCE_SHOTS+'/'+(touch?'touch':'desktop')+'-'+id+'.png'});
    console.log(touch?'touch':'desktop','hero',id,a[2],'tracks','frame clock lag',Math.round(Math.abs(b[0]-b[4])*1000)+' ms');
   }
   const t=await page.evaluate(()=>quietAudio.menuTime());
   await page.locator('.lc-map-choices [data-map="1"]').click();
   assert.ok(await page.evaluate(t=>quietAudio.menuTime()>=t,t));
   assert.match(await page.locator('.lc-v2-scene').evaluate(el=>getComputedStyle(el,'::before').backgroundImage),/tokyo.svg/);
   await page.locator('#lobby [data-page=settings]:visible').first().click();
   await page.locator('#lobbyDance').uncheck();
   await page.locator('#lobby [data-page=home]:visible').first().click();
   await page.waitForFunction(()=>document.querySelector('.model-ready')&&lobbyViewer[0]?.dance?.tracks>=16);
   assert.equal(await page.evaluate(()=>lobbyViewer[0].danceMix||0),0);
   assert.deepEqual(errors,[]);assert.deepEqual(warnings,[]);
   await page.close();
  }
 }finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);server.close();process.exitCode=1});
