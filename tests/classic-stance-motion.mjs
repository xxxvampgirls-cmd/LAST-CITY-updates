// Local, no remote assets. Run with CLASSIC_ASSETS pointing to the existing
// GLB/UAL directory. CONTROL=1 isolates the old, unreflected lateral axis.
// Measures supported ankle translation, not skin vertices or visual approval.
import assert from 'node:assert/strict';
import path from 'node:path';
import {createRequire} from 'node:module';
import fs from 'node:fs';
const require=createRequire(import.meta.url),B=require('babylonjs');require('babylonjs-loaders');
globalThis.location={search:'?nextControls=1&phase3=1'};
const hz=Number(process.env.HZ||60);assert([30,60,120].includes(hz));
const source=process.env.CLASSIC_ASSETS||'arena/';
const bin=fs.readFileSync(path.join(source,'classic-ual.bin')),n=bin.readUInt32LE(),bank={clips:JSON.parse(bin.subarray(4,4+n)),data:new Int16Array(bin.buffer,bin.byteOffset+4+n)};
const eng=new B.NullEngine();
for(const [file,id] of [['magnific_image-to-3d_WD4HkERcXe',2],['voron',3],['iskra',4],['oni',5],['zhbec',6],['nexia',7],['magnific_image-to-3d_lJQ0Xsfgv9',8],['krayn',9]]){
 const scene=new B.Scene(eng);
 const a=await B.SceneLoader.LoadAssetContainerAsync('','data:;base64,'+fs.readFileSync(path.join(source,file+'.glb')).toString('base64'),scene,null,'.glb');
 const {bindCast,playCast}=await import('../arena/classic-motion.mjs');
 let min=new B.Vector3(Infinity,Infinity,Infinity),max=min.negate();
 for(const m of a.meshes)if(m.getTotalVertices()){m.computeWorldMatrix(true);let b=m.getBoundingInfo().boundingBox;min=B.Vector3.Minimize(min,b.minimumWorld);max=B.Vector3.Maximize(max,b.maximumWorld)}
 const rigs=bindCast(B,scene,a,min,max,bank,file),root=new B.TransformNode('r',scene),offset=new B.TransformNode('o',scene);
 offset.parent=root;for(const node of a.rootNodes)node.parent=offset;offset.position.set(-(min.x+max.x)/2,-min.y,-(min.z+max.z)/2);root.scaling.setAll(48/(max.y-min.y));
 const u={a,root,offset,rigs,active:null,premiumMotion:true},rig=rigs[0],mesh=a.meshes.find(m=>m.skeleton===rig.sk);
 if(process.env.CONTROL==='1')for(const r of rigs)r.lateralSign=1;
 let h={id,x:0,y:0,angle:0,speed:0,walk:false},samples=[],prev=new Map(),clips=new Set();
 for(let i=0;i<5*hz;i++){
  const k=i*60/hz;
  const speed=k<80?82:k<160?183:k<202?0:k<280?140:0;
  h.strike=k>=220&&k<235?(235-k)/60:0;h.period=.6;h.attack=h.strike;h.angle=k<210?0:hz===60?.75:Math.PI/2;h.x+=Math.cos(h.angle)*speed/hz;h.y+=Math.sin(h.angle)*speed/hz;h.walk=speed>0;h.speed=speed;h.speedX=Math.cos(h.angle)*speed;h.speedY=Math.sin(h.angle)*speed;
  root.position.set(h.x,0,h.y);
  clips.add(playCast(u,h,i/hz,hz===60?()=>0:(x,y)=>Math.sin(x*.01)*1.3));scene.onBeforeRenderObservable.notifyObservers(scene);
  const wm=mesh.computeWorldMatrix(true);
  for(const [index,anchor] of rig.anchors||[]){
   const pos=B.Vector3.TransformCoordinates(rig.bones[index+2].getAbsolutePosition(),wm);
   const old=prev.get(index);
   if(old?.a===anchor&&speed>0&&old.i===i-1)samples.push(Math.hypot(pos.x-old.x,pos.z-old.z));
   prev.set(index,{a:anchor,i,x:pos.x,z:pos.z});
  }
 }
 samples.sort((a,b)=>a-b);
 console.log(file,id,rig.lateralSign,samples.length,samples[Math.floor(samples.length*.95)]?.toFixed(5),samples.at(-1)?.toFixed(5),[...clips].join(','));
 assert(samples.length>(hz===30?15:80)&&samples.every(Number.isFinite));
 if(process.env.CONTROL!=='1'){
  assert(samples[Math.floor(samples.length*.95)]<.002,file+' support p95');
  assert(samples.at(-1)<.002,file+' support peak');
 }
 scene.dispose();
}
eng.dispose();