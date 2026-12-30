// LAST CITY Classic: original stylized fantasy props. No third-party models.
// Default rig is +X forward. The main hand is hand1 (+Z at rest).
export const CLASSIC_WEAPONS=Object.freeze([
 ['sakura','Сакура: лепестковая глефа','#e990ad',false,6],
 ['ronin','Ронин: клинок лунной дуги','#99def0',false,7],
 ['mayak','Маяк: фонарь дозора','#e9ca86',false,0],
 ['voron','Ворон: перьевой резонатор','#a7b4ff',false,0],
 ['iskra','Искра: жезл светляков','#ffb35e',true,0],
 ['oni','Серебряный ниндзя: клинок лунной стали','#79c8ff',false,8],
 ['zhnec','Хранитель леса: нефритовый серп','#87d98e',false,8],
 ['nexia','Нексия: призматический молот','#b08bfa',false,8],
 ['sindikat','Лавовый голем: Печать жаровни','#ffad42',false,0],
 ['krayt','Крайт: посох пурпурных звёзд','#ef91c7',true,0]
].map(([id,name,accent,vertical,off])=>Object.freeze({id,name,accent,vertical,secondary:off?Object.freeze([-off,0,0]):null})));
const steel='#c4d7df', edge='#edf7f5', iron='#465964', light='#b69762', wrap='#263540';
function hex(s){return [1,3,5].map(i=>parseInt(s.slice(i,i+2),16)/255)}
export function classicWeaponGeometry(id){
 const spec=CLASSIC_WEAPONS[id];
 if(!spec)throw new RangeError('Unknown Classic weapon: '+id);
 const tint=spec.accent,P=[],N=[],C=[],I=[],U=[];
 function tri(a,b,c,color){
  const d=b.map((p,i)=>p-a[i]),e=c.map((p,i)=>p-a[i]);
  const n=[d[1]*e[2]-d[2]*e[1],d[2]*e[0]-d[0]*e[2],d[0]*e[1]-d[1]*e[0]],q=Math.hypot(...n);
  if(q<1e-6)return;
  const rgb=hex(color);
  for(const v of [a,b,c]){I.push(P.length/3);P.push(...v);N.push(...n.map(r=>r/q));C.push(...rgb,1);U.push(v[0]/42+.25,v[2]/16+.5)}
 }
 function quad(a,b,c,d,col){tri(a,b,c,col);tri(a,c,d,col)}
 // Closed faceted cylinders along the local weapon axis.
 function rod(x0,x1,r0,r1,c,n=8,cY=0,cZ=0){
  const v=(x,r,k)=>[x,cY+r*Math.cos(k*2*Math.PI/n),cZ+r*Math.sin(k*2*Math.PI/n)];
  for(let j=0;j<n;j++){
   const a=v(x0,r0,j),b=v(x0,r0,j+1),d=v(x1,r1,j),e=v(x1,r1,j+1);
   quad(a,b,e,d,c);tri([x0,cY,cZ],b,a,c);tri([x1,cY,cZ],d,e,c);
  }
 }
 // Extruded XY cutout; ear clipping also preserves crescent silhouettes.
 function plate(points,z,h,c,side=iron){
  const p=(i,k)=>[...points[i],z+k*h],n=points.length;
  let area=points.reduce((a,v,i)=>a+v[0]*points[(i+1)%n][1]-v[1]*points[(i+1)%n][0],0);
  if(area<0)points=[...points].reverse();
  const order=points.map((_,i)=>i),cross=(a,b,c)=>{const [x,y]=points[a], [X,Y]=points[b], [u,v]=points[c];return (X-x)*(v-y)-(Y-y)*(u-x)};
  const cap=(a,b,d)=>{tri(p(a,1),p(b,1),p(d,1),c);tri(p(a,-1),p(d,-1),p(b,-1),c)};
  while(order.length>3){
   let removed=false;
   for(let j=0;j<order.length;j++){
    const a=order[(j-1+order.length)%order.length],b=order[j],d=order[(j+1)%order.length];
    if(cross(a,b,d)<=1e-7||order.some(k=>k!==a&&k!==b&&k!==d&&cross(a,b,k)>=0&&cross(b,d,k)>=0&&cross(d,a,k)>=0))continue;
    cap(a,b,d);order.splice(j,1);removed=true;break;
   }
   if(!removed)break;
  }
  if(order.length===3)cap(...order);
  for(let j=0;j<n;j++){const k=(j+1)%n;quad(p(j,-1),p(k,-1),p(k,1),p(j,1),side)}
 }
 const rect=(a,b,y,h,z,d,c)=>plate([[a,y-h],[b,y-h],[b,y+h],[a,y+h]],z,d,c);
 const diamond=(x,y,z,r,c)=>plate([[x-r,y],[x,y-r*.75],[x+r,y],[x,y+r*.75]],z,r*.45,c,light);
 const stem=(a,b,r=1.2)=>rod(a,b,r,r,iron,6);
 function collars(xs){for(const x of xs)rod(x-.5,x+.5,1.52,1.52,light,8)}
 function petal(x,y,w,h,z){plate([[x-w,y],[x,y-h],[x+w,y],[x+w*.18,y+h]],z,.45,tint,light)}
 const two=spec.secondary!==null;
 const butt=spec.vertical?-25:two?-11:-5;
 stem(butt,9,1.2);collars([butt+.55,5.5]);
 for(let x=Math.max(-8,butt+1);x<4;x+=1.25)rod(x,x+.7,1.33,1.33,wrap,6);
 switch(id){
 case 0:
  stem(8,25);collars([14,23]);rect(24,34,0,1.55,0,.7,steel);
  petal(31,2.7,6,4.1,0);petal(27,-2.8,5,3.2,0);
  plate([[30,-1],[37,-1],[42,1],[36,2],[30,1]],0,.64,edge,light);break;
 case 1:
  rect(5,7.2,0,3.1,0,3.1,light);rect(7.2,9,0,1.45,0,1.2,steel);
  plate([[8,-1.2],[34,-.6],[34,1.25],[8,1.45]],0,.62,steel);
  plate([[33,-.62],[42,1.4],[46,3.2],[37,2.2],[33,1.25]],0,.59,edge,tint);
  rect(9,34,1.19,.18,.54,.12,tint);break;
 case 2:
  stem(8,24,1.7);collars([12,21]);rect(22,34,0,3.4,0,3.6,light);
  diamond(27,0,3.8,2.7,tint);diamond(27,0,-3.8,2.7,tint);
  rod(34,37,3.5,1.1,steel,6);break;
 case 3:
  stem(8,20,1.25);rect(12,26,0,1.6,0,1.35,steel);
  for(let j=0;j<3;j++)for(const s of [-1,1])plate([[13+j*3,0],[17+j*3,-2.1],[27+j*2,.5],[20+j*3,1.45]],s*(1.5+j*.46),.52,j%2?tint:iron);
  diamond(27,0,0,2,tint);break;
 case 4:
  stem(8,23);collars([12,22]);diamond(29,0,0,3.8,tint);
  for(const s of [-1,1])for(const z of [-2.2,2.2])plate([[22,0],[26,s*5.2],[33,s*5.7],[28,s*3.6]],z,.45,light);
  rod(-27,-25,2,.95,light,6);break;
 case 5:
  // Moonsteel, with a swept crescent guard and a thin, pale cutting bevel.
  plate([[4,-3.8],[6,-4.2],[8,-2.3],[9,0],[8,2.7],[5,4],[4,3.1],[6,1.5],[6,-1.4]],0,1.12,'#7dacca','#263e62');
  rect(8,11,.15,1.6,0,.86,'#6682a0');
  plate([[10,-1.3],[29,-1.02],[37,-.45],[43,1.65],[44,2.65],[38,2.65],[29,1.73],[10,1.65]],0,.62,steel,'#455978');
  for(const z of [-.65,.65]){
   plate([[11,-1.27],[29,-1.0],[37,-.45],[43,1.62],[37,.17],[29,-.45],[11,-.62]],z,.034,'#f4fcff','#c0dcef');
   plate([[12,.25],[29,.36],[37,.92],[43,2.04],[44,2.57],[37,1.31],[29,.66],[12,.54]],z,.02,tint,'#4778b1');
   diamond(6.9,0,z*1.9,1.32,tint);
  }
  break;
 case 6:
  // A dark lacquer haft, bronze vine joints and a jade-veined antler hook.
  rod(8,26,1.30,1.43,'#394a32',8);collars([10.5,25.3]);
  for(const z of [-1.25,1.25]){
   plate([[12,-.5],[18,.35],[21,1.03],[21.6,.66],[18,-.12],[12,-.92]],z,.10,'#b68b50');
   petal(24,2.4,1.9,2.3,z*.63);
  }
  plate([[23,-.7],[24,3.5],[27,6.7],[31,8.9],[36,9.2],[40.5,7.6],[43,4.5],[43.5,.9],[42,-2.2],[39.5,-4.4],[40.2,-.9],[39.1,2.8],[36.8,4.8],[32.9,5.5],[28.6,4],[27.4,.25]],0,1.0,'#dae2ad','#756941');
  for(const z of [-1.03,1.03]){
   plate([[24.4,1.9],[28.7,6],[33.5,7.65],[38.1,7],[40.7,4.8],[41.1,2.25],[39.5,4.3],[35.3,6.0],[29.2,5.0]],z,.025,tint,'#435d3c');
   plate([[26.6,2.25],[30.1,5.1],[33.3,5.42],[36.8,4.76],[39.1,2.78],[39.5,-4.4],[41.5,-2.15],[41.4,3.14],[39,5.12],[35.5,6.12],[32.55,6.43],[28.2,4.62]],z,.035,'#fff5d8','#a59c63');
   diamond(26.8,2.05,z*1.23,1.4,'#aac658');
  }
  break;
 case 7:
  stem(8,25,1.5);collars([13,22]);rect(22,33,0,5,0,3.4,iron);
  rect(23,32,4.5,1.3,0,4.1,steel);rect(23,32,-4.5,1.3,0,4.1,steel);
  diamond(28,0,3.65,3.8,tint);diamond(28,0,-3.65,3.8,tint);break;
 case 8:
  // The Ember Seal: four obsidian fingers cage a faceted fire crystal.
  // A short talisman with no conventional barrel, stock, or trigger.
  const basalt='#332739',ridge='#68524b',bronze='#ab6136',ember='#ffad42',warm='#ffe183';
  rod(6.5,14.5,2.25,3.35,basalt,8);rod(9,10,2.67,2.80,bronze,8);
  rod(13,14.5,3.22,3.38,'#d88b53',8);
  for(const s of [-1,1])for(const z of [-2.7,2.7]){
   plate([[12,s*1],[16,s*3.4],[22,s*6.8],[31,s*8.1],[37,s*5.4],[33,s*3.2],[27,s*4.7],[20,s*4.0]],z,1.22,basalt,ridge);
   plate([[19,s*4.1],[24,s*6.1],[30,s*7.15],[36,s*5.5],[32,s*4.0],[28,s*5.62],[23,s*4.9]],z+Math.sign(z)*1.25,.06,ember,bronze);
  }
  const ring=[[27,6.2,0],[27,0,4.65],[27,-6.2,0],[27,0,-4.65]];
  for(let i=0;i<4;i++){
   const a=ring[i],b=ring[(i+1)%4],col=i%2?ember:warm;
   tri([36.5,0,0],b,a,col);tri([17.6,0,0],a,b,i%2?'#d95539':'#f28b4b');
  }
  break;
 case 9:
  stem(8,23);collars([12,22]);diamond(32,0,0,4.15,tint);
  for(const s of [-1,1]){plate([[23,0],[28,s*5.9],[36,s*7],[35,s*4],[29,s*2]],0,1,iron,light);diamond(33,s*5.2,0,1.75,steel)}
  rod(-28,-25,2,.9,light,6);break;
 }
 if(spec.vertical){for(let i=0;i<P.length;i+=3){const x=P[i];P[i]=-P[i+1];P[i+1]=x;const n=N[i];N[i]=-N[i+1];N[i+1]=n}}
 return {positions:new Float32Array(P),normals:new Float32Array(N),colors:new Float32Array(C),uvs:new Float32Array(U),indices:new Uint16Array(I)};
}
// Kitsune (nexia.glb): the mesh's closed-palm patch sits beyond hand1's pivot.
// Socket coordinates in world units at the Classic 48-unit fitted height.
const KITSUNE_PALM_OFFSET=Object.freeze([-1.0,-1.12,-4.08]);
export const LAVA_FOCUS_MOUNT=Object.freeze({scale:.66,lobbyTurn:Object.freeze([0,-.50,.26])});
export function classicGripOffset(id,rigUnit){
 return id===7&&Number.isFinite(rigUnit)&&rigUnit>0?KITSUNE_PALM_OFFSET.map(v=>v/rigUnit):null;
}
export function makeClassicWeapon(B,scene,heroSpec,{heroMesh,handBone,material,rotation=null,scale=1,offset=null}={}){
 const id=heroSpec.side*5+heroSpec.i,spec=CLASSIC_WEAPONS[id];
 if(!spec||!heroMesh||!handBone||!material)throw new TypeError('Missing Classic weapon mount');
 const mesh=new B.Mesh('classic-weapon-'+spec.id,scene),data=new B.VertexData();
 Object.assign(data,classicWeaponGeometry(id));
 try {
  data.applyToMesh(mesh,false);mesh.material=material;mesh.isPickable=false;mesh.useVertexColors=true;
  if(rotation)mesh.rotation.set(...rotation);if(offset)mesh.position.set(...offset);if(Number.isFinite(scale)&&scale>0)mesh.scaling.setAll(scale);
  mesh.attachToBone(handBone,heroMesh);mesh.setEnabled(false);
 }catch(e){mesh.dispose();throw e}
 const secondary=spec.secondary?new B.Vector3(...spec.secondary):null,primary=B.Vector3.Zero(), idle=spec.vertical?new B.Vector3(0,-8,0):new B.Vector3(-4,0,0);
 return {mesh,spec,triangles:data.indices.length/3,grip:{primary,secondary,idle},update(h){mesh.setEnabled(!!h&&!h.dead&&(h.hp==null||h.hp>0))},hide(){mesh.setEnabled(false)},getGripToRef(which,out){const p=which==='secondary'?secondary:which==='idle'?idle:primary;if(!p)return false;B.Vector3.TransformCoordinatesToRef(p,mesh.computeWorldMatrix(true),out);return true;},dispose(){mesh.detachFromBone();mesh.dispose()}};
}

