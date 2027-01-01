import {captureClassic} from './capture-edge-apron-frame.mjs';
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const read=p=>p.evaluate(()=>{
 const B=BABYLON,s=B.Engine.Instances.flatMap(e=>e.scenes).find(s=>!s.isDisposed&&s.getEngine().getRenderingCanvas()===$('artScene'));
 const bank=s.meshes.find(m=>m.uniqueId===window.terrainEdgeApronQA.meshId),cam3=s.activeCamera,engine=s.getEngine(),width=engine.getRenderWidth(),height=engine.getRenderHeight(),view=cam3.getViewMatrix(),projection=cam3.getProjectionMatrix();
 const world=new B.Vector3(2488.6,10.8,3000),pix=B.Vector3.Project(world,B.Matrix.Identity(),view.multiply(projection),cam3.viewport.toGlobal(width,height));
 // Project actual point recovered from the prior live frame and cast the exact world ray.
 const unproject=z=>B.Vector3.Unproject(new B.Vector3(pix.x,pix.y,z),width,height,B.Matrix.Identity(),view,projection);
 const origin=unproject(0),far=unproject(1),ray=new B.Ray(origin,far.subtract(origin).normalize());
 const hit=ray.intersectsMesh(bank,false),nav=[];
 for(let x=100;x<=2900;x+=100)for(let y=100;y<=2900;y+=100)nav.push([free(x,y,heroRadius(player)),!!inCover({x,y})]);
 return {id:bank.uniqueId,vertices:bank.getTotalVertices(),indices:bank.getTotalIndices(),material:bank.material.name,meshCount:s.meshes.length,materialCount:s.materials.length,textureCount:s.textures.length,lights:s.lights.length,nav,authority:{time,player:[player.x,player.y,player.hp,player.gold],score:score.slice(),camps:camps.map(c=>[c.x,c.y,c.hp]),base:bases.map(c=>c.hp)},ray:{pixel:[pix.x,pix.y],inView:pix.x>=0&&pix.x<width&&pix.y>=0&&pix.y<height,hit:hit.hit,point:hit.pickedPoint?.asArray()??null,distance:hit.distance},draws:engine._drawCalls.current};
});
export async function captureEdgeApron(p,dir,report,save){
 const r=report.edge={scope:'Actual map perimeter at the camera of native match defect, controlled stock render; no authority or navigation mutations, art and device pending.',frames:[],errors:[]};
 let old;
 try{
 old=await p.evaluate(()=>{
  const scene=BABYLON.Engine.Instances.flatMap(e=>e.scenes).find(s=>!s.isDisposed&&s.getEngine().getRenderingCanvas()===$('artScene'));
  const q={time,paused,freezeUntil,cameraFree,focus:{...cameraFocus},cam:{x:cam.x,y:cam.y},zoom:cameraZoom,goal:cameraGoal,third:thirdPerson,animations:scene.animationsEnabled,orbit,yaw,ca,sa,tilt,tiltGoal};
  paused=true;freezeUntil=Number.MAX_SAFE_INTEGER;setThirdPerson(false);
  // turnView(dt) executes even in paused frames. Snap its existing target before the actual stock draw, so no raw camera drift.
  yaw=orbit;ca=Math.cos(yaw);sa=Math.sin(yaw);tilt=tiltGoal=clamp(tiltGoal,29-pitches[pitchChoice],73-pitches[pitchChoice]);cameraFree=true;cameraFocus.x=2272.8;cameraFocus.y=2655.6;Object.assign(cam,{x:2272.8,y:2655.6});rememberPose(cam);cameraZoom=cameraGoal=.78;scene.animationsEnabled=false;return q;
 });
 for(const [phase,clock] of [['day',150],['night',390]]){
  await p.evaluate(clock=>{time=clock;drawFrame({});if(Math.abs(renderClock-time)>1e-6)throw Error('stock edge clock mismatch')},clock);
  await p.waitForFunction(phase=>modernRenderer.info().dayNight?.phase===phase,phase,{timeout:60000});
  for(const lane of ['A','B','A2']){
   await p.evaluate(on=>{window.terrainEdgeApronQA.apply(on);drawFrame({});if(Math.abs(renderClock-time)>1e-6)throw Error('stock edge clock mismatch')},lane==='B');
   const f=await captureClassic(p,dir,'edge-'+phase+'-'+lane,{phase,lane,clock},report.integratedHead);f.edge=await read(p);r.frames.push(f);save();
  }
 }
 const groups=[r.frames.slice(0,3),r.frames.slice(3,6)];
 r.gates={sixActual:r.frames.length===6&&r.frames.every(f=>f.native&&f.backend==='WebGL'&&f.edge.ray.inView&&f.edge.ray.hit&&f.phase===f.checkpoint.phase),
  actualBank:groups.every(([a,b,c])=>a.edge.material==='mountain shelf'&&b.edge.material==='moss / limestone'&&c.edge.material==='mountain shelf'&&Math.abs(a.edge.ray.point[2]-3000)<.1&&b.edge.ray.point[2]>3000.1&&Math.abs(c.edge.ray.point[2]-3000)<.1),
  sameBudget:groups.every(g=>g.every(f=>['id','vertices','indices','meshCount','materialCount','textureCount','lights'].every(k=>f.edge[k]===g[0].edge[k])&&f.draws===g[0].draws&&f.indices===g[0].indices)),
  sameContext:groups.every(g=>g.every(f=>['camera','light','resolution','time','phase','zoom'].every(k=>same(f[k],g[0][k]))&&same(f.edge.authority,g[0].edge.authority)&&same(f.edge.nav,g[0].edge.nav))),
  restored:groups.every(([a,,c])=>a.sha256===c.sha256),noError:true};
 }catch(e){r.errors.push(String(e.stack||e));r.gates={...(r.gates||{}),noError:false}}
 finally{if(old)await p.evaluate(q=>{window.terrainEdgeApronQA.apply(false);time=q.time;setThirdPerson(q.third);orbit=q.orbit;yaw=q.yaw;ca=q.ca;sa=q.sa;tilt=q.tilt;tiltGoal=q.tiltGoal;cameraFree=q.cameraFree;Object.assign(cameraFocus,q.focus);Object.assign(cam,q.cam);rememberPose(cam);cameraZoom=q.zoom;cameraGoal=q.goal;const scene=BABYLON.Engine.Instances.flatMap(e=>e.scenes).find(s=>!s.isDisposed&&s.getEngine().getRenderingCanvas()===$('artScene'));scene.animationsEnabled=q.animations;freezeUntil=q.freezeUntil;paused=q.paused},old).catch(e=>r.errors.push(e.message))}
 r.status=Object.values(r.gates??{}).every(Boolean)&&!r.errors.length?'NATIVE_EDGE_APRON_PASS_ART_DEVICE_PENDING':'HOLD';save();return r;
}
