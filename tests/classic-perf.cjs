const fs=require('fs');const path=require('path'),root=path.resolve(__dirname,'../arena');
const server=require('http').createServer((req,res)=>{
 const f=path.resolve(root,'.'+decodeURI(req.url.split('?')[0]||'/').replace(/^\/$/,'/index.html'));
 if(!f.startsWith(root+path.sep)||!fs.existsSync(f)){res.writeHead(404);return res.end()}
 res.setHeader('Content-Type',({js:'text/javascript',mjs:'text/javascript',html:'text/html',css:'text/css',glb:'model/gltf-binary',png:'image/png'})[f.split('.').pop()]||'application/octet-stream');
 fs.createReadStream(f).on('error',()=>res.destroy()).pipe(res)
}).listen(8740,'127.0.0.1');server.unref()
const {chromium}=require('playwright-core');
(async()=>{
const [api='webgpu']=process.argv.slice(2),id=api+'-'+Date.now(),w=1920,h=1080,url='http://127.0.0.1:8740/?native=1&gpu='+(api==='webgl'?0:1)
const browser=await chromium.launch({channel:process.platform==='win32'?'msedge':undefined,headless:true,args:['--enable-unsafe-swiftshader','--no-first-run','--disable-frame-rate-limit','--disable-gpu-vsync']})
try{
const p=await browser.newPage({viewport:{width:+w,height:+h},ignoreHTTPSErrors:false,hasTouch:+w<1000})
p.on('pageerror',e=>console.log('ERR',e.message));p.on('console',m=>{if(['warning','error'].includes(m.type())) console.log(m.text().slice(0,125))});p.on('requestfailed',r=>console.log('FAIL',r.url().slice(0,110),r.failure().errorText))
await p.goto(url,{timeout:90000,waitUntil:'domcontentloaded'})
await p.waitForTimeout(1400);await p.screenshot({path:id+'-home.jpg'})
console.log(await p.evaluate(()=>[document.title,window.LAST_CITY_TEST?.version,typeof begin,document.body.innerText.slice(0,180)]))
await p.evaluate(()=>begin('classic',1))
await p.waitForFunction(()=>LAST_CITY_TEST.state().time>1,null,{timeout:120000}); await p.waitForTimeout(1000)
const cdp=await browser.newBrowserCDPSession();
const info=await cdp.send('SystemInfo.getInfo');console.log('gpu',info.gpu.devices.map(d=>[d.deviceString,d.vendorString,d.driverVersion]));
await p.evaluate(()=>{act('pet');document.querySelector('#frameRate').value='120'});
await p.waitForFunction(()=>modernRenderer.info().foxVisible);
for(const [name,zoom,spin] of [['hero',1,false],['world',0,false],['rotate',.06,true],['field',.76,true]]){
 await p.evaluate(z=>setCameraGoal(z),zoom);
 await p.waitForTimeout(1800);
 console.log(name,await p.evaluate(async spin=>{
  const f=[],scene=BABYLON.EngineStore.LastCreatedScene;
  let prev=performance.now();
  const sample=scene.onAfterRenderObservable.add(()=>{
   const n=performance.now();if(spin)orbit+=(n-prev)*.001;prev=n;f.push(n)
  });
  await new Promise(resolve=>setTimeout(resolve,8000));
  scene.onAfterRenderObservable.remove(sample);
  const stats=modernRenderer.info(),times=f.slice(1).map((t,i)=>t-f[i]).sort((a,b)=>a-b),low=times.slice(-Math.ceil(times.length/100));
  return {backend:stats.api,count:f.length,fps:Math.round(10000*(f.length-1)/(f.at(-1)-f[0]))/10,p95:times[Math.floor(times.length*.95)],p99:times[Math.floor(times.length*.99)],low:1000*low.length/low.reduce((a,b)=>a+b,0),resolution:stats.resolution,draw:stats.drawCalls,tri:Math.round(stats.activeIndices/3),cpu:stats.cpu,gpu:stats.gpuMs,lods:stats.foliageLevels}
 },spin));
 await p.screenshot({path:id+'-'+name+'.jpg'})
}
}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})



