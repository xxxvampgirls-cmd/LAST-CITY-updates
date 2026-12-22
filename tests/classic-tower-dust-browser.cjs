/* Actual Classic simulation: timed Lord, capture, attack contacts, structures, wave collision. Rendering intentionally off. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {chromium}=require('playwright-core');
const root=path.resolve(process.argv[2]||path.join(__dirname,'..'),'arena');
const mime={'.html':'text/html; charset=utf-8','.js':'application/javascript','.mjs':'application/javascript','.css':'text/css','.webp':'image/webp','.png':'image/png','.glb':'model/gltf-binary','.svg':'image/svg+xml'};
const server=http.createServer((req,res)=>{
 const f=path.resolve(root,'.'+new URL(req.url,'http://localhost').pathname.replace(/^\/$/,'/index.html'));
 if(!f.startsWith(root+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile()){res.writeHead(404);res.end();return}
 res.setHeader('Content-Type',mime[path.extname(f)]||'application/octet-stream');fs.createReadStream(f).pipe(res)
});
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM || (process.env.PLAYWRIGHT_USE_LAMBDA ? await require('@sparticuz/chromium').default.executablePath() : undefined),args:['--no-sandbox','--disable-gpu']});
 try{
  const p=await browser.newPage({viewport:{width:1280,height:720}});
  const issues=[];p.on('pageerror',e=>issues.push(String(e)));
  // Browser, not a copied simulator: runs full index JS. Rendering is deliberately suppressed
  // here to keep the exact boundary deterministic and leave art QA independent.
  await p.addInitScript(()=>{window.requestAnimationFrame=()=>1;window.cancelAnimationFrame=()=>{}});
  await p.route('https://**/*',r=>r.abort());
  await p.goto('http://127.0.0.1:'+server.address().port+'/',{waitUntil:'domcontentloaded'});
  await p.waitForFunction(()=>!!window.LAST_CITY_TEST,{polling:10});



 const out=await p.evaluate(()=>{
  const rows=[];
  for(const map of [0,1])for(const team of [0,1]){
   mode='classic';mapPick=map;selected=team*5;$('side').value=String(team);inMatch=true;reset(map);devBots=true;paused=false;rotateBlocked=false;nextWave=9999;time=180;
   const tower=towers.find(z=>z.team===1-team&&!towerProtected(z)),protectedTower=towers.find(z=>z.team===1-team&&towerProtected(z));
   const old=tower.hp,shield=protectedTower.hp;
   hit(player,protectedTower,10000);hit(player,tower,10000);hit(player,tower,10000);
   const events=fx.filter(z=>z.towerDust===true);
   const same=events.every(z=>z.a.x===tower.x&&z.a.y===tower.y);want3D=false;draw();
   rows.push({map,team,old,dead:tower.hp,shieldPreserved:shield===protectedTower.hp,count:events.length,duration:events[0]?.max||0,same});
  }
  return rows;
 });
 console.log(JSON.stringify({out,errors:issues}));assert.deepEqual(issues,[]);
 for(const row of out){
  assert.ok(row.shieldPreserved);assert.equal(row.dead,0);
  assert.equal(row.count,row.map===0?1:0);
  if(row.map===0){assert.equal(row.duration,2.8);assert.ok(row.same);}
 }
 }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);server.close();process.exitCode=1});
