/* Exercise the shipped Classic lobby and a true WebGL 5×5 match with both new pets. */
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),{chromium}=require('playwright-core');
const root=path.resolve(__dirname,'../arena'),vendor=process.env.CLASSIC_VENDOR;
const config=process.argv.includes('--touch');
const selectedSpecies=['shustrik','tigritsa','polosatik'].includes(process.env.CLASSIC_TEST_PET)?process.env.CLASSIC_TEST_PET:'cat';
const selectedFile=selectedSpecies+'.glb';
const selectPet='[data-companion="'+selectedSpecies+'"]';
const mime={'.html':'text/html;charset=utf-8','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.glb':'model/gltf-binary','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml'};
const server=http.createServer((req,res)=>{
 const u=new URL(req.url,'http://127.0.0.1');
 const f=path.resolve(root,'.'+u.pathname.replace(/^\/$/,'/index.html'));
 if(!f.startsWith(root+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile()){res.writeHead(404).end();return;}
 res.setHeader('content-type',mime[path.extname(f)]||'application/octet-stream');
 fs.createReadStream(f).pipe(res);
});
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--no-sandbox','--enable-unsafe-swiftshader']});
 try{
  const page=await browser.newPage({viewport:config?{width:390,height:844}:{width:1280,height:720},hasTouch:config,isMobile:config});
  const modelRequests=[];page.on('request',r=>{if(/\/classic\/companions\/.+\.glb$/.test(r.url()))modelRequests.push(r.url())});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('crash',()=>console.error('Classic Chromium page crashed'));
  if(vendor)await page.route('https://**/*',r=>{
   const f=path.join(vendor,new URL(r.request().url()).pathname.split('/').pop());
   return fs.existsSync(f)?r.fulfill({path:f,contentType:'text/javascript'}):r.abort();
  });
  const click=el=>config?el.tap():el.click();
  await page.goto('http://127.0.0.1:'+server.address().port+'/?quality=low&gpu=0&petDefault=fox',{waitUntil:'domcontentloaded'});
  const open=()=>click(page.locator('#lobby [data-page="pets"]:visible').last());
  await open();
  await click(page.locator('.lc-pet-hero [data-hero="1"]'));
  assert.deepEqual(modelRequests,[],'no new species downloads before picking one');
  await Promise.all([
    page.waitForRequest(r=>r.url().endsWith('/'+selectedFile)),
    click(page.locator(selectPet))
  ]);
  assert.deepEqual(modelRequests.map(u=>path.basename(u)),[selectedFile],'the gallery only loads the animal just selected');
  assert.equal(await page.getAttribute(selectPet,'aria-pressed'),'true');
  assert.equal(await page.locator('button[data-companion="owl"]').count(),0);
  await page.evaluate(()=>{
   const key='last-city-profile-v03',profile=JSON.parse(localStorage.getItem(key));
   profile.companions={...profile.companions,0:'owl'};
   localStorage.setItem(key,JSON.stringify(profile));
  });
  await page.reload({waitUntil:'domcontentloaded'});
  await open();
  await click(page.locator('.lc-pet-hero [data-hero="0"]'));
  assert.equal(await page.getAttribute('button[data-companion="fox"]','aria-pressed'),'true');
  assert.equal(await page.locator('button[data-companion="owl"]').count(),0);
  await click(page.locator('.lc-pet-hero [data-hero="1"]'));
  assert.equal(await page.getAttribute(selectPet,'aria-pressed'),'true');
  await page.waitForFunction(()=>[...document.querySelectorAll('.lc-pet-choices img')].every(x=>x.complete&&x.naturalWidth));
  const choices=await page.evaluate(()=>[...document.querySelectorAll('.lc-pet-choices img')].map(x=>{
   const b=x.getBoundingClientRect();return {ok:x.complete&&x.naturalWidth>0,bounds:b.right,ratio:b.width/b.height};
  }));
  assert.ok(choices.every(x=>x.ok&&x.bounds<=(config?390:1280)&&x.ratio>1.15),JSON.stringify(choices));
  assert.deepEqual([...new Set(modelRequests.map(u=>path.basename(u)))].sort(),[selectedFile],'only explicitly selected new species load before battle');
  assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.getItem('last-city-profile-v03')).companions),{'0':'owl','1':selectedSpecies});
  if(process.env.COMPANION_QA)await page.screenshot({path:process.env.COMPANION_QA+'-lobby.jpg',quality:89});
  await click(page.locator('.lc-companion-picker [data-page="home"]'));
  if(config)await page.setViewportSize({width:844,height:390});
  await click(page.locator('#lobby [data-action="play"]'));
  await page.waitForFunction(()=>time>1&&modernRenderer?.info().riggedHeroes===10&&!$('artScene').hidden,null,{timeout:120000});
  const visible=(id,species)=>page.waitForFunction(({id,species})=>modernRenderer?.info().partyFoxStats?.companions?.some(v=>v.id==='fox-'+id&&v.species===species),{id,species},{timeout:45000});
  await visible(1,selectedSpecies);
  assert.equal(await page.evaluate(()=>classicFoxParty.foxes[1].species),selectedSpecies);
  if(process.env.COMPANION_QA)await page.screenshot({path:process.env.COMPANION_QA+'-selected-match.jpg',quality:89});
  if(config&&process.argv.includes('--move-check')){
   const box=await page.locator('#stick').boundingBox(),cdp=await page.context().newCDPSession(page);
   assert.ok(box,'touch joystick visible');
   const initial=await page.evaluate(()=>({hx:player.x,hy:player.y,px:classicFoxParty.foxes[1].x,py:classicFoxParty.foxes[1].y}));
   const x=Math.round(box.x+box.width*.5),y=Math.round(box.y+box.height*.5);
   await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y,id:5}]});
   await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x+Math.round(box.width*.31),y:y-Math.round(box.height*.26),id:5}]});
   try{
    const moving=await page.waitForFunction(({hx,hy,px,py,species})=>{
     const f=classicFoxParty.foxes[1],h=Math.hypot(player.x-hx,player.y-hy),p=Math.hypot(f.x-px,f.y-py);
     const clip=modernRenderer.info().partyFoxStats.companions.find(a=>a.id==='fox-1'&&a.species===species)?.clip;
     return h>65&&p>30&&['run','walk'].includes(clip)&&{hero:h,pet:p,clip};
    },{...initial,species:selectedSpecies},{timeout:25000});
    console.log('Touch locomotion',await moving.jsonValue());
    if(process.env.COMPANION_QA)await page.screenshot({path:process.env.COMPANION_QA+'-moving.jpg',quality:91});
   }finally{await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});}
  }
  await page.evaluate(()=>{
   const original=modernRenderer.render;
   window.summonRenderProbe=null;
   modernRenderer.render=function(world,v,...args){
    const expected='fox-'+(player.team*5+player.i);
    if(pet.summoned&&v.partyFoxes?.some(x=>x.id===expected&&x.x===pet.x&&x.y===pet.y)){
     window.summonRenderProbe={native:v.partyFoxes.filter(x=>x.id===expected).map(x=>x.species),
      legacy:v.poses.filter(x=>x.key?.startsWith('p'+(player.team*5+player.i)+':')).map(x=>x.key),
      singleton:!!v.fox};
    }
    return original.call(this,world,v,...args);
   };
  });
  if(config)await click(page.locator('#stage [data-skill="pet"]'));else await page.keyboard.press('e');
  await page.waitForFunction(()=>pet.summoned);
  await visible(1,selectedSpecies);
  assert.deepEqual(await page.evaluate(()=>visiblePartyFoxes.filter(x=>x.id==='fox-1').map(x=>[x.species,Boolean(x.summon)||x.x===pet.x])),[[selectedSpecies,true]]);
  const frame=await page.waitForFunction(()=>window.summonRenderProbe);
  if(process.env.COMPANION_QA)await page.screenshot({path:process.env.COMPANION_QA+'-summon.jpg',quality:92});
  assert.deepEqual(await frame.jsonValue(),{native:[selectedSpecies],legacy:[],singleton:false},'the chosen native summon must not overlap with the old model');
  await page.evaluate(()=>devSwitchHero(0,true));
  await visible(0,'fox');
  assert.equal(await page.evaluate(()=>classicFoxParty.foxes[0].species),'fox');
  if(process.env.COMPANION_QA)await page.screenshot({path:process.env.COMPANION_QA+'-legacy-selection-match.jpg',quality:89});
  const match=await page.evaluate(()=>({heroes:heroes.length,rigs:modernRenderer.info().riggedHeroes,pets:modernRenderer.info().partyFoxStats}));
  assert.equal(match.heroes,10);assert.equal(match.rigs,10);
  assert.ok(match.pets.pool<=10);
  assert.deepEqual([...new Set(modelRequests.map(u=>path.basename(u)))].sort(),[selectedFile]);
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify({test:'Classic selectable companion real match',touch:config,...match}));
 }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);server.close();process.exitCode=1});
