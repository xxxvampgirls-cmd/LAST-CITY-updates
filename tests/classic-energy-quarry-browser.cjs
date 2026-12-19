const {chromium}=require('playwright-core'),assert=require('node:assert/strict'),http=require('node:http'),path=require('node:path'),fs=require('node:fs');
const root=path.resolve(__dirname,'../arena'),vendor=process.env.CLASSIC_VENDOR;
const mime={'.html':'text/html;charset=utf-8','.mjs':'text/javascript','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.webp':'image/webp','.png':'image/png','.glb':'model/gltf-binary'};
const server=http.createServer((req,res)=>{
 const u=new URL(req.url,'http://localhost'),file=path.resolve(root,'.'+(u.pathname==='/'?'/index.html':u.pathname));
 if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404).end();return}
 res.setHeader('content-type',mime[path.extname(file)]||'application/octet-stream');
 const range=/^bytes=(\d+)-(\d+)$/.exec(req.headers.range||'');
 if(range&&file.endsWith('.zip')){
  const size=fs.statSync(file).size,start=+range[1],end=+range[2];
  if(end>=size||start>end){res.writeHead(416).end();return}
  res.writeHead(206,{'Content-Range':'bytes '+start+'-'+end+'/'+size,'Content-Length':end-start+1});
  return fs.createReadStream(file,{start,end}).pipe(res);
 }
 fs.createReadStream(file).pipe(res);
});
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const b=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--no-sandbox','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
 try{
 const measurements=[];
 for(const on of [false,true]){
  const p=await b.newPage({viewport:{width:844,height:390},isMobile:true,hasTouch:true,reducedMotion:'reduce'}),errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  if(vendor)await p.route('https://cdn.jsdelivr.net/**',r=>{
   const f=path.join(vendor,new URL(r.request().url()).pathname.split('/').pop());
   return fs.existsSync(f)?r.fulfill({path:f,contentType:'text/javascript'}):r.continue();
  });
  await p.addInitScript(()=>localStorage.setItem('last-city-profile-v03',JSON.stringify({map:0,menuDance:false})));
  await p.goto('http://127.0.0.1:'+server.address().port+'/?gpu=0&quality=low'+(on?'':'&quarry=off'),{waitUntil:'domcontentloaded'});
  await p.locator('#skipIntro').tap({timeout:1400}).catch(()=>{});
  await p.locator('#lobby [data-action="play"]').tap();
  await p.waitForFunction(()=>!assetLoading&&active3D&&modernRenderer?.info().customHeroAssets===10,null,{timeout:120000,polling:350}).catch(async e=>{console.error(await p.evaluate(()=>[assetLoading,babylonFailed,$('assetStep')?.textContent,modernRenderer?.info()?.customHeroAssets]));throw e});
  const result=await p.evaluate(async()=>{
   const {livingCampEntrance}=await import('/classic-living-camps.mjs?v=reactor1-quarry1');
   const {energyQuarryAnchors}=await import('/classic-energy-quarry.mjs?v=1');
   window.quarryActors=jungleList().filter(z=>z.kind==='camp'&&z.name==='Энергоголем');
   devBots=true;devMotionSpeed=0;guide=null;partyFoxOn=false;
   const world=modernWorld,road=energyQuarryAnchors(world,new Set(),livingCampEntrance);
   const access=[];
   for(const z of quarryActors){
    const h=z.home||z,a=livingCampEntrance(world,z);
    for(const side of [-1,1]){
     const t=a+side*.6,at=d=>({x:h.x+Math.cos(t)*d,y:h.y+Math.sin(t)*d}),from=nearestFree(at(125),heroRadius(player));
     const target=[39,43,49,55].map(at).find(p=>free(p.x,p.y,heroRadius(player)))||nearestFree(at(47),heroRadius(player));
     const walker={...player,...from,navPath:null},path=findRoute(walker,target);
     let chained=path.length>0;
     for(const step of path){chained&&=direct(walker,step);for(let k=0;k<100&&D(walker,step)>2;k++)move(walker,step,12);}
     access.push({outcome:chained&&D(walker,target)<2.5,range:Math.round(D(walker,h)),points:path.map(p=>[Math.round(p.x),Math.round(p.y)])});
    }
   }
   return {camp:modernRenderer.info().campArt,golem:modernRenderer.info().energyGolemLoaded,access,
    potential:Array.from(road.entries()).map(([z,r])=>[z.owner,Math.round(D(z,r)),Math.round(r.r)])};
  });
  console.log(on?'quarry':'baseline',JSON.stringify(result));
  if(on){assert.equal(result.camp.energyQuarries,2);assert.equal(result.camp.energyQuarryRocks,2);}else assert.equal(result.camp.energyQuarries,0);
  assert.equal(result.golem,true);assert.equal(result.access.length,4);
  assert.ok(result.access.every(a=>a.outcome&&a.range<61),JSON.stringify(result.access));
  for(let i=0;i<2;i++){
   await p.evaluate(i=>{
    const z=quarryActors[i];reviveJungle(z);
    inspectCreatureCamera(z,'close');cameraZoom=cameraGoal=.78;cam.x=z.x;cam.y=z.y;
   },i);
   await p.waitForTimeout(650);
   if(process.env.CLASSIC_QUARRY_SCREENSHOTS)await p.screenshot({path:process.env.CLASSIC_QUARRY_SCREENSHOTS+'/'+(on?'quarry':'baseline')+'-'+i+'.png'});
  }
  const life=await p.evaluate(async()=>{
   const z=quarryActors[0],out=[],before=loot.length;
   hit(player,z,999);
   const waits=z.resp-time;
   out.push(waits,loot.length-before,loot.slice(before).reduce((s,x)=>s+x.value,0),z.hp);
   time=z.resp-.01;update(.02);
   out.push(z.hp,z.resp<=time);
   await new Promise(r=>requestAnimationFrame(r));
   return out;
  });
  console.log(on?'quarry':'baseline','lifecycle',JSON.stringify(life));
  assert.deepEqual(life,[24,5,40,0,130,true]);
  assert.deepEqual(errors,[]);
  measurements.push(result);
  await p.close();
 }
 assert.deepEqual(measurements[0].access,measurements[1].access,'quarry art changed navigation');
 }finally{await b.close();server.close();}
})().catch(e=>{console.error(e);server.close();process.exitCode=1});
