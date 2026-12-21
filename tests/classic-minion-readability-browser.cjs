/* Controlled real Sakura match: render the same minion collision on both builds. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {chromium}=require('playwright-core');
const root=path.resolve(__dirname,'../arena');
const mime={'.html':'text/html; charset=utf-8','.js':'application/javascript','.mjs':'application/javascript',
 '.css':'text/css','.glb':'model/gltf-binary','.webp':'image/webp','.png':'image/png','.mp3':'audio/mpeg'};
const srv=http.createServer((req,res)=>{
 const name=path.resolve(root,'.'+new URL(req.url,'http://localhost').pathname.replace(/^\/$/,'/index.html'));
 if(!name.startsWith(root+path.sep)||!fs.existsSync(name)||!fs.statSync(name).isFile()){res.writeHead(404);return res.end()}
 res.setHeader('Content-Type',mime[path.extname(name)]||'application/octet-stream');fs.createReadStream(name).pipe(res);
});
(async()=>{
 await new Promise(r=>srv.listen(0,'127.0.0.1',r));
 try{
  const samples=[];
  for(const name of (process.env.MINION_VARIANT?[process.env.MINION_VARIANT]:['off','on'])){
   const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--no-sandbox','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
   try{
   const page=await browser.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true,deviceScaleFactor:1});
   const errors=[];page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
   if(process.env.CLASSIC_VENDOR)await page.route('https://**/*',r=>{
    const x=path.join(process.env.CLASSIC_VENDOR,new URL(r.request().url()).pathname.split('/').pop());
    return fs.existsSync(x)?r.fulfill({path:x,contentType:'application/javascript'}):r.abort();
   });
   await page.addInitScript(()=>{
    let seed=76129;Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
   });
   await page.goto(new URL('/?gpu=0&minionRead='+name,'http://127.0.0.1:'+srv.address().port).href,{waitUntil:'domcontentloaded'});
   await page.waitForFunction(()=>typeof update==='function');
   await page.evaluate(()=>{window.testStep=update;update=()=>{};mapPick=0;});
   await page.locator('#lobby [data-action="play"]').tap({timeout:60000});
   await page.waitForFunction(()=>modernRenderer?.info().riggedHeroes===10&&!$('artScene').hidden,null,{timeout:100000});
   const clash=await page.evaluate(()=>{
    let pair;
    for(let i=0;i<1500;i++){
     testStep(.04);
     const m=minions.filter(u=>u.kind==='minion'&&u.lane===1&&u.hp>0);
     for(const a of m){
      if(a.team!==0||a.hp>=a.max)continue;
      const b=m.find(b=>b.team===1&&Math.hypot(b.x-a.x,b.y-a.y)<131);
      if(b){pair=[a,b];break}
     }
     if(pair)break;
    }
    if(!pair)throw Error('No real mid-lane minion collision happened within 60 seconds.');
    const [a,b]=pair,c={x:(a.x+b.x)/2,y:(a.y+b.y)/2};
    cameraFree=true;cameraZoom=cameraGoal=.95;cameraFocus=c;cam=c;
    return {map:M.name,time,first:[a.hp,b.hp],sides:[a.team,b.team],
      views:pair.map(u=>[Math.round(u.x),Math.round(u.y)]),original:modelStats.minion,valid:validate()};
   });
   assert.equal(clash.map,'Сад сакуры');assert.deepEqual(clash.sides,[0,1]);
   assert(clash.first[0]<72&&clash.first[0]>0);
   assert(clash.first[1]>0&&clash.original>100&&clash.valid);
   await page.waitForTimeout(900);
   const render=await page.evaluate(()=>{
    const info=modernRenderer.info(),teams=[0,1].map(t=>BABYLON.EngineStore.LastCreatedScene.meshes.filter(m=>
      m.name.startsWith('cached-m'+t+':')&&m.isEnabled()&&m.thinInstanceCount>0));
    return {rigs:info.riggedHeroes,draws:teams.map(a=>a.length),
     instances:teams.map(a=>a.reduce((n,m)=>n+m.thinInstanceCount,0)),
     triangles:teams.map(a=>a.reduce((n,m)=>n+m.getTotalIndices()/3*m.thinInstanceCount,0)),
     vertices:teams.map(a=>a[0]?.getTotalVertices()),gameWidth:document.documentElement.clientWidth,
     renderFrame:info.renderedFrames};
   });
   assert.deepEqual(errors,[]);assert.equal(render.rigs,10);
   assert(render.draws.every(x=>x>0)&&render.instances.every(x=>x>0));
   assert.equal(render.gameWidth,844);
   if(process.env.MINION_SHOTS)await page.screenshot({path:path.join(process.env.MINION_SHOTS,name+'.jpg'),timeout:60000});
   samples.push({name,clash,render});console.log(JSON.stringify(samples.at(-1)));
   }finally{await browser.close()}
  }
  if(samples.length===1)return;
  const [off,on]=samples;
  assert.deepEqual(on.clash,off.clash);
  assert.deepEqual(on.render.draws,off.render.draws);
  assert.deepEqual(on.render.instances,off.render.instances);
  // Sakura keeps team paint without adding detached floor geometry.
  assert.deepEqual(on.render.triangles,off.render.triangles);
  assert.deepEqual(on.render.vertices,off.render.vertices);
 }finally{srv.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
