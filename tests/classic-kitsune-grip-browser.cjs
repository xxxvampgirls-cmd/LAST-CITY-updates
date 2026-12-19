/* Real Nexia GLB + shipped UAL + retarget: measure the Kitsune hammer socket.
 * Set KITSUNE_GRIP_SCREEN to a filename prefix for actual WebGL evidence.
 * Otherwise Babylon NullEngine checks the same posed vertex transforms.
 */
const assert=require('node:assert/strict');
const { chromium }=require('playwright-core'),http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'../arena'),vendor=process.env.CLASSIC_VENDOR;
const html='<canvas id=c width=640 height=640></canvas><script src="/vendor/babylon.js"></script><script src="/vendor/babylonjs.loaders.min.js"></script>';
const srv=http.createServer((req,res)=>{
const pathname=new URL(req.url,'http://localhost').pathname;
if(pathname==='/'){
 res.setHeader('content-type','text/html');
 res.end(vendor?html:html.replace('/vendor/babylon.js','https://cdn.jsdelivr.net/npm/babylonjs@9.39.0/babylon.js').replace('/vendor/babylonjs.loaders.min.js','https://cdn.jsdelivr.net/npm/babylonjs-loaders@9.39.0/babylonjs.loaders.min.js'));return
}
if(pathname.startsWith('/vendor/')&&!vendor){res.writeHead(404).end();return}
const f=path.join(pathname.startsWith('/vendor/')?vendor:root,pathname.replace('/vendor/','/'));
if(!fs.existsSync(f)){res.writeHead(404).end();return}
res.setHeader('content-type',/\.(?:mjs|js)$/.test(pathname)?'text/javascript':'application/octet-stream');fs.createReadStream(f).pipe(res);
});
(async()=>{
 await new Promise(r=>srv.listen(0,'127.0.0.1',r));
 const b=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--no-sandbox','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
 try{
 const page=await b.newPage({viewport:{width:650,height:650}});
 page.on('pageerror',console.error);
 await page.goto('http://127.0.0.1:'+srv.address().port);
 const results=[];
 for(const [clip,phase] of [['Idle_Loop',.4],['Punch_Jab',.28]]){
 const result=await page.evaluate(async config=>{
  const real=config.real;
  const B=BABYLON,V=B.Vector3,engine=real?new B.Engine(document.getElementById('c'),true,{preserveDrawingBuffer:true}):new B.NullEngine(),scene=new B.Scene(engine);
  const {bindCast,loadLibrary,playCast}=await import('/classic-motion.mjs');
  const {makeClassicWeapon,classicGripOffset}=await import('/classic-weapon-kit.mjs');
  const a=await B.SceneLoader.LoadAssetContainerAsync('./','nexia.glb',scene);a.addAllToScene();
  const root=new B.TransformNode('hero',scene),offset=new B.TransformNode('offset',scene);offset.parent=root;
  let min=new V(Infinity,Infinity,Infinity),max=new V(-Infinity,-Infinity,-Infinity);
  for(const m of a.meshes)if(m.getTotalVertices()){
   m.computeWorldMatrix(true);const box=m.getBoundingInfo().boundingBox;
   min=V.Minimize(min,box.minimumWorld);max=V.Maximize(max,box.maximumWorld)
  }
  const [rig]=bindCast(B,scene,a,min,max,await loadLibrary(),'nexia');
  for(const n of a.rootNodes)n.parent=offset;
  offset.position.set(-(min.x+max.x)/2,-min.y,-(min.z+max.z)/2);root.scaling.setAll(rig.unit);
  const mesh=a.meshes.find(m=>m.skeleton===rig.sk),hand=rig.bones.find(b=>b.name==='hand1');
  const v=mesh.getVerticesData(B.VertexBuffer.PositionKind),i=mesh.getVerticesData(B.VertexBuffer.MatricesIndicesKind),w=mesh.getVerticesData(B.VertexBuffer.MatricesWeightsKind);
  const palm=[],palmIds=[];
  for(let k=0;k<v.length/3;k++)if(i[k*4]===hand.getIndex()&&w[k*4]>.1){palm.push(new V(v[k*3],v[k*3+1],v[k*3+2]));palmIds.push(k);}
  rig.sk.computeAbsoluteMatrices(true);
  const material=new B.StandardMaterial('mat',scene);
  const weapon=makeClassicWeapon(B,scene,{side:1,i:2},{heroMesh:mesh,handBone:hand,material,scale:.61/rig.unit,rotation:[0,-Math.PI/2,0],offset:classicGripOffset?.(7,rig.unit)});
  weapon.update({strike:1,hp:300});
  const p0=V.Zero(),p1=V.Zero();

  const close=new B.ArcRotateCamera('camera',4.9,1.24,85,new V(0,26,0),scene);
  scene.activeCamera=close;const sky=new B.HemisphericLight('sky',new V(.2,1,.1),scene);sky.intensity=.82;
  scene.clearColor=new B.Color4(.12,.15,.22,1);
  const u={a,root,offset,rigs:[rig]};
  for(let k=0;k<8;k++){
   const h={id:7,x:0,y:0,angle:0,strike:.9,sequence:1,hp:300,devClip:config.clip,devClipPhase:config.phase};
   playCast(u,h,k/30,()=>0);scene.render();
  }
  if(real)await scene.whenReadyAsync();
  for(let k=0;k<5;k++)scene.render();
  const arrays=[{i,w},{i:mesh.getVerticesData(B.VertexBuffer.MatricesIndicesExtraKind),w:mesh.getVerticesData(B.VertexBuffer.MatricesWeightsExtraKind)}];
  const tx=rig.sk.getTransformMatrices(mesh),skinned=V.Zero();
  for(let p=0;p<palm.length;p++)for(const pair of arrays)for(let j=0;j<4;j++){
   const k=4*palmIds[p]+j,weight=pair.w[k];
   if(weight)skinned.addInPlace(V.TransformCoordinates(palm[p],B.Matrix.FromArray(tx,pair.i[k]*16)).scale(weight/palm.length));
  }
  const actualPalm=V.TransformCoordinates(skinned,mesh.getWorldMatrix());

  weapon.getGripToRef('primary',p0);weapon.getGripToRef('secondary',p1);
  return {clip:u.active.name,palms:palm.length,gap:V.Distance(actualPalm,p0),shaftGripDistance:V.Distance(p0,p1),
   image:real?document.getElementById('c').toDataURL('image/png'):null}
 },{real:Boolean(process.env.KITSUNE_GRIP_SCREEN),clip,phase});
 if(result.image)fs.writeFileSync(process.env.KITSUNE_GRIP_SCREEN+'-'+clip+'.png',Buffer.from(result.image.split(',')[1],'base64'));
 delete result.image;
 results.push(result);
 if(clip==='Idle_Loop')await page.reload();
 }
 console.log(results);
 for(const r of results){
  assert.ok(r.palms>30,'actual skinned palm patch should be measurable');
  assert.ok(Math.abs(r.shaftGripDistance-8*.61)<.02,'grip separation and weapon size changed');
 }
 assert.ok(results.every(r=>r.gap<2.10),'hammer grip outside the palm patch: '+JSON.stringify(results));
 }finally{await b.close();srv.close()}
})().catch(e=>{console.error(e);srv.close();process.exitCode=1});
