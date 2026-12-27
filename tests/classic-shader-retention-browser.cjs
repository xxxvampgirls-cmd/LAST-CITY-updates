/* Real Babylon WebGL effect-lifetime and shader preflight regression.
 * No game data or fake GPU-clock assumptions. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright-core');
(async()=>{const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--no-sandbox','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});try{
 const page=await browser.newPage({viewport:{width:400,height:250}});const issues=[];page.on('pageerror',e=>issues.push(e.message));
 await page.setContent('<canvas id="c" width="320" height="180"></canvas>');
 if(process.env.BABYLON_LOCAL)await page.addScriptTag({path:process.env.BABYLON_LOCAL});else await page.addScriptTag({url:'https://cdn.jsdelivr.net/npm/babylonjs@9.39.0/babylon.js'});
 const src=fs.readFileSync(path.join(__dirname,'../arena/classic-shader-retention.mjs'),'utf8'),url='data:text/javascript;base64,'+Buffer.from(src).toString('base64');
 const data=await page.evaluate(async url=>{
  const {retainPbrEffects,warmPbrVariants}=await import(url),B=BABYLON;
  async function run(retain,warm=false){
   const canvas=document.getElementById('c'),engine=new B.Engine(canvas,true,{preserveDrawingBuffer:true,stencil:true}),scene=new B.Scene(engine);scene.useRightHandedSystem=true;
   const cam=new B.FreeCamera('camera',new B.Vector3(0,3,-7),scene);cam.mode=B.Camera.ORTHOGRAPHIC_CAMERA;cam.orthoLeft=-4;cam.orthoRight=4;cam.orthoTop=2.25;cam.orthoBottom=-2.25;cam.setTarget(new B.Vector3(0,0,0));scene.activeCamera=cam;
   new B.HemisphericLight('hemi',new B.Vector3(0,1,0),scene);new B.DirectionalLight('sun',new B.Vector3(.45,-.9,.35),scene);
   scene.imageProcessingConfiguration.exposure=1.02;scene.imageProcessingConfiguration.contrast=1.19;
   let compiles=0,pbrCompiles=0,activeName='';const orig=engine.createEffect;engine.createEffect=function(...args){const prev=activeName;activeName=typeof args[0]==='string'?args[0]:args[0]?.vertex;try{return orig.apply(this,args)}finally{activeName=prev}};engine.onBeforeShaderCompilationObservable.add(()=>{compiles++;if(activeName==='pbr')pbrCompiles++});
   const hold=retain?retainPbrEffects(engine,64):null;
   let warmed=0,warmedPbr=0;if(warm){await warmPbrVariants(B,scene);warmed=compiles;warmedPbr=pbrCompiles;}
   let first,second,third,frame1,frame2;
   for(let i=0;i<3;i++){
    const mesh=B.MeshBuilder.CreateBox('mesh',{size:2},scene),m=new B.PBRMaterial('paint',scene);mesh.material=m;mesh.useVertexColors=false;
    m.metallic=0;m.roughness=.75;m.backFaceCulling=false;m.twoSidedLighting=true;m.usePhysicalLightFalloff=true;m.enableSpecularAntiAliasing=true;m.transparencyMode=B.Material.MATERIAL_OPAQUE;m.albedoColor=new B.Color3(.6,.3,.2);
    await scene.whenReadyAsync();engine.beginFrame();scene.render();engine.endFrame();
    if(i===0){first=compiles;frame1=canvas.toDataURL()}else if(i===1){second=compiles;frame2=canvas.toDataURL()}else third=compiles;
    mesh.dispose();m.dispose();engine.beginFrame();scene.render();engine.endFrame();await new Promise(r=>setTimeout(r,20));
   }
   const info=hold?.info();hold?.dispose();scene.dispose();engine.dispose();return {first,second,third,warmed,warmedPbr,pbrCompiles,samePixels:frame1===frame2,frame1,info};
  }
  const baseline=await run(false),retained=await run(true),warm=await run(true,true);
  // Direct effect references: use a tiny valid shader under the same key in an
  // isolated engine to exercise the exact release/reacquire contract.
  const store=B.Effect.ShadersStore,oldV=store.pbrVertexShader,oldF=store.pbrPixelShader;
  store.pbrVertexShader='attribute vec3 position; void main(){ gl_Position=vec4(position,1.0); }';
  store.pbrPixelShader='precision mediump float; void main(){ gl_FragColor=vec4(1.0,0.0,0.0,1.0); }';
  async function lifecycle(pin){
   const engine=new B.Engine(document.getElementById('c'),false);
   let count=0;engine.onBeforeShaderCompilationObservable.add(()=>count++);
   const hold=pin?retainPbrEffects(engine,4):null;
   const make=()=>engine.createEffect('pbr',['position'],[],[],'');
   const first=make();while(!first.isReady())await new Promise(r=>setTimeout(r,5));
   const c1=count;first.dispose();
   const second=make();while(!second.isReady())await new Promise(r=>setTimeout(r,5));
   const c2=count,same=first===second;second.dispose();hold?.dispose();engine.dispose();
   return {first:c1,second:c2,same};
  }
  let lifeBase,lifePinned;try{lifeBase=await lifecycle(false);lifePinned=await lifecycle(true)}finally{store.pbrVertexShader=oldV;store.pbrPixelShader=oldF}
  return {baseline:{...baseline,frame1:undefined},retained:{...retained,frame1:undefined},warm:{...warm,frame1:undefined},baselineSame:baseline.frame1===retained.frame1&&retained.frame1===warm.frame1,lifeBase,lifePinned};
 },url);
 console.log(JSON.stringify(data));assert.ok(data.lifeBase.second>data.lifeBase.first&&!data.lifeBase.same,'ordinary effect disposal releases exact program');assert.equal(data.lifePinned.first,data.lifePinned.second);assert.equal(data.lifePinned.same,true);
 assert.equal(data.retained.first,data.retained.second);assert.equal(data.retained.second,data.retained.third);
 assert.ok(data.retained.info.retained>0&&data.retained.info.retained<=64);
 assert.ok(data.warm.warmed>0);assert.equal(data.warm.warmedPbr,data.warm.pbrCompiles,'preflight prepares visible opaque PBR shader before rendering');assert.equal(data.warm.first,data.warm.third);
 assert.ok(data.baselineSame&&data.retained.samePixels&&data.warm.samePixels,'rendered pixels must be identical');
 assert.deepEqual(issues,[]);console.log('PASS real Babylon shader reuse and preflight, identical pixels');
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
