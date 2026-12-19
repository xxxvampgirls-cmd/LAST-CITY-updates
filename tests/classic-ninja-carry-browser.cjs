/* Render the original Ninja GLB with the production UAL/retarget and two-hand weapon. */
const assert=require('node:assert/strict'),http=require('node:http'),path=require('node:path'),fs=require('node:fs');
const {chromium}=require('playwright-core');
const root=path.resolve(__dirname,'../arena'),vendor=process.env.CLASSIC_VENDOR;
const cdn={
 'babylon.js':'https://cdn.jsdelivr.net/npm/babylonjs@9.39.0/babylon.js',
 'babylonjs.loaders.min.js':'https://cdn.jsdelivr.net/npm/babylonjs-loaders@9.39.0/babylonjs.loaders.min.js'
};
const server=http.createServer((req,res)=>{
 const p=new URL(req.url,'http://localhost').pathname;
 if(p==='/'){
  res.setHeader('content-type','text/html');
  res.end('<canvas id="scene" width="560" height="390"></canvas>'+Object.entries(cdn).map(([name,url])=>'<script src="'+(vendor?'/vendor/'+name:url)+'"></script>').join(''));
  return;
 }
 const f=path.resolve(root,'.'+p),aux=p.startsWith('/vendor/')&&Object.hasOwn(cdn,path.basename(p))&&vendor&&path.join(vendor,path.basename(p));
 const file=[aux,f.startsWith(root+path.sep)&&f].find(f=>f&&fs.existsSync(f)&&fs.statSync(f).isFile());
 if(!file){res.writeHead(404).end();return;}
 res.setHeader('content-type',/\.m?js$/.test(file)?'text/javascript':'application/octet-stream');
 fs.createReadStream(file).pipe(res);
});
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--no-sandbox','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
 try{
  const page=await browser.newPage({viewport:{width:570,height:400}});
  await page.goto('http://127.0.0.1:'+server.address().port);
  const out=await page.evaluate(async screenshot=>{
   const B=BABYLON,V=B.Vector3,canvas=document.getElementById('scene'),engine=new B.Engine(canvas,true,{preserveDrawingBuffer:true}),scene=new B.Scene(engine);
   const {bindCast,loadLibrary,playCast}=await import('/classic-motion.mjs');
   const a=await B.SceneLoader.LoadAssetContainerAsync('./','mayk.glb',scene);a.addAllToScene();
   const root=new B.TransformNode('ninja',scene),offset=new B.TransformNode('offset',scene);offset.parent=root;
   let min=new V(Infinity,Infinity,Infinity),max=new V(-Infinity,-Infinity,-Infinity);
   for(const m of a.meshes)if(m.getTotalVertices()){
    m.computeWorldMatrix(true);const bb=m.getBoundingInfo().boundingBox;
    min=V.Minimize(min,bb.minimumWorld);max=V.Maximize(max,bb.maximumWorld);
   }
   const rigs=bindCast(B,scene,a,min,max,await loadLibrary(),'mayk');
   for(const n of a.rootNodes)n.parent=offset;
   offset.position.set(-(min.x+max.x)/2,-min.y,-(min.z+max.z)/2);root.scaling.setAll(48/(max.y-min.y));
   const camera=new B.ArcRotateCamera('view',Math.PI*.07,Math.PI*.37,77,new V(0,25,0),scene);
   scene.activeCamera=camera;
   const hemi=new B.HemisphericLight('day',new V(.3,1,.5),scene);hemi.intensity=.96;
   scene.clearColor=new B.Color4(.23,.28,.32,1);
   const ground=B.MeshBuilder.CreateGround('ground',{width:140,height:140},scene);
   const mat=ground.material=new B.StandardMaterial('stone',scene);mat.diffuseColor=new B.Color3(.29,.34,.32);
   const prop=scene.getTransformNodeByName('Kitsune • crescent'),u={a,rigs,root},frames={};
   const axe=scene.getMeshByName('ninja-forged-crescent');
   if(!prop||!axe||axe.parent!==prop)throw new Error('Forged axe must mount to the original Ninja carry anchor');
   if(prop.getChildMeshes().length!==1)throw new Error('Ninja prop must remain a single render mesh');
   let t=0,x=0,image=null;
   function draw(key,speed,command,iterations){
    const vals=[];
    for(let i=0;i<iterations;i++){
     t+=1/25;x+=speed/25;root.position.x=x;ground.position.x=x;camera.target.copyFromFloats(x,25,0);
     playCast(u,{id:1,x,y:0,angle:0,walk:!!speed,speed,strike:command ? .3 : 0,period:.68,sequence:1,
       motion:command?'Attack01':null,visualContact:.282,hp:345},t,()=>0);
     scene.render();
     if(screenshot&&key==='run'&&i===26)image=canvas.toDataURL('image/png');
     if(i>=iterations/2){
      const M=prop.computeWorldMatrix(true),blade=V.TransformNormal(V.Right(),M).normalize();
      vals.push({vertical:Math.abs(blade.y),gap:prop.metadata.gap,clip:u.active.name});
     }
    }
    frames[key]=vals;
   }
   draw('idle',0,false,10);
   await scene.whenReadyAsync();
   draw('run',190,false,32);
   draw('strike',0,true,10);
   engine.dispose();
   return {frames,image};
  },Boolean(process.env.CLASSIC_NINJA_CARRY_SCREEN));
  if(out.image)fs.writeFileSync(process.env.CLASSIC_NINJA_CARRY_SCREEN,Buffer.from(out.image.split(',')[1],'base64'));
  console.log(JSON.stringify(out.frames));
  assert.ok(out.frames.run.every(f=>f.clip==='Sprint_Loop'),'preserve the authored Ninja sprint');
  assert.ok(out.frames.run.filter(f=>f.vertical<.48).length>=12,'most running frames must carry the axe upright');
  for(const row of [...out.frames.idle,...out.frames.run,...out.frames.strike])assert.ok(row.gap<.025,'keep both wrists on the shaft');
  assert.ok(out.frames.strike.every(f=>/^Sword_/.test(f.clip)),'preserve the authored sword-retarget strike');
 }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);server.close();process.exitCode=1});
