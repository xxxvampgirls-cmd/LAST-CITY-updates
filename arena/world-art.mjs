import {iceGrottoLinks,iceRidgeMesh,iceGardenMound,iceGardenPlan} from './ice-landscape-art.mjs?v=5';
import {iceCragArt,iceCragVariant} from './ice-crag-art.mjs?v=4';
import {neoCoverage,neoSite,neoTransit,neoStationSites,neoOuterSites} from './classic-neo-tokyo.mjs?v=5';
// Original LAST CITY environment kit. All large props stay within the simulation's rock sites.
import * as T from './vendor/three.module.js';
const TAU=Math.PI*2;
const rng=seed=>()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function dist(p,a,b){let x=b.x-a.x,y=b.y-a.y,t=clamp(((p.x-a.x)*x+(p.y-a.y)*y)/(x*x+y*y||1),0,1);return Math.hypot(p.x-a.x-t*x,p.y-a.y-t*y)}
function pathDist(p,path){let d=Infinity;for(let i=1;i<path.length;i++)d=Math.min(d,dist(p,path[i-1],path[i]));return d}
const basePalette={limestone:'#d1c5a8',edge:'#f0e2c7',stone:'#a09d88',dark:'#3c4b50',roof:'#365c64',roofLight:'#5c8385',gold:'#bc9456',red:'#a75343',wood:'#7e6750',trunk:'#76574c',leaf:'#709a55',leaf2:'#a0b96c',leaf3:'#4c764c',pink:'#cd869e',pink2:'#ecc3c2',pink3:'#b76f91',blue:'#63b8c2',snow:'#e3ece4'};
export function createWorldArt(w,surface,mobile=false,neo='off'){
 const palette={...basePalette,...([
 {roof:'#345763',wood:'#78513d',leaf:'#688d4b',pink:'#d887ac',pink2:'#f4bfcf',pink3:'#a85c83'},
 {roof:'#263c53',roofLight:'#587c97',gold:'#a4bac6',blue:'#57e7ff',stone:'#647a86',red:'#d477a6',leaf:'#527c80',leaf2:'#8dbcc2',leaf3:'#334c59'},
 {roof:'#35444d',roofLight:'#687984',gold:'#ce9d54',blue:'#ffad49',stone:'#69747a',dark:'#26343b',edge:'#adb8b7',red:'#a45838',leaf:'#8c8171',leaf2:'#aaa294',leaf3:'#3c474a'},
 {roof:'#375b79',roofLight:'#759cac',gold:'#bbd4d8',blue:'#96eaff',stone:'#b4c9d0',leaf:'#719ca8',leaf2:'#e4eff1',leaf3:'#3c647b'},
 {roof:'#344d50',roofLight:'#7e9283',gold:'#8ca49a',blue:'#7fe3c5',stone:'#7b8277',red:'#945d62',leaf:'#62844f'}
 ][w.index]||{})};
 // Original illustrated geometry: curved pagoda eaves and layered pointed leaf cards.
 function illustratedRoof(){let P=[],U=[],I=[],n=8;for(let side=0;side<4;side++){let a=side*Math.PI/2;for(let i=0;i<=n;i++)for(let j=0;j<=5;j++){let u=i/n*2-1,t=j/5,span=.70*(1-t)+.10*t,x=u*span,y=span,z=-.44+.94*Math.pow(t,1.25)+.17*Math.pow(Math.abs(u),3)*(1-t);P.push(x*Math.cos(a)-y*Math.sin(a),x*Math.sin(a)+y*Math.cos(a),z);U.push(i/n,t)}let base=side*(n+1)*6;for(let i=0;i<n;i++)for(let j=0;j<5;j++){let k=base+i*6+j;I.push(k,k+6,k+7,k,k+7,k+1)}}let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));g.setIndex(I);g.computeVertexNormals();return g}
 function leafCluster(){let P=[],U=[],I=[],rnd=rng(4821),n=mobile?22:34;for(let i=0;i<n;i++){let a=i*2.39996,rad=.18+.72*Math.sqrt((i+.5)/n),x=Math.cos(a)*rad,y=Math.sin(a)*rad,z=.72*Math.sqrt(Math.max(0,1-rad*rad))-.34,dx=Math.cos(a),dy=Math.sin(a),w=.12+rnd()*.15,l=.36+rnd()*.25,k=P.length/3;let v=(along,across,h)=>P.push(x+dx*along-dy*across,y+dy*along+dx*across,z+h);v(-l*.4,0,.05);v(0,-w,.13);v(l*.64,-w*.48,-.04);v(l,0,-.30-rnd()*.10);v(l*.64,w*.48,-.04);v(0,w,.13);v(l*.16,0,.22);U.push(.5,0,0,.32,.15,.7,.5,1,.85,.7,1,.32,.5,.48);for(let j=0;j<6;j++)I.push(k+6,k+j,k+(j+1)%6)}let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));g.setIndex(I);g.computeVertexNormals();return g}
 function bevelPanel(){const shape=new T.Shape();shape.moveTo(-.43,-.43);shape.lineTo(.43,-.43);shape.lineTo(.43,.43);shape.lineTo(-.43,.43);shape.closePath();let g=new T.ExtrudeGeometry(shape,{depth:.86,bevelEnabled:true,bevelThickness:.07,bevelSize:.07,bevelSegments:mobile?1:2,steps:1,curveSegments:1});g.translate(0,0,-.43);return g}
 function reactorBody(){let g=new T.LatheGeometry([new T.Vector2(0,-.5),new T.Vector2(.38,-.5),new T.Vector2(.49,-.38),new T.Vector2(.49,-.22),new T.Vector2(.40,-.16),new T.Vector2(.40,.26),new T.Vector2(.48,.32),new T.Vector2(.43,.45),new T.Vector2(.31,.5),new T.Vector2(0,.5)],mobile?12:20);g.rotateX(Math.PI/2);return g}
 function cragMesh(cap=false){const N=17,levels=[-.48,-.31,-.10,.08,.27,.39,.51,.61],radii=[.92,.94,.89,.75,.63,.52,.31,.025],P=[],U=[],I=[];for(let k=0;k<levels.length;k++)for(let j=0;j<N;j++){let a=j*TAU/N,d=radii[k]*(.79+.18*Math.sin(j*2.73+.9)+.11*Math.cos(j*.81+k*1.6)),z=levels[k]+(k===levels.length-1?0:.07*Math.sin(j*2+k));P.push(Math.cos(a)*d+(k*.023-.07),Math.sin(a)*d,z+(cap?.028:0));U.push(j/N,(k+Math.sin(j*.81)*.11)/(levels.length-1));}for(let k=cap?3:0;k<levels.length-1;k++)for(let j=0;j<N;j++){if(cap&&k===3&&(j%3===0||j===7))continue;let a=k*N+j,b=k*N+(j+1)%N,c=a+N,d=b+N;I.push(a,b,c,b,d,c)}let geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(P,3));geo.setAttribute('uv',new T.Float32BufferAttribute(U,2));geo.setIndex(I);geo.computeVertexNormals();return geo}
 function pineBranch(snow=false){const outline=[[0,-.11],[.20,-.23],[.32,-.35],[.37,-.24],[.49,-.34],[.55,-.20],[.70,-.25],[.75,-.13],[1,-.035],[.81,.09],[.72,.14],[.65,.23],[.53,.16],[.44,.29],[.33,.19],[.20,.21],[0,.10]],P=[.35,0,.13+(snow?.025:0)],U=[.35,.5],I=[];for(const [x,y] of outline){const yy=y*(snow?.76:1),zz=-.24*x*x+(snow?.055:0)+.032*Math.sin(x*27);P.push(x,yy,zz);U.push(x,.5+yy)}for(let i=0;i<outline.length;i++)I.push(0,1+i,1+(i+1)%outline.length);let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));g.setIndex(I);g.computeVertexNormals();return g}
 const root=new T.Group(),geos={box:new T.BoxGeometry(1,1,1),panel:bevelPanel(),reactor:reactorBody(),pipe:new T.CylinderGeometry(.5,.5,1,mobile?8:12),ball:new T.IcosahedronGeometry(1,mobile?1:2),canopy:leafCluster(),rock:new T.IcosahedronGeometry(1,1),leaf:new T.IcosahedronGeometry(1,0),crystal:new T.OctahedronGeometry(1,0),tile:new T.BoxGeometry(1,1,1),pillar:new T.CylinderGeometry(.42,.5,1,8),cone:new T.CylinderGeometry(.05,.5,1,8),roof:illustratedRoof(),ring:new T.TorusGeometry(1,.045,4,20)};
 if(w.ice){
   Object.assign(geos,{crag:cragMesh(),cragsnow:cragMesh(true),pinebranch:pineBranch(),pinesnow:pineBranch(true)});
   const build=p=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p.positions,3));g.setAttribute('uv',new T.Float32BufferAttribute(p.uvs,2));g.setIndex(p.indices);g.computeVertexNormals();return g;};
   for(let i=0;i<4;i++){const p=iceCragArt(i);geos['grotto'+i]=build(p.rock);geos['grottoSnow'+i]=build(p.snow);}
   const ridge=iceRidgeMesh(),garden=iceGardenMound();
   geos.grottoRidge=build(ridge.rock);geos.grottoRidgeSnow=build(ridge.snow);
   geos.snowGarden=build(garden.rock);geos.snowGardenSnow=build(garden.snow);
 }
 const mats=new Map(),batches=new Map(),q=new T.Quaternion(),o=new T.Object3D(),random=rng(14271+w.index);
 const neoSectors=new Map(), stations=neo==='off'?new Set():neoStationSites(w), worldPos=new T.Vector3(), worldN=new T.Vector3(), normMatrix=new T.Matrix3();
 function neoPlace(z,type,col,dx,dy,alt,sx,sy,sz,rot){
  const geo=geos[type], p=geo.getAttribute('position'),n=geo.getAttribute('normal');
  const key=neo==='pilot'?0:(z.x>w.size/2?1:0)+(z.y>w.size/2?2:0);
  if(!neoSectors.has(key))neoSectors.set(key,{positions:[],normals:[],colors:[],indices:[]});
  const target=neoSectors.get(key),point=local(z,dx,dy,rot), v0=target.positions.length/3;
  o.position.set(point.x,-point.y,alt);o.scale.set(sx,sy,sz);o.rotation.set(0,0,-rot);o.updateMatrix();
  normMatrix.getNormalMatrix(o.matrix);
  const rgb=parseInt(col.slice(1),16),rgbA=[(rgb>>16)/255,((rgb>>8)&255)/255,(rgb&255)/255,1];
  for(let i=0;i<p.count;i++){
   worldPos.fromBufferAttribute(p,i).applyMatrix4(o.matrix);
   worldN.fromBufferAttribute(n,i).applyMatrix3(normMatrix).normalize();
   target.positions.push(worldPos.x,worldPos.z,-worldPos.y);
   target.normals.push(worldN.x,worldN.z,-worldN.y);target.colors.push(...rgbA);
  }
  if(geo.index){for(let i=0;i<geo.index.count;i++)target.indices.push(v0+geo.index.getX(i));}
  else for(let i=0;i<p.count;i++)target.indices.push(v0+i);
 }

 for(let g of [geos.pillar,geos.cone,geos.pipe])g.rotateX(Math.PI/2);
 function put(type,col,x,y,z,sx,sy,sz,rot=0,quat=null){
  const key=type+'|'+col;let b=batches.get(key);if(!b){b={geo:geos[type],col,transforms:[]};batches.set(key,b)}
  o.position.set(x,-y,z);o.scale.set(sx,sy,sz);if(quat)o.quaternion.copy(quat);else o.rotation.set(0,0,-rot);o.updateMatrix();b.transforms.push(o.matrix.clone())
 }
 function local(z,dx,dy,rot){return{x:z.x+dx*Math.cos(rot)-dy*Math.sin(rot),y:z.y+dx*Math.sin(rot)+dy*Math.cos(rot)}}
 function at(z,type,col,dx,dy,zz,sx,sy,sz,rot){let p=local(z,dx,dy,rot);put(type,col,p.x,p.y,zz,sx,sy,sz,rot)}
 function limb(x,y,z,x2,y2,z2,width,col){let d=new T.Vector3(x2-x,-(y2-y),z2-z),l=d.length();q.setFromUnitVectors(new T.Vector3(0,0,1),d.normalize());put('pillar',col,(x+x2)/2,(y+y2)/2,(z+z2)/2,width,width,l,0,q)}
 function tree(z,k,base=0,heightScale=1){
  if(w.ice){const r=z.r,h=r*(3.65+(k%4)*.28)*heightScale,rot=k*.618;put('pillar','#67594b',z.x,z.y,base+h*.40,r*.12,r*.12,h*.80);for(let j=0;j<6;j++){const reach=r*(.92-j*.135),z0=base+h*(.22+j*.123),tall=h*.42,N=mobile?(j>3?4:5):(j>3?5:7);for(let m=0;m<N;m++){const a=rot+j*.72+m*TAU/N+.09*Math.sin(k+j*m),R=reach*(.86+.13*Math.sin(m*4.31+k));put('pinebranch',j%2?'#34594e':'#294a43',z.x,z.y,z0,R,R*.84,tall,a);if((m+j)%4!==0)put('pinesnow','#e8f1f2',z.x,z.y,z0+.7,R*.94,R*.81,tall,a)}}put('cone','#e8f1f2',z.x,z.y,base+h*.95,r*.13,r*.13,h*.20,rot);return}
  let r=z.r,rot=k*.618,h=r*2.65,blossom=(w.index===0||w.index===4)&&k%3===0,cs=blossom?[palette.pink,palette.pink2,palette.pink3]:w.index===3?[palette.leaf3,'#91b3ac','#c9dcd1']:[palette.leaf,palette.leaf2,palette.leaf3];
  if(!blossom&&k%3===1){put('pillar',palette.trunk,z.x,z.y,h*.38,r*.24,r*.24,h*.76);for(let j=0;j<4;j++)put('cone',cs[j%3],z.x,z.y,h*(.42+j*.19),r*(1.65-j*.29),r*(1.65-j*.29),h*.43,rot);return;}let bx=z.x+r*.1,by=z.y-r*.12;limb(z.x,z.y,0,z.x-r*.16,z.y+r*.13,h*.32,r*.32,palette.trunk);limb(z.x-r*.16,z.y+r*.13,h*.25,bx,by,h*.64,r*.23,palette.trunk);for(let j=0;j<4;j++){let a=j*TAU/4+rot;limb(z.x,z.y,r*.17,z.x+Math.cos(a)*r*.60,z.y+Math.sin(a)*r*.60,r*.025,r*.12,palette.trunk)}
  for(let i=0;i<5;i++){let a=rot+i*2.4,dx=Math.cos(a)*r*.52,dy=Math.sin(a)*r*.52,cz=h*(.59+(i%3)*.14);
   limb(bx,by,h*.37,z.x+dx,z.y+dy,cz,r*.12,palette.wood);
   put('canopy',cs[i%3],z.x+dx,z.y+dy,cz,r*.63,r*.56,r*.38,a);
   put('canopy',cs[(i+1)%3],z.x+dx*.82,z.y+dy*.82,cz+r*.27,r*.43,r*.38,r*.29,a);
  }
  put('canopy',cs[1],bx,by,h*.94,r*.55,r*.53,r*.38);
  for(let i=0;i<(mobile?8:18);i++){let a=rot+i*2.39996,d=r*(.34+random()*.38),xx=z.x+Math.cos(a)*d,yy=z.y+Math.sin(a)*d,zz=h*(.72+random()*.30);put('canopy',cs[i%3],xx,yy,zz,r*(.20+random()*.13),r*.24,r*.19,a);if(i%3===0)limb(bx,by,h*.54,xx,yy,zz-r*.09,r*.055,palette.trunk)}

  for(let i=0;i<(mobile?7:12);i++){let a=rot+i*2.39996,d=r*(.45+random()*.3);put('leaf',cs[i%3],z.x+Math.cos(a)*d,z.y+Math.sin(a)*d,h*(.73+random()*.24),r*.29,r*.21,r*.15,a)}
  for(let i=0;i<4;i++){let a=rot+i*TAU/4;put('rock',palette.stone,z.x+Math.cos(a)*r*.58,z.y+Math.sin(a)*r*.58,r*.10,r*.24,r*.18,r*.15,a)}
 }
 function shrine(z,k){
  let r=z.r,t=(k%4)*Math.PI/2+Math.sin(k)*.09,b=r*1.43,h=r*.95;
  at(z,'box',palette.stone,0,0,2,b*1.17,b*.96,4,t);
  at(z,'box',palette.edge,0,0,5,b*1.11,b*.91,3,t);
  for(let i=0;i<3;i++)at(z,'box',palette.limestone,0,-b*.43-i*1.6,4-i, b*.67,b*.16,2,t);
  at(z,'box',palette.dark,0,0,9+h*.5,b*.76,b*.67,h,t);
  at(z,'box',palette.limestone,0,0,8+h*.48,b*.70,b*.70,h*.9,t);
  for(let a of [-1,1])for(let c of [-1,1]){
   at(z,'box',palette.wood,a*b*.38,c*b*.34,8+h*.5,b*.12,b*.12,h,t);
   at(z,'box',palette.gold,a*b*.38,c*b*.34,8+h*.96,b*.16,b*.16,3,t)
  }
  at(z,'box',palette.roof,0,0,8+h,b*1.10,b*.94,4,t);
  at(z,'roof',palette.roof,0,0,12+h+r*.24,b*1.05,b*.91,r*.49,t);
  at(z,'box',palette.roofLight,0,0,13+h+r*.47,b*.40,b*.10,3,t);
  for(let j=-3;j<=3;j++){at(z,'box',palette.roofLight,j*b*.14,-b*.43,9+h+r*.06,1.4,b*.09,1.5,t);at(z,'box',palette.gold,j*b*.14,-b*.44,9+h,2,3,2,t)}
  for(let a of [-1,1]){at(z,'box',palette.roof,a*b*.48,0,9+h,5,b*.99,4,t);at(z,'cone',palette.gold,a*b*.48,-b*.44,15+h,5,5,10,t)}
  at(z,'roof',palette.roof,0,0,15+h+r*.62,b*.48,b*.42,r*.29,t);at(z,'ball',palette.gold,0,0,16+h+r*.80,2.5,2.5,3.5,t);
  at(z,'box',palette.dark,0,-b*.36,7+h*.43,b*.31,2,h*.72,t);
  at(z,'box',palette.gold,0,-b*.38,8+h*.50,b*.09,2,h*.55,t);
  for(let a of [-1,1]){
   at(z,'box',palette.red,a*b*.26,-b*.37,9+h*.68,b*.14,2,h*.34,t);
   at(z,'box',palette.blue,a*b*.26,-b*.39,9+h*.68,b*.085,2,h*.22,t)
  }
  if(k%3===0){at(z,'pillar',palette.red,0,0,15+h+r*.52,6,6,12,t);at(z,'ball',palette.gold,0,0,22+h+r*.52,4,4,4,t)}
 }

 function cabin(z,k){const r=z.r,rot=k*.618;at(z,'box','#554f4a',0,0,r*.30,r*1.20,r*.95,r*.57,rot);at(z,'box','#7a6d5e',0,0,r*.66,r*1.18,r*.92,r*.42,rot);for(let a of [-1,1]){at(z,'box','#443c39',a*r*.48,0,r*.57,r*.09,r*.97,r*.75,rot);at(z,'box','#5c5144',0,a*r*.44,r*.55,r*1.1,r*.06,r*.66,rot)}at(z,'roof','#4a5358',0,0,r*.95,r*1.02,r*.89,r*.68,rot);at(z,'roof','#e8f1f1',0,0,r*1.01,r*1.02,r*.89,r*.66,rot);at(z,'box','#433e39',r*.29,-r*.47,r*.40,r*.23,r*.07,r*.43,rot);at(z,'box','#b98949',-r*.24,-r*.48,r*.59,r*.24,r*.055,r*.19,rot);at(z,'box','#383c42',-r*.36,r*.19,r*1.15,r*.17,r*.20,r*.64,rot);at(z,'box','#dce8eb',-r*.36,r*.19,r*1.48,r*.22,r*.25,r*.08,rot)}
 function ruins(z,k){
  let r=z.r,t=k*.618;
  at(z,'rock',w.index===3?palette.snow:palette.stone,0,0,r*.36,r*.78,r*.69,r*.62,t);
  at(z,'rock',palette.limestone,r*.4,-r*.24,r*.19,r*.39,r*.31,r*.32,t+.5);
  at(z,'rock',palette.dark,-r*.3,r*.36,r*.12,r*.31,r*.25,r*.20,t+1.3);
  if(w.index!==3){at(z,'box',palette.limestone,-r*.27,-r*.21,r*.69,r*.3,r*.33,r*.88,t);at(z,'box',palette.edge,-r*.27,-r*.21,r*1.15,r*.43,r*.43,4,t)}
 }
 function garden(z,k){
  let r=z.r,rot=k*.618;
  for(let i=0;i<5;i++){let a=i*TAU/5+rot,d=r*(.50+random()*.25);put('rock',palette.stone,z.x+Math.cos(a)*d,z.y+Math.sin(a)*d,r*.07,r*.15,r*.13,r*.12,a)}
 }
 function factory(z,k){let r=z.r,t=k*.618,mode=k%4,metal='#77868e',dark=palette.dark,edge=palette.edge,hot=palette.blue;
 const part=(type,col,x,y,h,sx,sy,sz,rot=t)=>at(z,type,col,x*r,y*r,h*r,sx*r,sy*r,sz*r,rot);
 function pipe(x,y,h,X,Y,H,width,col){let a=local(z,x*r,y*r,t),b=local(z,X*r,Y*r,t),v=new T.Vector3(b.x-a.x,-(b.y-a.y),(H-h)*r),l=v.length();if(l<.01)return;q.setFromUnitVectors(new T.Vector3(0,0,1),v.normalize());put('pipe',col,(a.x+b.x)/2,(a.y+b.y)/2,(h+H)*r/2,width*r,width*r,l,0,q)}
 part('panel',dark,0,0,.08,1.66,1.54,.16);part('panel',metal,0,0,.20,1.42,1.30,.10);
 for(let x of [-1,1])for(let y of [-1,1])part('pillar',edge,x*.61,y*.55,.29,.10,.10,.13);
 if(mode===0||mode===2){
  part('reactor',dark,0,0,.96,1.04,1.04,1.55);part('reactor',metal,0,0,.91,.94,.94,1.17);
  part('reactor',dark,0,0,1.45,.89,.89,.26);part('reactor',hot,0,0,1.46,.80,.80,.12);part('reactor',metal,0,0,1.66,.66,.66,.26);
  for(let i=0;i<6;i++){let a=i*TAU/6,dx=Math.cos(a),dy=Math.sin(a);part('panel',dark,dx*.46,dy*.46,.98,.18,.24,.95,t+a);part('panel',edge,dx*.53,dy*.53,.98,.075,.11,.62,t+a);part('panel',hot,dx*.57,dy*.57,1.21,.025,.10,.18,t+a)}
  for(let side of [-1,1]){pipe(side*.67,-.46,.30,side*.67,-.46,1.22,.17,metal);pipe(side*.67,-.46,1.22,side*.38,-.22,1.22,.17,metal);part('ball',metal,side*.67,-.46,1.22,.09,.09,.09);part('pipe',dark,side*.67,-.46,.45,.23,.23,.10);part('pipe',edge,side*.67,-.46,1.04,.22,.22,.09)}
 }else if(mode===1){
  part('panel',metal,0,0,.64,1.24,1.03,.86);part('panel',dark,0,0,1.12,1.14,.92,.15);
  for(let x of [-1,1]){part('reactor',dark,x*.34,0,1.35,.52,.52,.49);part('reactor',metal,x*.34,0,1.47,.43,.43,.32);part('ring',hot,x*.34,0,1.64,.16,.16,.16)}
  for(let j=-3;j<=3;j++){part('panel',dark,j*.15,-.53,.70,.095,.045,.50);part('panel',edge,j*.15,-.56,.72,.040,.025,.45)}
  pipe(-.52,.52,.34,-.52,.52,1.24,.18,metal);pipe(-.52,.52,1.24,.52,.52,1.24,.18,metal);pipe(.52,.52,1.24,.52,.52,.34,.18,metal);
 }else{
  part('panel',dark,0,0,.57,1.16,.90,.70);part('panel',metal,0,0,.88,1.24,.98,.19);part('reactor',metal,0,0,1.33,.52,.52,.94);
  part('reactor',dark,0,0,1.82,.72,.72,.20);part('ring',hot,0,0,1.93,.25,.25,.25);part('cone',metal,0,0,2.01,.35,.35,.34);
  for(let j=0;j<5;j++){part('panel',edge,-.45+j*.20,-.48,.57,.065,.035,.42);part('panel',dark,-.45+j*.20,.48,.57,.12,.04,.46)}
 }
 part('panel',dark,0,-.66,.40,.49,.08,.23);part('panel',hot,-.14,-.71,.43,.12,.018,.045);part('panel','#93d2ce',.12,-.71,.43,.13,.018,.045);
 }
 function tech(z,k){let r=z.r,t=k*.618,ice=w.index===3,industrial=w.index===2,ruined=w.index===4;
 if(industrial){factory(z,k);return}at(z,'box',palette.dark,0,0,3,r*1.45,r*1.35,6,t);at(z,'box',palette.stone,0,0,r*.43,r*.94,r*.86,r*.78,t);
 if(ice){for(let j=0;j<5;j++){let a=j*2.4,xx=Math.cos(a)*r*.42,yy=Math.sin(a)*r*.42;at(z,'crystal',j%2?'#b5e9ed':'#6caccb',xx,yy,r*(.72+j*.12),r*.24,r*.24,r*(.72+j*.11),t+a)}return}
 let h=r*(ruined?1.65:2.15);at(z,'box',palette.dark,0,0,h*.6,r*.74,r*.72,h,t);at(z,'box',palette.roofLight,0,0,h*1.06,r*.91,r*.86,4,t);for(let j=0;j<(ruined?3:5);j++){let zz=r*.55+j*r*.30;for(let sign of [-1,1]){at(z,'box',palette.blue,sign*r*.385,0,zz,1.8,r*.42,2.4,t);at(z,'box',palette.gold,0,sign*r*.37,zz,r*.37,1.6,2,t)}}
 at(z,'pillar',palette.dark,0,0,h*1.20,r*.15,r*.15,r*.37,t);at(z,'crystal',palette.blue,0,0,h*1.36,r*.12,r*.12,r*.19,t);if(ruined){for(let j=0;j<7;j++){let a=j*2.4;at(z,'leaf',j%2?palette.leaf:palette.leaf3,Math.cos(a)*r*.43,Math.sin(a)*r*.43,r*(.23+(j%3)*.28),r*.3,r*.22,r*.24,t+a)}}
 }
 function keep(z,k){let r=z.r,t=k*.618;at(z,'box',palette.stone,0,0,r*.12,r*1.35,r*1.25,r*.24,t);at(z,'box',palette.limestone,0,0,r*.75,r*.92,r*.86,r*1.25,t);at(z,'box',palette.edge,0,0,r*1.4,r*1.12,r*1.05,r*.15,t);for(let a of [-1,1])for(let b of [-1,1]){at(z,'pillar',palette.stone,a*r*.43,b*r*.40,r*.86,r*.32,r*.32,r*1.7,t);at(z,'cone',palette.roof,a*r*.43,b*r*.40,r*1.92,r*.40,r*.40,r*.48,t)}for(let j=-1;j<=1;j++){at(z,'box',palette.edge,j*r*.35,-r*.48,r*1.55,r*.17,r*.18,r*.22,t);at(z,'box',palette.dark,j*r*.28,-r*.44,r*.94,r*.09,2,r*.27,t)}at(z,'box',palette.dark,0,-r*.44,r*.29,r*.25,2,r*.48,t)}
 const terminals=neo==='districts'?neoOuterSites(w):new Set();
 function neoPieces(z){
   const {rot,scale,tone,kind}=neoSite(w,z), pieces=neoTransit(terminals.has(z)?'terminal':stations.has(z)?'station':kind,tone);
   const near=Math.min(...w.paths.map(path=>pathDist(z,path))),limit=Math.min(near<87?31:42,z.r);
   for(const [type,c,x,y,alt,sx,sy,sz] of pieces)neoPlace(z,type,c,x*z.r*scale,y*z.r*scale,alt*limit,sx*z.r*scale,sy*z.r*scale,sz*limit,rot);
 }
 for(let z of w.rocks){if(neoCoverage(w,z,neo)>.34){neoPieces(z);continue}let k=Math.abs(Math.round(z.x+z.y));if(w.index===0){if(k%5<3)tree(z,k);else if(k%11===0)keep(z,k);else shrine(z,k)}else if(w.index===3){if(w.ice){if(z.iceCave){const R=z.r,variant=iceCragVariant(w,z),h=R*[2.45,3.15,2.68,3.32][variant],ang=z.caveAngle??k*.618;put('grotto'+variant,'#647784',z.x,z.y,h*.47,R*.99,R*.99,h,ang);put('grottoSnow'+variant,'#e9f4f5',z.x,z.y,h*.47,R*.99,R*.99,h,ang);if(k%3===0){const dx=Math.cos(ang)*R*.4,dy=Math.sin(ang)*R*.4;put('crystal','#a9dce5',z.x-dx,z.y-dy,h*.25,R*.25,R*.22,h*.68,ang)}}else if(z.iceGarden){
   const R=z.r,plan=iceGardenPlan(w,z),rot=plan.rot;
   // Curved naturally weathered snow berm replaces the artificial square pot.
   put('snowGarden','#748790',z.x,z.y,0,R,R,R,rot);
   put('snowGardenSnow','#e8f2f2',z.x,z.y,0,R,R,R,rot);
   for(const [i,p] of plan.parts.entries()){
     const q=local(z,p.x*R,p.y*R,rot),r=p.radius*R,base=R*.075,seed=plan.variant*17+i*5+2;
     if(p.kind==='pine')tree({x:q.x,y:q.y,r:r*.95},seed,base,p.height);
     else if(p.kind==='boulder'){
       const h=R*p.height,kind=(plan.variant+i)%4;put('grotto'+kind,'#70818d',q.x,q.y,base+h*.39,r*.96,r*.90,h,rot);
       put('grottoSnow'+kind,'#e6eef1',q.x,q.y,base+h*.39,r*.96,r*.90,h,rot);
     }else{
       const h=R*p.height,t=rot;
       // Snow-capped ishidoro: octagonal base, chiseled pedestal, recessed warm
       // window between columns, sweeping roof and stone finial. Shared mat.
       put('pillar','#7e8d96',q.x,q.y,base+h*.08,r*1.52,r*1.52,h*.16,t);
       put('pillar','#607983',q.x,q.y,base+h*.28,r*.72,r*.72,h*.29,t);
       put('box','#82959e',q.x,q.y,base+h*.43,r*1.31,r*1.31,h*.09,t);
       put('box','#b98949',q.x,q.y,base+h*.57,r*.91,r*.91,h*.22,t);
       for(let sx of [-1,1])for(let sy of [-1,1])at(q,'box','#586d75',sx*r*.49,sy*r*.49,base+h*.58,r*.13,r*.13,h*.27,t);
       put('roof','#566e7d',q.x,q.y,base+h*.80,r*1.30,r*1.30,h*.28,t);
       put('roof','#e8f1f2',q.x,q.y,base+h*.84,r*1.27,r*1.27,h*.25,t);
       put('ball','#e8f2f4',q.x,q.y,base+h*.98,r*.36,r*.36,r*.36,t);
     }
   }
 }else if(z.iceCrag){const R=z.r,h=R*1.65;for(let j=0;j<3;j++){const r=j?R*.35:R*.70,xx=z.x+(j?Math.cos(k+j*2.4)*R*.40:0),yy=z.y+(j?Math.sin(k+j*2.4)*R*.40:0),H=j?h*.55:h;put('crag','#596d77',xx,yy,H*.42,r,r,H,k*.618+j);put('cragsnow','#e8f1f4',xx,yy,H*.42,r,r,H,k*.618+j);}}else if(k%7<4){tree(z,k);if(k%4===0){const a=k*.618,rr=z.r*.28;tree({x:z.x+Math.cos(a)*z.r*.47,y:z.y+Math.sin(a)*z.r*.47,r:rr},k+1)}}else if(k%7===4)cabin(z,k);else if(k%7===5)ruins(z,k);else{put('rock','#667e8c',z.x,z.y,z.r*.8,z.r*.87,z.r*.79,z.r*1.65,k*.618);put('rock','#dcebee',z.x,z.y,z.r*1.45,z.r*.68,z.r*.61,z.r*.58,k*.618)}}else {k%3===0?tree(z,k):tech(z,k)}}else if(w.index===4){k%4===0?tree(z,k):tech(z,k)}else tech(z,k)}

 // Join only adjacent posts whose original collision circles actually overlap.
 // The narrow saddle remains inside the union; never bridge either entrance.
 if(w.ice)for(const cave of w.ice.grottoes)for(const l of iceGrottoLinks(cave)){
   put('grottoRidge','#687b89',l.x,l.y,0,l.length,l.halfWidth*2,l.height,l.angle);
   put('grottoRidgeSnow','#e9f4f5',l.x,l.y,0,l.length,l.halfWidth*2,l.height,l.angle);
 }
 function cover(z,k){let r=z.r,rot=k*.618;
 if(w.ice)return true;if(w.index===3){for(let i=0;i<11;i++){let a=i*2.39996,d=r*.66*Math.sqrt((i+.5)/11),x=z.x+Math.cos(a)*d,y=z.y+Math.sin(a)*d,h=8+random()*17;put('rock','#b6ced6',x,y,h*.3,r*.25,r*.22,h*.65,a);put('cone',i%3?'#a9dce5':'#628da7',x,y,h*.72,r*.18,r*.15,h*1.45,a);if(i%3===0)put('rock','#edf4f6',x-2,y-1,h*.55,r*.19,r*.16,h*.35,a)}return true}
 if(w.index===2||w.index===1){let c=w.index===2?'#d4a15a':'#65c6d6',metal=w.index===2?'#77868e':'#648799';for(let i=0;i<3;i++){let a=rot+i*TAU/3,d=r*.39,x=z.x+Math.cos(a)*d,y=z.y+Math.sin(a)*d,h=r*(.23+i*.04);put('panel',palette.dark,x,y,h*.4,r*.65,r*.38,h*.8,a);put('panel',metal,x,y,h*.85,r*.60,r*.35,h*.26,a);for(let j=-2;j<=2;j++){let off=j*r*.095;put('panel',palette.dark,x+Math.cos(a)*off,y+Math.sin(a)*off,h,r*.045,r*.27,1.1,a)}put('panel',c,x+Math.cos(a+Math.PI/2)*r*.12,y+Math.sin(a+Math.PI/2)*r*.12,h+.65,r*.42,r*.025,1,a);for(let side of [-1,1])put('panel',palette.edge,x+Math.cos(a)*r*.27*side,y+Math.sin(a)*r*.27*side,h*.65,r*.08,r*.39,h*.6,a)}return true}
 return false}
 for(let z of w.bush){if(neoCoverage(w,z,neo)>.34)continue;if(cover(z,Math.round(z.x+z.y)))continue;garden(z,Math.round(z.x+z.y));for(let i=0;i<(mobile?12:19);i++){let a=i*2.39996,d=z.r*.69*Math.sqrt((i+.5)/(mobile?12:19)),x=z.x+Math.cos(a)*d,y=z.y+Math.sin(a)*d;put('leaf',[palette.leaf3,palette.leaf,palette.leaf2][i%3],x,y,7+random()*7,z.r*.29,z.r*.19,10+random()*9,a);if(w.index===0&&i%4===0)put('leaf',palette.pink,x,y,18,z.r*.13,z.r*.10,4,a);put('leaf',[palette.leaf,palette.leaf2,palette.leaf3][i%3],x+2,y-3,14+random()*6,z.r*.21,z.r*.10,z.r*.12,a)}}
 // Distinct objective scenery, low ornaments stay inside existing objective pads.
 for(let z of w.camps.concat(w.bosses)){if(w.ice?.grottoes.some(q=>Math.hypot(q.x-z.x,q.y-z.y)<.1))continue;let big=z.kind!=='camp',rr=big?83:46,c=z.kind==='lord'?'#b799e8':z.kind==='guardian'?'#99d8d7':z.type==='red'?'#d98765':z.type==='blue'?'#73bcd9':'#d3ba78';for(let j=0;j<(big?12:6);j++){let a=j*TAU/(big?12:6),x=z.x+Math.cos(a)*rr,y=z.y+Math.sin(a)*rr;put('box',palette.dark,x,y,2.5,9,6,5,a);put('box',c,x,y,5.2,6,3,1.2,a);if(big&&j%3===0)put('crystal',c,x,y,11,3,3,6,a)}}
 // Gateways outside the battlefield give the whole map a coherent silhouette, not isolated floating objects.
 let S=w.size;
 // Continuous exterior landscape, entirely outside the collision domain.
 // Ice Summit has no external mountains or floating scenery; the cloud sea is rendered below.
 if(!w.ice){ for(let side=0;side<4;side++){for(let i=0;i<Math.ceil(S/95);i++){let t=i*95+45,d=95+random()*115,x=side===0?-d:side===1?S+d:t,y=side===2?-d:side===3?S+d:t;let rr=35+random()*42;put('rock',w.index===3?'#869fa9':'#647b72',x,y,-8,rr*1.5,rr,rr*.85,random()*TAU);if(i%2===0){let z={x,y,r:22+random()*15};if(w.index===0||w.index===4||w.index===3)tree(z,i+side*13);else tech(z,i+side*13)}if(i%4===0){let xx=side===0?x-110:side===1?x+110:x,yy=side===2?y-110:side===3?y+110:y;put('box','#435860',xx,yy,35,42,42,95+random()*50);put('roof',palette.roof,xx,yy,112,62,62,22);for(let j=0;j<4;j++)put('box','#afc6ba',xx,yy-22,18+j*17,25,2,3)}}}}

 if(!w.ice)for(let i=0;i<Math.ceil(S/145);i++){
  let t=(i+.5)*145;if(t>S)break;
  for(let s of [-1,1]){let x=s<0?-22:S+22,y=t;put('box',palette.stone,x,y,18,33,137,36);put('box',palette.edge,x,y,37,40,142,6);put('box',palette.roof,x,y,43,43,142,6);let yy=s<0?-22:S+22;put('box',palette.stone,t,yy,18,137,33,36);put('box',palette.edge,t,yy,37,142,40,6);put('box',palette.roof,t,yy,43,142,43,6)}
 }
 if(!w.ice)for(let x of [-24,S+24])for(let y of [-24,S+24]){put('box',palette.limestone,x,y,35,55,55,70);put('roof',palette.roof,x,y,77,72,72,30);put('ball',palette.gold,x,y,96,6,6,6)}
 // Low weathered railings clearly mark the collision boundary near mountain fort terraces.
 if(w.ice)for(let side=0;side<4;side++){const v=side%2?S:0,rot=side<2?Math.PI/2:0;for(let t=12;t<S-12;t+=28){if(t>630&&t<S-630)continue;const x=side<2?v:t,y=side<2?t:v;put('box','#675747',x,y,9,4,4,18);put('box','#e2ebec',x,y,18.5,5,5,2);put('box','#756555',x+Math.cos(rot)*14,y+Math.sin(rot)*14,12,28,2.4,3,rot);put('box','#dce5e5',x+Math.cos(rot)*14,y+Math.sin(rot)*14,14.0,27,2.2,1.1,rot)}}
 // Small flush ground ornaments only: they do not create invisible obstacles.
 const all=w.paths.concat(w.cross),objectives=w.bases.concat(w.camps,w.bosses);
 for(let p of w.paths){for(let i=1;i<p.length;i++){let a=p[i-1],b=p[i],dx=b.x-a.x,dy=b.y-a.y,L=Math.hypot(dx,dy);if(!L)continue;for(let d=76;d<L-76;d+=125){for(let sign of [-1,1]){let x=a.x+dx*d/L-dy/L*91*sign,y=a.y+dy*d/L+dx/L*91*sign;let pt={x,y};if(x<30||y<30||x>S-30||y>S-30||all.some(l=>pathDist(pt,l)<(w.paths.includes(l)?82:43))||w.rocks.some(z=>Math.hypot(x-z.x,y-z.y)<z.r+15)||w.bush.some(z=>Math.hypot(x-z.x,y-z.y)<z.r+10)||objectives.some(z=>Math.hypot(x-z.x,y-z.y)<110))continue;put('box',palette.limestone,x,y,.65,18,8,1.3,Math.atan2(dy,dx));put('box',palette.gold,x,y,1.4,11,3,1.2,Math.atan2(dy,dx))}}}}
 for(let b of batches.values()){let m=mats.get(b.col);if(!m){m=surface?surface.material([palette.wood,palette.trunk].includes(b.col)?'wood': [palette.gold,palette.blue,palette.roof,palette.roofLight].includes(b.col)?'metal':'stone',{color:b.col}):new T.MeshLambertMaterial({color:b.col});mats.set(b.col,m)}let mesh=new T.InstancedMesh(b.geo,m,b.transforms.length);mesh.userData.surfaceKind=w.ice&&(b.geo===geos.cragsnow||b.geo===geos.pinesnow||b.geo===geos.grottoRidgeSnow||b.geo===geos.snowGardenSnow||[0,1,2,3].some(i=>b.geo===geos['grottoSnow'+i]))?'snow':w.ice&&(b.geo===geos.crag||b.geo===geos.grottoRidge||b.geo===geos.snowGarden||[0,1,2,3].some(i=>b.geo===geos['grotto'+i]))?'alpine-rock':w.ice&&b.col==='#b98949'?'cabin-window':w.ice&&['#7e8d96','#607983','#82959e','#586d75','#566e7d'].includes(b.col)?'alpine-rock':[palette.wood,palette.trunk].includes(b.col)?'wood':[palette.leaf,palette.leaf2,palette.leaf3,palette.pink,palette.pink2,palette.pink3].includes(b.col)?'foliage':b.col===palette.blue?'energy':w.index===3&&['#b6ced6','#a9dce5','#628da7','#edf4f6','#b5e9ed','#6caccb'].includes(b.col)?'ice':[palette.gold,palette.roof,palette.roofLight,palette.dark,'#77868e','#648799'].includes(b.col)?'metal':'stone';for(let i=0;i<b.transforms.length;i++)mesh.setMatrixAt(i,b.transforms[i]);mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();mesh.castShadow=!mobile;mesh.receiveShadow=!mobile;root.add(mesh)}
 root.userData.neoSectors=[...neoSectors.values()];
 if(w.ice)root.userData.iceLandscape={grottoLinks:[...batches.values()].filter(b=>b.geo===geos.grottoRidge).reduce((n,b)=>n+b.transforms.length,0),gardenMounds:[...batches.values()].filter(b=>b.geo===geos.snowGarden).reduce((n,b)=>n+b.transforms.length,0)};
 root.userData.dispose=()=>{for(let g of Object.values(geos))g.dispose();for(let m of mats.values())m.dispose();for(let o of root.children)o.dispose?.()};return root
}
