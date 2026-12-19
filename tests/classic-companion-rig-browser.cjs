/* Real rendered stock animals + capped mixed-species pool, without loading the whole battlefield. */
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),{chromium}=require('playwright-core');
const root=path.resolve(__dirname,'../arena'),vendor=process.env.CLASSIC_VENDOR;
const cdn={
 'babylon.js':'https://cdn.jsdelivr.net/npm/babylonjs@9.39.0/babylon.js',
 'babylonjs.loaders.min.js':'https://cdn.jsdelivr.net/npm/babylonjs-loaders@9.39.0/babylonjs.loaders.min.js'
};
const asset=name=>vendor?'/vendor/'+name:cdn[name];
const html='<canvas id="view" width="368" height="300"></canvas>'+Object.keys(cdn).map(n=>'<script src="'+asset(n)+'"></script>').join('');
const server=http.createServer((req,res)=>{
 const u=new URL(req.url,'http://127.0.0.1');
 if(u.pathname==='/'){res.setHeader('content-type','text/html');res.end(html);return;}
 const dir=u.pathname.startsWith('/vendor/')?vendor:root;
 if(!dir){res.writeHead(404).end();return;}
 const f=path.resolve(dir,u.pathname.startsWith('/vendor/')?path.basename(u.pathname):'.'+u.pathname);
 if(!f.startsWith(dir+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile()){res.writeHead(404).end();return;}
 res.setHeader('content-type',/\.(js|mjs)$/.test(f)?'text/javascript':'application/octet-stream');
 fs.createReadStream(f).pipe(res);
});
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--no-sandbox','--enable-unsafe-swiftshader']});
 try{
  const page=await browser.newPage({viewport:{width:390,height:334}});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto('http://127.0.0.1:'+server.address().port);
  const results=await page.evaluate(async()=>{
   const B=BABYLON,V=B.Vector3,canvas=document.getElementById('view'),out=[];
   const engine=new B.Engine(canvas,true,{preserveDrawingBuffer:true}),scene=new B.Scene(engine);
   const {loadCompanionRig}=await import('/classic-companion-rig.mjs');
   const {loadAnimatedFox}=await import('/fox-prototype.mjs');
   for(const species of ['fox','cat','owl','panda','polar','smile']){
    let rig;
    const camera=new B.ArcRotateCamera('portrait',.33,1.34,41,new V(0,10,0),scene);
    scene.activeCamera=camera;
    scene.clearColor=B.Color4.FromColor3(B.Color3.FromHexString({fox:'#223345',cat:'#3c2936',owl:'#1d3b41',panda:'#293b39',polar:'#283a55',smile:'#433631'}[species]));
    const sky=new B.HemisphericLight('softbox',new V(.34,1,.2),scene);
    sky.intensity=1.2;sky.groundColor=new B.Color3(.42,.34,.51);
    const rim=new B.DirectionalLight('rim',new V(.7,-.34,.5),scene);rim.intensity=.42;rim.diffuse=new B.Color3(.72,.90,1);
    try{
     rig=species==='fox'?await loadAnimatedFox(B,scene,{lod1:true}):await loadCompanionRig(B,scene,species);
     const model={x:0,y:0,angle:0,scale:1,speed:0,state:'idle'};
     rig.update(model,0);rig.update(model,.13);await scene.whenReadyAsync();scene.render();
     const image=canvas.toDataURL('image/png');
     if(species==='fox'){out.push({species,clip:rig.action,image});continue;}
     const idle=rig.action,walk=[];
     model.speed=45;model.x+=1.5;rig.update(model,.16);walk.push(rig.action);
     model.speed=113;
     for(let i=1;i<=10;i++){model.x+=3;rig.update(model,.16+i/30);}
     const run=rig.action,rise=rig.root.position.y;
     model.state='sit';model.speed=0;
     for(let i=1;i<=24;i++)rig.update(model,.5+i/30);
     const sit=rig.action,land=rig.root.position.y;
     let treats=null;
     if(species==='panda'){
      const expected=['eat','wave','sleep'],states=['bamboo','greet','sleep'];treats=[];
      for(let i=0;i<3;i++){
       model.state=states[i];rig.update(model,1.4+i*.3);treats.push(rig.action);
       if(!rig.clips.get(expected[i])?.targetedAnimations.length)throw Error('No skeleton track: '+expected[i]);
      }
     }
     if(species==='polar'){
      treats=[];
      for(const [i,[state,clip]] of [['curious','sniff'],['greet','shy']].entries()){
       model.state=state;rig.update(model,1.4+i*.3);treats.push(rig.action);
       if(!rig.clips.get(clip)?.targetedAnimations.length)throw Error('No skeleton track: '+clip);
      }
     }
     if(species==='smile'){
      treats=[];
      for(const [i,[state,clip]] of [['blossom','blossom'],['greet','offer']].entries()){
       model.state=state;rig.update(model,1.4+i*.3);treats.push(rig.action);
       if(!rig.clips.get(clip)?.targetedAnimations.length)throw Error('No skeleton track: '+clip);
      }
     }
     out.push({species,idle,walk:walk[0],run,rise,sit,land,triangles:rig.triangles,image,treats});
    }finally{rig?.dispose();camera.dispose();sky.dispose();rim.dispose();}
   }
   const {createFoxRenderer}=await import('/classic-fox-render.mjs');
   // Inject lightweight instances only for pool churn; real GLB rigs were measured above.
   let created=0,disposed=0;
   const stub=(...args)=>{created++;return {root:{position:{y:0,set(){}}},clips:new Map(),action:'idle',hide(){},update(){},dispose(){disposed++}}};
   const pool=createFoxRenderer({B,scene,source:stub,otherSource:stub,max:2,groundY:()=>0});
   const a={id:'a',species:'cat',x:10,y:10,lead:true},b={id:'b',species:'owl',x:11,y:11};
   for(let n=0;n<4;n++){pool.sync([a,b],{x:0,z:0},1/30);await Promise.resolve();}
   const before=pool.info();
   a.species='owl';b.species='fox';
   for(let n=0;n<7;n++){pool.sync([a,b],{x:0,z:0},1/30);await Promise.resolve();}
   const after=pool.info();pool.dispose();scene.dispose();engine.dispose();
   return {models:out,before,after,created,disposed};
  });
  for(const r of results.models){
   assert.ok(r.image.length>4000,'render must contain the actual '+r.species+' mesh');
   if(process.env.COMPANION_PORTRAITS)fs.writeFileSync(path.join(process.env.COMPANION_PORTRAITS,r.species+'.png'),Buffer.from(r.image.split(',')[1],'base64'));
   delete r.image;
  }
  const [,cat,owl,panda,polar,smile]=results.models;
  assert.deepEqual([cat.idle,cat.walk,cat.run,cat.sit],['idle','walk','run','sit']);
  assert.deepEqual([owl.idle,owl.walk,owl.run,owl.sit],['idle','walk','fly','sit']);
  assert.deepEqual([panda.idle,panda.walk,panda.run,panda.sit,...panda.treats],['idle','walk','run','sit','eat','wave','sleep']);
  assert.deepEqual([polar.idle,polar.walk,polar.run,polar.sit,...polar.treats],['idle','walk','run','sit','sniff','shy']);
  assert.equal(polar.rise,0);assert.ok(polar.triangles<5000,'mobile polar bear mesh budget');
  assert.deepEqual([smile.idle,smile.walk,smile.run,smile.sit,...smile.treats],['idle','walk','run','sit','blossom','offer']);
  assert.equal(smile.rise,0);assert.ok(smile.triangles<3500,'mobile smile mesh budget');
  assert.equal(panda.rise,0);assert.ok(panda.triangles<5000,'mobile panda mesh budget');
  assert.equal(cat.rise,0);assert.ok(owl.rise>8&&owl.land<.03);
  assert.ok([cat,owl].every(x=>x.triangles>2000&&x.triangles<3000));
  assert.equal(results.before.active,2);assert.equal(results.after.active,2);
  assert.deepEqual(results.after.companions.map(x=>x.species).sort(),['fox','owl']);
  assert.equal(results.after.pool,2);assert.equal(results.created,results.disposed);
  assert.deepEqual(errors,[]);
  console.log(results);
 }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);server.close();process.exitCode=1});
