const {chromium}=require('playwright-core'),assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
(async()=>{
 const variant=process.argv[2],suite=process.argv[3];
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--no-sandbox','--enable-unsafe-swiftshader','--disable-dev-shm-usage'],proxy:process.env.CLASSIC_PROXY?{server:process.env.CLASSIC_PROXY}:undefined});
 const origin=process.env.TEST_CLASSIC_URL||'http://127.0.0.1:8080';
 const matrixSeed=Number(process.env.CLASSIC_SIEGE_SEED||137);
 const cases=suite==='fixture'?[[0,1,1],[0,1,2],[0,1,3],[3,1,1],[3,1,2],[3,1,3]]:Array.from({length:10},(_,i)=>[Math.floor(i/2),i%2,matrixSeed]);
 try{
 const page=await browser.newPage({ignoreHTTPSErrors:true,viewport:{width:1280,height:760}});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(()=>{window.requestAnimationFrame=()=>0;Object.defineProperty(performance,'now',{value:()=>0});let initSeed=137;Math.random=()=>((initSeed=(Math.imul(initSeed,1664525)+1013904223)>>>0)/4294967296);});
 if(variant)await page.route(origin+'/?v=siege-cover1&gpu=0',r=>r.fulfill({path:path.resolve(variant+'.html'),contentType:'text/html;charset=utf-8'}));
 if(process.env.CLASSIC_VENDOR_DIR)await page.route(/^https:\/\/cdn\.jsdelivr\.net\/npm\/(?:babylonjs|babylonjs-loaders)@9\.39\.0\//,r=>{const f=path.resolve(process.env.CLASSIC_VENDOR_DIR,new URL(r.request().url()).pathname.split('/').pop());return fs.existsSync(f)?r.fulfill({path:f,contentType:'text/javascript',headers:{'access-control-allow-origin':'*'}}):r.continue()});
 await page.goto(origin+'/?v=siege-cover1&gpu=0',{waitUntil:'domcontentloaded',timeout:50000});
 await page.waitForFunction(()=>typeof bot==='function'&&typeof window.ClassicHeroDrive?.reset==='function'&&!!document.querySelector('#lobby button'),null,{timeout:35000});
 for(const [map,team,seed] of cases){
  const r=await page.evaluate(({map,team,seed,suite})=>{
   let x=seed>>>0;
   Math.random=()=>((x=(Math.imul(x,1664525)+1013904223)>>>0)/4294967296);
   soundOn=false;mode='classic';selected=team*5;$('side').value=String(team);finish=()=>{};inMatch=true;reset(map);
   side=team;player=heroes[selected];paused=over=menuOpen=exitOpen=rotateBlocked=false;keys={};want3D=false;
   const keep=bases[1];
   if(suite==='fixture'){
    for(const t of towers)if(t.team===1&&t.lane===1)t.hp=0;
    for(const h of heroes)if(h.team===0&&h.lane===1)Object.assign(h,along(paths[1],.94+(h.i===4?.025:0)));
    for(const h of heroes)if(h.team===1){h.hp=0;h.resp=12+seed*2;}
    const decoy=heroes[5];Object.assign(decoy,along(paths[1],.82-.01*seed),{hp:decoy.max,resp:0});
    keep.hp=550;nextWave=11;keys.d=true;keys.w=true;
   }
   const dt=suite==='fixture'?1/60:.05, cap=suite==='fixture'?600:3600;
   let hp=bases.map(b=>b.hp);const marks=[[],[]],opens=[null,null],switches=[],seen={};let towerContact=0;
   let th=towers.map(t=>t.hp);
   const orig=bot;let eligible=0,nearEligible=0,switchedNear=0,held=0;
   bot=function(h,dt){
    const targetKeep=bases[1-h.team];
    const positioned=h.aiPlan?.type==='fight'&&h.aiPlan.target===targetKeep&&alive(targetKeep)&&!towerProtected(targetKeep)&&D(h,targetKeep)<=basicAttackRange(h,targetKeep)&&lineClear(h,targetKeep)&&(!h.aiNext||time>=h.aiNext);
    const near=positioned&&heroes.some(z=>z.team!==h.team&&alive(z)&&D(h,z)<=h.spec.range*.82&&lineClear(h,z));
    if(positioned)eligible++;if(near)nearEligible++;
    const out=orig(h,dt);if(positioned&&h.aiPlan?.target===targetKeep)held++;if(near&&h.aiPlan?.target?.kind==='hero')switchedNear++;return out;
   };
   try{
    while(!over&&time<cap){
     if(suite==='fixture'&&time>2.5)keys={};
     update(dt);
     for(let j=0;j<2;j++){if(opens[j]===null&&!towerProtected(bases[j]))opens[j]=time;if(bases[j].hp<hp[j])marks[j].push(time);hp[j]=bases[j].hp}
     for(let j=0;j<towers.length;j++){if(towers[j].hp<th[j])towerContact++;th[j]=towers[j].hp;}
     if(suite==='fixture')for(const h of heroes)if(h.team===0&&h.lane===1){const k=h.aiPlan?.target?.kind||h.aiPlan?.type||'-';if(seen[h.i]!==k&&switches.length<16){seen[h.i]=k;switches.push([+time.toFixed(2),h.i,k,Math.round(D(h,keep))]);}}
    }
   }finally{bot=orig;}
   const gap=m=>Math.max(0,...m.slice(1).map((x,j)=>x-m[j]));
   return {map,name:MAPS[map].name,team,seed,winner:hp[1]<=0?0:hp[0]<=0?1:null,time:+time.toFixed(2),hp,keepContacts:marks.map(m=>m.length),gaps:marks.map(m=>+gap(m).toFixed(2)),open:opens.map(t=>t==null?null:+t.toFixed(2)),towers:towers.filter(t=>t.hp<=0).length,towerContact,eligible,nearEligible,switchedNear,held,switches};
  },{map,team,seed,suite});
  if(suite!=='fixture')assert.notEqual(r.winner,null,JSON.stringify(r));
  console.log(JSON.stringify(r));
 }
 assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
