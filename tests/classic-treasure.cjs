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
 p.on('pageerror',e=>console.log('ERROR',e.stack?.slice(0,300)));
 p.on('console',m=>{if(['error','warning'].includes(m.type()))console.log(m.text().slice(0,150))});
 await p.goto(process.env.CLASSIC_URL||'http://127.0.0.1:8793/?gpu=0',{timeout:120000});
 await p.evaluate(()=>begin('classic',1));
 await p.waitForFunction(()=>time>1,null,{timeout:90000});
 console.log(await p.evaluate(()=>[player.name,modernRenderer.info().roninAction]));

 const id=process.argv[2]||'loot';
 await p.evaluate(()=>{setCameraGoal(1);devGod=true});
 await p.waitForTimeout(1300);
 await p.evaluate(()=>{
  const z=camps[0];Object.assign(z,{x:player.x+34,y:player.y-22,hp:800,max:800});
  window.testEnemy=z;
  player.cd=0;attack(player,z,35);
 });
 await p.waitForTimeout(152);
 await p.screenshot({path:id+'-cut.jpg'});
 await p.waitForTimeout(670);
 await p.evaluate(()=>{player.ult=0;heroUltimate(player,[testEnemy])});
 await p.waitForTimeout(350);
 await p.screenshot({path:id+'-cast.jpg'});
 await p.waitForTimeout(505);
 await p.screenshot({path:id+'-storm.jpg'});
 await p.waitForTimeout(800);
 await p.evaluate(()=>{
  const z=bosses.find(o=>o.kind==='lord');
  Object.assign(z,{x:player.x+60,y:player.y-60,hp:1});
  hit(player,z,10);
 });
 await p.waitForTimeout(320);
 await p.screenshot({path:id+'-arc.jpg'});
 await p.waitForTimeout(640);
 await p.screenshot({path:id+'-land.jpg'});
 const result=await p.evaluate(()=>{
  const stats=[];
  for(const [kind,total] of [['camp',40],['guardian',125],['lord',200]]){
   loot=[];flights=[];
   dropLoot({kind,x:player.x,y:player.y});
   const sum=loot.reduce((s,c)=>s+c.value,0);
   const rival=heroes.find(h=>h.team!==player.team);
   const saved=loot.slice(),start=rival.gold;
   for(const c of loot)Object.assign(c,{tx:rival.x,ty:rival.y});
   updateLoot();const early=rival.gold-start;
   for(const c of loot)c.born-=1;
   updateLoot();loot=saved;updateLoot();
   stats.push([total,sum,early,rival.gold-start,loot.length]);
  }
  return stats;
 });
 console.log(result);
 for(const [total,sum,early,paid,left] of result)assert.deepEqual([sum,early,paid,left],[total,0,total,0]);
 }finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
