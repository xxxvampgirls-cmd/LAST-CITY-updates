const fs=require('fs'),{chromium}=require('playwright-core'),assert=require('node:assert/strict');
const path=require('path'),root=path.resolve(__dirname,'../arena');
const server=require('http').createServer((req,res)=>{
 const f=path.resolve(root,'.'+decodeURI(req.url.split('?')[0]||'/').replace(/^\/$/,'/index.html'));
 if(!f.startsWith(root+path.sep)||!fs.existsSync(f)){res.writeHead(404);return res.end()}
 res.setHeader('Content-Type',({js:'text/javascript',mjs:'text/javascript',html:'text/html',css:'text/css',glb:'model/gltf-binary',png:'image/png'})[f.split('.').pop()]||'application/octet-stream');
 fs.createReadStream(f).on('error',()=>res.destroy()).pipe(res)
}).listen(8721,'127.0.0.1');server.unref()

;(async()=>{
 const browser=await chromium.launch({channel:process.platform==='win32'?'msedge':undefined,args:['--enable-unsafe-swiftshader','--no-first-run']});
 try{
 for(const touch of [false,true]){
  const id=touch?'phone':'desktop',errors=[];
  const p=await browser.newPage({viewport:touch?{width:844,height:390}:{width:1280,height:720},hasTouch:touch,isMobile:touch});
  p.on('pageerror',e=>{if(errors.length<4){errors.push(e.message);console.log(e.stack?.slice(0,400))}});
  p.on('console',m=>{if(['warning','error'].includes(m.type()))console.log(m.text().slice(0,140))});
  await p.goto(process.env.CLASSIC_URL||'http://127.0.0.1:8721/',{timeout:90000});
  if(process.env.CI)await p.evaluate(()=>{document.getElementById('classicQuality').value='Low'});
  await p.evaluate(()=>begin('classic',1));
  await p.waitForFunction(()=>time>1&&modernRenderer?.info().roninMetrics?.clips===26,null,{timeout:90000});
  const result=await p.evaluate(async()=>{
   const scene=BABYLON.EngineStore.LastCreatedScene;
   const inspect=()=>heroes.map(h=>{
    const id=h.team*5+h.i,r=scene.getTransformNodeByName('custom-hero-'+id);
    return [id,r?.isEnabled(),r?.getChildMeshes().find(m=>m.skeleton)?.skeleton.bones.length];
   });
   const first=inspect(),frames=[],start=performance.now();let last=start;
   while(last-start<2500){await new Promise(requestAnimationFrame);let t=performance.now();frames.push(t-last);last=t}
   return {first,fps:1000*frames.length/(last-start),heap:performance.memory?.usedJSHeapSize,load:start,groups:scene.animationGroups.length}
  });
  console.log(id,result);
  await p.screenshot({path:'cast-'+id+'.jpg'});
  assert.equal(result.first.filter(r=>r[2]===17).length,8);
  assert.deepEqual(errors,[]);
  await p.close();
 }
 }finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
