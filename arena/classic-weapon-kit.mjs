// LAST CITY Classic: original stylized fantasy props. No third-party models.
// Default rig is +X forward. The main hand is hand1 (+Z at rest).
export const CLASSIC_WEAPONS=Object.freeze([
 ['sakura','Сакура: лепестковая глефа','#e990ad',false,6],
 ['ronin','Ронин: клинок лунной дуги','#99def0',false,7],
 ['mayak','Маяк: фонарь дозора','#e9ca86',false,0],
 ['voron','Ворон: перьевой резонатор','#a7b4ff',false,0],
 ['iskra','Искра: жезл светляков','#ffb35e',true,0],
 ['oni','Они: маска затмения','#ef795e',false,8],
 ['zhnec','Жнец: лунный серп','#dc936a',false,8],
 ['nexia','Нексия: призматический молот','#b08bfa',false,8],
 ['sindikat','Синдикат: парная искра','#eeb968',false,0],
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
  stem(8,27,1.5);collars([14,25]);
  plate([[21,0],[24,7],[31,9],[36,6],[35,1],[31,-1]],0,1.8,steel,light);
  plate([[25,-.1],[27,-5],[34,-4],[32,-.3]],0,1.2,iron,light);
  diamond(29,4,1.95,2,tint);diamond(29,4,-1.95,2,tint);break;
 case 6:
  stem(8,27);collars([12,25]);
  plate([[23,0],[24,5],[30,9],[37,7],[34,5],[29,4],[27,0]],0,1.1,steel,light);
  plate([[35,5],[38,6.8],[42,3],[39,2]],0,.87,edge,tint);
  diamond(26,2,1.18,1.6,tint);break;
 case 7:
  stem(8,25,1.5);collars([13,22]);rect(22,33,0,5,0,3.4,iron);
  rect(23,32,4.5,1.3,0,4.1,steel);rect(23,32,-4.5,1.3,0,4.1,steel);
  diamond(28,0,3.65,3.8,tint);diamond(28,0,-3.65,3.8,tint);break;
 case 8:
  stem(8,15);rect(10,21,0,2.4,0,2.6,light);
  for(const z of [-2.2,2.2]){plate([[18,-2],[24,-2.5],[34,-.9],[30,.8],[18,1.1]],z,.9,iron,steel);diamond(26,.2,z*1.38,2,tint)}
  diamond(22,0,0,2.1,tint);break;
 case 9:
  stem(8,23);collars([12,22]);diamond(32,0,0,4.15,tint);
  for(const s of [-1,1]){plate([[23,0],[28,s*5.9],[36,s*7],[35,s*4],[29,s*2]],0,1,iron,light);diamond(33,s*5.2,0,1.75,steel)}
  rod(-28,-25,2,.9,light,6);break;
 }
 if(spec.vertical){for(let i=0;i<P.length;i+=3){const x=P[i];P[i]=-P[i+1];P[i+1]=x;const n=N[i];N[i]=-N[i+1];N[i+1]=n}}
 return {positions:new Float32Array(P),normals:new Float32Array(N),colors:new Float32Array(C),uvs:new Float32Array(U),indices:new Uint16Array(I)};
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

