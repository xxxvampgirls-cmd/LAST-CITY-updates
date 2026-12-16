const fs=require('fs'),{chromium}=require('playwright-core'),assert=require('node:assert/strict');
const path=require('path'),root=path.resolve(__dirname,'../arena');
const server=require('http').createServer((req,res)=>{
 const f=path.resolve(root,'.'+decodeURI(req.url.split('?')[0]||'/').replace(/^\/$/,'/index.html'));
 if(!f.startsWith(root+path.sep)||!fs.existsSync(f)){res.writeHead(404);return res.end()}
 res.setHeader('Content-Type',({js:'text/javascript',mjs:'text/javascript',html:'text/html',css:'text/css',glb:'model/gltf-binary',png:'image/png'})[f.split('.').pop()]||'application/octet-stream');
 fs.createReadStream(f).on('error',()=>res.destroy()).pipe(res)
}).listen(8731,'127.0.0.1');server.unref()

;(async()=>{
 const browser=await chromium.launch({channel:process.platform==='win32'?'msedge':undefined,args:['--enable-unsafe-swiftshader','--no-first-run']});
 try{
 for(const touch of [false]){
  const id=touch?'phone':'desktop',errors=[];
  const p=await browser.newPage({viewport:touch?{width:844,height:390}:{width:1280,height:720},hasTouch:true,isMobile:touch});
  p.on('pageerror',e=>{if(errors.length<4){errors.push(e.message);console.log(e.stack?.slice(0,400))}});
  p.on('console',m=>{if(['warning','error'].includes(m.type()))console.log(m.text().slice(0,140))});
  await p.goto(process.env.CLASSIC_URL||'http://127.0.0.1:8731/?gpu=0',{timeout:90000});
  if(process.env.CI)await p.evaluate(()=>{document.getElementById('classicQuality').value='Low'});
  await p.evaluate(()=>begin('classic',1));
  await p.waitForFunction(()=>time>1&&modernRenderer?.info().roninMetrics?.clips===26,null,{timeout:90000});
  const camera=await p.evaluate(()=>{
   act('pet');
   return {yaw,tilt,valid:validate(),S,bridges:river.bridges.map(b=>{
     const pointAt=l=>({x:b.x+l*b.c,y:b.y+l*b.s});
     const from=pointAt(-100),to=pointAt(100);
     return {x:b.x,y:b.y,height:modernRenderer.height(b.x,b.y),pass:!crossesWater(from,to),free:free(b.x,b.y)}
   }),collision:!free(rocks[0].x,rocks[0].y),bank:river.blocked(...Object.values(river.stream(S*.26)))}
  });
  console.log(camera);assert.ok(camera.valid&&camera.bridges.length===3&&camera.bridges.every(b=>b.pass&&b.free)&&camera.bank&&camera.collision);
  await p.waitForFunction(()=>modernRenderer.info().foxVisible);
  await p.mouse.move(1150,350);await p.mouse.down({button:'right'});
  await p.mouse.move(1150-2*Math.PI/.007,350,{steps:32});await p.mouse.up({button:'right'});
  await p.waitForTimeout(700);
  const rotation=await p.evaluate(()=>[yaw-homeYaw,orbit-homeYaw,target,route.length]);
  console.log('orbit',rotation);assert.ok(Math.abs(rotation[0]-2*Math.PI)<.02&&!rotation[2]);
  await p.mouse.move(500,380);await p.mouse.down({button:'middle'});await p.mouse.move(500,460,{steps:6});await p.mouse.up({button:'middle'});
  await p.waitForTimeout(500);assert.ok(await p.evaluate(()=>tilt>6));
  const cdp=await p.context().newCDPSession(p);
  for(let j=0;j<=10;j++)await cdp.send('Input.dispatchTouchEvent',{type:j?'touchMove':'touchStart',touchPoints:[{x:510,y:310,id:1},{x:670+j*5,y:310+j*13,id:2}]});
  await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  await p.waitForTimeout(500);
  console.log('touch',await p.evaluate(()=>[yaw-homeYaw,tilt,cameraGoal,target]));
  assert.ok(await p.evaluate(()=>Math.abs(orbit-homeYaw-2*Math.PI)>.3&&cameraGoal>.81&&!target));
  for(let i=0;i<4;i++){
    await p.locator('#lcFlip').click();
    await p.waitForTimeout(450);
    await p.evaluate(()=>{act('hit')});
    const error=await p.evaluate(()=>{
      const point=project3(player.x,player.y),q=screenGround(point.x,point.y);
      return D(q,player)
    });
    assert.ok(error<2);await p.screenshot({path:'turn'+i+'.jpg'})
  }
  await p.locator('#lcCompass').click();
  const sim=await p.evaluate(()=>{
   const result={};const old={x:player.x,y:player.y};
   Object.assign(pet,{x:player.x+980,y:player.y});update(.02);
   result.recovery=D(player,pet)<130&&pet.teleports>0;
   hit(heroes[5],player,5000);update(.02);result.home=pet.state;
   for(let j=0;j<145;j++)update(.05);
   result.respawn=alive(player)&&pet.summoned&&D(pet,player)<160;
   const z=camps[0];player.x=z.x+28;player.y=z.y;const gold=player.gold;
   hit(player,z,10000);result.coins=loot.length;
   for(const c of loot){c.tx=player.x;c.ty=player.y}
   for(let j=0;j<14;j++)update(.05);
   result.gold=player.gold-gold;
   z.resp=time;update(.02);result.reborn=alive(z);
   const tower=towers.find(t=>t.team===1&&t.rank===2&&t.lane===1);
   player.x=tower.x+110;player.y=tower.y;player.revealUntil=time+5;tower.angle=Math.PI;
   const count=tower.shotCount||0;update(.02);result.held=(tower.shotCount||0)===count;
   for(let j=0;j<40&&(tower.shotCount||0)===count;j++)update(.02);
   result.turn=tower.angle;result.fired=tower.shotCount>count;
   hit(player,tower,4000);result.ruin=!alive(tower);
   Object.assign(player,old);
   return result
  });
  console.log(sim);assert.ok(sim.recovery&&sim.home==='home'&&sim.respawn&&sim.gold===40&&sim.reborn&&sim.held&&sim.fired&&sim.ruin);
  assert.deepEqual(errors,[]);

  await p.close();} }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})



