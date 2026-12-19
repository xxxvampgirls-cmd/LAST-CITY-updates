const { chromium, devices } = require('playwright-core'), assert = require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const root=path.resolve(__dirname,'../arena');
const mime={'.html':'text/html;charset=utf-8','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.glb':'model/gltf-binary','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml'};
const server=http.createServer((req,res)=>{
 const pathname=new URL(req.url,'http://127.0.0.1').pathname;
 const file=path.resolve(root,'.'+(pathname==='/'?'/index.html':pathname));
 if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404).end();return;}
 res.setHeader('content-type',mime[path.extname(file)]||'application/octet-stream');
 fs.createReadStream(file).on('error',()=>res.destroy()).pipe(res);
});
(async () => {
 let b;
 try {
 if(!process.env.CLASSIC_TEST_URL)await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const base=process.env.CLASSIC_TEST_URL||('http://127.0.0.1:'+server.address().port+'/');
 b=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--no-sandbox','--enable-unsafe-swiftshader']});
 for(const fallback of [false,true]){
  const p=await b.newPage({...devices['Pixel 7'],viewport:{width:844,height:390}}), errors=[];
  p.on('pageerror', e=>errors.push(e.message));
  if(fallback)await p.route(/energygolem\.glb\.gz/, r=>r.fulfill({status:404}));
  await p.addInitScript(()=>localStorage.setItem('last-city-profile-v03',JSON.stringify({map:0})));
  await p.goto(new URL('/?gpu=0&quality=low',base).href,{waitUntil:'domcontentloaded',timeout:60000});
  await p.locator('#skipIntro').tap({timeout:1600}).catch(()=>{});
  await p.locator('button.lc-v2-play').tap({timeout:30000});
  await p.waitForFunction(()=>!assetLoading&&active3D&&modernRenderer?.info().customHeroAssets===10,null,{timeout:90000});
  const info=await p.evaluate(async()=>{
   devMotionSpeed=0;partyFoxOn=false;guide=null;
   const z=jungleList().find(z=>z.kind==='camp'&&z.name==='Энергоголем');
   reviveJungle(z);inspectCreatureCamera(z,'close');cameraZoom=1;cam.x=z.x;cam.y=z.y;
   await new Promise(resolve=>{let f=modernRenderer.renderedFrames;const tick=()=>modernRenderer.renderedFrames>=f+5?resolve():requestAnimationFrame(tick);requestAnimationFrame(tick)});
   return [modernRenderer.info().energyGolemLoaded,modernRenderer.monsterInfo(z)];
  });
  console.log(JSON.stringify(info));assert.equal(info[0],!fallback);
  assert.match(info[1].model,fallback?/Классическая GLB/:/Энергоголем/);
  if(!fallback)assert.equal(info[1].clips.length,8);
  if(process.env.CLASSIC_QA_SCREENSHOTS)await p.screenshot({path:process.env.CLASSIC_QA_SCREENSHOTS+'/'+(fallback?'legacy':'current')+'.png'});
  if(!fallback){ const stages=await p.evaluate(async()=>{ const z=jungleList().find(x=>x.kind==='camp'&&x.name==='Энергоголем'); const wait=async()=>{let f=modernRenderer.renderedFrames;await new Promise(r=>{const task=()=>modernRenderer.renderedFrames>=f+2?r():requestAnimationFrame(task);requestAnimationFrame(task)})}; const snap=()=>modernRenderer.monsterInfo(z).clip; const out=[]; hit(player,z,5); await wait(); out.push(snap()); time+=.25; z.swing=time+.34; await wait(); out.push(snap()); time+=.50; const before=loot.length; hit(player,z,999); await wait(); out.push(snap(),z.resp-time,loot.length-before,loot.slice(before).reduce((n,c)=>n+c.value,0),z.hp); time=z.resp-.01; update(.02); await wait(); out.push(snap(),z.hp); return out; }); console.log(stages); assert.deepEqual(stages,['jungle-HitReaction','jungle-Attack','jungle-Death',24,5,40,0,'jungle-Respawn',130]); }
  assert.deepEqual(errors,[]);
  await p.close();
 }
 }finally{await b?.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
