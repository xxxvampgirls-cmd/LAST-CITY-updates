/* Verify the real Babylon gallery, not merely cards or an image overlay. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {chromium}=require('playwright-core');
const root=path.resolve(__dirname,'../arena'),vendor=process.env.CLASSIC_VENDOR;
const mime={html:'text/html',js:'text/javascript',mjs:'text/javascript',css:'text/css',webp:'image/webp',svg:'image/svg+xml',glb:'model/gltf-binary',mp3:'audio/mpeg'};
const server=http.createServer((req,res)=>{
 const p=new URL(req.url,'http://localhost').pathname,f=path.resolve(root,'.'+(p==='/'?'/index.html':p));
 if(!f.startsWith(root+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile()){res.writeHead(404).end();return}
 if(p==='/Cute-Pets-Wildlife-FREE-Sample-CC0.zip' && req.headers.range==='bytes=538940-1046155'){
  res.writeHead(206,{'content-type':'application/zip','content-range':'bytes 538940-1046155/'+fs.statSync(f).size,'content-length':507216});
  fs.createReadStream(f,{start:538940,end:1046155}).pipe(res);return;
 }
 res.setHeader('content-type',mime[f.split('.').at(-1)]||'application/octet-stream');
 fs.createReadStream(f).pipe(res);
});
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 try{
  for(const [width,height,touch] of [[320,568,true],[390,720,true],[844,390,true],[1280,800,false]]){
   const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--no-sandbox','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
   try{
   const page=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch}),errors=[],requests=[],foxDownloads=[];
   page.on('response',r=>{if(r.url().endsWith('/Cute-Pets-Wildlife-FREE-Sample-CC0.zip'))foxDownloads.push([r.status(),r.headers()['content-length']])});
   page.on('pageerror',e=>errors.push(e.message));
   page.on('request',r=>{const pathname=new URL(r.url()).pathname;if(/\/companions\/\w+\.glb$/.test(pathname))requests.push(pathname.split('/').at(-1))});
   if(vendor)await page.route('https://**/*',r=>{
    const f=path.join(vendor,new URL(r.request().url()).pathname.split('/').pop());
    return fs.existsSync(f)?r.fulfill({path:f,contentType:'text/javascript'}):r.abort();
   });
   await page.addInitScript(()=>localStorage.setItem('last-city-profile-v03',JSON.stringify({hero:0,map:1,companions:{0:'fox'}})));
   await page.goto('http://127.0.0.1:'+server.address().port+'/?quality=low',{waitUntil:'domcontentloaded'});
   const click=el=>touch?el.tap():el.click();
   let before=null;
   if(!touch){
    await page.locator('#lobby [data-page=settings]:visible').last().click();
    assert.equal(await page.evaluate(()=>soundOn),true,'sound must be enabled by default');
    await page.waitForFunction(()=>quietAudio.menuTime()>.45);
    await page.locator('#lobby [data-page=home]:visible').first().click();
    before=await page.evaluate(()=>quietAudio.menuTime());
   }
   await page.locator('.lc-v2-companion').waitFor({state:'visible',timeout:45000}).catch(err=>{throw Error('Gallery entry missing at '+width+'px; page errors: '+errors.join('; '),{cause:err})});
   await click(page.locator('.lc-v2-companion'));
   const preview=page.locator('[data-pet-preview]');
   assert.equal(await preview.count(),1,'the selected pet needs a dedicated real gallery');
   const pickerInView=async phase=>{
    const bounds=await page.evaluate(()=>{
     const rect=selector=>{
      const element=document.querySelector(selector),r=element?.getBoundingClientRect();
      return r&&{left:r.left,top:r.top,right:r.right,bottom:r.bottom,height:r.height};
     };
     return {preview:rect('[data-pet-preview]'),back:rect('.lc-companion-picker [data-page=home]'),width:innerWidth,height:innerHeight};
    });
    const visible=r=>r&&r.left>=-1&&r.top>=-1&&r.right<=bounds.width+1&&r.bottom<=bounds.height+1;
    assert.ok(visible(bounds.preview)&&visible(bounds.back)&&bounds.back.height>=44,
     phase+' preview and back must fit without scrolling: '+JSON.stringify(bounds));
   };
   if(touch)await pickerInView('On opening');
   const actual=species=>page.waitForFunction(s=>{
    const preview=document.querySelector('[data-pet-preview]'),c=preview?.querySelector('canvas');
    const engines=window.BABYLON?.EngineStore.Instances||[];
    const observed=engines.flatMap(e=>e.scenes).filter(x=>x.metadata?.classicPetGallery);
    return preview?.dataset.state==='ready'&&!c?.hidden&&observed.length===1&&observed[0].metadata.classicPetGallery===s&&
      observed[0].skeletons.length===1&&(s==='oreshek'?(()=>{
        // Oreshek now has two skinned LOD1 primitives: coat and articulated tail.
        const active=observed[0].getActiveMeshes();
        const parts=[...new Set(active.data.slice(0,active.length))].filter(m=>{
          if(!m?.isEnabled()||!m.skeleton||!m.getTotalVertices())return false;
          for(let n=m;n;n=n.parent)if(n.name==='companion-oreshek')return true;
          return false;
        });
        return parts.length===2&&parts.some(m=>m.material?.name==='Oreshek coat LOD1'&&m.getTotalIndices()/3===3610)&&
          parts.some(m=>m.material?.name==='Oreshek — tail fur'&&m.getTotalIndices()/3===532&&m.material.albedoTexture?.isReady());
      })():observed[0].getActiveMeshes().data.some(m=>{
        if(!m?.isEnabled())return false;
        // The approved Oreshek file stores its node names as LOD0 / LOD1, not species-prefixed names.
        if(s==='pushinka'||s==='volchok'||s==='hohotala'||s==='persik'){
          if(!/^LOD1$/i.test(m.name)||!m.skeleton||!m.getTotalVertices())return false;
          for(let n=m;n;n=n.parent)if(n.name==='companion-'+s)return true;
          return false;
        }
        return new RegExp(s+((s==='panda'||s==='polar'||s==='smile'||s==='shustrik'||s==='tigritsa'||s==='polosatik')?'(?:_mesh)?_LOD0':'_LOD1'),'i').test(m.name);
      }))&&observed[0].getFrameId()>1;
   },species,{timeout:45000});
   await actual('fox');
   assert.ok(foxDownloads.length>0);
   assert.ok(foxDownloads.every(([status,bytes])=>status===206&&bytes==='507216'),JSON.stringify(foxDownloads));
   assert.deepEqual(requests,[]);
   await click(page.locator('[data-companion=cat]'));
   await actual('cat');
   assert.deepEqual(requests,['cat.glb']);
   if(process.env.PET_GALLERY_SHOTS)await preview.screenshot({path:process.env.PET_GALLERY_SHOTS+'/pet-gallery-'+width+'.jpg',quality:92});
   assert.equal(await page.locator('[data-companion=owl]').count(),0);
   await click(page.locator('[data-companion=panda]'));
   await actual('panda');
   assert.deepEqual([...new Set(requests)],['cat.glb','panda.glb']);
   if(process.env.PET_GALLERY_SHOTS&&touch)await preview.screenshot({path:process.env.PET_GALLERY_SHOTS+'/pet-gallery-panda-'+width+'.jpg',quality:92});
   await click(page.locator('[data-companion=polar]'));
   await actual('polar');
   assert.deepEqual([...new Set(requests)],['cat.glb','panda.glb','polar.glb']);
   if(process.env.PET_GALLERY_SHOTS&&touch)await preview.screenshot({path:process.env.PET_GALLERY_SHOTS+'/pet-gallery-umka-'+width+'.jpg',quality:92});
   await click(page.locator('[data-companion=smile]'));
   await actual('smile');
   assert.deepEqual([...new Set(requests)],['cat.glb','panda.glb','polar.glb','smile.glb']);
   if(process.env.PET_GALLERY_SHOTS&&touch)await preview.screenshot({path:process.env.PET_GALLERY_SHOTS+'/pet-gallery-smile-'+width+'.jpg',quality:92});
   assert.equal(await page.locator('[data-companion]').count(),14);
   await click(page.locator('[data-companion=shustrik]'));
   await actual('shustrik');
   if(touch)await pickerInView('After selecting Shustrik');
   assert.deepEqual([...new Set(requests)],['cat.glb','panda.glb','polar.glb','smile.glb','shustrik.glb']);
   assert.equal(await page.locator('[data-companion=shustrik]').getAttribute('aria-pressed'),'true');
   assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('last-city-profile-v03')).companions[0]),'shustrik');
   if(process.env.PET_GALLERY_SHOTS)await preview.screenshot({path:process.env.PET_GALLERY_SHOTS+'/shustrik-gallery-'+width+'.jpg',quality:92});
   await click(page.locator('[data-companion=tigritsa]'));
   await actual('tigritsa');
   if(touch)await pickerInView('After selecting Tigritsa');
   assert.deepEqual([...new Set(requests)],['cat.glb','panda.glb','polar.glb','smile.glb','shustrik.glb','tigritsa.glb']);
   assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('last-city-profile-v03')).companions[0]),'tigritsa');
   if(process.env.PET_GALLERY_SHOTS)await preview.screenshot({path:process.env.PET_GALLERY_SHOTS+'/tigritsa-gallery-'+width+'.jpg',quality:92});
   await click(page.locator('[data-companion=polosatik]'));
   await actual('polosatik');
   if(touch)await pickerInView('After selecting Polosatik');
   assert.deepEqual([...new Set(requests)],['cat.glb','panda.glb','polar.glb','smile.glb','shustrik.glb','tigritsa.glb','polosatik.glb']);
   assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('last-city-profile-v03')).companions[0]),'polosatik');
   if(process.env.PET_GALLERY_SHOTS)await preview.screenshot({path:process.env.PET_GALLERY_SHOTS+'/polosatik-gallery-'+width+'.jpg',quality:92});
   await click(page.locator('[data-companion=oreshek]'));
   await actual('oreshek');
   if(touch)await pickerInView('After selecting Oreshek');
   assert.deepEqual([...new Set(requests)],['cat.glb','panda.glb','polar.glb','smile.glb','shustrik.glb','tigritsa.glb','polosatik.glb','oreshek.glb']);
   assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('last-city-profile-v03')).companions[0]),'oreshek');
   await click(page.locator('[data-companion=pushinka]'));
   await actual('pushinka');
   if(touch)await pickerInView('After selecting Pushinka');
   assert.deepEqual([...new Set(requests)],['cat.glb','panda.glb','polar.glb','smile.glb','shustrik.glb','tigritsa.glb','polosatik.glb','oreshek.glb','pushinka.glb']);
   assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('last-city-profile-v03')).companions[0]),'pushinka');
   await click(page.locator('[data-companion=volchok]'));
   await actual('volchok');
   if(touch)await pickerInView('After selecting Volchok');
   assert.deepEqual([...new Set(requests)],['cat.glb','panda.glb','polar.glb','smile.glb','shustrik.glb','tigritsa.glb','polosatik.glb','oreshek.glb','pushinka.glb','volchok.glb']);
   assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('last-city-profile-v03')).companions[0]),'volchok');
   await click(page.locator('[data-companion=hohotala]'));
   await actual('hohotala');
   await click(page.locator('[data-companion=persik]'));
   await actual('persik');
   if(touch)await pickerInView('After selecting Hohotala');
   assert.deepEqual([...new Set(requests)],['cat.glb','panda.glb','polar.glb','smile.glb','shustrik.glb','tigritsa.glb','polosatik.glb','oreshek.glb','pushinka.glb','volchok.glb','hohotala.glb','persik.glb']);
   assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('last-city-profile-v03')).companions[0]),'persik');

   await click(page.locator('[data-companion=fox]'));
   await actual('fox');
   await page.route('**/classic/companions/cat.glb',route=>route.abort());
   await click(page.locator('[data-companion=cat]'));
   await page.waitForFunction(()=>document.querySelector('[data-pet-preview]')?.dataset.state==='fallback');
   assert.match(await preview.innerText(),/3D недоступно/);
   assert.equal(await preview.locator('img').isVisible(),true);
   assert.equal(await preview.locator('canvas').isVisible(),false);
   await page.unroute('**/classic/companions/cat.glb');
   await click(page.locator('[data-companion=fox]'));
   await actual('fox');
   await click(page.locator('.lc-companion-picker [data-page=home]'));
   assert.match(await page.locator('.lc-v2-companion').innerText(),/Кицунэ/);
   assert.deepEqual(await page.evaluate(()=>[selected,mapPick]),[0,1]);
   assert.equal(await page.evaluate(()=>BABYLON.EngineStore.Instances.flatMap(e=>e.scenes).some(s=>s.metadata?.classicPetGallery)),false);
   if(before!==null){
    await page.waitForFunction(()=>lobbyViewer[0]?.danceMix>=.9&&lobbyViewer[0]?.scene.skeletons.length===2,null,{timeout:40000});
    const clock=await page.evaluate(()=>({now:quietAudio.menuTime(),pose:lobbyViewer[0].dance.seconds}));
    assert.ok(clock.now>=before&&Math.abs(clock.now-clock.pose)<1,'same music clock and resumed lobby dance');
   }
   await page.evaluate(()=>{want3D=false;renderHub()});
   await click(page.locator('.lc-v2-companion'));
   await page.waitForFunction(()=>document.querySelector('[data-pet-preview]')?.dataset.state==='fallback');
   assert.match(await preview.innerText(),/Режим 2D/);
   await click(page.locator('[data-companion=cat]'));
   assert.equal(await page.locator('[data-companion=cat]').getAttribute('aria-pressed'),'true');
   assert.deepEqual(errors,[]);
   console.log(width,height,'nine real companion rigs, model-error fallback, disposed route, 2D cards');
   await page.close();
   }finally{await browser.close();}
  }
 }finally{server.close();}
})().catch(e=>{console.error(e);server.close();process.exitCode=1});
