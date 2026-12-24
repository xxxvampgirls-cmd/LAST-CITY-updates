/* Rendered Babylon runtime stride check on the actual shared game loader.
 * One cycle per gait, actual skinned vertices and explicit authored stance phases.
 * Runs only in QA, no public fixture or hardware FPS claim. */
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),http=require('node:http'),{chromium}=require('playwright-core');
const root=path.resolve(__dirname,'../arena'),assetRoot=process.env.CLASSIC_VENDOR||process.env.CLASSIC_VENDOR_DIR;
const html=`<!doctype html><canvas id="c" width="400" height="300"></canvas><script src="/babylon.js"></script><script src="/babylonjs.loaders.min.js"></script><script type=module>
import {loadCompanionRig} from './classic-companion-rig.mjs';
const B=BABYLON,engine=new B.Engine(document.querySelector('#c'),true),scene=new B.Scene(engine);new B.ArcRotateCamera('cam',1.1,1.1,60,new B.Vector3(0,10,0),scene);new B.HemisphericLight('light',new B.Vector3(0,1,0),scene);
window.check=async function(species){
 const rig=await loadCompanionRig(B,scene,species,{lod1:true}),r=rig.root;
 const m=r.getChildMeshes().find(m=>m.isEnabled()&&m.skeleton&&m.getTotalVertices())||r.getChildMeshes().find(m=>/LOD1/.test(m.name)&&m.skeleton);
 const raw=m.getVerticesData(B.VertexBuffer.PositionKind),masks=[[],[],[],[]];
 const yMax=species==='persik'?.25:.23;for(let i=0;i<raw.length;i+=3){const x=raw[i],y=raw[i+1],z=raw[i+2];if(Math.abs(x)>.13&&y<yMax&&(z>.16||z<-.15))masks[(x>0?2:0)+(z>.16?1:0)].push(i);}
 const gait={volchok:[.28/.65,.35/.31],pushinka:[.22/.65,.29/.31],persik:[.25/.65,.32/.31]}[species],rows=[];
 for(const [mode,speed,starts,duty,s] of [['walk',18,[0,.25,.50,.75],.65,gait[0]],['run',112,[0,.32,.13,.44],.31,gait[1]]]){
  rig.hide();const p={x:0,y:0,angle:0,state:'follow',speed,scale:1};rig.update(p,0,()=>0,true);scene.render();
  const stride=s*r.scaling.x,steps=120,v=new B.Vector3(),samples=[];
  for(let k=0;k<=steps;k++){p.x=stride*k/steps;rig.update(p,k/120,()=>0,true);scene.render();const a=m.getPositionData(true,true),wm=m.computeWorldMatrix(true);samples.push(masks.map(ids=>{let x=0,z=0,y=Infinity;for(const i of ids){B.Vector3.TransformCoordinatesFromFloatsToRef(a[i],a[i+1],a[i+2],wm,v);x+=v.x;z+=v.z;y=Math.min(y,v.y)}return[x/ids.length,y,z/ids.length]}))}
  const perPad=starts.map((start,j)=>{const segments=[];let seg=null;for(let k=0;k<samples.length;k++){const ph=(k/steps-start+1)%1;if(ph>.02&&ph<duty-.02){if(!seg)segments.push(seg=[]);seg.push(samples[k][j])}else seg=null}const spread=Math.max(...segments.map(pts=>Math.hypot(Math.max(...pts.map(v=>v[0]))-Math.min(...pts.map(v=>v[0])),Math.max(...pts.map(v=>v[2]))-Math.min(...pts.map(v=>v[2])))));return {spread,relative:spread/r.scaling.x,minY:Math.min(...segments.flat().map(v=>v[1])),segments:segments.length}});
  rows.push({species,mode,actualClip:rig.action,scale:r.scaling.x,stride,maskCounts:masks.map(a=>a.length),perPad});
 }
 rig.dispose();return rows;
}
window.ready=true;
</script>`;
const server=http.createServer(async(req,res)=>{const p=new URL(req.url,'http://localhost').pathname;if(p==='/'){res.setHeader('content-type','text/html');return res.end(html)}if(p==='/babylon.js'||p==='/babylonjs.loaders.min.js'){if(assetRoot){res.setHeader('content-type','text/javascript');return fs.createReadStream(path.join(assetRoot,p.slice(1))).pipe(res)}res.writeHead(302,{Location:p.endsWith('loaders.min.js')?'https://cdn.jsdelivr.net/npm/babylonjs-loaders@9.39.0/babylonjs.loaders.min.js':'https://cdn.jsdelivr.net/npm/babylonjs@9.39.0/babylon.js'});return res.end()}const f=path.resolve(root,'.'+p);if(!f.startsWith(root+path.sep)||!fs.existsSync(f)){res.writeHead(404);return res.end()}res.setHeader('content-type',p.endsWith('.glb')?'model/gltf-binary':'text/javascript');fs.createReadStream(f).pipe(res)});
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--no-sandbox','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});try{const p=await browser.newPage({viewport:{width:400,height:300},ignoreHTTPSErrors:true}),errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto('http://127.0.0.1:'+server.address().port+'/');await p.waitForFunction(()=>window.ready,{timeout:30000});let all=[];for(const s of ['volchok','pushinka','persik']){const rows=await p.evaluate(s=>window.check(s),s);console.log(JSON.stringify(rows));all.push(...rows)}assert.deepEqual(errors,[]);assert.ok(all.every(r=>r.actualClip===r.mode&&r.maskCounts.every(x=>x>5)&&r.perPad.every(x=>Number.isFinite(x.relative)&&x.relative<.03&&x.minY>-.55)),JSON.stringify(all));console.log('PASS actual game rig calibrated travel stride on all three species');}finally{await browser.close();server.close()}})().catch(e=>{console.error(e);server.close();process.exitCode=1});
