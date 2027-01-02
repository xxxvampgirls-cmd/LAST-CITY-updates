// Local, no remote assets. Run with CLASSIC_ASSETS pointing to the existing
// GLB/UAL directory. CONTROL=1 isolates the old, unreflected lateral axis.
// Checks ankle translation, strike grip and bone lengths. Requires visual review.
import assert from 'node:assert/strict';
import path from 'node:path';
import {createRequire} from 'node:module';
import fs from 'node:fs';
const require=createRequire(import.meta.url),B=require('babylonjs');require('babylonjs-loaders');
globalThis.location={search:'?nextControls=1&phase3=1&phase4=1&productionPreview=1&phase5=1'};
import {floorContact} from '../arena/classic-feet.mjs';
import {makeClassicWeapon,classicGripOffset,supportClassicGrip} from '../arena/classic-weapon-kit.mjs';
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
 const hand=rig.bones.find(b=>b.name===(id===3?'hand-1':'hand1'));
 const weapon=makeClassicWeapon(B,scene,{side:Math.floor(id/5),i:id%5},{heroMesh:mesh,handBone:hand,material:new B.StandardMaterial('grip',scene),rotation:[0,id===3?Math.PI/2:-Math.PI/2,0],offset:classicGripOffset(id,rig.unit),scale:[0,0,.53,.66,.58,.66,.58,.61,.66,.62][id]/rig.unit});
 const support=[5,6].includes(id)?supportClassicGrip(B,scene,weapon,rig,mesh,id):null;
 let gaps=[],off=[],main=[],p=B.Vector3.Zero(),plant=floorContact(mesh,root,()=>0,1000);
 if(process.env.CONTROL==='1')for(const r of rigs)r.lateralSign=1;
 let h={id,x:0,y:0,angle:0,speed:0,walk:false},samples=[],prev=new Map(),clips=new Set();
 for(let i=0;i<8*hz;i++){
  const k=i*60/hz;h.sequence=Number(process.env.COMBO||1);
  h.dead=k>=300&&k<380;h.deathAge=(k-300)/hz;h.spawn=k>=380&&k<450;h.spawnAge=(k-380)/hz;
  const speed=k<80?82:k<160?183:k<202?0:k<280?140:0;
  h.strike=k>=210&&k<251?(251-k)/60:0;h.period=.68;h.attack=h.strike;h.angle=k<210?0:hz===60?.75:Math.PI/2;h.x+=Math.cos(h.angle)*speed/hz;h.y+=Math.sin(h.angle)*speed/hz;h.walk=speed>0;h.speed=speed;h.speedX=Math.cos(h.angle)*speed;h.speedY=Math.sin(h.angle)*speed;
  root.position.set(h.x,0,h.y);
  weapon.update(h);support?.(h);clips.add(playCast(u,h,i/hz,hz===60?()=>0:(x,y)=>Math.sin(x*.01)*1.3));scene.onBeforeRenderObservable.notifyObservers(scene);
  rig.sk.computeAbsoluteMatrices(true);
  if(support&&h.strike>0)for(const j of [6,7,12,13]){
   const b=rig.bones[j];
   assert(Math.abs(B.Vector3.Distance(b.getAbsolutePosition(),b.getParent().getAbsolutePosition())-b.position.length())<.0001);
  }
  for(const b of rig.sk.bones) assert(b.getAbsolutePosition().asArray().every(Number.isFinite),b.name);
  if(h.spawn||h.dead)assert(!rig.anchors?.size);
  if(!h.dead&&!h.spawn){
   plant();gaps.push(-root.position.y);root.position.y=0;
   mesh.computeWorldMatrix(true);rig.sk.prepare(true);
   weapon.getGripToRef('primary',p);main.push(B.Vector3.Distance(p,hand.getAbsolutePosition(mesh)));
   if(support&&(id===5?h.sequence<=2:h.sequence===1)&&k>=219&&k<=242&&weapon.getGripToRef('secondary',p))off.push(B.Vector3.Distance(p,rig.bones[7].getAbsolutePosition(mesh)));
  }

  const wm=mesh.computeWorldMatrix(true);
  for(const [index,anchor] of rig.anchors||[]){
   const pos=B.Vector3.TransformCoordinates(rig.bones[index+2].getAbsolutePosition(),wm);
   const old=prev.get(index);
   if(old?.a===anchor&&speed>0&&old.i===i-1)samples.push(Math.hypot(pos.x-old.x,pos.z-old.z));
   prev.set(index,{a:anchor,i,x:pos.x,z:pos.z});
  }
 }
 samples.sort((a,b)=>a-b);
 if(support&&(id===5?h.sequence<=2:h.sequence===1))assert(off.length>0);
 if(support&&off.length)assert(Math.max(...off)<.002,'secondary grip '+id);
 assert(gaps.every(Number.isFinite));
 console.log(id,...[gaps,main,off].map(a=>a.length?[Math.min(...a),Math.max(...a)].map(x=>x.toFixed(2)):null));
 assert(samples.length>(hz===30?15:80)&&samples.every(Number.isFinite));
 if(process.env.CONTROL!=='1'){
  assert(samples[Math.floor(samples.length*.95)]<.002,file+' support p95');
  assert(samples.at(-1)<.002,file+' support peak');
 }
 scene.dispose();
}
eng.dispose();
