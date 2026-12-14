import * as T from './vendor/three.module.js';
import {createSurfaceKit} from './materials.mjs';
import {characterEngine} from './characters.mjs';
import {GLTFLoader} from './vendor/loaders/GLTFLoader.js';
import {clone as cloneSkeleton} from './vendor/utils/SkeletonUtils.js';
import {MODELS} from './assets/nature-models.js';
import {GARDEN} from './assets/garden-models.js';
import {createWorldArt} from './world-art.mjs?v=22';

const loader=new GLTFLoader(), modelLibrary={}, U=1/255;
const linearLUT=Float32Array.from({length:1025},(_,i)=>{let v=i/1024;return v<=.04045?v/12.92:Math.pow((v+.055)/1.055,2.4)});const lin=v=>linearLUT[Math.max(0,Math.min(1024,Math.round(v*1024)))];
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function rng(seed){let n=seed>>>0;return()=>((n=Math.imul(1664525,n)+1013904223>>>0)/4294967296)}
function path(g,ps){g.beginPath();ps.forEach((p,i)=>i?g.lineTo(p.x,p.y):g.moveTo(p.x,p.y))}
function stroke(g,ps,w,c){path(g,ps);g.lineWidth=w;g.strokeStyle=c;g.stroke()}
function distTo(p,a,b){let x=b.x-a.x,y=b.y-a.y,n=x*x+y*y||1,t=clamp(((p.x-a.x)*x+(p.y-a.y)*y)/n,0,1);return Math.hypot(p.x-a.x-t*x,p.y-a.y-t*y)}
function distPath(p,ps){let n=Infinity;for(let i=1;i<ps.length;i++)n=Math.min(n,distTo(p,ps[i-1],ps[i]));return n}
function rgba(hex,alpha){let n=parseInt(hex.slice(1),16);return 'rgba('+[(n>>16)&255,(n>>8)&255,n&255,alpha].join(',')+')'}
function terrainTexture(w){
 const c=document.createElement('canvas');c.width=c.height=w.size>2600?3072:2048;let g=c.getContext('2d'),S=w.size,k=c.width/S,r=rng(8261+w.index);
 g.scale(k,k);g.lineJoin='round';g.lineCap='round';g.fillStyle=w.index===3?'#8eafb1':w.index===2?'#b3a27a':'#789a6b';g.fillRect(0,0,S,S);
 let palette=w.index===3?['#c0d7d6','#91b5b9','#b2c8c1']:w.index===2?['#d1c5a6','#9fa583','#b6ba91']:['#acbf80','#64885e','#93ad69','#c0c791'];
 for(let i=0;i<Math.round(S*S/2600);i++){let x=r()*S,y=r()*S,rr=20+r()*85;g.globalAlpha=.20+r()*.22;let grd=g.createRadialGradient(x,y,0,x,y,rr);let col=palette[i%palette.length];grd.addColorStop(0,rgba(col,1));grd.addColorStop(1,rgba(col,0));g.fillStyle=grd;g.fillRect(x-rr,y-rr,rr*2,rr*2)}
 g.globalAlpha=1;
 // Soft broad variations and ambient occlusion are baked once, not rendered as real-time shadows.
 for(let i=0;i<Math.round(S*S/19000);i++){let x=r()*S,y=r()*S,rr=28+r()*55;g.save();g.translate(x,y);g.rotate(r()*6.28);let gr=g.createRadialGradient(0,0,0,0,0,rr);gr.addColorStop(0,w.index===3?'rgba(236,247,244,.46)':'rgba(215,220,166,.42)');gr.addColorStop(1,'rgba(220,224,183,0)');g.scale(1,.55);g.fillStyle=gr;g.fillRect(-rr,-rr,rr*2,rr*2);g.restore()}
 // Painterly garden districts: connected masses of foliage, never a uniform empty lawn.
 const routes=w.paths.concat(w.cross),landmarks=w.bases.concat(w.camps,w.bosses);
 function organic(x,y,rx,ry,angle,c){g.save();g.translate(x,y);g.rotate(angle);g.beginPath();for(let j=0;j<18;j++){let a=j*Math.PI/9,n=1+.12*Math.sin(j*2.4+x*.027)+.05*Math.cos(j*4.2+y*.02);let px=Math.cos(a)*rx*n,py=Math.sin(a)*ry*n;j?g.lineTo(px,py):g.moveTo(px,py)}g.closePath();g.fillStyle=c;g.fill();g.restore()}
 for(let z of w.rocks){let k=Math.abs(Math.round(z.x+z.y)),R=z.r;let colors=w.index===3?['#b1c7c3','#8ea8a5','#d5e2d5']:w.index===2?['#b8ab82','#9e986c','#d3bd93']:['#698752','#91a969','#b1bd82'];
  organic(z.x,z.y,R*2.5,R*1.85,k*.62,colors[1]);organic(z.x+R*.12,z.y+R*.15,R*1.9,R*1.35,k*.62,colors[0]);organic(z.x-R*.24,z.y-R*.21,R*1.35,R*.85,k*.62,colors[2]);
  if(k%5===2||k%5===3){g.save();g.translate(z.x,z.y);g.rotate(k%4*Math.PI/2);g.fillStyle='#b4ad91';g.fillRect(-R*1.06,-R*.91,R*2.12,R*1.82);g.fillStyle='#e0d2b5';g.fillRect(-R*.99,-R*.84,R*1.98,R*1.68);g.strokeStyle='#b6a992';g.lineWidth=1;for(let j=-2;j<=2;j++){g.beginPath();g.moveTo(j*R*.38,-R*.84);g.lineTo(j*R*.38,R*.84);g.stroke()}g.restore()}
  for(let j=0;j<34;j++){let t=r()*Math.PI*2,d=(.7+r()*1.35)*R,x=z.x+Math.cos(t)*d,y=z.y+Math.sin(t)*d;if(routes.some(l=>distPath({x,y},l)<(w.paths.includes(l)?83:45)))continue;let rr=2+r()*5;organic(x,y,rr*1.6,rr*.6,t,j%9===0?'#d9a7b3':j%3===0?'#b9c688':'#658a56')}
 }
 // Decorative narrow water-like channels are painted into the landscaping only, so no invisible walls.
 for(let j=0;j<Math.round(S/280);j++){let x=(.13+r()*.74)*S,y=(.13+r()*.74)*S,rx=36+r()*38,ry=20+r()*18;let p={x,y};if(routes.some(l=>distPath(p,l)<rx+90)||landmarks.some(z=>Math.hypot(x-z.x,y-z.y)<rx+120)||w.rocks.some(z=>Math.hypot(x-z.x,y-z.y)<rx+z.r+15)||w.bush.some(z=>Math.hypot(x-z.x,y-z.y)<rx+z.r+15))continue;organic(x,y,rx+5,ry+5,.4,'#b4b596');organic(x,y,rx,ry,.4,w.index===3?'#9bc3c9':'#91bba0');g.save();g.globalAlpha=.36;for(let n=0;n<6;n++){let dy=(n-2.5)*4;g.strokeStyle='#dce9c9';g.lineWidth=1.4;g.beginPath();g.moveTo(x-rx*.45,y+dy);g.quadraticCurveTo(x,y+dy-2,x+rx*.42,y+dy);g.stroke()}g.restore()}
 // Painted shrub beds are part of the real walkable world, not decorative collision circles.
 for(let z of w.bush){let gr=g.createRadialGradient(z.x,z.y,0,z.x,z.y,z.r*1.16);gr.addColorStop(0,'#789a57');gr.addColorStop(.7,'#88a565');gr.addColorStop(1,'rgba(136,165,101,0)');g.fillStyle=gr;g.fillRect(z.x-z.r*1.2,z.y-z.r*1.2,z.r*2.4,z.r*2.4)}
 // All main lanes are traced from the same simulation coordinates, with soft curbs and ivory stone.
 for(let p of w.cross){stroke(g,p,88,'#8fa680');stroke(g,p,78,'#cbcdb3');stroke(g,p,67,'#b5b8a4')}
 for(let p of w.paths){stroke(g,p,180,'#607d58');stroke(g,p,170,'#9c9a78');stroke(g,p,158,'#c6b79b');stroke(g,p,150,'#e0cda7');stroke(g,p,142,'#bfb49a');stroke(g,p,134,'#b8b29e')}
 // Stone joints are painted in world-space, staggered and subtle. Keep them away from foliage.
 const all=w.paths.concat(w.cross);
 for(let p of all){let major=w.paths.includes(p),width=major?126:62;
  for(let i=1;i<p.length;i++){let a=p[i-1],b=p[i],dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy);if(len<1)continue;let ang=Math.atan2(dy,dx);
   g.save();g.translate(a.x,a.y);g.rotate(ang);g.beginPath();g.rect(0,-width/2,len,width);g.clip();
   let step=49,rows=Math.ceil(width/22);for(let row=0;row<rows;row++){let y=-width/2+row*22;for(let x=-step+(row%2)*step*.5;x<len;x+=step){let c=['#b9b5a5','#a8a594','#c3bdae','#b3ae9b','#bbb6a6'][Math.floor(r()*5)];g.fillStyle=c;g.fillRect(x+.6,y+.6,step-1.2,20.8);g.strokeStyle='rgba(129,119,100,.39)';g.lineWidth=.85;g.strokeRect(x+.6,y+.6,step-1.2,20.8);if(r()<.28){g.strokeStyle='rgba(76,81,65,.32)';g.beginPath();g.moveTo(x+6,y+5);g.lineTo(x+11,y+9);g.lineTo(x+15,y+8);g.stroke()}}}
   g.strokeStyle='rgba(75,104,103,.5)';g.lineWidth=2;for(let y of [-width/2+3,width/2-3]){g.beginPath();g.moveTo(0,y);g.lineTo(len,y);g.stroke()}g.restore();
  }
 }
 // Rounded paved plazas visually connect the lanes, and match the actual bases and camps.
 for(let z of w.bases.concat(w.camps,w.bosses)){let rr=z.kind==='base'?96:z.kind==='camp'?53:92;g.beginPath();g.arc(z.x,z.y,rr+6,0,Math.PI*2);g.fillStyle='#b6bba4';g.fill();g.beginPath();g.arc(z.x,z.y,rr,0,Math.PI*2);g.fillStyle='#bcb9a5';g.fill();for(let j=0;j<3;j++){g.beginPath();g.arc(z.x,z.y,rr-7-j*7,0,Math.PI*2);g.lineWidth=1;g.strokeStyle='#c5bba6';g.stroke()}for(let j=0;j<8;j++){let ang=j*Math.PI/4;g.beginPath();g.moveTo(z.x+Math.cos(ang)*rr*.55,z.y+Math.sin(ang)*rr*.55);g.lineTo(z.x+Math.cos(ang)*(rr-7),z.y+Math.sin(ang)*(rr-7));g.stroke()}}
 // Ground contact tint for fixed obstacles and cover, plus architectural accents.
 function contact(x,y,rx,ry,opacity){g.save();g.translate(x,y);g.scale(1,ry/rx);let gr=g.createRadialGradient(0,0,0,0,0,rx);gr.addColorStop(0,'rgba(49,67,56,'+opacity+')');gr.addColorStop(.55,'rgba(58,77,58,'+(opacity*.7)+')');gr.addColorStop(1,'rgba(58,77,58,0)');g.fillStyle=gr;g.fillRect(-rx,-rx,rx*2,rx*2);g.restore()}
 for(let z of w.rocks)contact(z.x+z.r*.16,z.y+z.r*.15,z.r*1.25,z.r*.82,.28);
 for(let z of w.bush)contact(z.x,z.y,z.r*1.02,z.r*.87,.20);
 for(let z of w.bases.concat(w.camps,w.bosses)){let rr=z.kind==='base'?96:z.kind==='camp'?53:92;g.save();g.translate(z.x,z.y);g.strokeStyle='rgba(157,130,85,.53)';g.lineWidth=2;for(let i=0;i<8;i++){g.save();g.rotate(i*Math.PI/4);g.beginPath();g.moveTo(rr-10,-5);g.lineTo(rr-17,0);g.lineTo(rr-10,5);g.stroke();g.restore()}g.restore()}
 // A quiet, repeating botanical border makes lanes legible without busy geometry.
 for(let p of w.paths){for(let i=1;i<p.length;i++){let a=p[i-1],b=p[i],dx=b.x-a.x,dy=b.y-a.y,L=Math.hypot(dx,dy);if(L<1)continue;for(let d=18;d<L-18;d+=24){for(let sign of [-1,1]){let off=86+r()*11,x=a.x+dx*d/L-dy/L*off*sign,y=a.y+dy*d/L+dx/L*off*sign;if(x<0||y<0||x>S||y>S||all.some(l=>distPath({x,y},l)<(w.paths.includes(l)?78:39)))continue;g.fillStyle=r()<.14?'rgba(213,142,172,.46)':'rgba(102,143,77,.35)';g.beginPath();g.ellipse(x,y,2.2+r()*3,1.4+r()*1.8,r()*6.28,0,Math.PI*2);g.fill()}}}}
 // Sparse flowers and moss at the edges, not in combat lanes.
 for(let i=0;i<Math.round(S*S/2300);i++){let x=r()*S,y=r()*S,p={x,y};if(all.some(l=>distPath(p,l)<(w.paths.includes(l)?79:43)))continue;let rr=1+r()*2.5;g.fillStyle=i%7===0?'#d6b9c6':i%4===0?'#d3d1a8':'#769965';g.globalAlpha=.28+r()*.23;g.beginPath();g.ellipse(x,y,rr*1.7,rr,.4,0,Math.PI*2);g.fill()}
 g.globalAlpha=1;let tx=new T.CanvasTexture(c);tx.colorSpace=T.SRGBColorSpace;tx.anisotropy=4;return tx;
}
function meshData(geo,data){
 let count=data.length/6,old=geo.getAttribute('position'),cap=old?.count||0;
 if(cap<count){cap=Math.max(1024,Math.ceil(count*1.2));for(let key of ['position','normal','color'])geo.setAttribute(key,new T.BufferAttribute(new Float32Array(cap*3),3).setUsage(T.DynamicDrawUsage))}
 let p=geo.attributes.position.array,c=geo.attributes.color.array,n=geo.attributes.normal.array;if(!geo.attributes.uv||geo.attributes.uv.count<cap)geo.setAttribute('uv',new T.BufferAttribute(new Float32Array(cap*2),2).setUsage(T.DynamicDrawUsage));let uv=geo.attributes.uv.array;
 // Simulation uses screen-down Y, so flip Y and reverse winding.
 for(let i=0;i<count;i+=3){for(let j=0;j<3;j++){let src=(i+(j===0?0:j===1?2:1))*6,d=(i+j)*3;p[d]=data[src];p[d+1]=-data[src+1];p[d+2]=data[src+2];c[d]=lin(clamp(data[src+3],0,1));c[d+1]=lin(clamp(data[src+4],0,1));c[d+2]=lin(clamp(data[src+5],0,1))}
 let a=i*3,b=a+3,d=a+6,ux=p[b]-p[a],uy=p[b+1]-p[a+1],uz=p[b+2]-p[a+2],vx=p[d]-p[a],vy=p[d+1]-p[a+1],vz=p[d+2]-p[a+2],nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx,L=Math.hypot(nx,ny,nz)||1;for(let j=0;j<3;j++){n[a+j*3]=nx/L;n[a+j*3+1]=ny/L;n[a+j*3+2]=nz/L;let k=a+j*3,vi=(i+j)*2;uv[vi]=(Math.abs(nx)>Math.abs(nz)?p[k+1]:p[k])/24;uv[vi+1]=(Math.abs(nz)>Math.max(Math.abs(nx),Math.abs(ny))?p[k+1]:p[k+2])/24}}
 geo.setDrawRange(0,count);for(let k of ['position','color','normal','uv'])geo.attributes[k].needsUpdate=true;
}
function staticGeometry(data){let geo=new T.BufferGeometry();meshData(geo,data);return geo}
function addBlade(buf,x,y,h,w,ang,lean,cl){let dx=Math.cos(ang),dy=Math.sin(ang),rx=-dy*w,ry=dx*w;let pts=[[x-rx,y-ry,.2],[x+rx,y+ry,.2],[x+dx*lean*.32+rx*.48,y+dy*lean*.32+ry*.48,h*.58],[x+dx*lean*.32-rx*.48,y+dy*lean*.32-ry*.48,h*.58],[x+dx*lean,y+dy*lean,h]];
 for(let tri of [[0,1,2],[0,2,3],[3,2,4]])for(let i of tri){let p=pts[i],f=i<2?.75:i===4?1.12:1;buf.push(...p,cl[0]*f,cl[1]*f,cl[2]*f)}}
