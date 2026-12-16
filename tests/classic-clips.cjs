const fs=require('fs'),{chromium}=require('playwright-core'),assert=require('node:assert/strict');
const path=require('path'),root=path.resolve(__dirname,'../arena');
const server=require('http').createServer((req,res)=>{
 const f=path.resolve(root,'.'+decodeURI(req.url.split('?')[0]||'/').replace(/^\/$/,'/index.html'));
 if(!f.startsWith(root+path.sep)||!fs.existsSync(f)){res.writeHead(404);return res.end()}
 res.setHeader('Content-Type',({js:'text/javascript',mjs:'text/javascript',html:'text/html',css:'text/css',glb:'model/gltf-binary',png:'image/png'})[f.split('.').pop()]||'application/octet-stream');
 fs.createReadStream(f).on('error',()=>res.destroy()).pipe(res)
}).listen(8734,'127.0.0.1');server.unref()

;(async()=>{
 const browser=await chromium.launch({channel:process.platform==='win32'?'msedge':undefined,args:['--enable-unsafe-swiftshader','--no-first-run']});
 try{
 for(const touch of [false]){
  const id=touch?'phone':'desktop',errors=[];
  const p=await browser.newPage({viewport:touch?{width:844,height:390}:{width:1280,height:720},hasTouch:true,isMobile:touch});
  p.on('pageerror',e=>{if(errors.length<4){errors.push(e.message);console.log(e.stack?.slice(0,400))}});
  p.on('console',m=>{if(['warning','error'].includes(m.type()))console.log(m.text().slice(0,140))});
  await p.route('**/fox-prototype.mjs*',async route=>{
   const res=await route.fetch();
   await route.fulfill({response:res,body:(await res.text()).replace('p.testClip','window.foxProbe')})
  });
  await p.goto(process.env.CLASSIC_URL||'http://127.0.0.1:8734/?gpu=0',{timeout:90000});
  if(process.env.CI)await p.evaluate(()=>{document.getElementById('classicQuality').value='Low'});
  await p.evaluate(()=>begin('classic',1));
  await p.waitForFunction(()=>time>1&&modernRenderer?.info().roninMetrics?.clips===26,null,{timeout:90000});
  await p.evaluate(()=>{act('pet');cameraGoal=1});
  await p.waitForFunction(()=>modernRenderer.info().foxVisible);
  const samples=await p.evaluate(async()=>{
   const scene=BABYLON.EngineStore.LastCreatedScene;
   const out=[];
   function batch(level){
     return scene.animationGroups.filter(g=>level?g.name[0]===g.name[0].toUpperCase():g.name[0]===g.name[0].toLowerCase())
   }
   const actor=scene.getTransformNodeByName('fox-world');
   console.log(actor?.name);
   const frame=()=>new Promise(requestAnimationFrame);
   for(const level of [1,100,0]){
    if(level){
      player.lv=level===1?1:12;
      const start=performance.now();
      while(modernRenderer.info().roninMetrics.level!==level&&performance.now()-start<30000)await frame()
    }
    const clips=batch(level).slice(-(level?26:13));
    for(const g of clips){
      if(level)motion(player,g.name,1.25);
      else window.foxProbe=g.name;
      await frame();await frame();
      const name=level?modernRenderer.info().roninAction:modernRenderer.info().foxAction;
      const before=g.targetedAnimations.map(a=>a.target[a.animation.targetProperty]?.asArray?.()||[]);
      for(let i=0;i<12;i++)await frame();
      const changes=g.targetedAnimations.filter((a,i)=>a.target[a.animation.targetProperty]?.asArray?.().some((v,k)=>Math.abs(v-before[i][k])>.0001)).length;
      out.push([level,g.name,name,changes,g.isStarted])
    }
   }
   return out
  });
  console.log('poses',JSON.stringify(samples));
  await p.evaluate(()=>{window.foxProbe=null;cameraGoal=0});
  await p.waitForTimeout(1700);
  console.log('overview',await p.evaluate(()=>{
   const scene=BABYLON.EngineStore.LastCreatedScene,groups={};
   for(const m of scene.getActiveMeshes().data.slice(0,scene.getActiveMeshes().length)){
     const key=m.name.startsWith('classic /')?m.name:m.name.split(':')[0].slice(0,10);
     groups[key]=(groups[key]||0)+Math.round(m.getTotalIndices()/3*Math.max(1,m.thinInstanceCount||1))
   }
   return [modernRenderer.info().drawCalls,modernRenderer.info().activeIndices,Object.entries(groups).sort((a,b)=>b[1]-a[1]).slice(0,18)]
  }));
  await p.screenshot({path:'overview137.jpg'});
  assert.equal(samples.length,65);
  assert.ok(samples.every(x=>x[1]===x[2]&&x[4]));assert.deepEqual(errors,[]);

  await p.close();} }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})




