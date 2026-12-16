const fs=require('fs'),{chromium}=require('playwright-core'),assert=require('node:assert/strict');
const path=require('path'),root=path.resolve(__dirname,'../arena');
const server=require('http').createServer((req,res)=>{
 const f=path.resolve(root,'.'+decodeURI(req.url.split('?')[0]||'/').replace(/^\/$/,'/index.html'));
 if(!f.startsWith(root+path.sep)||!fs.existsSync(f)){res.writeHead(404);return res.end()}
 res.setHeader('Content-Type',({js:'text/javascript',mjs:'text/javascript',html:'text/html',css:'text/css',glb:'model/gltf-binary',png:'image/png'})[f.split('.').pop()]||'application/octet-stream');
 fs.createReadStream(f).on('error',()=>res.destroy()).pipe(res)
}).listen(8728,'127.0.0.1');server.unref()

;(async()=>{
 const browser=await chromium.launch({channel:process.platform==='win32'?'msedge':undefined,args:['--enable-unsafe-swiftshader','--no-first-run']});
 try{
 const p=await browser.newPage({viewport:{width:800,height:520}});
 const errors=[];p.on('pageerror',e=>{console.log(e.message);errors.push(e.message)});
 await p.goto('http://127.0.0.1:8728/character-studio.html',{timeout:120000});
 for(let i=0;i<16;i++){
  if(i)await p.selectOption('#model',{index:i});
  await p.waitForFunction(()=>document.querySelector('#clip').options.length>0,null,{timeout:35000}).catch(async()=>{throw Error(await p.innerText('#status'))});
  const n=await p.locator('#clip option').count();
  console.log(i,await p.innerText('#info'));
  assert.equal(n,i<9?33:i<11?26:i===11?13:6);
  await p.selectOption('#clip',{index:1});
  await p.waitForTimeout(300);
  await p.screenshot({path:'studio-'+i+'.jpg'});
  await p.evaluate(async()=>{
   const el=document.querySelector('#clip');
   for(let i=0;i<el.options.length;i++){
    el.selectedIndex=i;el.dispatchEvent(new Event('change'));
    await new Promise(requestAnimationFrame);
    const g=BABYLON.EngineStore.LastCreatedScene.animationGroups.find(g=>g.isStarted);
    if(!g)throw Error('no playback '+i);
    g.goToFrame((g.from+g.to)/2);await new Promise(requestAnimationFrame)
   }
  });
 }
 assert.deepEqual(errors,[]);
 }finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
