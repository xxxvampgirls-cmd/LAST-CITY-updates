import { bindFoxVariants } from './classic-fox-variants.mjs?v=2';
import {bindFeet} from './classic-feet.mjs?v=172';
// Mesh visibility is instance-local: restore original values when leaving cover.
function shelterVisual(root){let saved=null;return alpha=>{if(alpha<1){saved??=root.getChildMeshes().map(m=>[m,m.visibility]);for(const [m,v] of saved)m.visibility=v*alpha}else if(saved){for(const [m,v] of saved)m.visibility=v;saved=null}}}
// Original animated fox prototype; native Babylon geometry, no borrowed character asset.
export function makeFoxPrototype(B,scene){
 const root=new B.TransformNode('kitsune',scene),parts=[],legs=[],tails=[];
 function mat(n,hex){let m=new B.StandardMaterial(n,scene);m.diffuseColor=B.Color3.FromHexString(hex);m.specularColor=new B.Color3(.07,.07,.07);return m}
 const white=mat('fur','#f5e1ca'),red=mat('red markings','#b52f49'),dark=mat('dark paws','#343244'),gold=mat('gold ornament','#d6a354'),pink=mat('inner ear','#e899a1');
 const V=(x,y,z)=>new B.Vector3(x,y,z);
 function ell(name,x,y,z,sx,sy,sz,m,parent=root){let o=B.MeshBuilder.CreateSphere(name,{diameter:2,segments:12},scene);o.parent=parent;o.position.set(x,y,z);o.scaling.set(sx,sy,sz);o.material=m;o.isPickable=false;parts.push(o);return o}
 function tube(name,path,radii,m,parent=root){let o=B.MeshBuilder.CreateTube(name,{path:path.map(a=>V(...a)),radiusFunction:i=>radii[i],tessellation:10,cap:B.Mesh.CAP_ALL},scene);o.parent=parent;o.material=m;o.isPickable=false;parts.push(o);return o}
 ell('body',-1,10,0,9,5.1,4.7,white);ell('chest',5.5,11,0,4.6,5.5,4.2,white);ell('head',10,16,0,5.1,5.3,4.6,white);ell('muzzle',14,13.8,0,3.6,2.6,2.6,white);ell('nose',16.9,14.6,0,1.25,.9,1.25,dark);
 for(let s of [-1,1]){tube('ear',[[8,18,s*3],[7.5,21,s*3.6],[6.8,25,s*4.5]],[2.4,1.7,.03],white);tube('ear accent',[[9.3,19,s*3],[8.8,22,s*3.7],[7.3,24,s*4.4]],[1.1,.7,.03],pink);ell('eye',12.0,17,s*3.75,.9,1.1,.4,dark);ell('eye glint',12.2,17.25,s*4,.28,.30,.15,gold);tube('cheek stripe',[[11.5,14.7,s*4.05],[9.4,13.9,s*4.1],[8.3,14.8,s*3.9]],[.33,.49,.05],red);
 for(let f of [-1,1]){let leg=new B.TransformNode('leg',scene);leg.parent=root;leg.position.set(f===1?5:-6,8,s*3.15);tube('leg shape',[[0,0,0],[f===1?-.3:-1.7,-3,0],[.8,-6,0]],[1.8,1.25,.95],white,leg);ell('paw',1,-6,0,1.9,1.3,1.25,dark,leg);legs.push({leg,phase:s*f*Math.PI*.5})}}
 let collar=B.MeshBuilder.CreateTorus('collar',{diameter:7.4,thickness:.8,tessellation:24},scene);collar.parent=root;collar.rotation.z=Math.PI/2;collar.position.set(6.5,12.2,0);collar.material=red;parts.push(collar);ell('bell',6.8,7.6,0,1.6,1.6,1.6,gold);
 for(let i=-1;i<=1;i++){let t=new B.TransformNode('tail',scene);t.parent=root;t.position.set(-8,11,i*1.4);let z=i*7;let p=[[0,0,0],[-4,2,z*.23],[-9,6,z*.62],[-13,11,z],[-13,15,z*1.16],[-11,17,z*1.22]];tube('tail fur',p,[1.7,3.1,4,3.7,2.3,.07],white,t);tube('tail tip',[p[3],p[4],p[5]],[3.73,2.33,.08],red,t);tails.push({t,i})}
 root.setEnabled(false);const cover=shelterVisual(root);
 return {root,update(p,t){root.setEnabled(true);root.position.set(p.x,(p.walk?Math.abs(Math.sin(p.gait||0))*.9:0)+(p.shelterLift||0),p.y);cover(p.shelterAlpha??1);root.rotation.y=-(p.angle||0);let k=p.scale||1;root.scaling.setAll(k);for(let a of legs)a.leg.rotation.z=p.walk?Math.sin((p.gait||0)+a.phase)*.56:.025*Math.sin(t*2+a.phase);for(let a of tails){a.t.rotation.y=Math.sin(t*3+a.i*.85)*.16;a.t.rotation.z=Math.sin(t*2.4+a.i*.5)*.09}},hide(){cover(1);root.setEnabled(false)},dispose(){root.dispose(false,true)}}
}

