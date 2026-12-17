const fs=require('fs'),{chromium}=require('playwright-core'),assert=require('node:assert/strict');
const path=require('path'),root=path.resolve(__dirname,'../arena');
const server=require('http').createServer((req,res)=>{
 const f=path.resolve(root,'.'+decodeURI(req.url.split('?')[0]||'/').replace(/^\/$/,'/index.html'));
 if(!f.startsWith(root+path.sep)||!fs.existsSync(f)){res.writeHead(404);return res.end()}
 res.setHeader('Content-Type',({js:'text/javascript',mjs:'text/javascript',html:'text/html',css:'text/css',glb:'model/gltf-binary',png:'image/png'})[f.split('.').pop()]||'application/octet-stream');
 fs.createReadStream(f).on('error',()=>res.destroy()).pipe(res)
}).listen(8772,'127.0.0.1');server.unref()

;(async()=>{
 const browser=await chromium.launch({channel:process.platform==='win32'?'msedge':undefined,args:['--enable-unsafe-swiftshader','--no-first-run']});
 try{
 const p=await browser.newPage({viewport:{width:1280,height:720}});
 p.on('pageerror',e=>console.log('ERROR',e.stack?.slice(0,300)));
 p.on('console',m=>{if(['error','warning'].includes(m.type()))console.log(m.text().slice(0,150))});
 await p.goto('http://127.0.0.1:8772/',{timeout:120000});
 await p.evaluate(()=>begin('classic',1));
 await p.waitForFunction(()=>time>1,null,{timeout:90000});
 console.log(await p.evaluate(()=>[player.name,modernRenderer.info().roninAction]));
 await p.evaluate(()=>{
  const tower=towers.find(t=>t.team!==player.team&&!towerProtected(t));
  window.focusTower=tower;
  player.hp=player.max=9000;
  for(let a=0;a<6.28;a+=.1){
   const q={x:tower.x+95*Math.cos(a),y:tower.y+95*Math.sin(a)};
   if(free(q.x,q.y)&&lineClear(tower,q)&&!hidden(q)){Object.assign(player,q);break}
  }
  tower.angle=Math.atan2(player.y-tower.y,player.x-tower.x)+Math.PI;
  act('pet');
 });
 await p.waitForFunction(()=>focusTower.lock===player&&focusTower.shotCount>0,null,{timeout:10000});
 const data=await p.evaluate(()=>{
  const z=focusTower,d=Math.atan2(player.y-z.y,player.x-z.x)-z.angle;
  return [Math.abs(Math.atan2(Math.sin(d),Math.cos(d))),free(z.x,z.y),z.shotCount]
 });
 console.log('tower',data);assert.ok(data[0]<.08&&!data[1]);
 await p.screenshot({path:'tower-ready.jpg'});
 await p.evaluate(()=>hit(player,focusTower,99999));
 await p.waitForTimeout(1600);await p.screenshot({path:'tower-fallen.jpg'});
 assert.ok(await p.evaluate(()=>!!focusTower.destroyedAt&&!alive(focusTower)));
 console.log(await p.evaluate(()=>{
   const c=camps.find(z=>campVariants(z))||camps[0];
   player.x=c.x+48;player.y=c.y;window.testCamp=c;return c.name
 }));
 await p.waitForFunction(()=>testCamp.attacker===player,null,{timeout:7000});
 await p.evaluate(()=>hit(player,testCamp,9999));
 await p.waitForTimeout(320);await p.screenshot({path:'camp-fall.jpg'});
 await p.evaluate(()=>{testCamp.resp=time;pet.x=-1000});
 await p.waitForFunction(()=>alive(testCamp)&&D(pet,player)<200,null,{timeout:7000});
 console.log('respawn and fox',await p.evaluate(()=>[testCamp.hp,pet.state,pet.teleports]));
 await p.evaluate(()=>reset(0));await p.waitForFunction(()=>!assetLoading&&time>.25);
 const match=await p.evaluate(()=>{player.lane??=1;for(let i=0;i<72000&&!over;i++){update(.05);if(alive(player)&&!over)bot(player,.05)}return {over,time,score,hp:bases.map(t=>t.hp)}});
 console.log(match);assert.ok(match.over);
 }finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