// Runs only on drawn melee rigs during a close swing. Aim the free arm using
// the same skull/body-safe pole as the animated elbow, not a second prop.
export function supportClassicGrip(B,scene,weapon,rig,owner,id){
 const chain=rig.bones.slice(5,8),sk=rig.sk,V=B.Vector3,Q=B.Quaternion;
 const target=V.Zero(),local=V.Zero(),inv=B.Matrix.Identity();
 let input=null;
 const onFrame=scene.onBeforeRenderObservable.add(()=>{
  if(!input||!owner.isEnabled()||!(input.strike>0)||input.dead)return;
  const n=((input.sequence||1)-1)%3;
  if(id===5&&n>1||id===6&&n!==0)return;
  sk.computeAbsoluteMatrices(true);sk.prepare(true);
  if(!weapon.getGripToRef('secondary',target))return;
  owner.computeWorldMatrix(true).invertToRef(inv);
  V.TransformCoordinatesToRef(target,inv,local);
  const [a,b,c]=chain,origin=a.getAbsolutePosition(),elbow=b.getAbsolutePosition(),wrist=c.getAbsolutePosition();
  const arm=b.position.length(),fore=c.position.length(),dir=local.subtract(origin),distance=dir.length();
  if(distance<.0001||distance>(arm+fore)*.98||V.DistanceSquared(local,wrist)>(arm+fore)**2*.7)return;
  dir.scaleInPlace(1/distance);
  const pole=elbow.subtract(origin),bend=pole.subtract(dir.scale(V.Dot(dir,pole)));
  if(bend.lengthSquared()<1e-7)return;
  const along=(arm*arm-fore*fore+distance*distance)/(2*distance);
  const joint=origin.add(dir.scale(along)).add(bend.normalize().scale(Math.sqrt(Math.max(0,arm*arm-along*along))));
  for(const [bone,child,goal] of [[a,b,joint],[b,c,local]]){
   const p=bone.getAbsolutePosition(),from=child.getAbsolutePosition().subtract(p).normalize(),to=goal.subtract(p).normalize();
   const q=Q.Identity(),before=bone.getRotationQuaternion(B.Space.WORLD);
   Q.FromUnitVectorsToRef(from,to,q);
   bone.setRotationQuaternion(Q.Slerp(before,q.multiply(before),.78),B.Space.WORLD);
   sk.computeAbsoluteMatrices(true);sk.prepare(true);
  }
 });
 owner.onDisposeObservable.addOnce(()=>scene.onBeforeRenderObservable.remove(onFrame));
 return h=>{input=h;};
}

