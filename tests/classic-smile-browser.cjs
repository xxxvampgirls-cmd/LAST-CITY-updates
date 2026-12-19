/* Real gallery, persisted selection, 5x5 companions and animated quiet greeting. */
const assert=require('node:assert/strict'),fs=require('node:fs'),http=require('node:http'),path=require('node:path');
const {chromium}=require('playwright-core');
const root=path.resolve(__dirname,'../arena');
const mime={html:'text/html',js:'text/javascript',mjs:'text/javascript',css:'text/css',webp:'image/webp',svg:'image/svg+xml',glb:'model/gltf-binary',mp3:'audio/mpeg'};
const server=http.createServer((req,res)=>{
 const p=new URL(req.url,'http://localhost').pathname,f=path.resolve(root,'.'+(p==='/'?'/index.html':p));
 if(!f.startsWith(root+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile()){res.writeHead(404).end();return}
 res.setHeader('content-type',mime[f.split('.').at(-1)]||'application/octet-stream');fs.createReadStream(f).pipe(res);
});
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const b=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--no-sandbox','--enable-unsafe-swiftshader']});
 try{
  const p=await b.newPage({viewport:{width:390,height:720},hasTouch:true,isMobile:true}),errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  await p.addInitScript(()=>localStorage.setItem('last-city-profile-v03',JSON.stringify({hero:1,map:0,companions:{0:'panda',1:'fox'}})));
  await p.goto((process.env.CLASSIC_GATE||'http://127.0.0.1:'+server.address().port)+'/?gpu=0',{waitUntil:'domcontentloaded'});
  await p.locator('.lc-v2-companion').tap();
  await p.locator('[data-companion=smile]').tap();
  await p.waitForFunction(()=>{
   const s=BABYLON.EngineStore.Instances.flatMap(e=>e.scenes).find(s=>s.metadata?.classicPetGallery==='smile');
   return s?.skeletons[0]?.bones.length===12&&s.getActiveMeshes().data.some(m=>m?.isEnabled()&&m.name==='smile_LOD0');
  },null,{timeout:40000});
  assert.match(await p.locator('[data-companion=smile]').innerText(),/Улыбашка/);
  if(process.env.SMILE_SHOTS)await p.locator('[data-pet-preview]').screenshot({path:process.env.SMILE_SHOTS+'/smile-gallery.png'});
  await p.locator('.lc-companion-picker [data-page=home]').tap();
  await p.setViewportSize({width:844,height:390});
  await p.locator('#lobby [data-action=play]').tap();
  await p.waitForFunction(()=>time>.25&&modernRenderer?.info().riggedHeroes===10&&modernRenderer?.info().partyFoxStats?.companions?.some(c=>c.species==='smile'),null,{timeout:90000});
  const pair=await p.evaluate(()=>{
   devBots=true;devMotionSpeed=0;
   const a=player,b=heroes.find(h=>h!==a&&h.team===a.team),id=h=>h.team*5+h.i;
   const spot=[.22,.24,.25,.26,.27,.29,.31].map(f=>along(paths[1],side?1-f:f)).find(q=>free(q.x,q.y-27,heroRadius(a))&&free(q.x,q.y+27,heroRadius(b))&&free(q.x-40,q.y,foxBodyRadius));
   if(!spot)throw Error('no calm legal paired fixture');
   const move=(h,y)=>Object.assign(h,{x:spot.x,y,angle:0,walk:0,flash:0,castUntil:0,strikeEnd:0,swing:0});
   move(a,spot.y-27);move(b,spot.y+27);
   pet.summoned=false;classicFoxParty.reset();
   for(const h of heroes)if(h!==a&&h!==b&&h.team===side)h.walk=time+70;
   for(let i=0;i<1400;i++){
    update(.04);
    const pets=classicFoxParty.foxes.filter(f=>[id(a),id(b)].includes(f.ownerId));
    if(pets.length===2&&pets.every(f=>f.social?.weight>.8)){
     return pets.map(f=>({species:f.species,pose:f.social.pose,id:f.id}));
    }
   }
   throw Error('No quiet greeting');
  });
  assert.deepEqual(pair.map(f=>f.species).sort(),['panda','smile']);
  assert.equal(pair.find(f=>f.species==='smile').pose,'greet');
  await p.waitForFunction(()=>modernRenderer.info().partyFoxStats.companions.some(c=>c.species==='smile'&&c.clip==='offer'&&c.social),null,{timeout:30000});
  const state=await p.evaluate(()=>modernRenderer.info().partyFoxStats.companions.filter(c=>c.social));
  assert.equal(state.find(c=>c.species==='panda')?.clip,'wave');
  if(process.env.SMILE_SHOTS)await p.screenshot({path:process.env.SMILE_SHOTS+'/smile-ponchik-match.png'});
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify({pair,rendered:state,errors}));
 }finally{await b.close();server.close();}
})().catch(e=>{console.error(e);server.close();process.exitCode=1});