// Exact DEFLATE member GLB/animal_fox.glb from the shipped CC0 ZIP.
const FOX_ARCHIVE='./Cute-Pets-Wildlife-FREE-Sample-CC0.zip';
const FOX_RANGE='bytes=538940-1046155', FOX_CONTENT_RANGE='bytes 538940-1046155/4655836';
async function fetchFoxRange(){
 if(typeof DecompressionStream!=='function')return null;
 try{
  const res=await fetch(FOX_ARCHIVE,{headers:{Range:FOX_RANGE}});
  if(res.status===200)return {zip:await res.arrayBuffer()};
  if(res.status!==206||res.headers.get('content-range')!==FOX_CONTENT_RANGE){
   await res.body?.cancel();return null;
  }
  const member=await res.arrayBuffer();
  if(member.byteLength!==507216)return null;
  // Wrap the existing DEFLATE payload in GZIP so the browser verifies CRC and size.
  const header=new Uint8Array([31,139,8,0,0,0,0,0,0,255]), tail=new DataView(new ArrayBuffer(8));
  tail.setUint32(0,0xd7c9f0bb,true);tail.setUint32(4,940392,true);
  const bytes=await new Response(new Blob([header,member,tail.buffer]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  if(bytes.byteLength!==940392||new DataView(bytes).getUint32(0,true)!==0x46546c67)return null;
  return {glb:new Uint8Array(bytes)};
 }catch{return null;}
}

async function fetchFoxBytes(){
 const partial=await fetchFoxRange();
 if(partial?.glb)return partial.glb;
 let buf=partial?.zip;
 if(!buf){
  const res=await fetch(FOX_ARCHIVE);if(!res.ok)throw Error('Pet ZIP '+res.status);
  buf=await res.arrayBuffer();
 }
 const d=new DataView(buf),u=new Uint8Array(buf);let end=-1;
 for(let i=buf.byteLength-22;i>=Math.max(0,buf.byteLength-65557);i--)if(d.getUint32(i,true)===0x06054b50){end=i;break}
 if(end<0)throw Error('ZIP directory missing');let p=d.getUint32(end+16,true),entries=[];
 for(let j=0;j<d.getUint16(end+10,true);j++){if(d.getUint32(p,true)!==0x02014b50)throw Error('Invalid ZIP');let n=d.getUint16(p+28,true),name=new TextDecoder().decode(u.subarray(p+46,p+46+n));if(/fox/i.test(name)&&/\.glb$/i.test(name))entries.push({name,p});p+=46+n+d.getUint16(p+30,true)+d.getUint16(p+32,true)}
 entries.sort((a,b)=>Number(/lod[1-9]/i.test(a.name))-Number(/lod[1-9]/i.test(b.name)));if(!entries.length)throw Error('Fox GLB missing');p=entries[0].p;
 let off=d.getUint32(p+42,true),start=off+30+d.getUint16(off+26,true)+d.getUint16(off+28,true),bytes=u.slice(start,start+d.getUint32(p+20,true)),method=d.getUint16(p+10,true);if(method===8){try{bytes=new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer())}catch(err){const {inflateSync}=await import('https://cdn.jsdelivr.net/npm/fflate@0.8.2/esm/browser.js');bytes=inflateSync(bytes)}}else if(method!==0)throw Error('Unsupported ZIP compression');
 return bytes;
}
let foxBytes;
const sceneFoxURLs=new WeakMap();
export async function loadAnimatedFox(B,scene,{lod1=false}={}){
 const bytes=await (foxBytes??=fetchFoxBytes().catch(error=>{foxBytes=undefined;throw error}));
 let url=sceneFoxURLs.get(scene);
 if(!url){url=URL.createObjectURL(new Blob([bytes],{type:'model/gltf-binary'}));sceneFoxURLs.set(scene,url);scene.onDisposeObservable.addOnce(()=>URL.revokeObjectURL(url));}
 const a=await B.SceneLoader.LoadAssetContainerAsync('',url,scene,undefined,'.glb');
 a.addAllToScene();const root=new B.TransformNode('fox-world',scene),offset=new B.TransformNode('fox-offset',scene);offset.parent=root;let min=new B.Vector3(Infinity,Infinity,Infinity),max=new B.Vector3(-Infinity,-Infinity,-Infinity);const useLOD1=lod1&&a.meshes.some(m=>/LOD1/i.test(m.name)&&m.getTotalVertices());for(let m of a.meshes){if(!m.getTotalVertices())continue;if(useLOD1?/LOD0/i.test(m.name):/LOD1/i.test(m.name)){m.setEnabled(false);continue}m.alwaysSelectAsActiveMesh=true;m.computeWorldMatrix(true);let b=m.getBoundingInfo().boundingBox;min=B.Vector3.Minimize(min,b.minimumWorld);max=B.Vector3.Maximize(max,b.maximumWorld);m.isPickable=false}if(!Number.isFinite(min.y)||max.y-min.y<.001){a.dispose();root.dispose();throw Error('Invalid fox bounds')}for(let n of a.rootNodes)n.parent=offset;offset.position.set(-(min.x+max.x)/2,-min.y,-(min.z+max.z)/2);offset.scaling.setAll(1);let base=20/(max.y-min.y),groups=a.animationGroups;groups.forEach(g=>g.stop());let find=re=>groups.find(g=>re.test(g.name)),idle=find(/idle|stand|breath/i),walk=find(/walk/i),run=find(/run|trot/i)||walk,attack=find(/attack|bite/i),jump=find(/jump/i),sit=find(/^sit$/i),idleAlt=find(/^idle_alt$/i);if(!idle||!walk){a.dispose();root.dispose();throw Error('Fox locomotion clips missing: '+groups.map(g=>g.name).join(', '))}let active=null;root.setEnabled(false);console.info('Fox animations',groups.map(g=>g.name));

 const setVariant=bindFoxVariants(B,a.meshes);
 const poseTargets=new Map();
 for(const g of groups)for(const {target} of g.targetedAnimations)
   if(target?.rotationQuaternion)poseTargets.set(target.name,target);
 const layers=[['Head','headPitch','headYaw','headRoll'],['Spine','torsoPitch',null,'torsoRoll'],
   ['Tail_1','tailPitch','tailYaw'],['Jaw','jaw'],['Ear_L',null,null,'earL'],['Ear_R',null,null,'earR'],
   ['FrontUpperLeg_L','pawL'],['FrontUpperLeg_R','pawR'],['BackUpperLeg_L','hindL'],['BackUpperLeg_R','hindR']]
   .flatMap(([name,x,y,z])=>{const target=poseTargets.get(name);return target?[{target,x,y,z,base:new B.Quaternion(),delta:new B.Quaternion(),dirty:false}]:[]});
 function clearPose(){for(const l of layers)if(l.dirty){l.target.rotationQuaternion.copyFrom(l.base);l.dirty=false}}
 function extraPose(p,grounded){
   if(!p)return;
   for(const l of layers){
     const x=p[l.x]||0,y=p[l.y]||0,z=p[l.z]||0;if(!x&&!y&&!z)continue;
     l.base.copyFrom(l.target.rotationQuaternion);
     B.Quaternion.RotationYawPitchRollToRef(y,x,z,l.delta);
     l.base.multiplyToRef(l.delta,l.target.rotationQuaternion);l.dirty=true;
   }
   if(p.bodyY>0&&!grounded)root.position.y+=p.bodyY*20;
 }
 const clips=new Map(groups.map(g=>[g.name.toLowerCase(),g]));
 const contact=bindFeet(B,scene,root,a.skeletons[0],'fox');
 const blendNodes=Array.from(poseTargets.values(),target=>({target,quaternion:new B.Quaternion(),position:new B.Vector3()}));
 let changed=0,prev,yaw,lastX,lastY,gait=0,transition=false;const cover=shelterVisual(root);
 return {root,clips,setVariant,get action(){return active?.name},update(p,t,height){
   clearPose();
   const dt=Math.max(0,Math.min(.12,t-(prev??t)));prev=t;
   root.setEnabled(true);root.position.set(p.x,p.shelterLift||0,p.y);cover(p.shelterAlpha??1);
   const angle=Math.PI/2-(p.angle||0);yaw??=angle;
   yaw+=Math.atan2(Math.sin(angle-yaw),Math.cos(angle-yaw))*(1-Math.exp(-dt*15));
   root.rotation.y=yaw;root.scaling.setAll(base*(p.scale||1));
   const rest={combat:'assist',victory:'jump',look:'idle_alt',sit:'sit',sniff:'eat',sleep:'sleep',guard:'assist',rebound:'jump',sleep:'sleep',eat:'eat',assist:'assist',jump:'jump'};
   const distance=Math.hypot(p.x-(lastX??p.x),p.y-(lastY??p.y));
   lastX=p.x;lastY=p.y;
   const key=p.testClip||(p.state==='rebound'?'jump':p.attack?'attack':p.summon?'jump':p.speed>3?(p.speed>(active===run?67:84)?'run':'walk'):rest[p.state]||'idle');
   const g=clips.get(key)||idle;
   if(g!==active){
     transition=!!active;
     if(transition)for(const n of blendNodes){n.quaternion.copyFrom(n.target.rotationQuaternion);n.position.copyFrom(n.target.position);}
     active?.stop();active=g;changed=t;
     g.start(!['attack','jump','hit','death'].includes(key),1,g.from,g.to);g.pause();
   }
   const alpha=Math.min(1,Math.max(0,(t-changed)/.16));
   const duration=(g.to-g.from)/g.targetedAnimations[0].animation.framePerSecond;
   const rate=g===walk||g===run?Math.max(.55,Math.min(1.8,p.speed/((g===run?165:76)*(p.scale||1)))):1;
   if(t===changed)g.elapsed=0;else g.elapsed=(g.elapsed||0)+dt*rate;
   const locomotion=!p.testClip&&(g===walk||g===run);
   const stride=(g===run?25:11)*(p.scale||1);
   if(locomotion&&distance<40)gait=(gait+distance/stride)%1;
   if(contact)Object.assign(contact,{on:locomotion,phase:gait,stride,run:g===run,height});
   const phase=locomotion?gait:g.elapsed/(key==='attack'?.64:key==='jump'?.68:duration);
   g.goToFrame(g.from+(g.to-g.from)*(g.loopAnimation?phase%1:Math.min(1,phase)));
   if(transition&&alpha<1){
    const w=alpha*alpha*(3-2*alpha);
    for(const n of blendNodes){
     B.Quaternion.SlerpToRef(n.quaternion,n.target.rotationQuaternion,w,n.target.rotationQuaternion);
     B.Vector3.LerpToRef(n.position,n.target.position,w,n.target.position);
    }
   }else transition=false;
   extraPose(p.extraPose,key!=='idle'&&key!=='idle_alt');

 },hide(){clearPose();cover(1);root.setEnabled(false);active?.stop();active=null;transition=false;prev=yaw=lastX=lastY=undefined;gait=0},dispose(){a.dispose();root.dispose()}};
}
