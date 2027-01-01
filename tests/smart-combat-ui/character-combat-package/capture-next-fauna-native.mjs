import {captureClassic} from './capture-classic.mjs';
export async function captureNextFauna(p,out,head,flag){
 const r={scope:'Actual loaded scene, same authored camera station day/night, controlled camera/time only; no gameplay or asset replacement',flag,frames:[],errors:[],gates:{}};
 let old;
 try{
  old=await p.evaluate(()=>{
   const w=worldForRender();if(!Array.isArray(w.groves)||!river?.stream)throw Error('actual world groves/river missing');
   const candidates=w.groves.filter(a=>a.pink&&Math.sin(a.seed*18)>.72).flatMap(a=>Array.from({length:16},(_,i)=>{const q=river.stream(i*180+90);return {a,q,d:Math.hypot(a.x-q.x,a.z-q.y)}}).filter(x=>!river.bridges.some(b=>Math.hypot(b.x-x.q.x,b.y-x.q.y)<110))).sort((a,b)=>a.d-b.d);
   if(!candidates.length)throw Error('no authored grove near river');
   const x=candidates[0],site={x:(x.a.x+x.q.x)*.5,y:(x.a.z+x.q.y)*.5,grove:[x.a.x,x.a.z,x.a.seed],channel:[x.q.x,x.q.y],distance:x.d};
   const save={time,freezeUntil,cam:{x:cam.x,y:cam.y},focus:{...cameraFocus},cameraFree,cameraZoom,cameraGoal,third:thirdPerson,site};
   freezeUntil=Number.MAX_SAFE_INTEGER;setThirdPerson(false);cameraFree=true;cameraFocus.x=cam.x=site.x;cameraFocus.y=cam.y=site.y;rememberPose(cam);cameraZoom=cameraGoal=.78;time=150;
   return save;
  });
  const snapshot=()=>p.evaluate(()=>{
   const s=BABYLON.Engine.Instances.flatMap(e=>e.scenes).find(x=>!x.isDisposed&&x.getEngine().getRenderingCanvas()===$('artScene'));
   const data=name=>{const m=s?.meshes.find(m=>m.material?.name===name),n=m?.thinInstanceCount??0,a=m?Array.from(m._thinInstanceDataStorage.matrixData.slice(0,n*16)):[];return {count:n,matrices:Array.from({length:n},(_,i)=>a.slice(i*16,i*16+16))}};
   const blue=data('blue-bolts'),birds=data('destruction-fragments'),petals=data('sakura drift');
   const sizes=m=>[Math.hypot(...m.slice(0,3)),Math.hypot(...m.slice(4,7)),Math.hypot(...m.slice(8,11))];
   const match=(m,expected)=>sizes(m).every((x,i)=>Math.abs(x-expected[i])<.0001);
   const fish=blue.matrices.filter(m=>match(m,[3.1,.25,.79])||match(m,[1.6,.21,.38])).map(m=>({xyz:m.slice(12,15),size:sizes(m),wet:river.blocked(m[12],m[14])}));
   const swifts=birds.matrices.filter(m=>match(m,[5,.96,1.4])||match(m,[1.65,.45,5.4])).map(m=>({xyz:m.slice(12,15),size:sizes(m)}));
   const wings=petals.matrices.filter(m=>match(m,[1.6,2.4,1])).map(m=>m.slice(12,15));
   return {time,dayNight:modernRenderer.info().dayNight,camera:[cam.x,cam.y,cameraZoom],fish,swifts,wings,counts:[blue.count,birds.count,petals.count],budget:[64,96,modernRenderer.info().mobile?18:42],draws:modernRenderer.info().drawCalls,triangles:modernRenderer.info().triangles,resources:[s.meshes.length,s.materials.length,s.textures.length,s.lights.length]};
  });
  r.site=old.site;
  for(const [clock,phase] of [[150,'day'],[390,'night']]){
   await p.evaluate(t=>{time=t;},clock);await p.waitForFunction(phase=>modernRenderer.info().dayNight.phase===phase,phase,{timeout:15000});
   r[phase]=await snapshot();r.frames.push(await captureClassic(p,out,'fauna-'+phase,{site:r.site,flag,phase},head));
  }
  r.gates={bounded:r.day.counts[0]<=64&&r.day.counts[1]<=96&&r.day.counts[2]<=r.day.budget[2],renders:r.frames.length===2&&r.frames.every(f=>f.native),dayNight:r.day.dayNight.phase==='day'&&r.night.dayNight.phase==='night',nightOff:r.night.fish.length===0&&r.night.swifts.length===0&&r.night.wings.length===0,actualDay:flag?r.day.fish.length>0&&r.day.fish.every(f=>f.wet)&&r.day.swifts.length>0&&r.day.wings.length>0:r.day.fish.length===0&&r.day.swifts.length===0&&r.day.wings.length===0};
 }catch(e){r.errors.push(String(e.stack||e));}
 finally{if(old)await p.evaluate(o=>{time=o.time;freezeUntil=o.freezeUntil;cameraFree=o.cameraFree;Object.assign(cameraFocus,o.focus);Object.assign(cam,o.cam);rememberPose(cam);cameraZoom=o.cameraZoom;cameraGoal=o.cameraGoal;setThirdPerson(o.third);},old).catch(e=>r.errors.push(String(e)));}
 r.status=Object.values(r.gates).length===5&&Object.values(r.gates).every(Boolean)&&!r.errors.length?'PASS':'HOLD';return r;
}
