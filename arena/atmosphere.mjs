import {createBattleScarRenderer} from './living-combat-scars.mjs?v=1';
import {premiumCombatFlag} from './premium-combat-profile.mjs?v=1';
import {treasury,combat} from './classic-combat.mjs?v=1810';
// Original reusable GPU batches for combat and atmosphere. No mesh creation during combat.
// Visual response only. Read the local hero and the already visible combat frame.
export function groveWake(a,v){
 const p=v.player,dx=a.x-p?.x,dz=a.z-p?.y;
 let wake=p?.hp>0?Math.max(0,1-(dx*dx+dz*dz)/6400):0;
 if(!Number.isFinite(wake))wake=0;
 for(const f of v.combatFx||[]){
  if(f.mode!=='ultimate'||!f.a||!(f.reach>0))continue;
  const age=(1-f.life)*f.max-f.windup;
  if(!(age>=0&&age<.5))continue;
  const x=a.x-f.a.x,z=a.z-f.a.y,d=Math.hypot(x,z);
  if(!(d<f.reach)||f.cone&&x*Math.cos(f.angle)+z*Math.sin(f.angle)<.2*d)continue;
  wake=Math.max(wake,Math.sin(Math.PI*age/.5)*(1-d/f.reach));
 }
 return wake;
}
// Both wing roots share a hinge in the existing double-sided petal batch.
export function groveWings(put,b,a,t,wake,day,living=false){
 if(b.n+2>b.max||day<=.05)return false;
 const phase=t*.93+a.seed,yaw=phase+.35*Math.sin(phase*2);
 const flight=living?6*Math.sin(.65*phase+a.seed)+wake*12:0;
 const x=a.x+(19+flight)*Math.sin(phase),z=a.z+(16-flight*.45)*Math.cos(phase),y=a.y+9+3*Math.sin(phase*2.7)+wake*16;
 const flap=.74+.66*Math.sin(t*39+a.seed),span=2.4*day,offset=.5*span*Math.cos(flap);
 for(let side=-1;side<=1;side+=2){
  put(b,x+side*offset*Math.cos(yaw),y+.5*span*Math.sin(flap),z-side*offset*Math.sin(yaw),1.6*day,span,1,side*(Math.PI/2-flap),yaw+Math.PI/2,0);
 }
 return true;
}
// Build once from the actual rendered water triangles. Local cell lookup avoids per-frame mesh scans.
export function createRiverSurfaceLookup(positions,indices,cell=32){
 if(!positions||!indices||!(cell>0)||positions.length%3||indices.length%3)return ()=>null;
 const bins=new Map(),triangles=[];
 for(let i=0;i<indices.length;i+=3){
  const a=indices[i]*3,b=indices[i+1]*3,c=indices[i+2]*3;
  if(![a,b,c].every(k=>Number.isInteger(k)&&k>=0&&k+2<positions.length))continue;
  const ax=positions[a],ay=positions[a+1],az=positions[a+2],bx=positions[b],by=positions[b+1],bz=positions[b+2],cx=positions[c],cy=positions[c+1],cz=positions[c+2];
  if(![ax,ay,az,bx,by,bz,cx,cy,cz].every(Number.isFinite))continue;
  const den=(bz-cz)*(ax-cx)+(cx-bx)*(az-cz);if(Math.abs(den)<1e-9)continue;
  const minX=Math.floor(Math.min(ax,bx,cx)/cell),maxX=Math.floor(Math.max(ax,bx,cx)/cell),minZ=Math.floor(Math.min(az,bz,cz)/cell),maxZ=Math.floor(Math.max(az,bz,cz)/cell);
  if((maxX-minX+1)*(maxZ-minZ+1)>256)continue;
  const triangle=[ax,ay,az,bx,by,bz,cx,cy,cz,den],index=triangles.push(triangle)-1;
  for(let x=minX;x<=maxX;x++)for(let z=minZ;z<=maxZ;z++){const key=x+':'+z;let list=bins.get(key);if(!list)bins.set(key,list=[]);list.push(index);}
 }
 return (x,z)=>{
  if(!Number.isFinite(x)||!Number.isFinite(z))return null;
  const list=bins.get(Math.floor(x/cell)+':'+Math.floor(z/cell));if(!list)return null;
  for(const index of list){const [ax,ay,az,bx,by,bz,cx,cy,cz,den]=triangles[index],u=((bz-cz)*(x-cx)+(cx-bx)*(z-cz))/den,v=((cz-az)*(x-cx)+(ax-cx)*(z-cz))/den,w=1-u-v;
   if(Math.min(u,v,w)>=-1e-6)return ay*u+by*v+cy*w;
  }return null;
 };
}
export function refinedShoalView(v){
 const p=v.player;
 return v.thirdPerson&&p?.hp>0&&Number.isFinite(p.x)&&Number.isFinite(p.y)?{cam:{x:p.x,y:p.y},player:p,combatFx:v.combatFx,cw:v.cw,scale:v.scale}:v;
}
// Sample the actual channel. Never use enemy positions or draw on bridge decks.
export function shoalFrame(v,w,t,put,blue,sparks,mobile,surfaceAt=null){
 const river=w.river;if(!river?.stream||!river.blocked||!w.size)return;
 const focus=(v.cam.x+v.cam.y)*.5;
 for(let i=Math.floor(focus/180)-1;i<=Math.floor(focus/180)+1;i++){
  const u=i*180+90+38*Math.sin(.54*t+i);
  if(u<35||u>w.size-35)continue;
  const p=river.stream(u);
  if(Math.hypot(p.x-v.cam.x,p.y-v.cam.y)>Math.min(410,v.cw/v.scale*.62))continue;
  if(river.bridges?.some(b=>Math.hypot(b.x-p.x,b.y-p.y)<92))continue;
  const wake=groveWake({x:p.x,z:p.y},v);
  for(let j=0;j<(mobile?2:3)&&blue.n+2<=blue.max;j++){
   const q=river.stream(u+j*8),r=river.stream(u+j*8+1),sway=(j-1)*6+Math.sin(t*2+i+j)*(3+10*wake);
   const x=q.x+sway,z=q.y-sway;if(!river.blocked(x,z))continue;
   const yaw=-Math.atan2(r.y-q.y,r.x-q.x)+Math.PI*(.5-.5*Math.tanh(6*Math.cos(.54*t+i)))+.16*Math.sin(t*6+j);
   const surface=surfaceAt?surfaceAt(x,z):null;if(surfaceAt&&!Number.isFinite(surface))continue;
   put(blue,x,surfaceAt?surface+.04:.32,z,3.1,.25,.79,0,yaw,0);
   const tailX=x-2.9*Math.cos(yaw),tailZ=z+2.9*Math.sin(yaw);
   const tailSurface=surfaceAt?surfaceAt(tailX,tailZ):null;
   if(river.blocked(tailX,tailZ)&&(!surfaceAt||Number.isFinite(tailSurface)))put(blue,tailX,surfaceAt?tailSurface+.02:.3,tailZ,1.6,.21,.38,0,yaw+.45*Math.sin(9*t+j),0);
  }
  if(wake>.04)for(let j=0;j<4&&sparks.n<sparks.max;j++){
   const phase=(t*1.7+j*.25)%1,x=p.x+12*Math.cos(j*2.4),z=p.y+12*Math.sin(j*2.4);
   if(river.blocked(x,z))put(sparks,x,.5+8*wake*Math.sin(phase*Math.PI),z,.45,.6+2*wake,.45);
  }
 }
}
// Distant swifts circle a fixed tree, never the camera. Three existing instances.
export function riverImpact(f,river,put,b,flow=false,spray=false,surfaceAt=null){
 if(!f.a||!river?.stream||!river.blocked)return;
 const age=(1-f.life)*f.max-f.windup;
 if(!(age>0&&age<.5))return;
 const center=river.stream((f.a.x+f.a.y)*.5),dx=center.x-f.a.x,dz=center.y-f.a.y,d=Math.hypot(dx,dz);
 if(d>=f.reach||f.cone&&dx*Math.cos(f.angle)+dz*Math.sin(f.angle)<.2*d)return;
 const u=age*2,r=3+24*Math.sqrt(u);
 const drift=flow?u*6:0;
 for(let i=0;i<10&&b.n<b.max;i++){
  const a=i*Math.PI*.2,inner=flow&&i%2===1;
  const radius=inner?r*(.42+.32*u):r;
  const x=center.x+radius*Math.cos(a)+drift,z=center.y+radius*Math.sin(a)+drift;
  if(!river.blocked(x,z)||river.bridges?.some(p=>Math.hypot(p.x-x,p.y-z)<90))continue;
  const level=surfaceAt?surfaceAt(x,z):0;
  if(!Number.isFinite(level))continue;
  if(spray&&inner){
   const rise=4*u*(1-u),h=6+5*Math.sin(i*2.2)**2;
   put(b,x,level+.45+h*rise,z,.65*(1-u),.45+1.75*rise,.65*(1-u),.28*(1-2*u),-a,0);
   continue;
  }
  put(b,x,level+.6+Math.sin(Math.PI*u)*(inner?.55:1.2),z,(inner?.5:.8)*(1-u),.4,radius*(flow?.45:.29),0,-a,0);
 }
}
export function swiftFrame(a,t,wake,put,b,living=false){
 if(b.n+3>b.max)return false;
 const yaw=t*.48+a.seed,s=Math.sin(yaw),c=Math.cos(yaw);
 const arc=living?Math.sin(yaw*2.1+a.seed)*8+wake*24:0;
 const x=a.x+s*(58+arc),z=a.z+c*(58+arc*.7),y=a.y+a.height+26+6*Math.sin(yaw*2)+wake*18;
 const flap=.23+.52*Math.sin(t*14+a.seed)*Math.max(0,Math.cos(yaw*3));
 put(b,x,y,z,5,.96,1.4,0,yaw,.08);
 for(let j=-1;j<=1;j+=2){
  const d=2.6*j*Math.cos(flap);
  put(b,x+s*d-.8*c,y+2.6*Math.sin(flap),z+c*d+.8*s,1.65,.45,5.4,-flap*j,yaw-.25*j,0);
 }
 return true;
}
// A single deterministic trajectory is used for the fall and the resting pose.
// No bridge or collision changes. Keep the existing mobile debris budget.
export function collapsePieces(put,b,site,seconds,height,river,limit=14,parts=null){
 const span=site.r,seed=site.seed;
 let count=0;
 for(let i=0;i<14&&count<limit&&b.n<b.max;i++){
  const beam=i%4===0,tile=!beam&&i%2===1;
  // Sample adjacent eaves in pairs and four corner posts in plan.
  const a=parts?seed+(beam?i/4:Math.floor(i/4)+.5)*Math.PI/2+(tile?(i%4-2)*.21:0):seed+i*2.399963,dx=Math.cos(a),dz=Math.sin(a);
  const delay=(tile?.02:beam?.22:.36)+.17*(.5+.5*Math.sin(a*7));
  const t=Math.min(1,Math.max(0,(seconds-delay)/.86));
  if(!t)continue;
  const reach=span*(.49+.48*(.5+.5*Math.cos(a*3.6)));
  const radius=reach*(.24+.76*t*(2-t));
  const x=site.x+radius*dx,z=site.y+radius*dz;
  if(river?.blocked?.(x,z))continue;
  let floor=height(x,z);if(!Number.isFinite(floor))continue;
  const l=beam?span*.59:tile?5.5:7,w=beam?2.6:tile?4:5,h=beam?2.2:tile?1.1:4;
  const yaw=parts?-a+(beam?0:Math.PI/2)+.17*Math.sin(i+seed):-a+.35*Math.sin(i+seed);
  if(beam&&t>.68){
   const ex=Math.cos(yaw)*l*.46,ez=-Math.sin(yaw)*l*.46;
   const ends=Math.max(height(x-ex,z-ez),height(x+ex,z+ez));
   if(Number.isFinite(ends))floor+=Math.min(2,Math.max(0,ends-floor))*Math.min(1,(t-.68)*5);
  }
  const u=Math.min(1,t/.69),bounce=Math.max(0,(t-.69)/.31);
  const lift=(tile?43:beam?32:21)*(span/29)*(1-u*u)+4*bounce*(1-bounce)*(tile?2:4);
  const pitch=(1-t)*Math.sin(a+t*5)*.84,roll=(1-t)*Math.cos(a+t*4)*.81;
  const half=(Math.abs(Math.cos(pitch)*Math.sin(roll))*l+Math.abs(Math.cos(pitch)*Math.cos(roll))*h+Math.abs(Math.sin(pitch))*w)*.5;
  put(parts?(beam?parts.wood:tile?parts.roof:b):b,x,floor+half+lift,z,l,h,w,pitch,yaw,roll);
  count++;
 }
 return count;
}
// Column vectors of Ry * Rx * Rz, scaled in local space. Direct writes
// avoid quaternion composition, a temporary matrix and a second copy.
export function putCombatInstance(b,x,y,z,sx,sy,sz,rx=0,ry=0,rz=0){
 if(b.n>=b.max)return;
 const i=b.n++*16,m=b.data,cy=Math.cos(ry),ny=Math.sin(ry);
 if(rx===0&&rz===0){
  m[i]=cy*sx;m[i+1]=0;m[i+2]=-ny*sx;
  m[i+4]=0;m[i+5]=sy;m[i+6]=0;
  m[i+8]=ny*sz;m[i+9]=0;m[i+10]=cy*sz;
 }else{
  const cx=Math.cos(rx),nx=Math.sin(rx),cz=Math.cos(rz),nz=Math.sin(rz);
  m[i]=(cy*cz+ny*nx*nz)*sx;m[i+1]=cx*nz*sx;m[i+2]=(cy*nx*nz-ny*cz)*sx;
  m[i+4]=(ny*nx*cz-cy*nz)*sy;m[i+5]=cx*cz*sy;m[i+6]=(ny*nz+cy*nx*cz)*sy;
  m[i+8]=ny*cx*sz;m[i+9]=-nx*sz;m[i+10]=cy*cx*sz;
 }
 m[i+3]=m[i+7]=m[i+11]=0;m[i+12]=x;m[i+13]=y;m[i+14]=z;m[i+15]=1;
}
export function createAtmosphere(B,scene,mobile,fast){
 const reactive=new URLSearchParams(globalThis.location?.search).get('nextControls')==='1';
 const polish=reactive&&new URLSearchParams(globalThis.location?.search).get('phase3')==='1';
 const living=polish&&new URLSearchParams(globalThis.location?.search).get('phase4')==='1';
 const shoalSurfaceEnabled=polish&&new URLSearchParams(globalThis.location?.search).get('productionPreview')==='1'&&new URLSearchParams(globalThis.location?.search).get('shoalSurface')==='1';
 let shoalSurface=null,shoalWater=null;
 function prepareShoalSurface(sakura){
  shoalSurface=null;shoalWater=null;if(!sakura||!shoalSurfaceEnabled)return;
  const mesh=scene.getMeshByName('river of lanterns'),p=mesh?.getVerticesData('position'),idx=mesh?.getIndices();
  if(!p?.length||!idx?.length||mesh.isDisposed?.())return;
  const wm=mesh.computeWorldMatrix(true),local=new B.Vector3(),world=new B.Vector3(),positions=new Float32Array(p.length);
  for(let i=0;i<p.length;i+=3){local.set(p[i],p[i+1],p[i+2]);B.Vector3.TransformCoordinatesToRef(local,wm,world);positions[i]=world.x;positions[i+1]=world.y;positions[i+2]=world.z;}
  shoalSurface=createRiverSurfaceLookup(positions,idx);shoalWater=mesh;
 }
 const pulses=[],nearby={combatFx:pulses};
 let lastBankX=NaN,lastBankZ=NaN,lastBankTime=0;
 const bankWake=living&&new URLSearchParams(globalThis.location?.search).get('phase9')!=='0';
 const cinema=living&&new URLSearchParams(globalThis.location?.search).get('phase8')!=='0';
 const jade=living&&['phase5','productionPreview'].every(k=>new URLSearchParams(globalThis.location?.search).get(k)==='1');
 const livingNight=new URLSearchParams(globalThis.location?.search).get('livingNightWest')==='1';
 const scarLayer=new URLSearchParams(globalThis.location?.search).get('livingCombatScars')==='1'?createBattleScarRenderer(B,scene):null;
 const westThirdEnabled=livingNight&&new URLSearchParams(globalThis.location?.search).get('livingNightWestThird')==='1';
 let westBridge=null,westCover=null,westWorld=null,westCount=0;
 const premiumRequested=premiumCombatFlag(globalThis.location?.search,'premiumEffectFactory');
 let premiumFactory=null,premiumFrameStats=null;const emptyPremium={projectiles:new Set(),respawns:new Set(),impacts:new Set(),dashes:new Set(),recalls:new Set(),guards:new Set(),heavies:new Set(),blooms:new Set(),duelArrivals:new Set(),oniWaves:new Set()};
 async function preparePremiumFactory(){if(!premiumRequested||premiumFactory)return;let f=null;try{const m=await import('./premium-effect-factory.mjs?v=combat-profile1');f=m.createPremiumEffectFactory(B,scene);if(!await f.prepare()||!f.setEnabled(true)){f.dispose();return;}premiumFactory=f;
  if(typeof window!=='undefined'){window.setPremiumEffectFactory=on=>premiumFactory?.setEnabled(on)??false;window.premiumEffectFactoryInspect=()=>({...premiumFactory?.info(),legacy:premiumFrameStats});}
 }catch{f?.dispose();premiumFactory=null;}}
 function releasePremiumFactory(){premiumFactory?.dispose();premiumFactory=null;premiumFrameStats=null;if(premiumRequested&&typeof window!=='undefined'){delete window.setPremiumEffectFactory;delete window.premiumEffectFactoryInspect;}}
 const limit=mobile?120:240,groups=[];
 function batch(name,geometry,hex,count,alpha=1){const mat=new B.StandardMaterial(name,scene);mat.disableLighting=true;mat.emissiveColor=B.Color3.FromHexString(hex);mat.diffuseColor=B.Color3.Black();mat.alpha=alpha;mat.backFaceCulling=false;mat.disableDepthWrite=alpha<1;geometry.material=mat;geometry.isPickable=false;geometry.alwaysSelectAsActiveMesh=true;const data=new Float32Array(count*16);geometry.thinInstanceSetBuffer('matrix',data,16,false);geometry.thinInstanceCount=0;geometry.setEnabled(false);let b={mesh:geometry,mat,data,n:0,max:count};groups.push(b);return b}
 const sparks=batch('impact-sparks',B.MeshBuilder.CreatePolyhedron('sparks',{type:1,size:1},scene),'#ffcb7d',160,.88);
 const blue=batch('blue-bolts',B.MeshBuilder.CreateSphere('bolt',{diameter:2,segments:5},scene),'#8fe6ff',64,.9);
 const red=batch('red-bolts',B.MeshBuilder.CreateSphere('red-bolt',{diameter:2,segments:5},scene),'#ff8676',64,.9);
 const debris=batch('destruction-fragments',B.MeshBuilder.CreateBox('fragments',{size:1},scene),'#a79b86',96,1);
 const petals=batch('sakura drift',B.MeshBuilder.CreatePlane('sakura flakes',{size:1},scene),'#ffc0d9',mobile?18:42,.83);
 // One shared soft smoke texture and one bounded, depth-tested billboard batch.
 // Texture creation is deterministic, once per renderer; all motion follows actual simulation life.
 let dust=null,dustTexture=null,dustColors=null,mist=null,mistTexture=null,snow=null,wind=null,windMist=null,windTexture=null,towerDustCount=0,mistCount=0;
 function makeDust(){if(dust)return dust;dust=batch('tower stone dust',B.MeshBuilder.CreatePlane('tower dust sprites',{size:1},scene),'#b59d80',mobile?32:64,.86);
 dustTexture=new B.DynamicTexture('tower-dust-alpha',128,scene,false);
 const dc=dustTexture.getContext();dc.clearRect(0,0,128,128);
 for(let i=0;i<9;i++){const a=i*2.39996,r=i===0?0:12+(i%3)*7,x=64+r*Math.cos(a),y=64+r*Math.sin(a),size=25+(i%4)*5;
  const cloud=dc.createRadialGradient(x,y,2,x,y,size);cloud.addColorStop(0,'rgba(210,192,164,.6)');cloud.addColorStop(.48,'rgba(183,165,142,.26)');cloud.addColorStop(1,'rgba(150,134,119,0)');dc.fillStyle=cloud;dc.fillRect(x-size,y-size,size*2,size*2);
 }
 dustTexture.hasAlpha=true;dustTexture.update(false);
 dust.mat.diffuseTexture=dustTexture;dust.mat.useAlphaFromDiffuseTexture=true;dust.mat.emissiveTexture=dustTexture;dust.mat.emissiveColor=B.Color3.White();
 dust.mesh.hasVertexAlpha=true;dustColors=new Float32Array(dust.max*4);dust.mesh.thinInstanceSetBuffer('color',dustColors,4,false);return dust}
 function releaseDust(){if(!dust)return;const i=groups.indexOf(dust);if(i>=0)groups.splice(i,1);dust.mesh.dispose();dust.mat.dispose();dustTexture.dispose();dust=dustTexture=dustColors=null}

 // River mist is cool, transparent and independent of warm destruction dust.
 // Depth-test above the water, never use the submerged bed height for billboards.
 function makeMist(){if(mist)return mist;
  mist=batch('river dawn haze',B.MeshBuilder.CreatePlane('river dawn haze sprites',{size:1},scene),'#d8eef4',mobile?4:8,.12);
  mistTexture=new B.DynamicTexture('river-haze-alpha',{width:128,height:64},scene,false);
  const c=mistTexture.getContext();c.clearRect(0,0,128,64);
  for(let i=0;i<5;i++){const x=24+i*20,y=32+Math.sin(i*2.4)*5,r=21+(i%2)*5;
   c.save();c.translate(x,y);c.scale(1,.49);const g=c.createRadialGradient(0,0,0,0,0,r);
   g.addColorStop(0,'rgba(217,240,245,.44)');g.addColorStop(.35,'rgba(217,240,245,.27)');g.addColorStop(1,'rgba(217,240,245,0)');
   c.fillStyle=g;c.fillRect(-r,-r,r*2,r*2);c.restore();
  }
  mistTexture.hasAlpha=true;mistTexture.update(false);
  mist.mat.diffuseTexture=mistTexture;mist.mat.useAlphaFromDiffuseTexture=true;mist.mat.emissiveTexture=mistTexture;mist.mat.emissiveColor=B.Color3.White();
  return mist;
 }
 function releaseMist(){if(!mist)return;const i=groups.indexOf(mist);if(i>=0)groups.splice(i,1);mist.mesh.dispose();mist.mat.dispose();mistTexture.dispose();mist=mistTexture=null}

 const put=putCombatInstance;
 let wreck=null;
 function brokenHouse(){
  if(wreck)return wreck;
  const wood=batch('cedar posts',B.MeshBuilder.CreateBox('split cedar',{size:1},scene),'#765039',56);
  const roof=batch('slate eaves',B.MeshBuilder.CreateCylinder('curved tile',{arc:.5,height:1,diameter:1,tessellation:10,cap:B.Mesh.NO_CAP},scene),'#526270',56);
  // Cylinder axis along X, positive Z half of circle becomes the arch.
  const p=roof.mesh.getVerticesData('position');
  for(let i=0;i<p.length;i+=3){
   const x=p[i],y=p[i+1],z=p[i+2];
   p[i]=y;p[i+1]=Math.abs(z)*2-.5;p[i+2]=x*(1-.22*(y+.5));
  }
  roof.mesh.setVerticesData('position',p);
  const normals=[];B.VertexData.ComputeNormals(p,roof.mesh.getIndices(),normals);
  roof.mesh.setVerticesData('normal',normals);
  for(const b of [wood,roof]){
   b.mat.disableLighting=false;b.mat.diffuseColor=b.mat.emissiveColor.scale(.78);
   b.mat.emissiveColor.scaleInPlace(.22);b.mat.specularColor.set(.05,.05,.05);
  }
  return wreck={wood,roof};
 }
 const battle=combat(B,scene,batch,put,sparks,debris,mobile);
 const money=treasury(B,scene,batch,put,mobile);
 function makeWindMist(){if(windMist)return windMist;windMist=batch('night blizzard ribbons',B.MeshBuilder.CreatePlane('wind ribbons',{size:1},scene),'#dceef6',mobile?28:44,.75);windTexture=new B.DynamicTexture('wind-ribbon-alpha',{width:128,height:48},scene,false);const c=windTexture.getContext();c.clearRect(0,0,128,48);for(let i=0;i<5;i++){const x=20+i*22,y=24+Math.sin(i*1.8)*6;c.save();c.translate(x,y);c.scale(1,.37);const g=c.createRadialGradient(0,0,0,0,0,27);g.addColorStop(0,'rgba(230,247,255,.55)');g.addColorStop(.45,'rgba(212,237,248,.26)');g.addColorStop(1,'rgba(212,237,248,0)');c.fillStyle=g;c.fillRect(-27,-27,54,54);c.restore()}windTexture.hasAlpha=true;windTexture.update(false);windMist.mat.diffuseTexture=windTexture;windMist.mat.emissiveTexture=windTexture;windMist.mat.emissiveColor=B.Color3.White();windMist.mat.useAlphaFromDiffuseTexture=true;return windMist;}
 function update(v,w,height,sky=null){towerDustCount=0;mistCount=0;if(w.index!==0){releaseDust();releaseMist()}else {if(v.towerDust?.length&&!dust)makeDust();if((sky?.mist>.05||v.nightLairs?.length&&v.time%480>=330&&v.time%480<466)&&!mist&&!fast)makeMist()}for(let b of groups)b.n=0;let t=v.time||0,cam=v.cam;
 scarLayer?.update(v,w,height);
 const premiumFrame=premiumFactory?.frame(v,w,height)??emptyPremium;
 money(v,height);battle(premiumFrame.respawns.size||premiumFrame.impacts.size||premiumFrame.dashes.size||premiumFrame.recalls.size||premiumFrame.guards.size||premiumFrame.heavies.size||premiumFrame.blooms.size||premiumFrame.duelArrivals.size||premiumFrame.oniWaves.size?{...v,premiumRecallAccents:premiumFrame.recalls,premiumGuardAccents:premiumFrame.guards,premiumHeavyAccents:premiumFrame.heavies,premiumSakuraBlooms:premiumFrame.blooms,premiumDuelArrivals:premiumFrame.duelArrivals,premiumOniWaves:premiumFrame.oniWaves,combatFx:v.combatFx.filter(f=>!premiumFrame.respawns.has(f)&&!premiumFrame.impacts.has(f)&&!premiumFrame.dashes.has(f))}:v,height);
 westCount=0;
 if(livingNight&&westWorld!==w){
   westBridge=w.index===0&&w.size===3000&&w.river?.bridges?.find(b=>
     Math.hypot(b.x-525.83496,b.y-455.33203)<.02);
   westWorld=w;
   // Static cover only. Never sample visibility, occupants or stealth state.
   westCover=westBridge&&(w.bush||[]).filter(p=>p.zone==='cover'&&p.r>0&&Math.hypot(p.x-westBridge.x,p.y-westBridge.y)<425)
     .map(({x,y,r})=>({x,y,r,h:height(x,y),seed:x*.17+y*.37}));
 }
 const west=westBridge;
 const westFade=west?Math.max(0,Math.min(1,(650-Math.hypot(cam.x-west.x,cam.y-west.y))/200)):0;
 const glow=westFade*(sky?.firefly||0);
 // Perspective projection uses a pseudo-scale; never compare it against ortho width.
 const normalRange=v.cw/v.scale<1550,forward=v.thirdPerson?.forward;
 const validForward=forward&&[forward.x,forward.y,forward.z].every(Number.isFinite)&&Math.hypot(forward.x,forward.y)>.001;
 const westThird=!!(westThirdEnabled&&validForward&&west&&glow>0&&v.zoom>=.04&&!v.cameraFree);
 const coverPitch=westThird?-Math.atan2(forward.z,Math.hypot(forward.x,forward.y)): -Math.atan2(v.sin||.65,v.cos||.76);
 const coverYaw=westThird?Math.atan2(forward.x,forward.y):Math.atan2(-(v.sa||0),v.ca??1);
 if(dust&&w.index===0&&(normalRange||westThird)){
  const pitch=-Math.atan2(v.sin||.65,v.cos||.76),yaw=Math.atan2(-(v.sa||0),v.ca??1);
  if(normalRange){
  for(const f of v.towerDust||[]){
   const elapsed=1-f.life/f.max,number=fast?6:mobile?10:16,scale=f.large?1.55:1;
   for(let j=0;j<number&&dust.n<dust.max;j++){
    const q=elapsed*1.25-(j%4)*.075;if(q<=0||q>=1)continue;
    const a=j*2.39996+f.a.x*.013,d=(6+q*(14+j%5*4))*scale;
    const x=f.a.x+Math.cos(a)*d+q*q*5,z=f.a.y+Math.sin(a)*d;
    const y=height(x,z)+scale*(8+q*(j%2?42:20)),size=scale*(16+q*38+(j%3)*4);
    const alpha=Math.min(1,q*9)*Math.pow(1-q,1.65)*.81,k=dust.n*4;
    dustColors[k]=dustColors[k+1]=dustColors[k+2]=1;dustColors[k+3]=alpha;
    put(dust,x,y,z,size,size,1,pitch,yaw,(j%3-1)*.24+q*.2);
   }
  }
  towerDustCount=dust.n;
  if(sky?.lamp>.05&&w.nightLamps){
   const radius=Math.min(540,v.cw/v.scale*.62);let halos=0;
   for(const lamp of w.nightLamps){
    if(halos>=(mobile?9:16)||dust.n>=dust.max)break;
    if(Math.abs(lamp.x-cam.x)>radius||Math.abs(lamp.z-cam.y)>radius)continue;
    const k=dust.n*4;dustColors[k]=1;dustColors[k+1]=.72;dustColors[k+2]=.30;dustColors[k+3]=sky.lamp*.21;
    put(dust,lamp.x,lamp.y,lamp.z,lamp.size*1.4,lamp.size*1.4,1,pitch,yaw,0);halos++;
   }
  }
  } // Original combat-dust/lamp range remains unchanged.
  if(glow>0){
   const start=dust.n,cap=Math.min(dust.max,start+(mobile?12:24));
   // Round robin across cover. Combat dust and existing lamp halos take priority.
   for(let j=0;j<4&&dust.n<cap;j++)for(const p of westCover){
    if(dust.n>=cap)break;
    const f=p.seed+j*2.4,angle=f+(j?t*.32:0),r=p.r*(.38+.1*j);
    const x=p.x+Math.cos(angle)*r,z=p.y+Math.sin(angle)*r;
    const pulse=.68+.32*Math.sin(t*1.7+f),size=j?3+2*pulse:13;
    const k=dust.n*4;
    dustColors[k]=j ? .89 : .21;dustColors[k+1]=1;dustColors[k+2]=j ? .39 : .92;
    dustColors[k+3]=glow*(j ? .88*pulse : .29);
    put(dust,x,j?p.h+17+6*Math.sin(f+t*.84):height(x,z)+5,z,size,size,1,coverPitch,coverYaw);
   }
   westCount=dust.n-start;
  }
  if(dust.n)dust.mesh.thinInstanceBufferUpdated('color');
 }
 // Do not place haze on bridge decks or into the riverbed. The dedicated
 // texture and material are both cool and feathered; alpha stays low globally.
 const haze=Math.max(sky?.mist||0,glow*.54);
 if(mist&&w.index===0&&haze>(glow>0?0:.05)&&w.river?.stream&&!fast&&(normalRange||westThird)){
  const pitch=coverPitch,yaw=coverYaw;
  const base=(cam.x+cam.y)*.5,limit=mobile?4:8;
  mist.mat.alpha=Math.min(.16,haze*.16);
  for(let j=0;j<limit;j++){
   const q=base+(j-(limit-1)*.5)*94+11*Math.sin(t*.07+j*2.1),point=w.river.stream(q);
   if(glow>0&&(westThird&&!normalRange||!(sky?.mist>.05))&&Math.hypot(point.x-west.x,point.y-west.y)>330)continue;
   if((w.river.bridges||[]).some(b=>Math.hypot(b.x-point.x,b.y-point.y)<108))continue;
   put(mist,point.x,13+2*Math.sin(j*2.4+t*.11),point.y,75+13*Math.sin(j*1.7),13+2*Math.cos(j*2.4),1,pitch,yaw,.04*Math.sin(j));
   mistCount++;
  }
 }
 // Reuse the same feathered alpha batch for subtle mountain fog; no new lights or mesh.
 if(mist&&w.index===0&&v.nightLairs?.length&&t%480>=330&&t%480<466&&!fast&&v.cw/v.scale<1500){
  const pitch=-Math.atan2(v.sin||.65,v.cos||.76),yaw=Math.atan2(-(v.sa||0),v.ca??1);
  mist.mat.alpha=Math.max(sky?.mist>.05?Math.min(.16,sky.mist*.16):0,.105);
  for(const l of v.nightLairs){if(Math.hypot(cam.x-l.home.x,cam.y-l.home.y)>470)continue;const x=l.home.x,y=l.home.y,dir=x>w.size/2?-1:1;
   for(let j=0;j<(mobile?2:3)&&mist.n<mist.max;j++){const px=x+dir*(13+j*32+7*Math.sin(t*.17+j)),py=y+(j-1)*34+6*Math.cos(t*.12+j);put(mist,px,height(px,py)+8,py,55+j*7,12+j*2,1,pitch,yaw);mistCount++;}
  }
 }
 for(let f of v.combatFx||[]){let life=Math.max(0,Math.min(1,f.life)),p=1-life,a=f.a,b=f.b;
 if(f.projectile&&b&&!premiumFrame.projectiles.has(f)){let k=Math.min(1,f.windup?p*f.max/f.windup:p*1.7),pool=f.team===1?red:blue,dx=b.x-a.x,dz=b.y-a.y;for(let j=0;j<5&&pool.n<pool.max;j++){let u=Math.max(0,k-j*.035);put(pool,a.x+dx*u,height(a.x+dx*u,a.y+dz*u)+22+Math.sin(u*Math.PI)*8,a.y+dz*u,3.1-j*.48,3.1-j*.48,3.1-j*.48)}}
 if(f.radius&&sparks.n<sparks.max){let r=f.radius,number=fast?5:10,lift=3+Math.sin(p*Math.PI)*16;for(let j=0;j<number&&sparks.n<sparks.max;j++){let angle=j*Math.PI*2/number+r*.01,dist=r*p*.73;put(sparks,a.x+Math.cos(angle)*dist,lift,a.y+Math.sin(angle)*dist,1.2+life*1.8,3+life*4,1.2+life*1.8,p*3,angle,p*4)}}
 if(f.destruction&&!(living&&f.structure)&&debris.n<debris.max){let lift=Math.max(1,Math.sin(p*Math.PI)*35);for(let j=0;j<14&&debris.n<debris.max;j++){let angle=j*2.39996,dist=p*(15+j*3);put(debris,a.x+Math.cos(angle)*dist,lift,a.y+Math.sin(angle)*dist,3+j%3,4+j%4,3+j%2,p*7,angle,p*4)}}
 }
 if(living&&w.index===0&&v.battleScars?.length&&v.cw/v.scale<1250){
  let left=mobile?28:56;
  for(let i=v.battleScars.length-1;i>=0&&left;i--){
   const q=v.battleScars[i];
   if(!q.structure||q.kind!=='rubble'||!Number.isFinite(q.born)||Math.hypot(q.x-cam.x,q.y-cam.y)>Math.min(620,v.cw/v.scale*.75+80))continue;
   left-=collapsePieces(put,debris,q,t-q.born,height,w.river,left,jade?brokenHouse():null);
  }
 }
 // Keep room for combat effects. No world particles on the tactical overview.
 const gardenRange=!fast&&w.groves&&v.cw/v.scale<1250;
 const shoalReady=shoalSurfaceEnabled&&shoalSurface&&shoalWater&&!shoalWater.isDisposed?.();
 if(bankWake&&gardenRange&&shoalReady&&w.index===0&&v.player?.hp>0&&w.river?.stream&&w.river.blocked){
  const {x,y:z}=v.player,dt=t-lastBankTime,dx=x-lastBankX,dz=z-lastBankZ,d=Math.hypot(dx,dz);
  lastBankTime=t;lastBankX=x;lastBankZ=z;
  if(dt>0&&dt<.25&&d>dt*12&&d<dt*320&&Math.abs(x-cam.x)<v.cw/v.scale*.65&&Math.abs(z-cam.y)<v.cw/v.scale*.65){
   const q=w.river.stream((x+z)*.5),span=Math.hypot(q.x-x,q.y-z);
   if(span>1&&span<74&&!w.river.bridges?.some(b=>Math.hypot(b.x-x,b.y-z)<94)){
    const nx=(q.x-x)/span,nz=(q.y-z)/span;
    for(let j=0;j<4&&blue.n<blue.max*.75;j++){
     const u=(t*1.9+j*.25)%1,h=span*.53+u*10;
     const X=x+nx*h-dx/d*u*13,Z=z+nz*h-dz/d*u*13;
     if(!w.river.blocked(X,Z))continue;
     const surface=shoalSurface(X,Z);if(!Number.isFinite(surface))continue;
     put(blue,X,surface+.21+.75*Math.sin(u*Math.PI),Z,.36*(1-u),.18,1.8+u*3,0,-Math.atan2(nz,nx),0);
    }
   }
  }
 }else lastBankX=NaN;
 if(gardenRange){
  const radius=Math.min(560,v.cw/v.scale*.64);
  if(polish){
   pulses.length=0;nearby.player=v.player;
   for(const f of v.combatFx||[])if(f.mode==='ultimate'&&f.a&&f.reach>0){
    pulses.push(f);
    if(w.index===0&&Math.hypot(f.a.x-v.cam.x,f.a.y-v.cam.y)<radius)riverImpact(f,w.river,put,blue,living,jade,jade&&shoalReady?shoalSurface:null);
   }
  }
  if(reactive&&w.index===0&&!(sky?.firefly>.5)&&(!shoalSurfaceEnabled||shoalReady))shoalFrame(shoalReady?refinedShoalView(v):v,w,t,put,blue,sparks,mobile,shoalReady?shoalSurface:null);
  let lights=0,wings=0,birds=0;
  for(const a of w.groves){
   if(Math.abs(a.x-cam.x)>radius||Math.abs(a.z-cam.y)>radius)continue;
   if(a.pink){
    const live=reactive&&w.index===0,wake=live?groveWake(a,polish?nearby:v):0;
    if(live&&birds<(mobile?1:2)&&!(sky?.firefly>.15)&&Math.sin(a.seed*18)>.72&&swiftFrame(a,t,wake,put,debris,living))birds++;
    const pair=live&&wings<(mobile?2:4)&&groveWings(put,petals,a,t,wake,1-Math.min(1,(sky?.firefly||0)*2),living);
    if(pair)wings++;
    let pushX=0,pushZ=0,lift=0;
    if(cinema&&wake>0)for(const f of pulses){
     const age=(1-f.life)*f.max-f.windup,dx=a.x-f.a.x,dz=a.z-f.a.y,d=Math.hypot(dx,dz);
     if(!(age>0&&age<.5&&d>0&&d<f.reach)||f.cone&&dx*Math.cos(f.angle)+dz*Math.sin(f.angle)<d*.2)continue;
     const u=age*2,force=Math.sin(u*Math.PI)*Math.max(0,1-Math.abs(d/f.reach-u*(2-u))/.36);
     if(force>lift){lift=force;pushX=dx*force*21/d;pushZ=dz*force*21/d}
    }
    for(let k=0;k<(pair?2:4)&&petals.n<petals.max;k++){
     const phase=t*(living?.19+.045*Math.sin(a.seed+2*k):.23)+a.seed+k*.25,u=phase-Math.floor(phase);
     const gust=polish?wake*Math.sin(phase*9+k)*9:0;
     const wind=living?Math.sin(t*1.35+a.x*.018+a.z*.012)*6*Math.sin(Math.PI*u):0;
     const x=a.x+u*26+12*Math.cos(phase*5+k)+gust+wind,z=a.z+18*Math.sin(a.seed+k+u*3)-gust;
     put(petals,x+pushX+wake*12*Math.cos(a.seed+k),a.y+2+a.height*.73*(1-u)+wake*9+lift*14,z+pushZ+wake*12*Math.sin(a.seed+k),2.4,1.4,1,phase*4,k+u*5,phase*2);
    }
    if(sky?.firefly>.25&&lights<20&&sparks.n<sparks.max){
     const g=t*.75+a.seed,size=(.65+.30*Math.sin(g*2))*sky.firefly*(living?1-.44*wake:1);
     put(sparks,a.x+17*Math.cos(g*.7),a.y+8+4*Math.sin(g)+wake*11,a.z+15*Math.sin(g*.58),size,size,size);lights++;
    }
   }else if(lights<12+Math.round((sky?.firefly||0)*10)&&sparks.n<sparks.max){
    const g=t+a.seed+(polish&&pulses.length?groveWake(a,nearby)*1.4:0),size=(.49+.27*Math.sin(g*2))*(1+(sky?.firefly||0)*.8);
    put(sparks,a.x+13*Math.cos(g*.7),a.y+11+4*Math.sin(g),a.z+11*Math.sin(g*.58),size,size,size);
    lights++;
   }
  }
 }
 // Third-person uses the same bounded fish batch near the public local hero, independently of tactical range.
 if(!gardenRange&&!fast&&v.thirdPerson&&w.groves&&w.index===0&&shoalReady&&!(sky?.firefly>.5))shoalFrame(refinedShoalView(v),w,t,put,blue,sparks,mobile,shoalSurface);
 // Broad soft ribbons reveal the actual moving funnel rather than only isolated snow dots.

 // Local tornado funnels: transparent flakes circle the real warning zone, one bounded batch.
 if(w.ice&&v.iceWind?.vortices?.length){if(!wind)wind=batch('night blizzard',B.MeshBuilder.CreatePlane('wind flakes',{size:1},scene),'#e2f1f7',mobile?56:96,.68);const pitch=-Math.atan2(v.sin||.65,v.cos||.76),yaw=Math.atan2(-(v.sa||0),v.ca??1);for(const p of v.iceWind.vortices){if(Math.hypot(p.x-cam.x,p.y-cam.y)>Math.min(620,v.cw/v.scale*.7+120))continue;if(v.fxBudget!=='Low'){const b=makeWindMist(),m=mobile?6:10;for(let j=0;j<m;j++){const u=(j/m+t*.36)%1,a=j*2.39996+t*2.8,r=p.r*(.15+.44*u),sz=(p.active?68:36)*(.72+.38*u);put(b,p.x+Math.cos(a)*r,height(p.x,p.y)+8+u*(p.active?105:50),p.y+Math.sin(a)*r,sz,sz*.44,1,pitch,yaw,Math.sin(a)*.32)}}let n=mobile?(p.active?14:7):(p.active?24:11);if(v.fxBudget==='Low')n=6;for(let j=0;j<n&&wind.n<wind.max;j++){const u=(j/n+t*.52)%1,a=j*2.39996+t*(p.active?3.5:1.8),r=p.r*(.16+.44*u),x=p.x+Math.cos(a)*r,z=p.y+Math.sin(a)*r,y=height(p.x,p.y)+6+u*(p.active?86:42),sz=(p.active?4.2:2.4)*(1-u*.45);put(wind,x,y,z,sz,sz*.6,1,pitch,yaw,a)}}}
 // A restrained alpine drift (one instanced plane mesh; no costly screen overlay or lights).
 if(w.ice&&!fast&&v.fxBudget!=='Low'&&v.cw/v.scale<1450){if(!snow)snow=batch('alpine flakes',B.MeshBuilder.CreatePlane('alpine flakes',{size:1},scene),'#e4f0f4',mobile?18:36,.60);const radius=Math.min(430,v.cw/v.scale*.54+70),pitch=-Math.atan2(v.sin||.65,v.cos||.76),yaw=Math.atan2(-(v.sa||0),v.ca??1);for(let j=0;j<snow.max;j++){let a=j*2.39996,d=radius*Math.sqrt((j+.5)/snow.max),p=((t*.21+j*.137)%1+1)%1,x=cam.x+Math.cos(a)*d+p*26,z=cam.y+Math.sin(a)*d+p*12,y=height(x,z)+20+(1-p)*85,sz=.65+(j%4)*.20;put(snow,x,y,z,sz,sz,1,pitch,yaw,a+p)}}
 // Snow crystals trail the skidding foot on actual marked ice, using the shared cheap batch.
 if(w.ice&&v.iceSkids?.length&&v.cw/v.scale<1250){let n=0;for(const h of v.iceSkids){if(n>=(mobile?4:7)||Math.hypot(h.x-cam.x,h.y-cam.y)>400)continue;n++;for(let j=0;j<3&&blue.n<blue.max-24;j++){const u=((t*4.2+j*.31+h.id*.17)%1),d=4+u*15,dx=-Math.cos(h.heading)*d+Math.sin(h.heading)*(j-1)*3,dy=-Math.sin(h.heading)*d-Math.cos(h.heading)*(j-1)*3;put(blue,h.x+dx,height(h.x+dx,h.y+dy)+1.3+u*4,h.y+dy,.55+u*.5,.65,.55)}}}
 // Small intermittent glints only on real frozen surfaces; preserve the combat pool.
 if(w.ice&&!fast&&v.fxBudget!=='Low'&&v.cw/v.scale<1250){for(const p of w.ice.icePatches){if(blue.n>=blue.max-24||Math.hypot(p.x-cam.x,p.y-cam.y)>400)continue;let u=(t*.55+p.id*.27)%1;if(u>.17)continue;const x=p.x+Math.cos(p.angle)*p.rx*.24,z=p.y+Math.sin(p.angle)*p.rx*.24;put(blue,x,height(x,z)+.9,z,.65,.65,.65)}}
 if(premiumFactory)premiumFrameStats={projectileInstances:blue.n+red.n,projectileBatches:Number(blue.n>0)+Number(red.n>0),totalProjectileRecords:(v.combatFx||[]).filter(f=>f.projectile&&f.b).length,acceptedProjectileRecords:premiumFrame.projectiles.size,acceptedRespawnRecords:premiumFrame.respawns.size,acceptedImpactRecords:premiumFrame.impacts.size,acceptedDashRecords:premiumFrame.dashes.size,acceptedRecallRecords:premiumFrame.recalls.size,acceptedGuardRecords:premiumFrame.guards.size,acceptedHeavyRecords:premiumFrame.heavies.size,acceptedBloomRecords:premiumFrame.blooms.size,acceptedDuelArrivalRecords:premiumFrame.duelArrivals.size,acceptedOniWaveRecords:premiumFrame.oniWaves.size};
 for(let b of groups){b.mesh.setEnabled(b.n>0);b.mesh.thinInstanceCount=b.n;if(b.n)b.mesh.thinInstanceBufferUpdated('matrix')}}
 return {update,scarInfo:()=>scarLayer?.info()??null,westCount:()=>westCount,dustCount:()=>towerDustCount,mistCount:()=>mistCount,count:()=>groups.reduce((n,b)=>n+b.n,0),async prepare(sakura=false){prepareShoalSurface(sakura);if(sakura){makeDust();if(!fast)makeMist();battle.prepare();if(jade)brokenHouse()}else {releaseDust();releaseMist();releasePremiumFactory()}for(let b of groups){b.mesh.setEnabled(true);b.mesh.thinInstanceCount=1;await b.mat.forceCompilationAsync(b.mesh,{useInstances:true});if(b===sparks||b===blue||b===red||b===debris||b===petals||b===dust)b.mat.freeze();b.mesh.thinInstanceCount=0;b.mesh.setEnabled(false)}if(sakura&&premiumRequested)await preparePremiumFactory()},dispose(){scarLayer?.dispose();releasePremiumFactory();releaseDust();releaseMist();windTexture?.dispose();for(let b of groups){b.mesh.dispose();b.mat.dispose()}}}
}


