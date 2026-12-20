const {chromium}=require('playwright-core'),path=require('node:path'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM,proxy:{server:process.env.CLASSIC_PROXY},args:['--no-sandbox','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
 try{
 const p=await b.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true,ignoreHTTPSErrors:true});
 const errors=[];p.on('pageerror',e=>errors.push(e.message));
 if(process.env.CLASSIC_VENDOR_DIR)await p.route(/^https:\/\/cdn\.jsdelivr\.net\/npm\/(?:babylonjs|babylonjs-loaders)@9\.39\.0\//,r=>r.fulfill({path:path.resolve(process.env.CLASSIC_VENDOR_DIR,new URL(r.request().url()).pathname.split('/').pop()),contentType:'text/javascript',headers:{'access-control-allow-origin':'*'}}));
 if(process.env.GUIDE_INDEX_OVERRIDE)await p.route('https://last-city-arena.onrender.com/?v=guide-forward1*',r=>r.fulfill({path:path.resolve(process.env.GUIDE_INDEX_OVERRIDE),contentType:'text/html; charset=utf-8'}));
 await p.goto('https://last-city-arena.onrender.com/?v=guide-forward1&quality=low&gpu=0'+(process.env.GUIDE_TEST_HERO==='5'?'&hero=5':''),{waitUntil:'domcontentloaded',timeout:55000});
 await p.waitForFunction(()=>typeof begin==='function'&&!!document.querySelector('.lc-roster-strip'));
 await p.locator('#lobby [data-action="guide"]:visible').first().tap();
 await p.waitForFunction(()=>inMatch&&!assetLoading&&active3D&&modernRenderer?.info().riggedHeroes===10&&time>.2&&!$('lcGuide').hidden,null,{timeout:120000});
 const read=()=>p.evaluate(()=>{
  const label=$('lcGuideTarget').hidden?null:$('lcGuideTarget').dataset.label;
  const w=guideAim?.at, e=w?project3(w.x,w.y,0):null, a=project3(player.x,player.y,0);
  const box=Object.fromEntries(['lcGuide','lcGuideTarget','stick','hitBtn'].filter(id=>$(id)).map(id=>{const x=$(id).getBoundingClientRect();return [id,[x.left,x.top,x.right,x.bottom].map(Math.round)];}));
  const s=$('stick').getBoundingClientRect();return {stage:guide.state.stage,label,title:$('lcGuideTitle').textContent,text:$('lcGuideText').textContent,time,
    dist:w?D(player,w):null,forwardGap:w?((closestF(w,paths[player.lane]) - closestF(player,paths[player.lane]))*(side?-1:1)*pathlen(paths[player.lane])):null,x:player.x,y:player.y,hp:player.hp,distance:guide.state.distance,box,marker:e?[e.x-a.x,e.y-a.y]:null,stick:[s.left+s.width/2,s.top+s.height/2,s.width],nearest:minions.filter(x=>x.team!==side&&alive(x)).reduce((n,x)=>Math.min(n,D(player,x)),Infinity)};
 });
 let f=await read(); console.log('started',JSON.stringify(f));assert.equal(f.stage,'move');
 const c=await p.context().newCDPSession(p);
 let gapChecks=0;
 for(let i=0;i<9&&['move','attack'].includes(f.stage);i++){
  const [x,y,w]=f.stick,[dx,dy]=f.marker??[0,-1],m=Math.hypot(dx,dy)||1;
  await c.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{id:1,x,y}]});
  await c.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{id:1,x:x+w*.39*dx/m,y:y+w*.39*dy/m}]});
  await p.waitForFunction(x=>time>=x+.34,f.time,{timeout:10000});
  await c.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  f=await read();
  console.log('step',i,JSON.stringify(f));
  if(f.stage==='attack'&&['За миньонами','Вперёд по линии'].includes(f.label)){gapChecks++;assert.ok(f.forwardGap>28,'fallback points back or stops instead of leading forward: '+f.forwardGap);}
 }
 console.log('errors',JSON.stringify(errors));
 assert.deepEqual(errors,[]);assert.ok(gapChecks>=3,'missing first-attack fallback observations');console.log('PASS first-match lane guide');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
