/* Real Classic 5×5 WebGL. Nearby quiet owners are a deterministic gameplay fixture. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {chromium}=require('playwright-core');
const root=path.resolve(__dirname,'../arena'),vendor=process.env.CLASSIC_VENDOR;
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.png':'image/png','.glb':'model/gltf-binary','.webp':'image/webp','.zip':'application/zip','.jpg':'image/jpeg','.mp3':'audio/mpeg','.svg':'image/svg+xml'};
const server=http.createServer((req,res)=>{
 const f=path.resolve(root,'.'+new URL(req.url,'http://localhost').pathname.replace(/^\/$/,'/index.html'));
 if(!f.startsWith(root+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile()){res.writeHead(404);return res.end();}
 res.setHeader('Content-Type',types[path.extname(f)]||'application/octet-stream');fs.createReadStream(f).pipe(res);
});
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--no-sandbox','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
 try{
  const page=await browser.newPage({viewport:{width:844,height:390},isMobile:true,hasTouch:true}),errors=[];
  page.on('pageerror',e=>errors.push(String(e)));
  if(vendor)await page.route('https://**/*',r=>{
   const f=path.join(vendor,new URL(r.request().url()).pathname.split('/').pop());
   return fs.existsSync(f)?r.fulfill({path:f,contentType:'text/javascript'}):r.abort();
  });
  await page.goto('http://127.0.0.1:'+server.address().port+'/?gpu=0&quality=low&petDefault=fox',{waitUntil:'domcontentloaded'});
  await page.locator('#lobby [data-action="play"]').tap();
  await page.waitForFunction(()=>window.LAST_CITY_TEST&&inMatch&&time>=.25&&modernRenderer?.info().riggedHeroes===10,null,{timeout:120000});
  for(const extra of ['cat','owl']){
   const state=await page.evaluate(extra=>{
    devBots=true;devMotionSpeed=0;
    const a=player,b=heroes.find(h=>h!==a&&h.team===a.team),id=h=>h.team*5+h.i;
    const spot=[.22,.24,.25,.26,.27,.29,.31].map(f=>along(paths[1],side?1-f:f)).find(q=>
     free(q.x,q.y-27,heroRadius(a))&&free(q.x,q.y+27,heroRadius(b))&&free(q.x-40,q.y,foxBodyRadius));
    if(!spot)throw Error('no calm legal paired fixture');
    Object.assign(a,{x:spot.x,y:spot.y-27,angle:0,walk:0,flash:0,castUntil:0,strikeEnd:0,swing:0,companionSpecies:'fox'});
    Object.assign(b,{x:spot.x,y:spot.y+27,angle:0,walk:0,flash:0,castUntil:0,strikeEnd:0,swing:0,companionSpecies:extra});
    pet.summoned=false;classicFoxParty.reset();
    for(const h of heroes)if(h!==a&&h!==b&&h.team===side)h.walk=time+70;
    const pair=()=>classicFoxParty.foxes.filter(f=>[id(a),id(b)].includes(f.ownerId));
    let peak=0,interaction=0,busy=0;
    for(let i=0;i<1400;i++){
     update(.04);
     const q=pair();
     if(q.some(f=>f.social)){interaction++;peak=Math.max(peak,...q.map(f=>f.social?.weight||0));}
     if(stableFoxOwners[id(a)].socialBusy||stableFoxOwners[id(b)].socialBusy)busy++;
     if(q.length===2&&q.every(f=>f.social&&f.social.weight>.80)&&q.some(f=>f.social.partner===id(a))){
       return {heroA:id(a),heroB:id(b),species:q.map(f=>f.species),poses:q.map(f=>f.social.pose),time,
         pair:q.map(f=>f.id),positions:q.map(f=>[f.x,f.y]),otherSocial:classicFoxParty.foxes.filter(f=>f.social&&!q.includes(f)).length};
     }
    }
    throw Error('pair did not greet in an actual fixed-tick match; '+JSON.stringify({peak,interaction,busy,owners:[id(a),id(b)].map(i=>stableFoxOwners[i]),pets:pair().map(f=>[f.species,f.state,f.x,f.y,f.speed,f.ownerSpeed,f.social])}));
   },extra);
   assert.ok(state.species.includes('fox')&&state.species.includes(extra));assert.equal(state.otherSocial,0);
   assert.ok((extra==='owl'?['scan','ear-twitch']:['play-bow','sniff']).includes(state.poses[state.species.indexOf(extra)]));
   await page.waitForFunction(state=>{
    const entries=modernRenderer?.info()?.partyFoxStats?.companions||[];
    return entries.filter(c=>c.social&&state.pair.includes(c.id)).length===2;
   },state,{timeout:25000});
   const clips=await page.evaluate(pair=>modernRenderer.info().partyFoxStats.companions.filter(p=>pair.includes(p.id)),state.pair);
   assert.ok(clips.some(c=>c.species===extra&&(extra==='owl'?c.clip==='idle_alt':['assist','eat'].includes(c.clip))),JSON.stringify(clips));
   if(process.env.CLASSIC_SOCIAL_SHOTS)await page.screenshot({path:path.join(process.env.CLASSIC_SOCIAL_SHOTS,'social-fox-'+extra+'.jpg'),type:'jpeg'});
   const end=await page.evaluate(({heroA,pair})=>{
    const a=heroes[heroA];a.strikeEnd=time+.8;
    update(.04);return {active:classicFoxParty.foxes.filter(f=>pair.includes(f.id)&&f.social).length,heroes:heroes.length,opponents:classicFoxParty.foxes.filter(f=>f.social&&f.team!==side).length};
   },state);
   assert.deepEqual(end,{active:0,heroes:10,opponents:0});
   console.log(extra+' + fox',JSON.stringify({state,clips,end}));
  }
  assert.deepEqual(errors,[]);
 }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);server.close();process.exitCode=1});
