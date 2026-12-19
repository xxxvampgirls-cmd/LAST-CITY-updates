/* Pixel-exact A/B in one controlled Babylon/WebGL scene, plus observed buffer transfers. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright-core');

// Equivalent to the removed Classic updater. Retain the old full upload, including static batches.
function before(poses,height){
 let active=new Set();
 return entries=>{
  for(const p of active)p.count=0;
  const used=new Set();
  for(const e of entries){
   const p=poses.get(e.key);if(!p)continue;
   used.add(p);
   if(p.count*16>=p.matrices.length){
    const a=new Float32Array(p.matrices.length*2);a.set(p.matrices);
    p.matrices=a;p.mesh.thinInstanceSetBuffer('matrix',a,16,false);
   }
   const k=p.count++*16,a=p.matrices,t=e.angle||0,s=e.scale||1,c=Math.cos(t)*s,n=Math.sin(t)*s;
   a.fill(0,k,k+16);a[k]=c;a[k+2]=n;a[k+5]=s;a[k+8]=-n;a[k+10]=c;
   a[k+12]=e.x;a[k+13]=(e.z||0)+height(e.x,e.y);a[k+14]=e.y;a[k+15]=1;
  }
  for(const p of active)if(!used.has(p)){p.mesh.thinInstanceCount=0;p.mesh.setEnabled(false);}
  active=used;
  for(const p of active){p.mesh.setEnabled(true);p.mesh.thinInstanceCount=p.count;p.mesh.thinInstanceBufferUpdated('matrix');}
 };
}

(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--no-sandbox','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
 try{
  const page=await browser.newPage({viewport:{width:320,height:180}});
  const vendor=process.env.CLASSIC_VENDOR;
  await page.route('http://localhost/**',q=>q.fulfill(q.request().url().endsWith('/batch.mjs')?{
   body:fs.readFileSync(path.join(__dirname,'../arena/classic-pose-batch.mjs'),'utf8'),contentType:'text/javascript'}:
   q.request().url().endsWith('/babylon.js')&&vendor?{path:path.join(vendor,'babylon.js'),contentType:'text/javascript'}:
   {body:'<!doctype html><body><canvas width="192" height="112"></canvas><script src="'+(vendor?'/babylon.js':'https://cdn.jsdelivr.net/npm/babylonjs@9.39.0/babylon.js')+'"></script></body>',contentType:'text/html'}));
  await page.goto('http://localhost/');
  await page.addScriptTag({content:'window.baselinePoseBatches='+before.toString()});
  const gpu=(await (await browser.newBrowserCDPSession()).send('SystemInfo.getInfo')).gpu.devices.map(x=>x.deviceString);
  const reports=await page.evaluate(async()=>{
   const {createPoseBatches}=await import('/batch.mjs');
   const B=BABYLON,canvas=document.querySelector('canvas');
   const engine=new B.Engine(canvas,false,{preserveDrawingBuffer:true,adaptToDeviceRatio:false},false);
   const reports=[];
   for(const optimized of [false,true]){
    const scene=new B.Scene(engine),poses=new Map(),hashes=[];
    const camera=new B.FreeCamera('camera',new B.Vector3(6,9,-10),scene);
    camera.setTarget(new B.Vector3(0,0,1));
    const light=new B.HemisphericLight('key',new B.Vector3(0,1,0),scene);light.intensity=.9;
    scene.clearColor=new B.Color4(.04,.09,.15,1);
    let uploads=0,bytes=0;
    const staticItems=[];
    for(let group=0;group<7;group++){
     const key='batch'+group,mesh=B.MeshBuilder.CreateBox(key,{width:.56,height:.8+(group%3)*.18,depth:.55},scene);
     const mat=new B.StandardMaterial(key,scene);
     mat.diffuseColor=new B.Color3(.19+group*.1,.66-group*.055,.27+((group+1)%3)*.2);
     mesh.material=mat;mesh.alwaysSelectAsActiveMesh=true;mesh.freezeWorldMatrix();
     const matrices=new Float32Array((group===5?1:8)*16);
     mesh.thinInstanceSetBuffer('matrix',matrices,16,false);
     mesh.thinInstanceCount=0;mesh.setEnabled(false);
     const original=mesh.thinInstanceBufferUpdated,p={mesh,matrices,count:0,triangles:12};
     mesh.thinInstanceBufferUpdated=function(kind){if(kind==='matrix'){uploads++;bytes+=p.matrices.byteLength;}return original.call(this,kind);};
     poses.set(key,p);
     if(group<5)for(let j=0;j<5;j++)staticItems.push({key,x:j*1.6-3.2,y:group*1.28-.5,angle:.15*j});
    }
    await scene.whenReadyAsync();
    const height=(x,y)=>.08*Math.sin(x+y);
    const updater=optimized?createPoseBatches(poses,height,()=>{}):window.baselinePoseBatches(poses,height);
    for(let f=0;f<120;f++){
     let entries=staticItems.filter(e=>!(f>=30&&f<50&&e.key==='batch2'));
     if(f%60<40)entries.push({key:'batch5',x:-2+2*Math.sin(f*.03),y:-.8,angle:f*.1,z:.12});
     if(f>=10&&f%60<40)entries.push({key:'batch5',x:.8+Math.sin(f*.05),y:-1.3,scale:1.2});
     if(f>=44)entries.push({key:'batch6',x:1.75,y:-1,z:.5});
     updater(entries);
     scene.render();
     if([0,9,10,30,40,44,50,63,96,119].includes(f)){
      const pixels=await engine.readPixels(0,0,192,112);
      const digest=await crypto.subtle.digest('SHA-256',pixels);
      hashes.push(Array.from(new Uint8Array(digest),x=>x.toString(16).padStart(2,'0')).join(''));
     }
    }
    reports.push({optimized,uploads,bytes,hashes});
    scene.dispose();
   }
   engine.dispose();
   return reports;
  });
  const [baseline,candidate]=reports;
  assert.deepEqual(candidate.hashes,baseline.hashes,'candidate rendered different pixels');
  assert.ok(new Set(baseline.hashes).size>=4,'fixture failed to produce visible motion');
  assert.ok(candidate.uploads<baseline.uploads*.3,'expected stable batches to skip redundant GPU transfers');
  console.log(JSON.stringify({gpu,identicalFrames:candidate.hashes.length,uniqueFrames:new Set(candidate.hashes).size,
   baseline:{uploads:baseline.uploads,bytes:baseline.bytes},candidate:{uploads:candidate.uploads,bytes:candidate.bytes}}));
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
