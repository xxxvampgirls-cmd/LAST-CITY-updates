const fs=require('fs'),{chromium}=require('playwright-core'),assert=require('node:assert/strict');
const path=require('path'),root=path.resolve(__dirname,'../arena');
const server=require('http').createServer((req,res)=>{
 const f=path.resolve(root,'.'+decodeURI(req.url.split('?')[0]||'/').replace(/^\/$/,'/index.html'));
 if(!f.startsWith(root+path.sep)||!fs.existsSync(f)){res.writeHead(404);return res.end()}
 res.setHeader('Content-Type',({js:'text/javascript',mjs:'text/javascript',html:'text/html',css:'text/css',glb:'model/gltf-binary',png:'image/png'})[f.split('.').pop()]||'application/octet-stream');
 fs.createReadStream(f).on('error',()=>res.destroy()).pipe(res)
}).listen(8787,'127.0.0.1');server.unref()

;(async()=>{
 const browser=await chromium.launch({channel:process.platform==='win32'?'msedge':undefined,args:['--enable-unsafe-swiftshader','--no-first-run']});
 try{
 const p=await browser.newPage({viewport:{width:1280,height:720}});
 p.on('pageerror',e=>console.log('ERROR',e.stack?.slice(0,300)));
 p.on('console',m=>{if(['error','warning'].includes(m.type()))console.log(m.text().slice(0,150))});
 await p.goto(process.env.CLASSIC_URL||'http://127.0.0.1:8787/?gpu=0',{timeout:120000});
 await p.evaluate(()=>begin('classic',1));
 await p.waitForFunction(()=>time>1,null,{timeout:90000});
 console.log(await p.evaluate(()=>[player.name,modernRenderer.info().roninAction]));
 const label=process.argv[2]||'side';
 await p.evaluate(()=>{
  const B=BABYLON,scene=B.EngineStore.LastCreatedScene,c=scene.activeCamera;
  const root=scene.getTransformNodeByName('custom-hero-1');
  const mesh=root.getChildMeshes().find(m=>m.skeleton),sk=mesh.skeleton;
  const sheet=document.createElement('canvas');sheet.width=1440;sheet.height=368;
  const ctx=sheet.getContext('2d');let last=-1,n=0;window.steps=[];
  scene.onBeforeRenderObservable.add(()=>{
   const pos=root.position,a=player.angle;
   c.position.set(pos.x-90*Math.sin(a),pos.y+34,pos.z+90*Math.cos(a));
   c.setTarget(new B.Vector3(pos.x,pos.y+24,pos.z));
   c.orthoRight=34*scene.getEngine().getAspectRatio(c);c.orthoLeft=-c.orthoRight;c.orthoTop=34;c.orthoBottom=-34;c.getProjectionMatrix(true)
  });
  scene.onAfterRenderObservable.add(()=>{
   if(!window.record)return;
   const feet=[10,16].map(i=>sk.bones[i].getAbsolutePosition(mesh).asArray());
   steps.push({feet,yaw:root.rotation.y,t:time,x:root.position.x,z:root.position.z,clip:modernRenderer.info().roninAction});
   if(n<16&&time-last>.048){
    const src=scene.getEngine().getRenderingCanvas(),size=src.height;
    ctx.drawImage(src,(src.width-size)/2,0,size,size,n%8*180,Math.floor(n/8)*184,180,184);
    last=time;n++;
    if(n===16)window.photo=sheet.toDataURL('image/jpeg',.95)
   }
  });
 });
 await p.keyboard.down('d');await p.waitForTimeout(150);
 await p.evaluate(()=>window.record=true);
 await p.waitForFunction(()=>window.photo);
 await p.keyboard.up('d');
 if(process.env.TURN){
  for(const key of ['a','w','s']){
   await p.keyboard.down(key);await p.waitForTimeout(560);await p.keyboard.up(key);
  }
 }
 await p.waitForTimeout(550);
 const {steps,photo,version,clip}=await p.evaluate(()=>({steps,photo,version:LAST_CITY_TEST.version,clip:modernRenderer.info().roninAction}));
 fs.writeFileSync(label+'.jpg',Buffer.from(photo.split(',')[1],'base64'));
 fs.writeFileSync(label+'.json',JSON.stringify(steps));
 if(process.env.TURN){
  const arc=a=>Math.abs(Math.atan2(Math.sin(a),Math.cos(a)));
  assert.ok(steps.every(s=>s.feet.flat().every(Number.isFinite)));
  assert.ok(steps.some(s=>arc(s.yaw-steps[0].yaw)>2.7));
  const widths=steps.map(({feet:[a,b],yaw})=>(a[0]-b[0])*Math.cos(yaw)-(a[2]-b[2])*Math.sin(yaw));
  assert.ok(widths.every(w=>w*widths[0]>0),'feet crossed during reversal');
  assert.equal(clip,'Sword_Idle');
  const settled=steps.filter(s=>s.t>steps.at(-1).t-.12);
  assert.ok(settled.length>=2);
  for(const k of [0,1]){
   const drift=Math.max(...settled.map(s=>Math.hypot(...s.feet[k].map((v,i)=>v-settled[0].feet[k][i]))));
   console.log('rest drift',k,drift);
   assert.ok(drift<.35);
  }
 }
 const moving=steps.filter(s=>/Walk|Jog|Sprint/.test(s.clip));
 assert.ok(moving.length>4);
 const distance=Math.hypot(moving.at(-1).x-moving[0].x,moving.at(-1).z-moving[0].z);
 const ranges=[0,1].map(k=>{const heights=moving.map(s=>s.feet[k][1]);return Math.max(...heights)-Math.min(...heights)});
 console.log(version,clip,distance,ranges,[...new Set(steps.map(s=>s.clip))]);assert.ok(distance>10&&Math.min(...ranges)>1);
 }finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
