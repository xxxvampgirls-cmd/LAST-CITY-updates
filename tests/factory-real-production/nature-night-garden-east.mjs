import {createEastLanternSwitch} from './east-switch.mjs?v=1';
import {planEastLanternApproach} from './east-lantern-approach.mjs?v=1';
import {planCoverFireflies,appendCoverFireflies,tickCoverFireflies} from './living-night-cover-v2.mjs';
// Visual-only Sakura night palette. Uses existing sun and hemisphere lights.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const smooth=(a,b,x)=>{let t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};
const mix=(a,b,t)=>a+(b-a)*t;
const lerp3=(a,b,t)=>a.map((x,i)=>mix(x,b[i],t));
export function natureNightSample(q,enabled){
 if(!enabled||!q)return q;
 const weight=smooth(.60,.98,q.audioNight||0);
 if(weight<=0)return q;
 const alt=14*Math.PI/180,az=.35,dir=[Math.cos(alt)*Math.cos(az),-Math.sin(alt),-Math.cos(alt)*Math.sin(az)];
 const d=lerp3(q.sunDirection,dir,weight),norm=Math.hypot(...d)||1;
 return {...q,moonStrength:weight,sunDirection:d.map(x=>x/norm),sunIntensity:mix(q.sunIntensity,.66,weight),hemiIntensity:mix(q.hemiIntensity,.54,weight),sunColor:lerp3(q.sunColor,[.66,.82,1],weight),hemiColor:lerp3(q.hemiColor,[.63,.77,1],weight),ground:lerp3(q.ground,[.30,.35,.47],weight),sky:lerp3(q.sky,[.085,.14,.255],weight)};
}
// Original small procedural lunar sprite, diffuse surface relief and restrained halo.
export function moonPixels(size=128){
 const rgba=new Uint8Array(size*size*4),r=.20;
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const dx=(x+.5)/size-.5,dy=(y+.5)/size-.5,dist=Math.hypot(dx,dy),p=dx/r,q=dy/r;
  const disk=1-smooth(r-.8/size,r+.65/size,dist),halo=(Math.exp(-dist*dist*42)*.105+Math.exp(-dist*dist*12)*.02)*(1-smooth(.35,.49,dist));
  const mare=(a,b,c,d)=>Math.exp(-2.1*((p-a)**2/c**2+(q-b)**2/d**2));
  const crater=(a,b,radius)=>{const e=Math.hypot(p-a,q-b)/radius;return -.13*(1-smooth(.72,.9,e))+.11*Math.exp(-(((e-.91)*6)**2))};
  let relief=.91-.10*(1-Math.sqrt(Math.max(0,1-p*p-q*q)))-.20*mare(-.28,.23,.52,.53)-.22*mare(.33,.12,.31,.49)-.15*mare(-.12,-.43,.42,.28)+crater(-.37,-.36,.24)+crater(.4,-.35,.13)+crater(.15,.49,.12)+.04*Math.sin(p*31+q*11)*Math.sin(q*25-p*13);
  relief=clamp(relief,.53,.99);const alpha=disk+(1-disk)*halo,k=(y*size+x)*4;
  rgba[k]=Math.round(mix(122,235*relief,disk));rgba[k+1]=Math.round(mix(166,244*relief,disk));rgba[k+2]=Math.round(mix(255,255*relief,disk));rgba[k+3]=Math.round(255*alpha);
 }return rgba;
}
export function createNatureMoon(B,scene,camera){
 const tex=B.RawTexture.CreateRGBATexture(moonPixels(128),128,128,scene,false,false,B.Texture.BILINEAR_SAMPLINGMODE);
 tex.name='Nature night moon';tex.hasAlpha=true;tex.wrapU=tex.wrapV=B.Texture.CLAMP_ADDRESSMODE;
 const mat=new B.StandardMaterial('Nature night moon',scene);mat.disableLighting=true;mat.diffuseColor=B.Color3.White();mat.emissiveColor=B.Color3.White();mat.emissiveTexture=tex;mat.diffuseTexture=tex;mat.useAlphaFromDiffuseTexture=true;mat.specularColor=B.Color3.Black();mat.transparencyMode=B.Material.MATERIAL_ALPHABLEND;mat.disableDepthWrite=true;mat.backFaceCulling=false;
 const mesh=B.MeshBuilder.CreatePlane('Nature night moon',{size:1},scene);mesh.material=mat;mesh.isPickable=false;mesh.billboardMode=B.Mesh.BILLBOARDMODE_ALL;mesh.setEnabled(false);
 const dir=new B.Vector3(),point=new B.Vector3();let strength=0,front=0;
 return{
  update(map,third,q){
   strength=map===0&&third&&camera.mode===B.Camera.PERSPECTIVE_CAMERA?q?.moonStrength||0:0;
   if(strength<=.005){mesh.setEnabled(false);return;}
   dir.set(...q.sunDirection).scaleInPlace(-1).normalize();front=B.Vector3.Dot(camera.getForwardRay().direction,dir);
   if(front<.45){mesh.setEnabled(false);return;}
   const distance=camera.maxZ*.75;dir.scaleToRef(distance,point);mesh.position.copyFrom(camera.position).addInPlace(point);mesh.scaling.setAll(distance*.096);mat.alpha=strength;mesh.setEnabled(true);
  },
  info(){return {visible:mesh.isEnabled(),strength,front,texture:[128,128],shadow:false}},
  dispose(){mesh.dispose();mat.dispose();tex.dispose()}
 };
}
// One small terrain-following visual light-pool batch at existing lanterns.
// It is not an extra dynamic point light and cannot alter gameplay.
export function createNatureLanternPools(B,scene,layout,valley,{world=null,coverFireflies=false}={}){
 const centers=[],P=[],C=[],N=[],I=[],sides=16;
 const east=planEastLanternApproach(layout,valley,{enabled:true}),qaEnabled=typeof location!=='undefined'&&new URLSearchParams(location.search).get('livingNightEastApproachQA')==='1',ranges=[];
 for(const a of layout){
  if(a.asset!=='lantern'||a.x<15||a.y<15||a.x>valley.S-15||a.y>valley.S-15)continue;
  if(centers.some(p=>Math.hypot(p.x-a.x,p.y-a.y)<12))continue;centers.push(a);
  const inGarden=Math.min(Math.hypot(a.x-1047.4931,a.y-2279.8349),Math.hypot(a.x-1952.5069,a.y-720.1651))<415;
  const rings=inGarden?[0,12,26,44]:[0,11,24,39],alpha=inGarden?[.325,.275,.092,0]:[.29,.24,.085,0],base=P.length/3;
  const patch=qaEnabled&&east.sites.has(a)?{po:P.length,co:C.length,beforeP:[],beforeC:[],afterP:[],afterC:[]}:null;
  for(let r=0;r<rings.length;r++)for(let j=0;j<sides;j++){
   const ang=j*2*Math.PI/sides,rad=Math.max(.3,rings[r]),x=a.x+rad*Math.cos(ang),z=a.y+rad*Math.sin(ang);
   const q=east.sites.get(a)?.[r*sides+j];
   if(q){if(patch){patch.beforeP.push(x,valley.land(x,z)+.62,z);patch.beforeC.push(1,.63+.11*r/3,.23+.08*r/3,alpha[r]);patch.afterP.push(q.x,q.y,q.z);patch.afterC.push(...q.color);}P.push(q.x,q.y,q.z);C.push(...q.color);}else{P.push(x,valley.land(x,z)+.62,z);C.push(1,.63+.11*r/3,.23+.08*r/3,alpha[r]);}N.push(0,1,0);
  }
  if(patch){for(const k of ['beforeP','beforeC','afterP','afterC'])patch[k]=Float32Array.from(patch[k]);ranges.push(patch);}
  for(let r=0;r<rings.length-1;r++)for(let j=0;j<sides;j++){let A=base+r*sides+j,B0=base+r*sides+(j+1)%sides,D=base+(r+1)*sides+j,E=base+(r+1)*sides+(j+1)%sides;I.push(A,D,B0,B0,D,E);}
 }
 const plan=planCoverFireflies(world,valley,{enabled:coverFireflies}),cover=appendCoverFireflies(plan,P,C,N,I);
 const mesh=new B.Mesh('Nature night warm lantern pools',scene),data=new B.VertexData();data.positions=P;data.normals=N;data.colors=C;data.indices=I;data.applyToMesh(mesh,!!cover);
 const m=new B.StandardMaterial('Nature night warm lantern pools',scene);m.disableLighting=true;m.diffuseColor=B.Color3.White();m.emissiveColor=B.Color3.White();m.specularColor=B.Color3.Black();m.transparencyMode=B.Material.MATERIAL_ALPHABLEND;m.disableDepthWrite=true;m.backFaceCulling=false;
 mesh.material=m;mesh.useVertexColors=true;mesh.hasVertexAlpha=true;mesh.isPickable=false;mesh.setEnabled(false);
 const qa=qaEnabled?createEastLanternSwitch(B,scene,mesh,ranges,cover,I):null;
 if(qa&&typeof window!=='undefined'){window.eastLanternApproachSwitch=qa.ok?qa.switch:undefined;window.eastLanternApproachSwitchInspect=()=>qa.ok?qa.state():{ok:false,reason:qa.reason};}
 return{mesh,material:m,update(q){const a=q?.moonStrength||0;m.alpha=a*.72;mesh.setEnabled(a>.01&&centers.length>0)},tick(q,time,wallMs){return tickCoverFireflies(B,mesh,cover,q,time,wallMs)},info(){return {eastApproach:{ok:east.ok,applied:east.applied,reason:east.reason||null,report:east.report||null},count:centers.length,triangles:I.length/3,enabled:mesh.isEnabled(),alpha:m.alpha,...(coverFireflies?{coverFireflies:{version:'2',enabled:!!cover,reason:cover?null:plan.reason||'existing mesh bounds rejected',count:cover?.plan.flies.length||0,triangles:cover?.plan.triangles||0,uploads:cover?.uploads||0}}:{})}},dispose(){if(qa&&typeof window!=='undefined'){delete window.eastLanternApproachSwitch;delete window.eastLanternApproachSwitchInspect;}mesh.dispose();m.dispose()}};
}

