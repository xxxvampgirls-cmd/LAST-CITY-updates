const fs=require('fs'),{chromium}=require('playwright-core'),assert=require('node:assert/strict');
const path=require('path'),root=path.resolve(__dirname,'../arena');
const server=require('http').createServer((req,res)=>{
 const f=path.resolve(root,'.'+decodeURI(req.url.split('?')[0]||'/').replace(/^\/$/,'/index.html'));
 if(!f.startsWith(root+path.sep)||!fs.existsSync(f)){res.writeHead(404);return res.end()}
 res.setHeader('Content-Type',({js:'text/javascript',mjs:'text/javascript',html:'text/html',css:'text/css',glb:'model/gltf-binary',png:'image/png'})[f.split('.').pop()]||'application/octet-stream');
 fs.createReadStream(f).on('error',()=>res.destroy()).pipe(res)
}).listen(8773,'127.0.0.1');server.unref()

;(async()=>{
 const browser=await chromium.launch({channel:process.platform==='win32'?'msedge':undefined,args:['--enable-unsafe-swiftshader','--no-first-run']});
 try{
 const p=await browser.newPage({viewport:{width:1280,height:720}});
 p.on('pageerror',e=>console.log('ERROR',e.stack?.slice(0,300)));
 p.on('console',m=>{if(['error','warning'].includes(m.type()))console.log(m.text().slice(0,150))});
 await p.goto('http://127.0.0.1:8773/',{timeout:120000});
 await p.waitForFunction(()=>document.querySelector('.showhome .lc-model')?.style.visibility==='visible',null,{timeout:120000});
 await p.waitForTimeout(2700);
 for(const [width,height] of [[1280,720],[844,390],[390,844]]){
  await p.setViewportSize({width,height});await p.waitForTimeout(550);
  await p.screenshot({path:'party-'+width+'.jpg'});
  assert.ok(await p.evaluate(()=>['.lc2-battle','.lc-model','.quick'].every(k=>{
   const r=document.querySelector(k).getBoundingClientRect();
   return r.width>0&&r.height>0&&r.top>=-1&&r.bottom<=innerHeight+1&&r.left>=-1&&r.right<=innerWidth+1
  })));
  console.log(width,await p.evaluate(()=>[document.body.scrollHeight,document.body.scrollWidth,document.querySelector('.lc2-battle').getBoundingClientRect().top,BABYLON.EngineStore.LastCreatedScene?.meshes.length]))
 }
 await p.setViewportSize({width:1280,height:720});
 await p.click('.lc2-battle');await p.waitForFunction(()=>time>1,null,{timeout:110000});
 await p.screenshot({path:'party-match.jpg'});
 console.log(await p.evaluate(()=>[player.name,time,modernRenderer.info().api]));
 }finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