function grassMesh(w){let a=[],r=rng(118+w.index);for(let z of w.bush){let cl=w.index===3?[.45,.65,.55]:[.37,.57,.22];for(let i=0;i<Math.round(z.r*1.65);i++){let t=r()*Math.PI*2,d=Math.sqrt(r())*z.r*.87,x=z.x+Math.cos(t)*d,y=z.y+Math.sin(t)*d,scale=.72+r()*.52;let col=cl.map(v=>v*scale);addBlade(a,x,y,15+r()*15,2.4+r()*2.7,r()*6.28,4+r()*9,col)}}let geo=staticGeometry(a),mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});let m=new T.Mesh(geo,mat);m.receiveShadow=false;m.castShadow=false;const clock={value:0};mat.onBeforeCompile=shader=>{shader.uniforms.uWindTime=clock;shader.vertexShader='uniform float uWindTime;\n'+shader.vertexShader;shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nfloat sway=clamp(position.z/28.0,0.0,1.0); transformed.x+=sin(position.x*0.045+position.y*0.027+uWindTime*1.6)*sway*sway*2.2; transformed.y+=cos(position.y*0.035+uWindTime*1.2)*sway*sway*1.1;')};m.userData.wind=clock;return m}
function loadAsset(name,b64){return new Promise((resolve,reject)=>{let b=Uint8Array.from(atob(b64),c=>c.charCodeAt(0));loader.parse(b.buffer,'',g=>{let root=g.scene;root.rotation.x=Math.PI/2;root.updateMatrixWorld(true);let box=new T.Box3().setFromObject(root),center=box.getCenter(new T.Vector3()),size=box.getSize(new T.Vector3());root.position.set(-center.x,-center.y,-box.min.z);let group=new T.Group();group.add(root);root.traverse(n=>{if(n.isMesh){n.castShadow=true;n.receiveShadow=true}});modelLibrary[name]={group,size};resolve()},reject)})}
const assetsReady=Promise.allSettled(Object.entries({...MODELS,...GARDEN}).map(([k,v])=>loadAsset(k,v)));
function makeAsset(name,x,y,r,height,angle){let lib=modelLibrary[name];if(!lib)return null;let o=lib.group.clone(true),s=Math.min(r*1.9/Math.max(.01,lib.size.x,lib.size.y),height/Math.max(.01,lib.size.z));o.scale.setScalar(s);o.position.set(x,-y,0);o.rotation.z=angle;return o}
function disposeTree(root){root.traverse(o=>{if(o.isMesh){o.geometry?.dispose();if(Array.isArray(o.material))o.material.forEach(m=>m.dispose());else o.material?.dispose()}})}
function portraitTree(x,y,r){let group=new T.Group(),trunk=new T.Mesh(new T.CylinderGeometry(r*.065,r*.11,r*1.05,9),new T.MeshStandardMaterial({color:'#8e7056',roughness:1}));trunk.rotation.x=Math.PI/2;trunk.position.z=r*.525;group.add(trunk);let geo=new T.IcosahedronGeometry(r*.42,2),cols=['#d5a0b8','#e4b1c4','#c486a7'];for(let i=0;i<5;i++){let o=new T.Mesh(geo,new T.MeshStandardMaterial({color:cols[i%3],roughness:.92}));let angle=i*2.4;o.position.set(Math.cos(angle)*r*.32,Math.sin(angle)*r*.32,r*(1.05+(i%3)*.14));o.scale.set(1.1,.92,.74);group.add(o)}group.position.set(x,-y,0);group.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true}});return group}
function rendererFor(canvas){
 const renderer=new T.WebGLRenderer({canvas,alpha:false,antialias:true,powerPreference:'high-performance'});renderer.setPixelRatio(1);renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=.98;renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;
 const scene=new T.Scene(),surface=createSurfaceKit(),actors=characterEngine(scene,surface);scene.background=new T.Color('#607f86');scene.fog=new T.Fog('#8ba7ae',5600,6700);
 const camera=new T.OrthographicCamera(-1,1,1,-1,1,13000);camera.up.set(0,0,1);
 let hemi=new T.HemisphereLight('#d3e7ff','#67755d',1.35);scene.add(hemi);
 let sun=new T.DirectionalLight('#ffe1b3',2.0);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);sun.shadow.bias=-.0003;sun.shadow.normalBias=1.2;sun.shadow.radius=3;sun.shadow.camera.near=1;sun.shadow.camera.far=2200;scene.add(sun,sun.target);
 let worldGroup=new T.Group();scene.add(worldGroup);const rim=new T.DirectionalLight('#9bc8ff',.55);rim.position.set(500,-600,350);scene.add(rim);
 let dynamicGeo=new T.BufferGeometry(),mat=surface.material('metal',{vertexColors:true,side:T.DoubleSide,metalness:.25,roughness:.8});let dyn=new T.Mesh(dynamicGeo,mat);dyn.frustumCulled=false;dyn.castShadow=true;dyn.receiveShadow=true;scene.add(dyn);
 const envScene=new T.Scene();envScene.background=new T.Color('#b7cad7');const envLight=new T.Mesh(new T.PlaneGeometry(8,8),new T.MeshBasicMaterial({color:'#fff1d6'}));envLight.position.set(2,3,2);envLight.lookAt(0,0,0);envScene.add(envLight);const pmrem=new T.PMREMGenerator(renderer),envRT=pmrem.fromScene(envScene,.18);scene.environment=envRT.texture;envLight.geometry.dispose();envLight.material.dispose();pmrem.dispose();let art=null;let world=null,terrain=null,owned=[],assetObjects=[],assetVersion=0,builtVersion=-1,frame=0,grass=null,lastFrame=0,avgMs=16.7,renderScale=1,lastQualityChange=0;const stamp=document.createElement('canvas');stamp.width=stamp.height=64;const sg=stamp.getContext('2d'),gradient=sg.createRadialGradient(32,32,0,32,32,32);gradient.addColorStop(0,'rgba(36,49,45,.42)');gradient.addColorStop(.45,'rgba(36,49,45,.29)');gradient.addColorStop(1,'rgba(36,49,45,0)');sg.fillStyle=gradient;sg.fillRect(0,0,64,64);const stampTex=new T.CanvasTexture(stamp),stampGeo=new T.PlaneGeometry(1,1),stampMat=new T.MeshBasicMaterial({map:stampTex,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1});const contacts=new T.InstancedMesh(stampGeo,stampMat,512);contacts.count=0;contacts.frustumCulled=false;contacts.renderOrder=1;contacts.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(contacts);const transform=new T.Object3D();const airGeo=new T.BufferGeometry(),airCount=96,airSeeds=new Float32Array(airCount*3),airRng=rng(84531);for(let i=0;i<airSeeds.length;i++)airSeeds[i]=airRng();airGeo.setAttribute('position',new T.BufferAttribute(airSeeds,3));const airMat=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{uClock:{value:0},uCenter:{value:new T.Vector2()},uSpan:{value:new T.Vector2(500,500)},uColor:{value:new T.Color('#e7afbd')},uSize:{value:3.0}},vertexShader:'uniform float uClock; uniform vec2 uCenter; uniform vec2 uSpan; uniform float uSize; varying float vFade; void main(){ vec3 seed=position; vec2 drift=fract(seed.xy+vec2(uClock*0.012,uClock*0.006)); vec2 p=uCenter+(drift-0.5)*uSpan; float z=13.0+seed.z*42.0+sin(seed.x*24.0+uClock*1.1)*6.0; vFade= smoothstep(0.0,0.12,drift.x)*smoothstep(0.0,0.12,drift.y)*(1.0-smoothstep(0.88,1.0,drift.x))*(1.0-smoothstep(0.88,1.0,drift.y)); gl_Position=projectionMatrix*modelViewMatrix*vec4(p,z,1.0); gl_PointSize=uSize*(0.7+seed.z*0.65); }',fragmentShader:'uniform vec3 uColor; varying float vFade; void main(){vec2 d=gl_PointCoord-0.5;float k=1.0-smoothstep(0.2,0.5,length(d*vec2(1.0,1.5))); gl_FragColor=vec4(uColor,k*vFade*0.55); }'});const air=new T.Points(airGeo,airMat);air.frustumCulled=false;scene.add(air);
 assetsReady.then(()=>assetVersion++);
 function clearWorld(){if(art){art.userData.dispose();worldGroup.remove(art);art=null}for(let o of owned)disposeTree(o);for(let o of assetObjects){worldGroup.remove(o);o.dispose?.()};owned=[];assetObjects=[];worldGroup.clear();if(terrain){terrain.dispose();terrain=null}}
 function setup(w){
  clearWorld();world=w;builtVersion=assetVersion;terrain=terrainTexture(w);
  let exterior=new T.Mesh(new T.PlaneGeometry(w.size+2200,w.size+2200),new T.MeshBasicMaterial({color:w.index===3?'#8faab0':w.index===2?'#7a7965':'#506e59'}));exterior.position.set(w.size/2,-w.size/2,-5);worldGroup.add(exterior);owned.push(exterior);let plane=new T.Mesh(new T.PlaneGeometry(w.size,w.size),new T.MeshStandardMaterial({map:terrain,roughness:.95,metalness:0,bumpMap:terrain,bumpScale:1.3}));plane.position.set(w.size/2,-w.size/2,0);plane.receiveShadow=true;worldGroup.add(plane);owned.push(plane);
  let staticM=new T.Mesh(staticGeometry(w.geometry),new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}));staticM.frustumCulled=false;staticM.castShadow=true;staticM.receiveShadow=true;worldGroup.add(staticM);owned.push(staticM);
  grass=grassMesh(w);worldGroup.add(grass);owned.push(grass);
  art=createWorldArt(w,surface);worldGroup.add(art);
  // Actual authored shrub meshes, grouped into one instanced draw per material.
  if(false&&modelLibrary.shrub){let templates=new Map();for(let z of w.bush){let r=rng(Math.round(z.x*17+z.y*23));for(let j=0;j<4;j++){let a=j*1.57+r()*.4,d=z.r*.65,x=z.x+Math.cos(a)*d,y=z.y+Math.sin(a)*d,o=makeAsset('shrub',x,y,z.r*.32,z.r*.43,a);if(!o)continue;o.updateMatrixWorld(true);o.traverse(m=>{if(!m.isMesh)return;let key=m.geometry.uuid+'|'+m.material.uuid;if(!templates.has(key))templates.set(key,{geo:m.geometry,mat:m.material,matrices:[]});templates.get(key).matrices.push(m.matrixWorld.clone())})}}
   for(let p of templates.values()){let o=new T.InstancedMesh(p.geo,p.mat,p.matrices.length);p.matrices.forEach((m,i)=>o.setMatrixAt(i,m));o.instanceMatrix.needsUpdate=true;o.computeBoundingSphere();worldGroup.add(o);assetObjects.push(o)}
  }
 }
 // The real simulation still owns positions, collision, skills and camera state.
 function render(w,view,vertices){
  if(!world||world.id!==w.id||builtVersion!==assetVersion)setup(w);
  const now=performance.now();if(lastFrame&&now-lastFrame<180){avgMs=avgMs*.94+(now-lastFrame)*.06;}lastFrame=now;if(frame>90&&now-lastQualityChange>2600){let old=renderScale;if(avgMs>25)renderScale=Math.max(.78,renderScale-.05);else if(avgMs<17.7)renderScale=Math.min(1,renderScale+.05);if(old!==renderScale)lastQualityChange=now}let rw=Math.max(1,Math.round(view.width*renderScale)),rh=Math.max(1,Math.round(view.height*renderScale));if(canvas.width!==rw||canvas.height!==rh)renderer.setSize(rw,rh,false);
  let W=view.cw/view.scale,H=view.ch/view.scale,vertical=H*.045;camera.left=-W/2;camera.right=W/2;camera.top=H/2+vertical;camera.bottom=-H/2+vertical;
  let cx=view.cam.x,cy=-view.cam.y,d=5500;camera.position.set(cx-view.sa*view.cos*d,cy-view.ca*view.cos*d,view.sin*d);camera.lookAt(cx,cy,0);camera.updateProjectionMatrix();
  let span=Math.min(950,Math.max(320,Math.max(W,H)*.85));sun.position.set(cx-450,cy+350,900);sun.target.position.set(cx,cy,0);sun.shadow.camera.left=-span;sun.shadow.camera.right=span;sun.shadow.camera.top=span;sun.shadow.camera.bottom=-span;sun.shadow.camera.updateProjectionMatrix();renderer.shadowMap.enabled=avgMs<35||frame<90;if(renderer.shadowMap.enabled&&(frame%3===0||frame<2))renderer.shadowMap.needsUpdate=true;if(grass?.userData.wind)grass.userData.wind.value=view.time||0;let count=0;for(let z of view.contacts||[]){if(count>=512)break;transform.position.set(z.x,-z.y,.035);transform.scale.set(z.r*2,z.r*1.35,1);transform.updateMatrix();contacts.setMatrixAt(count++,transform.matrix)}contacts.count=count;contacts.instanceMatrix.needsUpdate=true;air.visible=view.zoom>.40;airMat.uniforms.uClock.value=view.time||0;airMat.uniforms.uCenter.value.set(cx,cy);airMat.uniforms.uSpan.value.set(Math.max(W,H)*1.35,Math.max(W,H)*1.35);airMat.uniforms.uSize.value=Math.min(5.5,Math.max(2.3,view.scale*1.35))*renderScale;airMat.uniforms.uColor.value.set(w.index===3?'#e7f8ff':w.index===2?'#d9c9a0':'#f1a8c2');
  actors.render(view.units||[],view.time||0);meshData(dynamicGeo,vertices);dyn.visible=vertices.length>0;renderer.render(scene,camera);frame++;
  return true;
 }
 return {render,dispose(){clearWorld();dynamicGeo.dispose();mat.dispose();stampGeo.dispose();stampMat.dispose();stampTex.dispose();airGeo.dispose();airMat.dispose();actors.dispose();envRT.dispose();surface.dispose();renderer.dispose()},info(){return {triangles:renderer.info.render.triangles,calls:renderer.info.render.calls,assets:Object.keys(modelLibrary),fps:Math.round(1000/avgMs),scale:Math.round(renderScale*100),shadows:renderer.shadowMap.enabled}}};
}
window.LCVisual={create:rendererFor,version:'Three.js r160 / LAST CITY v22'};
