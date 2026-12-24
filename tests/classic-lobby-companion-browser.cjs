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
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--no-sandbox','--enable-unsafe-swiftshader']});
 try{
  for(const [width,height] of [[320,568],[390,720]]){
   const page=await browser.newPage({viewport:{width,height},isMobile:true,hasTouch:true});
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   if(process.env.CLASSIC_VENDOR)await page.route('https://**/*',r=>{
    const f=path.join(process.env.CLASSIC_VENDOR,new URL(r.request().url()).pathname.split('/').pop());
    return fs.existsSync(f)?r.fulfill({path:f,contentType:'text/javascript'}):r.abort();
   });
   // Start with one non-default species scoped to hero 0, and no completed tutorial.
   await page.addInitScript(()=>localStorage.setItem('last-city-profile-v03',JSON.stringify({hero:0,map:1,companions:{0:'cat',1:'owl'},pets:{1:4},coins:777})));
   await page.goto(base+'/?quality=low',{waitUntil:'domcontentloaded'});
   const shortcut=page.locator('.lc-v2-character .lc-v2-companion');
   assert.equal(await shortcut.count(),1,'existing lobby has no direct equipped companion shortcut at the hero');
   const fullBox=async loc=>{const b=await loc.boundingBox();assert.ok(b&&b.x>=0&&b.y>=0&&b.x+b.width<=width+.5&&b.y+b.height<=height+.5,JSON.stringify({width,height,b}));return b;};
   const homePlay=page.locator('.lc-lobby-maprail [data-action="play"]');
   assert.ok((await fullBox(shortcut)).height>=44);
   await fullBox(homePlay);
   // The cinematic reference adds a section tile; the named hero shortcut remains unique and accessible.
   assert.equal(await page.locator('.lc-lobby-maprail .lc-v2-links [data-page="pets"]').count(),1);
   assert.equal(await page.locator('.lc-lobby-maprail [data-page="pets"]').count(),2);
   await fullBox(page.locator('.lc-lobby-maprail .lc-v2-links [data-page="pets"]'));
   assert.match(await shortcut.innerText(),/Пельмешек/);
   await page.locator('.lc-lobby-maprail [data-page="settings"]').tap();
   assert.equal(await page.evaluate(()=>soundOn),true,'sound must be enabled by default');
   await page.waitForFunction(()=>quietAudio.menuTime()>.45);
   await page.locator('#lobby [data-page=home]:visible').first().tap();
   const goodPreview=species=>page.waitForFunction(s=>{
    const v=lobbyViewer[0];return document.querySelector('.model-ready .lc-model')?.dataset.heroId==='0'&&
     v?.danceMix>=.9&&v.scene.getTransformNodeByName('companion-'+s)?.isEnabled();
   },species,{timeout:45000});
   await goodPreview('cat');
   const track=()=>page.evaluate(()=>{const v=lobbyViewer[0];return {audio:quietAudio.menuTime(),beat:v.dance.phase,poseClock:v.dance.seconds,hero:selected,map:mapPick};});
   const before=await track();
   // A cached non-fox rig import can still load the older registry URL.
   await page.evaluate(()=>{
    const api=window.ClassicCompanionSpecies,owl={id:'owl',name:'Лунь',kind:'Совёнок'};
    window.ClassicCompanionSpecies={...api,entries:[...api.entries,owl],selected:(p,id)=>p?.[id]==='owl'?owl:api.selected(p,id)};
   });
   await shortcut.tap();
   assert.match(await page.locator('.lc-companion-picker h2').innerText(),/Сакура/);
   assert.equal(await page.locator('[data-companion=cat]').getAttribute('aria-pressed'),'true');
   assert.deepEqual(await page.locator('.lc-companion-picker button[data-companion]').evaluateAll(es=>es.map(e=>e.dataset.companion)),['fox','cat','panda','polar','smile','shustrik','tigritsa','polosatik','buran','oreshek','pushinka','volchok','hohotala','persik','rychka','saharok']);
   assert.equal(await page.locator('[data-companion=owl]').count(),0);
   assert.deepEqual(await page.evaluate(()=>[companionFor(1).id,profile.pets[1],profile.coins]),['fox',4,777]);
   await page.locator('[data-companion=panda]').tap();
   const during=await page.evaluate(()=>quietAudio.menuTime());
   await page.locator('.lc-companion-picker [data-page=home]').tap();
   await goodPreview('panda');
   const after=await track();
   assert.match(await shortcut.innerText(),/Пончик/);
   assert.ok(before.audio<=during&&during<=after.audio,'menu song was reset across pet picker');
   assert.deepEqual([before.hero,before.map,after.hero,after.map],[0,1,0,1]);
   const expected=((after.poseClock-.389)/(60/109.20))%8;
   assert.ok(Math.abs(after.beat-expected)<1e-8&&Math.abs(after.audio-after.poseClock)<1,'dance should follow the same live media clock after return');
   assert.equal(await page.evaluate(()=>profile.companions[0]),'panda');
   await fullBox(shortcut);await fullBox(homePlay);
   assert.equal(await homePlay.evaluate(b=>{const r=b.getBoundingClientRect();return b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))}),true);
   assert.deepEqual(errors,[]);
   if(process.env.SHORTCUT_SHOTS)await page.screenshot({path:process.env.SHORTCUT_SHOTS+'/companion-home-'+width+'.jpg',quality:90});
   console.log({width,height,before,during,after,companion:'panda'});
   await page.close();
  }
 }finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);server.close();process.exitCode=1});
