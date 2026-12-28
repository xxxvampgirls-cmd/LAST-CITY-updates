const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{chromium}=require('playwright-core');
const out=path.join(__dirname,'rendered-moss-neutral');fs.mkdirSync(out,{recursive:true});
const url=(f)=>'data:image/'+(f.endsWith('.jpg')?'jpeg':'png')+';base64,'+fs.readFileSync(path.join(__dirname,f)).toString('base64');
const atlas=url('stone-moss-albedo-atlas.jpg');
(async()=>{const browser=await chromium.launch({executablePath:path.resolve('.local-browsers/chrome-linux/headless_shell'),headless:true,args:['--no-sandbox','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
try{const page=await browser.newPage({viewport:{width:1440,height:960},deviceScaleFactor:1});const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error'){console.log(m.text().slice(0,1500));errors.push(m.text().slice(0,200))}});
await page.setContent('<html><body style="margin:0;overflow:hidden"><canvas id="cv" width="1440" height="960" style="width:100vw;height:100vh"></canvas></body></html>');
await page.addScriptTag({path:path.resolve('alpha-third-camera/babylon-v939.js')});
await page.evaluate(()=>{const B=BABYLON,e=new B.Engine(document.querySelector('#cv'),true,{preserveDrawingBuffer:true,stencil:true});const s=new B.Scene(e);s.clearColor=new B.Color4(1,1,1,1);const c=new B.ArcRotateCamera('review',-Math.PI/2,Math.PI*.27,18,new B.Vector3(0,1.0,0),s);c.mode=B.Camera.ORTHOGRAPHIC_CAMERA;c.orthoLeft=-9;c.orthoRight=9;c.orthoTop=6;c.orthoBottom=-6;c.minZ=.05;c.maxZ=100;
const h=new B.HemisphericLight('fill',new B.Vector3(.15,1,.25),s);h.intensity=.90;h.groundColor=new B.Color3(.38,.36,.34);
const sun=new B.DirectionalLight('key',new B.Vector3(.45,-.9,.35),s);sun.position=new B.Vector3(-6,10,-6);sun.intensity=1.6;
const floor=B.MeshBuilder.CreateGround('white backdrop',{width:80,height:80},s),m=new B.StandardMaterial('mat',s);m.diffuseColor=B.Color3.White();m.specularColor=B.Color3.Black();floor.material=m;floor.receiveShadows=true;
const sg=new B.ShadowGenerator(1024,sun);sg.useBlurExponentialShadowMap=true;sg.blurKernel=12;sg.bias=.002;window.neutral={B,e,s,c,sg};});
const info=await page.evaluate(require('./moss-stone-material.cjs'),{url:atlas,neutral:true,blend:true});
const assets=Object.fromEntries(['crag','limestone','basalt','peak'].map(k=>[k,JSON.parse(fs.readFileSync(path.join(__dirname,k+'-moss-rock.json')))]));
const render=await page.evaluate(async({assets})=>{const {B,e,s,c,sg}=neutral;const records=[];for(let i=0;i<4;i++){
const key=['crag','limestone','basalt','peak'][i],raw=assets[key],m=new B.Mesh('material-'+key,s),d=new B.VertexData(),pos=Float32Array.from(raw.positions),colors=new Float32Array(pos.length/3*4);
for(let j=0;j<pos.length/3;j++){const y=(pos[j*3+1]-raw.bounds[0][1])/(raw.bounds[1][1]-raw.bounds[0][1]),ao=.74+.27*Math.min(1,y*1.8);for(let k=0;k<3;k++)colors[j*4+k]=Math.pow(Math.max(0,raw.colors[j*3+k]),.46)*ao;colors[j*4+3]=1}
d.positions=pos;d.normals=Float32Array.from(raw.normals);d.colors=colors;d.uvs=Float32Array.from(raw.uvs);d.indices=Uint16Array.from(raw.levels[0]);d.applyToMesh(m);m.material=engine2MossNeutral.make(key,'neutral '+key);m.useVertexColors=true;m.position.x=(i%2-.5)*7;m.position.z=i<2?3.2:-3.2;if(i===3)m.scaling.setAll(.53);m.position.y=-raw.bounds[0][1];m.rotation.y=.21*(i%2-.5);m.receiveShadows=true;sg.addShadowCaster(m);
records.push({id:i,v:m.getTotalVertices(),tris:m.getTotalIndices()/3});}
await s.whenReadyAsync();e.runRenderLoop(()=>s.render());return {engine:B.Engine.Version,api:e.webGLVersion,records};},{assets});
await page.waitForTimeout(1300);await page.screenshot({path:path.join(out,'neutral-four.png')});const state=await page.evaluate(()=>({draws:neutral.e._drawCalls.current,ready:neutral.s.meshes.filter(m=>m.name.startsWith('material')).map(m=>({name:m.name,ready:m.material.isReady(m),effect:m.subMeshes[0]?.effect?.isReady(),mainUV:m.subMeshes[0]?.effect?.getVertexShaderSource?.().includes('e2StoneCells')}))}));console.log(JSON.stringify({info,render,state,errors}));assert.equal(errors.length,0);assert.ok(state.ready.every(x=>x.ready&&x.effect));fs.writeFileSync(path.join(out,'neutral-report.json'),JSON.stringify({info,render,state,errors},null,2));
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1})
