/* Tests the real lobby, mobile controls, progress and preview layout using the game engine.
   Deterministic fixture places targets; attacks and touches use their actual visible inputs. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {chromium}=require('playwright-core');
const root=path.resolve(process.argv[2]||path.join(__dirname,'..'),'arena'),dir=process.env.CLASSIC_SHOTS;
const MIME={html:'text/html',js:'text/javascript',mjs:'text/javascript',css:'text/css',glb:'model/gltf-binary',webp:'image/webp',png:'image/png'};
const server=http.createServer((q,r)=>{
 const pathname=new URL(q.url,'http://localhost').pathname;
 const f=path.resolve(root,'.'+decodeURIComponent(pathname==='/'?'/index.html':pathname));
 if(!f.startsWith(root+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile()){r.writeHead(404);r.end();return}
 r.setHeader('content-type',MIME[f.split('.').pop()]||'application/octet-stream');fs.createReadStream(f).pipe(r);
});
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM||undefined,args:['--no-sandbox','--enable-unsafe-swiftshader']});
 try{
  const isBaseline=process.env.CLASSIC_BASELINE==='1';
  const p=await browser.newPage({viewport:{width:932,height:430},isMobile:true,hasTouch:true});
  const error=[];p.on('pageerror',e=>error.push(e.message));
  const vendor=process.env.CLASSIC_VENDOR;
  if(vendor)await p.route('https://cdn.jsdelivr.net/npm/**',r=>{
   const f=path.join(vendor,new URL(r.request().url()).pathname.split('/').at(-1));
   return fs.existsSync(f)?r.fulfill({path:f,contentType:'application/javascript'}):r.continue();
  });
  const url='http://127.0.0.1:'+server.address().port+'/?gpu=0';
  await p.goto(url,{waitUntil:'domcontentloaded'});
  await p.locator('.lc-roster-strip [data-hero="0"]').tap();
  const snapshot=async name=>{if(dir){fs.mkdirSync(dir,{recursive:true});await p.screenshot({path:path.join(dir,name+'.png')});}};
  if(dir)await p.locator(".lc-preview.model-ready").waitFor({state:"visible",timeout:16000}).catch(()=>{});
  await snapshot(isBaseline?'lobby-before':'lobby-after');
  if(isBaseline)await p.locator('#lobby [data-action="play"]').first().tap();
  else await p.locator('#lobby .lc-guide-entry').tap();
  await p.waitForFunction(()=>!assetLoading&&inMatch&&time>0.2&&modernRenderer?.renderedFrames>2,null,{timeout:100000});
  if(!isBaseline)await p.locator('#lcGuide').waitFor({state:'visible'});
  await snapshot(isBaseline?'match-before':'match-after');
  if(process.env.CLASSIC_SAMPLE_MS){
   const sample=await p.evaluate(async duration=>{
    const a=[];let t=performance.now();const start=t;
    while(t-start<duration){const next=await new Promise(requestAnimationFrame);if(next>t){a.push(next-t);t=next;}}
    a.sort((x,y)=>x-y);
    const slow=a.slice(-Math.max(1,Math.ceil(a.length*.01)));
    return {frames:a.length,meanFPS:1000*a.length/(t-start),p95ms:a[Math.floor(a.length*.95)],
      low1FPS:1000*slow.length/slow.reduce((s,x)=>s+x,0),backend:modernRenderer.info().api,drawCalls:modernRenderer.info().drawCalls};
   },Number(process.env.CLASSIC_SAMPLE_MS));
   console.log('Mobile-emulated performance:',JSON.stringify(sample));if(process.env.CLASSIC_SAMPLE_ONLY==='1')return;
  }
  if(isBaseline)return;
  const stage=async x=>p.waitForFunction(x=>document.getElementById('stage').dataset.guideStage===x,x,{timeout:12000});
  await stage('move');
  // Pointer held on joystick is the same touch movement as on a phone.
  const joy=await p.locator('#stick').boundingBox();
  assert.ok(joy,'visible joystick');
  const c=await p.context().newCDPSession(p),x=joy.x+joy.width/2,y=joy.y+joy.height/2;
  await c.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y,id:7}]});
  await c.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x+31,y:y-30,id:7}]});
  await stage('attack');
  await c.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  // Install a deterministic live enemy target near the hero, but still use the real button to hit it.
  await p.evaluate(()=>{
   devBots=true;player.cd=0;
   const q=minions.find(m=>m.team!==side),spot=nearestFree({x:player.x+42,y:player.y-10});
   if(!q)throw Error('live enemy wave missing');Object.assign(q,spot,{hp:200,max:200});
   if(D(q,player)>95)throw Error('bad target fixture');
  });
  await p.locator('[data-skill=hit]').tap();await stage('ability');
  await p.locator('[data-skill=ult]').tap();await stage('gold');
  await p.evaluate(()=>{
   loot.push({x:player.x,y:player.y,tx:player.x,ty:player.y,ox:player.x,oy:player.y,born:time-1,value:8,seed:1,tier:'camp'});
  });
  await stage('tower');
  await p.locator('#lcGuideShop').tap();await p.locator('#shop').waitFor({state:'visible'});
  await p.locator('[data-action=closeShop]').tap();await p.locator('#lcGuide').waitFor({state:'visible'});
  await p.evaluate(()=>{
   const q=towers.find(t=>t.team!==side&&t.rank===2);
   const spot=[0,1,2,3,4,5,6,7].map(k=>({x:q.x+52*Math.cos(k*Math.PI/4),y:q.y+52*Math.sin(k*Math.PI/4)})).find(z=>free(z.x,z.y,heroRadius(player))&&lineClear(z,q));
   if(!spot)throw Error('tower fixture inaccessible');
   Object.assign(player,spot);player.cd=0;player.dashMotion=null;clearAttack();lockAttack(q);
  });
  await p.locator('[data-skill=hit]').tap();await stage('completed');
  await snapshot('match-guide-complete');
  assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('last-city-profile-v03')).tutorial),'complete');
  await p.reload({waitUntil:'domcontentloaded'});
  assert.equal(await p.locator('#lobby .lc-guide-entry').count(),0);
  await p.locator('#lobby .lc-v2-menu [data-page=setup]').tap();
  await p.getByRole('button',{name:'Первый матч с подсказками',exact:true}).waitFor({state:'visible'});
  assert.deepEqual(error,[]);
  console.log('first-match: mobile touch, true hit, ultimate, collectible gold, shop, tower, save/replay');
 }finally{await browser.close();server.close()}
})().catch(e=>{server.close();console.error(e);process.exit(1)});
