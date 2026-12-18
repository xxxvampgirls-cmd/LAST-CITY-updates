/* Real Classic browser combat regression. Optional CLASSIC_ASSETS points at a
 * complete base arena directory when working in a standalone patch checkout. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {chromium}=require('playwright-core');
const root=path.join(__dirname,'..','arena'),base=process.env.CLASSIC_ASSETS;
const mime={'.html':'text/html; charset=utf-8','.js':'application/javascript','.mjs':'application/javascript','.css':'text/css','.png':'image/png'};
const server=http.createServer((req,res)=>{
 const rel='.'+new URL(req.url,'http://localhost').pathname.replace(/^\/$/,'/index.html');
 const files=[root,base].filter(Boolean).map(dir=>[path.resolve(dir),path.resolve(dir,rel)]);
 const match=files.find(([dir,f])=>f.startsWith(dir+path.sep)&&fs.existsSync(f)&&fs.statSync(f).isFile());
 if(!match){res.writeHead(404);return res.end()}
 const f=match[1];res.setHeader('Content-Type',mime[path.extname(f)]||'application/octet-stream');fs.createReadStream(f).pipe(res);
});
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM||undefined,args:['--no-sandbox','--disable-gpu']});
 try{
  const p=await browser.newPage({viewport:{width:1280,height:720}}),issues=[];
  p.on('pageerror',e=>issues.push(String(e)));
  await p.addInitScript(()=>{window.requestAnimationFrame=()=>1;window.cancelAnimationFrame=()=>{}});
  await p.route('https://**/*',r=>r.abort());
  await p.goto('http://127.0.0.1:'+server.address().port+'/',{waitUntil:'domcontentloaded'});
  await p.waitForFunction(()=>!!window.LAST_CITY_TEST,{polling:10});
  const snapshot=await p.evaluate(()=>{
   const a=()=>({x:player.x,y:player.y});
   reset(0);
   side=0;player=heroes.filter(h=>h.team===side).sort((a,b)=>a.spec.range-b.spec.range)[0];
   const b=bases[1-side],range=player.spec.range,pad=heroRadius(player),original=b.hp;
   const inR=Math.atan2(S/2-b.y,S/2-b.x);
   const candidates=Array.from({length:12},(_,i)=>({x:b.x+145*Math.cos(inR+i*Math.PI/6),y:b.y+145*Math.sin(inR+i*Math.PI/6)}));
   const start=candidates.find(q=>free(q.x,q.y,pad)&&lineClear(q,b));
   if(!start)throw Error('no clear test approach');
   Object.assign(player,start);
   lockAttack(b);combatStep(.05,false);time+=.25;resolveHits();
   const protectedOkay=towerProtected(b)&&b.hp===original&&lockedTarget!==b&&!pendingHits.some(q=>q.b===b);
   for(const t of towers)if(t.team===b.team&&t.lane===0)t.hp=0;
   lockAttack(b);let minDistance=D(player,b),startedAt=NaN,walkable=true;
   for(let i=0;i<130&&b.hp===original;i++){
    time+=.05;
    if(route.length){const q=route[0];move(player,q,190*.05);if(D(player,q)<6)route.shift();}
    minDistance=Math.min(minDistance,D(player,b));walkable&&=free(player.x,player.y,pad);
    combatStep(.05,false);
    if(pendingHits.some(q=>q.a===player&&q.b===b)&&!Number.isFinite(startedAt))startedAt=D(player,b);
    resolveHits();
   }
   return {range,radius:obstacleRadius(b)+obstaclePadding(b,pad),original,hp:b.hp,protectedOkay,
    unlocked:!towerProtected(b),minDistance,startedAt,walkable,last:a()};
  });
  assert.deepEqual(issues,[]);
  assert(snapshot.range<snapshot.radius,JSON.stringify(snapshot));
  assert(snapshot.protectedOkay,JSON.stringify(snapshot));
  assert(snapshot.unlocked,JSON.stringify(snapshot));
  assert(snapshot.hp<snapshot.original,JSON.stringify(snapshot));
  assert(snapshot.walkable&&snapshot.minDistance>=snapshot.radius-.01,JSON.stringify(snapshot));
  assert(snapshot.startedAt>snapshot.range,JSON.stringify(snapshot));
  console.log(JSON.stringify(snapshot));
 }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);server.close();process.exitCode=1});