export function installClassicWeaponTrail(B,scene,weapon,owner){
 const n=6,V=B.Vector3,history=[],ribbon=new B.Mesh('edge-'+weapon.spec.id,scene);
 const data=new Float32Array(n*6),colors=[],indices=[];
 const color=B.Color3.FromHexString(weapon.spec.accent);
 for(let i=0;i<n;i++){
  colors.push(color.r,color.g,color.b,.05,1,1,1,.74*(1-i/n));
  if(i){const k=i*2;indices.push(k-2,k-1,k,k,k-1,k+1)}
 }
 ribbon.setVerticesData('position',data,true);
 ribbon.setVerticesData('color',colors);ribbon.setIndices(indices);
 ribbon.hasVertexAlpha=true;ribbon.isPickable=false;ribbon.alwaysSelectAsActiveMesh=true;
 const material=new B.StandardMaterial('edge light '+weapon.spec.id,scene);
 material.disableLighting=true;material.emissiveColor=color;material.backFaceCulling=false;
 material.alphaMode=B.Engine.ALPHA_ADD;material.disableDepthWrite=true;
 ribbon.material=material;ribbon.setEnabled(false);
 // PR229 soft light-stroke technique, adapted into the existing native
 // Sakura ribbon only. No new actor, trail mesh, lights or second history.
 const premiumRequested=new URLSearchParams(globalThis.location?.search).get('premiumEffectFactory')==='1'&&weapon.spec.id==='sakura'&&weapon.mesh?.name?.includes('SakuraGlaive')&&weapon.endpoints?.top?.name==='GlaiveTip'&&weapon.endpoints?.base?.name==='GlaiveHeel'&&weapon.endpoints.top!==weapon.endpoints.base;
 let premium=null,premiumReady=false,premiumEnabled=false,premiumDisposed=false,premiumReason=premiumRequested?'warming':'not requested/exact socket guard';
 let premiumStats={active:false,samples:0,visibleAlpha:1};
 let premiumInspect=null,premiumSwitch=null;
 if(premiumRequested&&B.ShaderMaterial){
  try{
   const uv=new Float32Array(n*4);
   for(let i=0;i<n;i++){uv[4*i]=0;uv[4*i+1]=i/(n-1);uv[4*i+2]=1;uv[4*i+3]=i/(n-1)}
   ribbon.setVerticesData('uv',uv);
   premium=new B.ShaderMaterial('Sakura native premium blade stroke',scene,{
     vertexSource:`precision highp float;
attribute vec3 position;attribute vec2 uv;
uniform mat4 worldViewProjection;
varying vec2 vStroke;
void main(){vStroke=uv;gl_Position=worldViewProjection*vec4(position,1.0);}`,
     fragmentSource:`precision highp float;
varying vec2 vStroke;
uniform vec3 accent;uniform float visibilityAlpha;
void main(){
 float u=clamp(vStroke.x,0.0,1.0),age=clamp(vStroke.y,0.0,1.0);
 float edge=smoothstep(0.0,.16,u)*(1.0-smoothstep(.88,1.0,u));
 float d=(u-.81)*10.0;float core=exp(-d*d);
 float life=pow(1.0-age,1.35)*clamp(visibilityAlpha,0.0,1.0);
 vec3 rgb=(accent*edge*.58+mix(accent,vec3(1.0,.91,.97),.85)*core*edge*.83)*life;
 gl_FragColor=vec4(rgb,1.0);
}`
   },{attributes:['position','uv'],uniforms:['worldViewProjection','accent','visibilityAlpha'],needAlphaBlending:true,needAlphaTesting:false});
   premium.alphaMode=B.Engine.ALPHA_ONEONE;premium.backFaceCulling=false;premium.disableDepthWrite=true;
   premium.setColor3('accent',color);premium.setFloat('visibilityAlpha',1);
   // Both existing A and candidate B variants are warmed before switching.
   Promise.all([material.forceCompilationAsync(ribbon),premium.forceCompilationAsync(ribbon)]).then(()=>{if(!premiumDisposed){premiumReady=true;premiumReason=null;}}).catch(e=>{if(!premiumDisposed){premiumReason=String(e?.message||e);premiumReady=false;premiumEnabled=false;ribbon.material=material;premium?.dispose();premium=null;}});
   premiumInspect=()=>({requested:true,ready:premiumReady,enabled:premiumEnabled,reason:premiumReason,socket:['GlaiveHeel','GlaiveTip'],triangles:indices.length/3,vertices:data.length/3,active:ribbon.isEnabled(),...premiumStats});
   premiumSwitch=enabled=>{premiumEnabled=enabled===true&&premiumReady&&!premiumDisposed;ribbon.material=premiumEnabled?premium:material;return premiumEnabled};
   if(typeof window!=='undefined'){window.sakuraPremiumBladeInspect=premiumInspect;window.setSakuraPremiumBlade=premiumSwitch}
  }catch(e){premiumReason=String(e?.message||e);premium?.dispose();premium=null;ribbon.material=material;}
 }
 const tip=weapon.spec.id==='oni'?new V(44,2.65,0):weapon.spec.id==='zhnec'?new V(39.5,-4.4,0):new V(weapon.spec.id==='nexia'?31:36,2,0),heel=new V(weapon.spec.id==='oni'?11:16,0,0);
 let state=null,last=-1;
 const obs=scene.onBeforeRenderObservable.add(()=>{
  if(!state||state.dead||!(state.strike>0||weapon.endpoints&&state.cast)||!owner.isEnabled()||!weapon.mesh.isEnabled()){
   history.length=0;if(premiumRequested)premiumStats={active:false,samples:0,visibleAlpha:0};if(ribbon.isEnabled())ribbon.setEnabled(false);return;
  }
  const t=performance.now();
  if(t-last<13)return;last=t;
  const m=weapon.mesh.computeWorldMatrix(true);
  const socket=weapon.endpoints;
  if(socket){socket.top.computeWorldMatrix(true);socket.base.computeWorldMatrix(true);}
  const top=socket?socket.top.getAbsolutePosition().clone():V.TransformCoordinates(tip,m),
    base=socket?socket.base.getAbsolutePosition().clone():V.TransformCoordinates(heel,m);
  if(history.length&&V.DistanceSquared(top,history[0].top)>80**2)history.length=0;
  history.unshift({top,base});if(history.length>n)history.pop();
  for(let i=0;i<n;i++){const p=history[Math.min(i,history.length-1)];p.base.toArray(data,i*6);p.top.toArray(data,i*6+3)}
  if(premiumRequested){const vis=Math.min(Number.isFinite(state.stealthAlpha)?state.stealthAlpha:1,Number.isFinite(weapon.mesh.visibility)?weapon.mesh.visibility:1);
   if(premiumEnabled&&premiumReady){premium.setFloat('visibilityAlpha',Math.max(0,Math.min(1,vis)));ribbon.material=premium;}else ribbon.material=material;
   premiumStats={active:history.length>1,samples:history.length,visibleAlpha:vis};}
  ribbon.updateVerticesData('position',data);ribbon.setEnabled(history.length>1);
 });
 owner.onDisposeObservable.addOnce(()=>{scene.onBeforeRenderObservable.remove(obs);premiumDisposed=true;premiumEnabled=false;ribbon.dispose();material.dispose();premium?.dispose();if(typeof window!=='undefined'){if(window.sakuraPremiumBladeInspect===premiumInspect)delete window.sakuraPremiumBladeInspect;if(window.setSakuraPremiumBlade===premiumSwitch)delete window.setSakuraPremiumBlade;}});
 return h=>{state=h;};
}
