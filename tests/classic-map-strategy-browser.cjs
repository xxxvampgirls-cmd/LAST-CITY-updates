const {chromium}=require('playwright-core'),assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs'),http=require('node:http');
const root=path.resolve(__dirname,'../arena');
const mime={'.html':'text/html;charset=utf-8','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.webp':'image/webp','.woff2':'font/woff2','.ttf':'font/ttf'};
const server=http.createServer((req,res)=>{const pathname=new URL(req.url,'http://localhost').pathname;const f=path.resolve(root,'.'+(pathname==='/'?'/index.html':pathname));if(!f.startsWith(root+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile()){res.writeHead(404);return res.end()}res.setHeader('content-type',mime[path.extname(f)]||'application/octet-stream');fs.createReadStream(f).pipe(res)});
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--no-sandbox','--disable-dev-shm-usage']});try{
 const page=await browser.newPage({viewport:{width:844,height:390},ignoreHTTPSErrors:true}); const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(()=>{window.requestAnimationFrame=()=>0;localStorage.setItem('last-city.classic.render-mode','2D')});await page.route('https://**/*',r=>r.abort());
 await page.goto('http://127.0.0.1:'+server.address().port+'/?gpu=0&quality=low',{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>typeof findRoute==='function'&&typeof reset==='function');
 const results=await page.evaluate(()=>{
 const results=[];mode='classic';want3D=false;for(let index=0;index<5;index++){
 reset(index);const routes=[];for(let team=0;team<2;team++){const h=heroes.find(x=>x.team===team&&x.i===1);const goals=[...camps.filter(x=>x.owner===team),...bosses,...towers.filter(x=>x.team===team&&x.rank===2)];
 for(const g of goals){const aim=nearestFree(g,heroRadius(h)),r=findRoute(h,aim);let len=0,last=h,illegal=0;for(const p of r){len+=D(last,p);if(!direct(last,p,heroRadius(h)))illegal++;last=p}routes.push({team,kind:g.kind,name:g.name??g.lane,dist:Math.round(len),miss:!!(!r.length||D(last,aim)>35),illegal})}}
 const spawn=heroes.map(h=>({team:h.team,free:free(h.x,h.y,heroRadius(h))}));const objectives=[...camps,...bosses].map(g=>({kind:g.kind,name:g.name,x:g.x,y:g.y,road:Math.round(Math.min(...paths.map(p=>pathDist(g,p)))),free:free(g.x,g.y,18)}));
 const lights=lampObstacles(),unpaired=index===0?0:lights.filter(l=>!lights.some(q=>D(mirror(l),q)<.1)).length;
 let lightCollisionMismatch=0;if(index!==0)for(const l of lights)for(let a=0;a<8;a++)for(const radius of [0,12,24,36]){const p={x:l.x+radius*Math.cos(a*Math.PI/4),y:l.y+radius*Math.sin(a*Math.PI/4)},q=mirror(p);if(free(p.x,p.y,18)!==free(q.x,q.y,18))lightCollisionMismatch++;}
 results.push({index,lights:lights.length,unpaired,lightCollisionMismatch,name:M.name,size:S,valid:validate(),lanes:paths.map(p=>Math.round(pathlen(p))),crosses:cross.length,base:[bases[0].x,bases[0].y],camps:camps.length,towers:towers.length,rocks:rocks.length,cover:bush.length,spawn,objectives,routes})}
 return results;
 });assert.deepEqual(errors,[]);
 for(const m of results){
  assert.equal(m.size,3000);assert.equal(m.valid,true);if(m.index!==0){assert.ok(m.lights>0);assert.equal(m.unpaired,0,'paired lantern geometry');assert.equal(m.lightCollisionMismatch,0,'mirrored collision samples');}assert.equal(m.towers,18);assert.equal(m.spawn.filter(x=>x.free).length,10);
  assert.ok(m.objectives.every(x=>x.free));assert.ok(m.routes.every(x=>!x.miss&&!x.illegal));assert.equal(m.lanes[0],m.lanes[2]);assert.equal(m.lanes[1],3776);
 }
 assert.deepEqual(results.map(m=>m.camps),[12,8,10,10,12]);
 assert.deepEqual([results[0].lanes,results[0].rocks,results[0].cover,results[0].base],[[4914,3776,4914],62,44,[165,2835]]);
 console.log(JSON.stringify(results.map(m=>({name:m.name,size:m.size,routes:m.routes.length,camps:m.camps,lanes:m.lanes}))));
 // Actual Ice Citadel steering and bridges through the shipped simulation, not a mock.
 const ice=await page.evaluate(()=>{reset(3);const p=iceHighlands,report={frozen:p.icePatches.length,crags:rocks.filter(z=>z.iceCrag).length,mirror:p.icePatches.every(a=>p.icePatches.some(b=>Math.hypot(a.x+b.x-S,a.y+b.y-S)<.001)),bridge:p.bridges.map(b=>{const pt=(u,v)=>({x:b.x+b.c*u-b.s*v,y:b.y+b.s*u+b.c*v}),a=pt(-160,0),z=pt(160,0),c=pt(0,0),f=pt(0,105);return {open:free(c.x,c.y,18),cliff:!free(f.x,f.y,18),direct:direct(a,z,18),depth:p.surface(c.x,c.y)-p.land(c.x,c.y)}}),elevation:p.surface(bases[1].x,bases[1].y)-p.surface(bases[0].x,bases[0].y)};const f=p.icePatches.find(a=>heroes.every(h=>h===player||D(h,a)>100))||p.icePatches[0],h=player;Object.assign(h,{x:f.x,y:f.y,iceMotion:null,dashMotion:null});time=160;let x=h.x,y=h.y;move(h,{x:x+100,y},3);report.skid={dx:h.x-x,dy:h.y-y,dist:D(h,{x,y}),free:free(h.x,h.y,heroRadius(h))};const q=nearestFree({x:f.x+150,y:f.y+150},heroRadius(h));Object.assign(h,q);x=h.x;y=h.y;time+=.02;move(h,{x:x+100,y},3);report.exit={dy:h.y-y,state:h.iceMotion};reset(0);report.otherMap=iceHighlands===null;return report});
 assert.equal(ice.frozen,8);assert.ok(ice.crags>=2&&ice.mirror&&ice.otherMap);assert.equal(ice.bridge.length,3);assert.ok(ice.bridge.every(b=>b.open&&b.cliff&&b.direct&&b.depth>40));assert.ok(ice.elevation>100&&ice.skid.free&&Math.abs(ice.skid.dy)>.1&&ice.skid.dist<=3.00001);assert.ok(Math.abs(ice.exit.dy)<1e-6&&ice.exit.state===null);console.log('PASS actual Ice Citadel routes, steering and recovery',JSON.stringify(ice));
 const parity=await page.evaluate(()=>{
  const out=[];inMatch=true;guide=null;for(let i=1;i<5;i++){
   reset(i);time=180;player.lv=5;player.gold=1000;Object.assign(player,nearestFree({x:S*.5,y:S*.5},heroRadius(player)));
   const ready=evolutionReady(),stock=availableStrategyItems().length,recall=recallEnabled(),tactics=tacticsEnabled();
   const petUntouched=heroes.filter(h=>h!==player).every(h=>botPetFor(h)===null)&&!teamComboEnabled()&&!nightHuntEnabled();
   openShop($('quickShop'));const owned=!!$('classicShopLoadout'),special=!!$('shop').querySelector('[data-action=evolutionTab]:not([hidden])');closeShop(false);
   const chose=chooseHeroEvolution(player,'frequent');
   const order=teamOrders.issue('retreat',time,side,tacticLevel);time+=1;tacticsSampleAt=0;sampleTeamOrder();const assigned=tacticOrder?.heroes?.length||0;
   const from={x:player.x,y:player.y};const start=enterRecall(player);time+=3;advanceRecall();const held=D(player,from)<.01;joy.x=1;advanceRecall();joy.x=0;const cancelled=recallEngine.progress(player,time)===null;
   const again=enterRecall(player);time+=6.01;advanceRecall();const finish=recallEngine.progress(player,time)===null&&D(player,bases[side])<160&&free(player.x,player.y,heroRadius(player));
   out.push({i,ready,stock,recall,tactics,petUntouched,owned,special,chose,order,assigned,start,held,cancelled,again,finish});
  }return out;
 });
 for(const m of parity){assert.equal(m.stock,5);assert.ok(m.assigned>=1,JSON.stringify(m));for(const key of ['ready','recall','tactics','petUntouched','owned','special','chose','order','start','held','cancelled','again','finish'])assert.ok(m[key],key+' '+JSON.stringify(m));}
 console.log('PASS four map tactical parity, real recall cancellation/completion and shop specialization',JSON.stringify(parity));
 const terrain=await page.evaluate(async()=>{
   const {preparedTerrain}=await import('./asset-cache.mjs?v=layout1797');
   reset(2);const make=()=>({index:idx,size:S,paths:paths.map(p=>p.map(q=>({x:q.x,y:q.y}))),cross,rocks,bush,bases,camps,bosses});
   const a=make(),b=make();b.paths[0][2].x+=110;b.paths[0][2].y+=45;
   const first=await preparedTerrain(a),same=await preparedTerrain(make()),changed=await preparedTerrain(b),sameChanged=await preparedTerrain(b);
   return {first:first.source,same:same.source,changed:changed.source,sameChanged:sameChanged.source,sameCanvas:first.canvas===same.canvas,newCanvas:changed.canvas!==first.canvas,width:changed.canvas.width};
 });assert.ok(terrain.sameCanvas);assert.ok(terrain.newCanvas,'new lane geometry must not reuse same-size stale terrain');assert.equal(terrain.same,'RAM');assert.equal(terrain.sameChanged,'RAM');console.log('PASS terrain cache invalidates same-size layout changes',terrain);

 }finally{await browser.close();await new Promise(r=>server.close(r))}})().catch(e=>{console.error(e);server.close();process.exitCode=1});
