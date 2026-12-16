const fs=require('fs');const path=require('path'),root=path.resolve(__dirname,'../arena');
const server=require('http').createServer((req,res)=>{
 const f=path.resolve(root,'.'+decodeURI(req.url.split('?')[0]||'/').replace(/^\/$/,'/index.html'));
 if(!f.startsWith(root+path.sep)||!fs.existsSync(f)){res.writeHead(404);return res.end()}
 res.setHeader('Content-Type',({js:'text/javascript',mjs:'text/javascript',html:'text/html',css:'text/css',glb:'model/gltf-binary',png:'image/png'})[f.split('.').pop()]||'application/octet-stream');
 fs.createReadStream(f).on('error',()=>res.destroy()).pipe(res)
}).listen(8729,'127.0.0.1');server.unref()
const {chromium}=require('playwright-core');
(async()=>{
const [id='classic-soak-'+Date.now()]=process.argv.slice(2),url='http://127.0.0.1:8729/?gpu=1&native=1',w=1920,h=1080
const browser=await chromium.launch({channel:process.platform==='win32'?'msedge':undefined,headless:true,args:['--enable-unsafe-swiftshader','--no-first-run','--disable-frame-rate-limit','--disable-gpu-vsync']})
try{
const p=await browser.newPage({viewport:{width:+w,height:+h},ignoreHTTPSErrors:false,hasTouch:+w<1000})
const failures=[];p.on('pageerror',e=>{failures.push(e.message);console.log('ERR',e.message)});p.on('console',m=>{if(['warning','error'].includes(m.type())) console.log(m.text().slice(0,125))});p.on('requestfailed',r=>console.log('FAIL',r.url().slice(0,110),r.failure().errorText))
await p.goto(url,{timeout:90000,waitUntil:'domcontentloaded'})
await p.waitForTimeout(1400);await p.screenshot({path:id+'-home.jpg'})
console.log(await p.evaluate(()=>[document.title,window.LAST_CITY_TEST?.version,typeof begin,document.body.innerText.slice(0,180)]))
await p.evaluate(()=>begin('classic',1))
await p.waitForFunction(()=>time>1&&modernRenderer?.info().foxClips===13,null,{timeout:90000});
const cdp=await p.context().newCDPSession(p);
await p.evaluate(()=>{
 document.querySelector('#frameRate').value='120';
 const tick=update;
 window.telemetry={frames:[],last:performance.now(),ticks:0,foxtime:0,shots:0,clips:new Set(),modes:[],matches:[],fxPeak:0};
 const m=telemetry;
 let frameStart=null;
 BABYLON.EngineStore.LastCreatedScene.onAfterRenderObservable.add(()=>{
    const t=performance.now();
    if(frameStart!==null&&inMatch&&!assetLoading&&!over)m.frames.push(t-frameStart);
    frameStart=assetLoading||over?null:t
 });
 update=dt=>{
  tick(dt);
  if(!inMatch||paused||assetLoading||over)return;
  if(!pet.summoned&&alive(player))act('pet');
  if(alive(player))bot(player,dt);
  m.foxtime+=pet.summoned?dt:0;
  m.fxPeak=Math.max(m.fxPeak,fx.length);
 };
 function measure(t){
   const delta=t-m.last;m.last=t;

   if(over){
    m.matches.push({time,score,bases:bases.map(b=>b.hp)});
    reset(0)
   }
   if(!assetLoading&&modernRenderer){
    const phase=Math.floor(time/30)%4;
    if(phase===1||phase===2)orbit+=delta*.00036;
    cameraGoal=[.78,1,.04,.68][phase];
   }
   requestAnimationFrame(measure)
 }
 requestAnimationFrame(measure)
});
const start=Date.now();
const results=fs.createWriteStream(id+'.ndjson',{flags:'wx'});
let total=0,elapsed=0;
for(let i=0;Date.now()-start<1800000||i===0;i++){
 await p.waitForTimeout(30000);
 const m=await p.evaluate(()=>{
  const s=modernRenderer.info(),m=telemetry,frames=m.frames.splice(0).sort((a,b)=>a-b);
  const avg=a=>a.reduce((x,y)=>x+y,0)/a.length;
  return {hist:frames.reduce((h,v)=>{const t=Math.round(v*10);h[t]=(h[t]||0)+1;return h},{}),time,score,resolution:s.resolution,mode:cameraZoom,api:s.api,frames:frames.length,mean:1000/avg(frames),low:1000/avg(frames.slice(-Math.ceil(frames.length*.01))),p95:frames[Math.floor(frames.length*.95)],p99:frames[Math.floor(frames.length*.99)],max:frames.at(-1),draw:s.drawCalls,meshes:s.activeMeshes,triangles:s.activeIndices/3,anim:s.animations,cache:s.cachedGeometryMiB,foxtime:m.foxtime,fox:pet.state,visible:s.foxVisible,teleports:pet.teleports||0,heroes:heroes.length,bots:!devBots,minions:minions.length,towers:towers.filter(alive).length,shots:towers.reduce((n,t)=>n+(t.shotCount||0),0),fx:m.fxPeak,matches:m.matches}
 });
 const mem=await cdp.send('Runtime.getHeapUsage');
 total+=m.frames;elapsed+=1000*m.frames/m.mean;
 results.write(JSON.stringify({...m,seconds:(Date.now()-start)/1000,heap:mem.usedSize/1048576})+'\n');
 if(i<4||i%10===0)await p.screenshot({path:id+'-'+i+'.jpg'});
}
results.end();
console.log('Mean fps',1000*total/elapsed,'frames',total);
if(failures.length||!total)throw Error('Soak failed');
}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})



