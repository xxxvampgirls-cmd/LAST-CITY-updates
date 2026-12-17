const fs=require('fs');const path=require('path'),root=path.resolve(__dirname,'../arena');
const server=require('http').createServer((req,res)=>{
 const f=path.resolve(root,'.'+decodeURI(req.url.split('?')[0]||'/').replace(/^\/$/,'/index.html'));
 if(!f.startsWith(root+path.sep)||!fs.existsSync(f)){res.writeHead(404);return res.end()}
 res.setHeader('Content-Type',({js:'text/javascript',mjs:'text/javascript',html:'text/html',css:'text/css',glb:'model/gltf-binary',png:'image/png'})[f.split('.').pop()]||'application/octet-stream');
 fs.createReadStream(f).on('error',()=>res.destroy()).pipe(res)
}).listen(8740,'127.0.0.1');server.unref()
const {chromium}=require('playwright-core');
(async()=>{
let [url='http://127.0.0.1:8740/?gpu=0&worldAudit',id='world',w=1280,h=720]=process.argv.slice(2)
const browser=await chromium.launch({channel:process.platform==='win32'?'msedge':undefined,headless:true,args:['--enable-unsafe-swiftshader','--no-first-run','--disable-frame-rate-limit','--disable-gpu-vsync']})
try{
const p=await browser.newPage({viewport:{width:+w,height:+h},ignoreHTTPSErrors:false,hasTouch:+w<1000})
p.on('pageerror',e=>console.log('ERR',e.message));p.on('console',m=>{if(['warning','error'].includes(m.type())) console.log(m.text().slice(0,125))});p.on('requestfailed',r=>console.log('FAIL',r.url().slice(0,110),r.failure().errorText))
await p.goto(url,{timeout:90000,waitUntil:'domcontentloaded'})
await p.waitForTimeout(1400);await p.screenshot({path:id+'-home.jpg'})
console.log(await p.evaluate(()=>[document.title,window.LAST_CITY_TEST?.version,typeof begin,document.body.innerText.slice(0,180)]))
await p.evaluate(()=>begin('classic',1))
await p.waitForFunction(()=>LAST_CITY_TEST.state().time>1,null,{timeout:120000}); await p.waitForTimeout(1000)
fs.writeFileSync(id+'-bounds.json',JSON.stringify(await p.evaluate(()=>window.classicFootprints||[])));fs.writeFileSync(id+'-layout.json',JSON.stringify(await p.evaluate(()=>{const w=worldForRender();return JSON.parse(JSON.stringify(w,(k,v)=>['geometry','built','target','owner','lastHit','focus'].includes(k)?undefined:v))})));
const routes=await p.evaluate(()=>{
 const results=[];
 for(const start of [paths[1][1],paths[1].at(-2)])for(const goal of [...camps,...bosses,...river.bridges]){
  const target=goal.home||goal;
  const steps=findRoute(start,target);
  const end=steps.at(-1);
  if(!end||Math.hypot(end.x-target.x,end.y-target.y)>32)results.push([goal.name,start.x,end?.x]);
 }
 return {unreachable:results,valid:validate(),heroes:heroes.length};
});
console.log('paths',JSON.stringify(routes));
if(!routes.valid||routes.unreachable.length||routes.heroes!==10)throw Error('Unreachable objectives');
require('node:child_process').execFileSync(process.execPath,[path.join(__dirname,'citadel-routes.cjs'),id],{stdio:'inherit'});
const cdp=await browser.newBrowserCDPSession();
const info=await cdp.send('SystemInfo.getInfo');console.log('gpu',info.gpu.devices.map(d=>[d.deviceString,d.vendorString,d.driverVersion]));
await p.evaluate(()=>{act('pet');document.querySelector('#frameRate').value='120'});
await p.waitForFunction(()=>modernRenderer.info().foxVisible);
for(const [name,zoom,spin] of [['hero',1,false],['world',0,false],['rotate',.06,true],['field',.76,true]]){
 await p.evaluate(z=>setCameraGoal(z),zoom);
 await p.waitForTimeout(1800);
 console.log(name,await p.evaluate(async spin=>{
  const f=[],s=performance.now();let prev=s;
  while(prev-s<3500){
   await new Promise(requestAnimationFrame);
   const n=performance.now();if(spin)orbit+=(n-prev)*.001;prev=n;
   const m=modernRenderer.info();
   if(m.renderedFrames!==window.lastRendered){f.push(n);window.lastRendered=m.renderedFrames}
  }
  const stats=modernRenderer.info(),times=f.slice(1).map((t,i)=>t-f[i]).sort((a,b)=>a-b),low=times.slice(-Math.ceil(times.length/100));
  return {heap:Math.round(performance.memory.usedJSHeapSize/1048576),backend:stats.api,count:f.length,fps:Math.round(10000*(f.length-1)/(f.at(-1)-f[0]))/10,p95:times[Math.floor(times.length*.95)],p99:times[Math.floor(times.length*.99)],low:1000*low.length/low.reduce((a,b)=>a+b,0),resolution:stats.resolution,draw:stats.drawCalls,tri:Math.round(stats.activeIndices/3),cpu:stats.cpu,gpu:stats.gpuMs,lods:stats.foliageLevels}
 },spin));
 await p.screenshot({path:id+'-'+name+'.jpg'})
}
}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})



