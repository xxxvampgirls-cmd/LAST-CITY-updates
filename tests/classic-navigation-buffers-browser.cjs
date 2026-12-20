const {chromium}=require('playwright-core'),assert=require('node:assert/strict'),fs=require('node:fs'),crypto=require('node:crypto'),path=require('node:path');
const candidate=process.env.CLASSIC_NAV_CANDIDATE_INDEX||path.join(__dirname,'../arena/index.html');
const original=process.env.CLASSIC_NAV_BASE_INDEX;
const modes=(process.argv[2]||'alt').split(',');
const host=process.env.TEST_CLASSIC_URL||'https://last-city-arena.onrender.com';
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--no-sandbox','--enable-unsafe-swiftshader','--disable-dev-shm-usage'],proxy:process.env.HTTPS_PROXY?{server:process.env.HTTPS_PROXY}:undefined});
 try{
 const page=await b.newPage({ignoreHTTPSErrors:true});
 let current=original;
 await page.route(u=>u.origin===host&&u.pathname==='/',r=>r.fulfill({path:current,contentType:'text/html; charset=utf-8'}));
 await page.addInitScript(()=>{window.requestAnimationFrame=()=>0;let seed=137;Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);});
 if(process.env.CLASSIC_VENDOR)await page.route(/^https:\/\/cdn\.jsdelivr\.net\/npm\/(?:babylonjs|babylonjs-loaders)@9\.39\.0\//,r=>r.fulfill({path:path.join(process.env.CLASSIC_VENDOR,new URL(r.request().url()).pathname.split('/').pop()),contentType:'text/javascript',headers:{'access-control-allow-origin':'*'}}));
 const outputs={};
 for(const mode of modes){
  current=mode==='base'?original:candidate;
  if(!current)throw Error('Set CLASSIC_NAV_BASE_INDEX to compare a baseline');
  await page.goto(host+'/?v=gameplay-172-1&gpu=0',{waitUntil:'domcontentloaded',timeout:55000});
  await page.waitForFunction(()=>typeof findRoute==='function'&&typeof lineClear==='function'&&typeof window.ClassicHeroDrive?.reset==='function');
  const batch=await page.evaluate(()=>{
   const output=[];
   for(let map=0;map<5;map++){
    let seed=9181;const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);Math.random=random;
    want3D=false;soundOn=false;mapPick=map;selected=0;begin('classic',1,false,true);
    const q=[];
    for(let i=0;i<96;i++){
      const p=along(paths[i%3],.12+random()*.76),range=i%3===0?1000:210;
      q.push([p,{x:p.x+(random()-.5)*range,y:p.y+(random()-.5)*range},[10,18,24,32,null][i%5]]);
    }
    for(let i=0;i<24;i++){const t=towers[i%towers.length],p=along(paths[t.lane],.2+random()*.6);q.push([{x:p.x,y:p.y},t,[10,18,24,32][i%4]]);}
    let result=[],samples=[],bufferAllocs=0;
    const typed=window.Float64Array;
    window.Float64Array=new Proxy(typed,{construct(target,args){if(args[0]===Math.ceil(S/28)**2)bufferAllocs++;return Reflect.construct(target,args);}});
    function once(save){
     const first=navExpanded, orig=towers[0].hp;let n=0,t0=performance.now(),fast=0;
     for(const [a,z,size] of q){if(n%2===0)towers[0].hp=orig;else towers[0].hp=0;const r=findRoute(a,z,size);if(lineClear(a,z))fast++;if(save)result.push([r,fast]);n++;}
     towers[0].hp=orig;samples.push(performance.now()-t0);return navExpanded-first;
    }
    let expanded;try{expanded=once(true);}finally{window.Float64Array=typed;}
    for(let i=0;i<5;i++)once(false);
    output.push({name:M.name,expanded,samples,result,bufferAllocs});
   }
   return output;
  });
  if(mode==='alt'||process.env.ASSERT_BUFFER_REUSE)assert.ok(batch.every(x=>x.bufferAllocs<=1),'A* allocates a fresh cost array on repeated search');
  assert.equal(batch.reduce((n,x)=>n+x.result.length,0),600);
  const hash=crypto.createHash('sha256').update(JSON.stringify(batch.map(x=>[x.expanded,x.result]))).digest('hex');
  outputs[mode]??=[];outputs[mode].push({hash,batch:batch.map(({name,expanded,samples,result,bufferAllocs})=>({name,expanded,samples,bufferAllocs,n:result.length,empty:result.filter(x=>!x[0].length).length}))});
  console.log(JSON.stringify({mode,...outputs[mode].at(-1)}));
 }
 if(outputs.base&&outputs.alt){
  for(const x of [...outputs.base,...outputs.alt])assert.equal(x.hash,outputs.base[0].hash);
  console.log('PASS exact routes, expansion counts and sight checks');
 }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
