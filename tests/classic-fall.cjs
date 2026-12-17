const fs=require('fs'),{chromium}=require('playwright-core'),assert=require('node:assert/strict');
const path=require('path'),root=path.resolve(__dirname,'../arena');
const server=require('http').createServer((req,res)=>{
 const f=path.resolve(root,'.'+decodeURI(req.url.split('?')[0]||'/').replace(/^\/$/,'/index.html'));
 if(!f.startsWith(root+path.sep)||!fs.existsSync(f)){res.writeHead(404);return res.end()}
 res.setHeader('Content-Type',({js:'text/javascript',mjs:'text/javascript',html:'text/html',css:'text/css',glb:'model/gltf-binary',png:'image/png'})[f.split('.').pop()]||'application/octet-stream');
 fs.createReadStream(f).on('error',()=>res.destroy()).pipe(res)
}).listen(8793,'127.0.0.1');server.unref()

;(async()=>{
 const browser=await chromium.launch({channel:process.platform==='win32'?'msedge':undefined,args:['--enable-unsafe-swiftshader','--no-first-run']});
 try{
 const p=await browser.newPage({viewport:{width:1280,height:720}});
 p.on('pageerror',e=>{console.error(e);process.exitCode=1});
 p.on('console',m=>{if(['error','warning'].includes(m.type()))console.log(m.text().slice(0,150))});
 await p.goto(process.env.CLASSIC_URL||'http://127.0.0.1:8793/?gpu=0',{timeout:120000});
 await p.evaluate(()=>begin('classic',1));
 await p.waitForFunction(()=>time>1,null,{timeout:90000});
 console.log(await p.evaluate(()=>[player.name,modernRenderer.info().roninAction]));

 const id=process.argv[2]||'fall';
 await p.evaluate(()=>{
  devGod=true;setCameraGoal(.91);
  const z=camps.find(o=>/Скарабей/.test(o.name));
  window.victim=z;
  Object.assign(z,{x:player.x+45,y:player.y-40,hp:160,home:{x:player.x+45,y:player.y-40}});
 });
 await p.waitForTimeout(1000);
 await p.evaluate(()=>{
   window.actor=BABYLON.EngineStore.LastCreatedScene.transformNodes.find(n=>n.name==='jungle-juk'&&Math.hypot(n.position.x-victim.x,n.position.z-victim.y)<15);
   if(!actor)throw Error('beetle missing');
   hit(player,victim,5000);
 });
 await p.waitForTimeout(680);
 await p.screenshot({path:id+'-beetle.jpg'});
 await p.waitForFunction(()=>!actor.isEnabled(),null,{timeout:6000});
 await p.evaluate(()=>victim.resp=time);
 await p.waitForFunction(()=>actor.isEnabled()&&actor.getChildMeshes().some(m=>m.visibility>.9));
 await p.evaluate(()=>{
  window.fort=towers.find(t=>t.rank===2&&t.team!==player.team);
  Object.assign(player,{x:fort.x-78,y:fort.y+72});
  returnCamera();setCameraGoal(.74);
 });
 await p.waitForTimeout(1300);
 await p.evaluate(()=>hit(player,fort,9000));
 await p.waitForTimeout(390);await p.screenshot({path:id+'-break.jpg'});
 await p.waitForTimeout(1550);await p.screenshot({path:id+'-ruin.jpg'});
 const result=await p.evaluate(()=>[fort.hp,obstacleRadius(fort),fx.filter(f=>f.destruction).length]);
 console.log(result);assert.deepEqual(result,[0,18,0]);
 }finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
