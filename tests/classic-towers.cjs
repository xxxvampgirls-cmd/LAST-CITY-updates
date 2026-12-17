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

 const id=process.argv[2]||'fort';
 await p.evaluate(()=>{
 devGod=true;
 // Exercise LV 3 without a four-minute wait in the browser fixture.
 time=241;
 window.rootOf=t=>BABYLON.EngineStore.LastCreatedScene.transformNodes.find(n=>n.name===['tower',t.team,t.x,t.y].join(':'));
 window.viewFort=t=>{Object.assign(player,{x:t.x-85,y:t.y+65});returnCamera();setCameraGoal(.82)};
 window.inspect=t=>{
 const r=rootOf(t),meshes=r?.getChildMeshes().filter(m=>m.isEnabled()&&m.getTotalVertices()>0)||[];
 return [meshes.length,meshes.filter(m=>m.visibility<.99||!m.isVisible).length,obstacleRadius(t)]
 };
 viewFort(towers.find(t=>t.team!==player.team&&t.rank===2));
 });
 await p.waitForTimeout(1600);
 
 await p.evaluate(()=>{
 window.source=towers.find(t=>t.team!==player.team&&t.rank===2&&rootOf(t));
 if(!source)throw Error('missing template');
 viewFort(source);
 });
 await p.waitForTimeout(1300);
 console.log('source',await p.evaluate(()=>[source.team,source.rank,inspect(source),source.shotCount]));
 await p.evaluate(()=>{
 for(const t of towers.filter(t=>t.team===source.team&&t.lane===source.lane&&t.rank>source.rank).reverse())hit(player,t,9000);
 hit(player,source,250);
 });
 await p.waitForTimeout(400);
 const damage=await p.evaluate(()=>[source.hp,inspect(source),free(source.x+40,source.y)]);
 console.log('damage',damage);
 assert.ok(damage[0]>0&&damage[0]<600&&damage[1][0]>=24&&!damage[1][1]&&!damage[2]);
 await p.evaluate(()=>hit(player,source,9000));
 await p.waitForTimeout(1700);
 assert.deepEqual(await p.evaluate(()=>[source.hp,inspect(source)]),[0,[0,0,18]]);
 await p.evaluate(()=>{window.nextFort=towers.find(t=>t.team===source.team&&t.lane!==source.lane&&t.rank===2);viewFort(nextFort)});
 await p.waitForTimeout(1500);
 await p.screenshot({path:id+'-live.jpg'});
 console.log('sibling',await p.evaluate(()=>[inspect(nextFort),nextFort.shotCount]));
 const shot=await p.evaluate(async()=>{
 const pivot=rootOf(nextFort).getChildren().find(n=>n.name.endsWith('turret'));
 let recoil=false,flash=false,dot=-1;const rest=new Map();
 for(let i=0;i<100;i++){
 await new Promise(requestAnimationFrame);
 const ms=pivot.getChildMeshes();
 if(time-nextFort.shotAt>.5)for(const m of ms)rest.set(m,m.position.z);
 if(ms.some(m=>m.name.includes('flash')&&m.isEnabled())){
 flash=true;dot=Math.cos(Math.PI/2-pivot.rotation.y-Math.atan2(player.y-nextFort.y,player.x-nextFort.x));
 recoil=ms.some(m=>rest.get(m)-m.position.z>.5);
 if(recoil)break;
 }
 }
 return {flash,dot,recoil}
 });console.log(shot);assert.ok(shot.flash&&shot.recoil&&shot.dot>.97);
 await p.evaluate(()=>{orbit+=Math.PI;setCameraGoal(.55)});
 await p.waitForTimeout(1200);
 await p.screenshot({path:id+'-reverse.jpg'});
 const rows=[];for(let j=0;j<18;j++){
 await p.evaluate(j=>{if(alive(towers[j]))viewFort(towers[j])},j);
 await p.waitForTimeout(620);
 rows.push(await p.evaluate(j=>inspect(towers[j]),j));
 }
 console.log(rows);
 assert.ok(rows.every(([n,bad,r])=>r===18?n===0:n>=24&&!bad&&r===34));
 }finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
