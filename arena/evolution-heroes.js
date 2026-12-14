// Evolution-exclusive characters. Derived from this repository’s original ronin-prototype.mjs.
// One GPU-skinned, vertex-colored mesh per fighter; no runtime asset fetches.
(function(){
"use strict";
function makeHero(B,scene,spec,material){

 const role=spec.role,id=['KIBA','TAKUMI','ONI','RONIN','YUKI'].indexOf(role), heavy=role==='ONI', mage=role==='YUKI';
 const kits={
 KIBA:['#333f32','#ad7140','#d09c5a','#f4c773','#f1db9b','#bbd5c8','#d7a17a','#252822','#423222',1.02],
 TAKUMI:['#293645','#276780','#499db1','#e0ad58','#e8d3b0','#bac8c8','#b88367','#1b2532','#2e3446',1.02],
 ONI:['#281e35','#763553','#b94462','#f9bf76','#ffce9c','#cadcee','#a97c79','#201c2a','#251b30',1.25],
 RONIN:['#262843','#9e2a36','#d35448','#d6a55e','#f3dbaf','#d2e3e8','#e0b097','#212032','#26232e',1],
 YUKI:['#37335b','#f5e7db','#eaafa5','#e5ab65','#f9f4df','#cceff0','#e5b19a','#392b49','#c8b7d9',.87]};
 const [indigo,red,redLight,gold,cream,steel,face,black,hairTone,bodyWidth]=kits[role];
 const accent=spec.team?'#ff795b':'#55e0e9';
 const female=mage,gun=false;
 const skeleton=new B.Skeleton('rig-'+id,'rig-'+id,scene),bones=[],joints=[],parent=[];
 function bone(name,p,xyz){const prev=p<0?[0,0,0]:joints[p],m=B.Matrix.Translation(xyz[0]-prev[0],xyz[1]-prev[1],xyz[2]-prev[2]);let b=new B.Bone(name,skeleton,p<0?null:bones[p],m);bones.push(b);joints.push(xyz);parent.push(p);return bones.length-1}
 const root=bone('root',-1,[0,0,0]),pelvis=bone('pelvis',root,[0,25,0]),chest=bone('spine',pelvis,[0,38,0]),head=bone('head',chest,[0,50,0]),cape=bone('coat',chest,[-6,42,0]),legs=[],arms=[];
 for(let s of [-1,1]){let hip=bone('hip'+s,pelvis,[0,25,s*5.3]),knee=bone('knee'+s,hip,[0,13,s*5.3]),ankle=bone('ankle'+s,knee,[0,3,s*5.3]);legs.push([hip,knee,ankle]);let sh=bone('shoulder'+s,chest,[0,42,s*(heavy?12:10)]),el=bone('elbow'+s,sh,[1,31,s*(heavy?14:12)]),hand=bone('hand'+s,el,[3,23,s*(heavy?14:12)]);arms.push([sh,el,hand])}
 const P=[],N=[],C=[],I=[],W=[],indices=[],UV=[],colors=new Map();
 function col(hex){if(!colors.has(hex)){let c=B.Color3.FromHexString(hex);colors.set(hex,[c.r,c.g,c.b])}return colors.get(hex)}
 let normalFn=null;function tri(a,b,c,hex,k,shade=1){let u=b.map((v,i)=>v-a[i]),v=c.map((v,i)=>v-a[i]),n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],l=Math.hypot(...n)||1;n=n.map(x=>x/l);let rgb=col(hex);for(let p of [a,b,c]){indices.push(P.length/3);P.push(...p);N.push(...(normalFn?normalFn(p):n));let pigment=role==='RONIN'?1+.035*Math.sin(p[1]*2.3+p[2]*1.7)+.045*Math.sin(p[0]*.7+p[1]*.42):1;C.push(...rgb.map(x=>Math.min(1,x*shade*pigment)),1);I.push(k,0,0,0);W.push(1,0,0,0);UV.push(p[0]/18+p[2]/37,p[1]/20)}}
 function quad(a,b,c,d,hex,k,shade=1){tri(a,b,c,hex,k,shade);tri(a,c,d,hex,k,shade)}
 // Elliptical profile; seams, insets and edge trim are geometry rather than spheres.
 function shell(cx,cz,rings,hex,k,n=12,cap=false){n=Math.min(n,12);const ring=([y,rx,rz],a)=>[cx+Math.cos(a)*rx,y,cz+Math.sin(a)*rz];for(let j=0;j<rings.length-1;j++)for(let i=0;i<n;i++){let a=i*2*Math.PI/n,b=(i+1)*2*Math.PI/n;quad(ring(rings[j],a),ring(rings[j+1],a),ring(rings[j+1],b),ring(rings[j],b),hex,k,1-(i%3)*.035)}if(cap){const bottom=rings[0],top=rings[rings.length-1];for(let i=0;i<n;i++){let a=i*2*Math.PI/n,b=(i+1)*2*Math.PI/n;tri([cx,bottom[0],cz],ring(bottom,a),ring(bottom,b),hex,k,.88);tri([cx,top[0],cz],ring(top,b),ring(top,a),hex,k,1.05)}}}
 function ell(x,y,z,rx,ry,rz,hex,k,n=12){let old=normalFn;normalFn=p=>{let a=[(p[0]-x)/(rx*rx),(p[1]-y)/(ry*ry),(p[2]-z)/(rz*rz)],l=Math.hypot(...a)||1;return a.map(v=>v/l)};let rings=[];for(let i=0;i<=5;i++){let a=-Math.PI/2+Math.PI*i/5,r=Math.max(.001,Math.cos(a));rings.push([y+Math.sin(a)*ry,rx*r,rz*r])}shell(x,z,rings,hex,k,n);normalFn=old}
 function box(x,y,z,rx,ry,rz,hex,k){let a=[x-rx,y-ry,z-rz],b=[x+rx,y-ry,z-rz],c=[x+rx,y+ry,z-rz],d=[x-rx,y+ry,z-rz],e=[x-rx,y-ry,z+rz],f=[x+rx,y-ry,z+rz],g=[x+rx,y+ry,z+rz],h=[x-rx,y+ry,z+rz];for(let face of [[a,d,c,b],[e,f,g,h],[a,e,h,d],[b,c,g,f],[d,h,g,c],[a,b,f,e]])quad(...face,hex,k)}
 function rod(a,b,r1,r2,hex,k,n=8){n=Math.min(n,8);let d=b.map((v,i)=>v-a[i]),l=Math.hypot(...d)||1;d=d.map(x=>x/l);let q=Math.abs(d[1])>.9?[1,0,0]:[d[2],0,-d[0]],ql=Math.hypot(...q)||1;q=q.map(x=>x/ql);let w=[d[1]*q[2]-d[2]*q[1],d[2]*q[0]-d[0]*q[2],d[0]*q[1]-d[1]*q[0]],v=(p,r,i)=>p.map((x,j)=>x+r*(Math.cos(i*2*Math.PI/n)*q[j]+Math.sin(i*2*Math.PI/n)*w[j]));for(let i=0;i<n;i++)quad(v(a,r1,i),v(a,r1,i+1),v(b,r2,i+1),v(b,r2,i),hex,k)}
 // tapered trousers and curved boots, not rectangular legs
 for(let side of [-1,1]){let j=side===1?1:0,[hi,kn,an]=legs[j],z=side*5.3;
 shell(0,z,[[12,3.5,4],[17,5.6,5.3],[23,5.5,5.7],[26,4.5,4.8]],indigo,hi,16);
 shell(.3,z,[[3,2.8,3.0],[6,4.1,3.7],[11,4.8,4.8],[14,4.6,4.5]],indigo,kn,16);
 for(let f of [-1,1])rod([4.1,14,z+f*2.4],[4.6,23,z+f*2.7],.35,.28,'#51546d',hi,5);
 shell(0,z,[[2.6,3.3,3.3],[4,3.6,3.4],[7,3.3,3.2]],cream,an,12);
 ell(2.6,2.0,z,5.6,2,3.4,black,an,14);rod([2,3.2,z-2.7],[5,3.4,z+2.7],.48,.48,red,an,6);
 }
 shell(0,0,[[22,5.6,7.6],[27,7.2,8.5],[30,6.3,7.3]],indigo,pelvis,16);
 shell(0,0,[[29,6.2,7.3],[34,7.1,8.5],[41,7.4,10],[45,4.8,6.4],[47,3.7,4]],red,chest,18);
 // crossed kimono lapels and armor strips
 for(let side of [-1,1]){quad([4.9,46,side*3.2],[6.8,43,side*7],[8.0,31,-side*3.1],[8.1,31,-side*.5],cream,chest);
 for(let k=0;k<4;k++)rod([6.9,34+k*1.65,side*3],[6.9,34+k*1.65,side*7],.48,.48,k%2?redLight:gold,chest,6)}
 shell(0,0,[[26,7.6,9],[29.5,7.5,9],[30.4,6.8,8]],'#3b2933',pelvis,16);
 rod([7.8,27.5,-7.7],[7.8,27.5,7.7],.72,.72,gold,pelvis,8);ell(8,28,0,1.8,2.1,3.1,gold,pelvis,12);
 // curved coat panels with painted edge decoration, each follows pelvis or torso
 function coat(side,back=false){let rows=[],n=7;for(let j=0;j<=5;j++){let f=j/5,y=29-17*f;let row=[];for(let i=0;i<=n;i++){let u=i/n,a=(back?Math.PI*.52:Math.PI*.05)+u*Math.PI*.47;row.push([(7.1+3.4*f)*Math.cos(a)-f*f*2.6,y+Math.sin(u*Math.PI)*f*2,side*(8.4+4.4*f)*Math.sin(a)])}rows.push(row)}
 for(let j=0;j<5;j++)for(let i=0;i<n;i++)quad(rows[j][i],rows[j][i+1],rows[j+1][i+1],rows[j+1][i],j===4?cream:(i%4===0?redLight:red),pelvis);
 for(let i=0;i<n;i++)rod(rows[5][i],rows[5][i+1],.24,.24,gold,pelvis,5);
 }
 for(let side of [-1,1]){coat(side);coat(side,true)}
 for(let side of [-1,1]){let [sh,el,ha]=arms[side===1?1:0],zs=side*10,ze=side*12;
 shell(0,zs,[[31,3.2,3.8],[35,4.8,5.8],[41,5.7,6.1],[45,3.4,3.7]],red,sh,16,true);
 shell(0,zs,[[34,4.9,5.8],[36,5.1,5.9],[37,5.1,5.7]],cream,sh,16);
 rod([1,31,ze],[3,23,ze],3.2,2.4,indigo,el,14);
 for(let j=0;j<4;j++)rod([3.8,25+j*1.2,ze-2.1],[3.8,25+j*1.2,ze+2.1],.36,.36,cream,el,6);
 ell(3,23,ze,2.55,3.0,2.45,face,ha,14);
 if(side===1&&gun){shell(10,ze,[[20,4,3],[23,9,3.4],[26,8,3],[28,3,2]],steel,ha,14);rod([5,24,ze],[35,24,ze],2.4,1.55,black,ha,12);rod([24,24,ze],[38,24,ze],1.6,1.15,gold,ha,12);rod([12,26.8,ze],[30,26.8,ze],.65,.65,accent,ha,8);ell(12,29,ze,3.2,1.1,1.8,cream,ha,10)}
 if(side===1&&mage){rod([3,1,ze],[3,59,ze],1.15,1.4,black,ha,12);for(let j=0;j<6;j++){let a=j*Math.PI/3;rod([3+Math.cos(a)*1.8,53,ze+Math.sin(a)*1.8],[3+Math.cos(a)*5,62,ze+Math.sin(a)*5],.85,.13,gold,ha,6)}ell(3,60,ze,3.7,5.7,3.7,accent,ha,14)}
 if(side===1&&heavy){rod([2,23,ze],[27,23,ze],1.65,1.65,black,ha,12);ell(28,23,ze,6.5,5,5,steel,ha,14);for(let j=0;j<5;j++){let a=j*Math.PI*2/5;rod([26,23+Math.cos(a)*4,ze+Math.sin(a)*4],[29,23+Math.cos(a)*6.5,ze+Math.sin(a)*6.5],1.3,.12,gold,ha,6)}}
 if(side===-1&&heavy){ell(5,31,ze-3,3.8,11,8.5,red,el,18);ell(8,31,ze-3,1.0,9.5,7.2,gold,el,16);ell(9,31,ze-3,1.1,7.9,5.6,indigo,el,16);ell(10,31,ze-3,1.2,2.7,2.7,accent,el,14)}
 if(side===1&&role==='RONIN'){rod([-4,23,ze],[7,23,ze],1.35,1.35,black,ha,10);for(let j=0;j<6;j++)rod([-3+j*1.6,24,ze-1.0],[-2+j*1.6,22,ze+1.0],.24,.24,cream,ha,5);
 ell(7,23,ze,1.1,2.8,3.8,gold,ha,14);
 let e=45;quad([8,22,ze-.8],[e-4,24,ze-.5],[e,26,ze],[8,24,ze+.8],steel,ha);quad([8,22,ze-.8],[8,24,ze+.8],[e,26,ze],[e-4,24,ze+.5],steel,ha);rod([9,24,ze+.75],[e,26,ze],.29,.03,'#f9fbf2',ha,5)}
 }
 rod([0,45,0],[0,49,0],3.1,3.0,face,chest,12);
 ell(.3,52.9,0,5.7,7.2,5.25,face,head,20);
 for(let side of [-1,1]){ell(0,52.2,side*5.15,1.7,2.4,1.2,face,head,12);ell(4.95,54,side*2.05,.65,.62,1.20,'#f9ede0',head,12);ell(5.43,54,side*2.05,.23,.52,.47,'#29364d',head,10);rod([4.95,55.0,side*1.0],[4.8,55.1,side*3.1],.24,.15,black,head,6)}
 ell(5.4,52.3,0,.94,1.25,.7,face,head,12);rod([4.85,50.1,-1.1],[4.85,50.1,1.1],.15,.15,'#914b46',head,6);
 ell(-1.1,57.7,0,6.3,4.2,5.8,hairTone,head,20);
 for(let i=-4;i<=4;i++){let z=i*1.25;rod([-1.8,60,z],[4.5,54.5+Math.abs(i)*.6,z*1.13],1.55,.04,hairTone,head,8)}
 if(role==='RONIN'||female){ell(-5.1,60.4,0,3.7,3.6,3.2,hairTone,head,16);rod([-6,61,0],[-12,female?44:54,0],2.8,.18,hairTone,head,12)}
 shell(0,0,[[55.4,5.9,5.4],[56.5,6,5.4]],cream,head,18);
 if(role==='ONI'){shell(.3,0,[[48,5.5,5],[52,6.2,5.6],[54,5.8,5.6]],black,head,18);for(let j of [-1,1])rod([5.5,54,j*.6],[5.6,53.6,j*4],.35,.35,accent,head,8)}
 if(role==='ONI'){for(let j of [-1,1])rod([.6,56,j*4.4],[-.6,66,j*6.6],2.35,.06,gold,head,10)}
 if(role==='TAKUMI'){for(let j of [-1,1])ell(-1,54,j*5.6,3,2.5,1.4,steel,head,12);rod([4.8,54,-4.8],[4.8,54,4.8],.45,.45,accent,head,8)}
 if(role==='YUKI'){for(let j of [-1,1])rod([-1,57,j*4],[1,64,j*7],1.7,.06,cream,head,10)}
 // wind-bent asymmetric haori sleeve behind the shoulder
 for(let side of [-1,1]){let rows=[];for(let j=0;j<=7;j++){let f=j/7;rows.push(Array.from({length:7},(_,i)=>{let u=i/6;return [-4.7-6.5*f-Math.sin(u*Math.PI)*2.1,43-28*f+Math.sin(u*Math.PI)*f*3,side*(3+u*(8+6*f))]}))}for(let j=0;j<7;j++)for(let i=0;i<6;i++)quad(rows[j][i],rows[j][i+1],rows[j+1][i+1],rows[j+1][i],j===6?cream:i===0?redLight:red,cape)}
 rod([-4,46,0],[-12,43,2],1.5,1.0,red,cape,8);rod([-12,43,2],[-17,36,3],1.0,.05,red,cape,8);
 if(role==='RONIN'){
 // Sculpted jaw, cheek planes and recessed eyes, layered black hair.
 for(let side of [-1,1]){
 ell(3.1,51.5,side*2.3,2.8,3.1,2.5,face,head,18);
 rod([5.1,54.6,side*.9],[4.8,55.0,side*3.4],.31,.12,black,head,8);
 rod([5.3,53.6,side*1.0],[4.9,53.5,side*3.0],.16,.07,'#87584f',head,6);
 for(let i=0;i<9;i++){let a=i/8;rod([-2,59.8,side*(.5+a*4.8)],[-5.7,55.5,side*(1+a*4.6)],.55,.12,i%2?'#393643':'#24232d',head,8)}
 // Folded textile, embroidered wave motifs on curved lower coat.
 for(let j=0;j<3;j++){let y=16+j*3.1;for(let i=0;i<4;i++){let a=.35+i*.24;let pts=Array.from({length:9},(_,k)=>{let t=k/8*Math.PI;return [(9.1-(y-16)*.13)*Math.cos(a+.17*Math.cos(t))-(29-y)*.10,y+1.1*Math.sin(t),side*(10.8-(y-16)*.13)*Math.sin(a+.17*Math.cos(t))]});for(let k=0;k<8;k+=2)rod(pts[k],pts[k+2],.14,.14,cream,pelvis,5)}}
 for(let i=0;i<5;i++){let z=side*(3.2+i*.85);rod([5.1,15,z],[5.5,23,z],.18,.10,'#53566c',legs[side===1?1:0][0],6)}
 }
 // layered scabbard, cord wrapping and belt ornaments
 rod([-3,28,-9],[-32,18,-12],1.7,1.2,black,pelvis,16);
 for(let i=0;i<5;i++)rod([-4-i*.8,27.7-i*.28,-9],[-4-i*.8,27.7-i*.28,-10.8],.26,.26,gold,pelvis,6);
 ell(-31,18,-12,1.7,1.4,1.4,gold,pelvis,12);
 for(let i=0;i<7;i++){let a=i*Math.PI/3.5;rod([7.8,28,0],[8.2,28+2*Math.cos(a),2*Math.sin(a)],.18,.18,cream,pelvis,6)}
}

 const right=arms[1][2],left=arms[0][2];
 if(role==='KIBA'){
  // Reed kasa, forestry axe, waist rope and rolled bedroll.
  shell(0,0,[[55.5,12,12.6],[56.4,13,13],[58.6,9,9],[63,3.2,3.2],[63.6,.6,.6]],gold,head,12);
  shell(0,0,[[55.5,12,12.6],[55.9,13,13]],black,head,12);
  for(let j=0;j<12;j++){const a=j*Math.PI/6;rod([Math.cos(a)*3.2,63,Math.sin(a)*3.2],[Math.cos(a)*12.8,56.2,Math.sin(a)*12.8],.13,.12,'#7d6039',head,5)}
  rod([1,22,12],[27,22,12],1.1,1.65,hairTone,right,8);
  const axe=[ [26,29,12],[35,26,12],[37,21,12],[34,16,12],[25,17,12] ];for(let i=1;i<4;i++){tri(axe[0],axe[i],axe[i+1],steel,right);tri(axe[0],axe[i+1],axe[i],steel,right)}
  rod(axe[1],axe[2],.42,.42,cream,right);rod(axe[2],axe[3],.42,.42,cream,right);
  rod([-8,37,-8],[-8,37,8],3.45,3.45,indigo,chest);for(let z of [-5,5])ell(-8,37,z,3.6,3.6,1,gold,chest,10);
 }
 if(role==='TAKUMI'){
  // Architect's apron, riveted toolbox and double-sided forge mallet.
  shell(1.5,0,[[16,5.8,10],[21,7.6,9.4],[29,8,8.8]],'#484151',pelvis,10);
  for(let z of [-3,3])rod([8,20,z],[8,27,z],.34,.34,gold,pelvis,5);
  box(-8,34,0,3.7,7,8.2,indigo,chest);box(-11.9,38,0,.55,2.8,7.8,steel,chest);
  for(let z of [-5,5])ell(-12.2,34,z,1.3,1.6,1.6,gold,chest,8);
  rod([2,23,12],[25,23,12],1.4,1,hairTone,right,8);box(24,23,12,4.5,4.5,6,steel,right);
  for(let z of [6,18])box(24,23,z,4.6,4.6,.42,gold,right);
  for(let z of [-2.9,2.9]){ell(5.25,54,z,1.13,1.8,2.05,gold,head,12);ell(6.05,54,z,.65,1.39,1.62,accent,head,12)}
 }
 if(role==='ONI'){
  // Palisade guardian: layered shoulder plates, tusks, face mask, iron club.
  for(let j of [-1,1]){
   const bone=arms[j===1?1:0][0];
   for(let k=0;k<3;k++)shell(-1,j*(10+k*.45),[[35+k*2,4.5,6.6],[37+k*2,5.8,7.1]],k%2?red:gold,bone,10,true);
   rod([5.8,50,j*2.6],[6.8,54,j*3.5],.9,.02,cream,head,8);
   rod([6.1,54,j*.5],[5.8,54.6,j*4],.32,.22,accent,head,6);
  }
  for(let j=0;j<6;j++){const a=j*Math.PI/3;ell(8,31+Math.sin(a)*8, -15+Math.cos(a)*6,.85,.85,.85,cream,arms[0][1],8)}
 }
 if(role==='YUKI'){
  // Shrine keeper's fox-like hood, prayer strips and celestial staff.
  for(let j of [-1,1]){
   rod([-1,55,j*4.45],[0,65,j*7],2.7,.1,cream,head,7);
   rod([.1,57,j*4.5],[.7,64,j*6.7],1.6,.09,redLight,head,7);
   const pt=[-4,43,j*8];
   quad(pt,[-4,43,j*5.3],[-8,33,j*6],[-9,33,j*9],cream,cape);
   for(let k=0;k<3;k++)rod([-5-k,40-k*2,j*7.6],[-5-k,40-k*2,j*6.7],.19,.13,'#c05559',cape,5);
  }
  for(let j=0;j<8;j++){const a=j*Math.PI/4;ell(3+Math.cos(a)*6,60,12+Math.sin(a)*6,1.08,1.08,1.08,gold,right,8)}
 }
 // Large, readable clan badge even when the full model occupies only a few dozen pixels.
 shell(0,0,[[27.8,7.85,9.2],[29.2,7.85,9.2]],accent,pelvis,12);
 ell(7.8,38.9,0,.88,2.5,2.5,gold,chest,10);ell(8.45,38.9,0,.56,1.55,1.55,accent,chest,10);
 const mesh=new B.Mesh('hero-rig-'+id,scene),data=new B.VertexData();data.positions=new Float32Array(P);data.normals=new Float32Array(N);data.colors=new Float32Array(C);data.uvs=new Float32Array(UV);data.indices=P.length/3>65535?new Uint32Array(indices):new Uint16Array(indices);data.matricesIndices=new Float32Array(I);data.matricesWeights=new Float32Array(W);data.applyToMesh(mesh,false);mesh.skeleton=skeleton;mesh.numBoneInfluencers=4;mesh.computeBonesUsingShaders=true;mesh.material=material;mesh.isPickable=false;mesh.alwaysSelectAsActiveMesh=false;skeleton.prepare();

 const rot=bones.map(()=>new B.Vector3());let blend=1,time=0,gait=0,speed=0,dead=0;
 let atk=1,cast=1,hit=1,lastAttack=false,lastCast=false,lastHit=false;
 function pose(i,x,y,z){let p=rot[i];p.set(p.x+(x-p.x)*blend,p.y+(y-p.y)*blend,p.z+(z-p.z)*blend);bones[i].setRotation(p,B.Space.LOCAL)}
 const sc=.041;
 mesh.scaling.set(sc*bodyWidth,sc,sc*bodyWidth);mesh.rotation.y=-Math.PI/2;
 return {mesh,tick(delta,state){
  const dt=Math.max(0,Math.min(.067,delta||0));
  time+=dt;blend=1-Math.exp(-dt*21);
  if(state.attack&&!lastAttack)atk=0;if(state.cast&&!lastCast)cast=0;if(state.hit&&!lastHit)hit=0;
  lastAttack=!!state.attack;lastCast=!!state.cast;lastHit=!!state.hit;
  atk=Math.min(1,atk+dt);cast=Math.min(1,cast+dt);hit=Math.min(1,hit+dt);
  const dying=state.dead?1:0;dead+=(dying-dead)*(1-Math.exp(-dt*(dying?6:15)));
  // Slow wind-up, decisive stroke, soft recovery. Running blends in/out rather than snapping.
  speed+=(Number(!!state.moving&&!dying)-speed)*(1-Math.exp(-dt*11));
  gait+=dt*(5+6*speed);
  const wind=Math.max(0,1-Math.abs(atk-.10)*10);
  const slash=Math.max(0,1-Math.abs(atk-.26)*5.6);
  const prayer=cast<.75?Math.sin(cast*Math.PI/.75):0;
  const recoil=hit<.24?Math.sin(hit*Math.PI/.24):0;
  const leg=Math.sin(gait)*speed,breath=Math.sin(time*2.9+id*.7);
  mesh.rotation.z=-dead*1.46;mesh.rotation.x=.11*dead;
  mesh.position.y=Math.abs(leg)*.096 + breath*.013*(1-speed)-dead*.05;
  mesh.position.x=dead*.34;
  pose(pelvis,0,leg*.07,-speed*.12+recoil*.12);
  pose(chest,prayer*.05,leg*.12-wind*.3+slash*.42,-speed*.12+wind*.13-slash*.20+recoil*.25);
  pose(head,0,-leg*.06,.042*breath+recoil*.19);
  pose(cape,leg*.10,leg*.18,-.04-speed*.14-slash*.22+Math.sin(time*4)*.055);
  for(let i=0;i<2;i++){
   const d=i?1:-1,g=leg*d,[hi,kn,an]=legs[i],[sh,el,ha]=arms[i];
   pose(hi,0,0,g*(heavy?.42:.66)-dead*.18);
   pose(kn,0,0,-Math.max(0,-g)*.88-.09);
   pose(an,0,0,Math.max(0,-g)*.34-Math.max(0,g)*.15);
   pose(sh,d*(.10+prayer*.31)+(i?-slash*.38+wind*.24:0),
     i?wind*-.57+slash*1.04:wind*.18,
     -g*.38+(i?wind*-.8+slash*1.08:slash*-.25)+prayer*(mage?1.22:.66)+recoil*.11);
   pose(el,0,0,.14+(i?wind*.56+slash*.32:prayer*.46));
   pose(ha,0,i?wind*.28-slash*.5:0,i?slash*.24:0);
  }
 },dispose(){mesh.dispose();skeleton.dispose()}};
 }
 const shared=new WeakMap();
 window.EVO_HEROES={create({B,s,parent,role,team}){
  let m=shared.get(s);if(!m){m=new B.StandardMaterial('Evolution hero vertex color',s);m.diffuseColor.set(1,1,1);m.specularColor.set(.095,.083,.076);m.specularPower=24;m.backFaceCulling=false;shared.set(s,m)}
  const inst=makeHero(B,s,{role:['KIBA','TAKUMI','ONI','RONIN','YUKI'].includes(role)?role:'RONIN',team},m);
  inst.mesh.parent=parent;return inst;
 }};
})();
