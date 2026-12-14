// Original LAST CITY environment kit. All large props stay within the simulation's rock sites.
import * as T from './vendor/three.module.js';
const TAU=Math.PI*2;
const rng=seed=>()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function dist(p,a,b){let x=b.x-a.x,y=b.y-a.y,t=clamp(((p.x-a.x)*x+(p.y-a.y)*y)/(x*x+y*y||1),0,1);return Math.hypot(p.x-a.x-t*x,p.y-a.y-t*y)}
function pathDist(p,path){let d=Infinity;for(let i=1;i<path.length;i++)d=Math.min(d,dist(p,path[i-1],path[i]));return d}
const basePalette={limestone:'#d1c5a8',edge:'#f0e2c7',stone:'#a09d88',dark:'#3c4b50',roof:'#365c64',roofLight:'#5c8385',gold:'#bc9456',red:'#a75343',wood:'#7e6750',trunk:'#76574c',leaf:'#709a55',leaf2:'#a0b96c',leaf3:'#4c764c',pink:'#cd869e',pink2:'#ecc3c2',pink3:'#b76f91',blue:'#63b8c2',snow:'#e3ece4'};
export function createWorldArt(w,surface,mobile=false){
 const palette={...basePalette,...([
 {roof:'#345763',wood:'#78513d',leaf:'#688d4b',pink:'#d887ac',pink2:'#f4bfcf',pink3:'#a85c83'},
 {roof:'#263c53',roofLight:'#587c97',gold:'#a4bac6',blue:'#57e7ff',stone:'#647a86',red:'#d477a6',leaf:'#527c80',leaf2:'#8dbcc2',leaf3:'#334c59'},
 {roof:'#564c3f',roofLight:'#8d7758',gold:'#d1a45a',blue:'#ef9b43',stone:'#68695f',red:'#b45d39',leaf:'#a49157',leaf2:'#c1a46e',leaf3:'#41494a'},
 {roof:'#375b79',roofLight:'#759cac',gold:'#bbd4d8',blue:'#96eaff',stone:'#b4c9d0',leaf:'#719ca8',leaf2:'#e4eff1',leaf3:'#3c647b'},
 {roof:'#344d50',roofLight:'#7e9283',gold:'#8ca49a',blue:'#7fe3c5',stone:'#7b8277',red:'#945d62',leaf:'#62844f'}
 ][w.index]||{})};
 const root=new T.Group(),geos={box:new T.BoxGeometry(1,1,1),ball:new T.IcosahedronGeometry(1,mobile?1:2),rock:new T.IcosahedronGeometry(1,1),leaf:new T.IcosahedronGeometry(1,0),crystal:new T.OctahedronGeometry(1,0),tile:new T.BoxGeometry(1,1,1),pillar:new T.CylinderGeometry(.42,.5,1,8),cone:new T.CylinderGeometry(.05,.5,1,8),roof:new T.CylinderGeometry(.14,.73,1,4,1,false,Math.PI/4),ring:new T.TorusGeometry(1,.045,4,20)};
 const mats=new Map(),batches=new Map(),q=new T.Quaternion(),o=new T.Object3D(),random=rng(14271+w.index);
 for(let g of [geos.pillar,geos.cone,geos.roof])g.rotateX(Math.PI/2);
 function put(type,col,x,y,z,sx,sy,sz,rot=0,quat=null){
  const key=type+'|'+col;let b=batches.get(key);if(!b){b={geo:geos[type],col,transforms:[]};batches.set(key,b)}
  o.position.set(x,-y,z);o.scale.set(sx,sy,sz);if(quat)o.quaternion.copy(quat);else o.rotation.set(0,0,-rot);o.updateMatrix();b.transforms.push(o.matrix.clone())
 }
 function local(z,dx,dy,rot){return{x:z.x+dx*Math.cos(rot)-dy*Math.sin(rot),y:z.y+dx*Math.sin(rot)+dy*Math.cos(rot)}}
 function at(z,type,col,dx,dy,zz,sx,sy,sz,rot){let p=local(z,dx,dy,rot);put(type,col,p.x,p.y,zz,sx,sy,sz,rot)}
 function limb(x,y,z,x2,y2,z2,width,col){let d=new T.Vector3(x2-x,-(y2-y),z2-z),l=d.length();q.setFromUnitVectors(new T.Vector3(0,0,1),d.normalize());put('pillar',col,(x+x2)/2,(y+y2)/2,(z+z2)/2,width,width,l,0,q)}
 function tree(z,k){
  let r=z.r,rot=k*.618,h=r*2.65,blossom=w.index===0||w.index===4&&k%3!==1,cs=blossom?[palette.pink,palette.pink2,palette.pink3]:w.index===3?[palette.leaf3,'#91b3ac','#c9dcd1']:[palette.leaf,palette.leaf2,palette.leaf3];
  let bx=z.x+r*.1,by=z.y-r*.12;limb(z.x,z.y,0,bx,by,h*.64,r*.27,palette.trunk);
  for(let i=0;i<5;i++){let a=rot+i*2.4,dx=Math.cos(a)*r*.52,dy=Math.sin(a)*r*.52,cz=h*(.59+(i%3)*.14);
   limb(bx,by,h*.37,z.x+dx,z.y+dy,cz,r*.12,palette.wood);
   put('ball',cs[i%3],z.x+dx,z.y+dy,cz,r*.63,r*.56,r*.38,a);
   put('ball',cs[(i+1)%3],z.x+dx*.82,z.y+dy*.82,cz+r*.27,r*.43,r*.38,r*.29,a);
  }
  put('ball',cs[1],bx,by,h*.94,r*.55,r*.53,r*.38);
  for(let i=0;i<(mobile?8:18);i++){let a=rot+i*2.39996,d=r*(.34+random()*.38),xx=z.x+Math.cos(a)*d,yy=z.y+Math.sin(a)*d,zz=h*(.72+random()*.30);put('ball',cs[i%3],xx,yy,zz,r*(.20+random()*.13),r*.24,r*.19,a);if(i%3===0)limb(bx,by,h*.54,xx,yy,zz-r*.09,r*.055,palette.trunk)}

  for(let i=0;i<(mobile?7:12);i++){let a=rot+i*2.39996,d=r*(.45+random()*.3);put('leaf',cs[i%3],z.x+Math.cos(a)*d,z.y+Math.sin(a)*d,h*(.73+random()*.24),r*.29,r*.21,r*.15,a)}
  for(let i=0;i<4;i++){let a=rot+i*TAU/4;put('rock',palette.stone,z.x+Math.cos(a)*r*.58,z.y+Math.sin(a)*r*.58,r*.10,r*.24,r*.18,r*.15,a)}
 }
 function shrine(z,k){
  let r=z.r,t=(k%4)*Math.PI/2,b=r*1.43,h=r*.95;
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
  for(let j=-3;j<=3;j++){at(z,'box',palette.roofLight,j*b*.14,0,11+h+r*.20,1.4,b*.91,2,t);at(z,'box',palette.gold,j*b*.14,-b*.44,9+h,2,3,2,t)}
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
 function tech(z,k){let r=z.r,t=k*.618,ice=w.index===3,industrial=w.index===2,ruined=w.index===4;
 at(z,'box',palette.dark,0,0,3,r*1.45,r*1.35,6,t);at(z,'box',palette.stone,0,0,r*.43,r*.94,r*.86,r*.78,t);
 if(ice){for(let j=0;j<5;j++){let a=j*2.4,xx=Math.cos(a)*r*.42,yy=Math.sin(a)*r*.42;at(z,'crystal',j%2?'#b5e9ed':'#6caccb',xx,yy,r*(.72+j*.12),r*.24,r*.24,r*(.72+j*.11),t+a)}return}
 if(industrial){at(z,'pillar',palette.dark,0,0,r*.8,r*.83,r*.83,r*1.35,t);at(z,'pillar',palette.blue,0,0,r*1.48,r*.70,r*.70,r*.16,t);for(let j=0;j<4;j++){let a=j*TAU/4;at(z,'pillar',palette.gold,Math.cos(a)*r*.46,Math.sin(a)*r*.46,r*.5,r*.19,r*.19,r*.94,t);at(z,'box',palette.red,Math.cos(a)*r*.5,Math.sin(a)*r*.5,r*.35,r*.13,r*.19,r*.36,t+a)}return}
 let h=r*(ruined?1.65:2.15);at(z,'box',palette.dark,0,0,h*.6,r*.74,r*.72,h,t);at(z,'box',palette.roofLight,0,0,h*1.06,r*.91,r*.86,4,t);for(let j=0;j<(ruined?3:5);j++){let zz=r*.55+j*r*.30;for(let sign of [-1,1]){at(z,'box',palette.blue,sign*r*.385,0,zz,1.8,r*.42,2.4,t);at(z,'box',palette.gold,0,sign*r*.37,zz,r*.37,1.6,2,t)}}
 at(z,'pillar',palette.dark,0,0,h*1.20,r*.15,r*.15,r*.37,t);at(z,'crystal',palette.blue,0,0,h*1.36,r*.12,r*.12,r*.19,t);if(ruined){for(let j=0;j<7;j++){let a=j*2.4;at(z,'leaf',j%2?palette.leaf:palette.leaf3,Math.cos(a)*r*.43,Math.sin(a)*r*.43,r*(.23+(j%3)*.28),r*.3,r*.22,r*.24,t+a)}}
 }
 for(let z of w.rocks){let k=Math.abs(Math.round(z.x+z.y));if(w.index===0){if(k%5<3)tree(z,k);else shrine(z,k)}else if(w.index===3){k%3===0?tree(z,k):tech(z,k)}else if(w.index===4){k%4===0?tree(z,k):tech(z,k)}else tech(z,k)}
 function cover(z,k){let r=z.r,rot=k*.618;
 if(w.index===3){for(let i=0;i<11;i++){let a=i*2.39996,d=r*.66*Math.sqrt((i+.5)/11),x=z.x+Math.cos(a)*d,y=z.y+Math.sin(a)*d,h=8+random()*17;put('rock','#b6ced6',x,y,h*.3,r*.25,r*.22,h*.65,a);put('cone',i%3?'#a9dce5':'#628da7',x,y,h*.72,r*.18,r*.15,h*1.45,a);if(i%3===0)put('rock','#edf4f6',x-2,y-1,h*.55,r*.19,r*.16,h*.35,a)}return true}
 if(w.index===2||w.index===1){let c=w.index===2?'#c9a15a':'#65c6d6';for(let i=0;i<7;i++){let a=i*2.39996,d=r*.56*Math.sqrt((i+.5)/7),x=z.x+Math.cos(a)*d,y=z.y+Math.sin(a)*d,h=9+random()*11;put('box',palette.dark,x,y,h/2,r*.36,r*.23,h,rot+a);put('box',palette.stone,x,y,h+1,r*.39,r*.26,2,rot+a);put('box',c,x,y-2,h+2,r*.23,2,1.3,rot+a);if(i%2===0)put('pillar',palette.gold,x+3,y+4,h*.5,5,5,h,rot)}return true}
 return false}
 for(let z of w.bush){if(cover(z,Math.round(z.x+z.y)))continue;garden(z,Math.round(z.x+z.y));for(let i=0;i<(mobile?12:19);i++){let a=i*2.39996,d=z.r*.69*Math.sqrt((i+.5)/(mobile?12:19)),x=z.x+Math.cos(a)*d,y=z.y+Math.sin(a)*d;put('leaf',[palette.leaf3,palette.leaf,palette.leaf2][i%3],x,y,7+random()*7,z.r*.29,z.r*.19,10+random()*9,a);if(w.index===0&&i%4===0)put('leaf',palette.pink,x,y,18,z.r*.13,z.r*.10,4,a);put('leaf',[palette.leaf,palette.leaf2,palette.leaf3][i%3],x+2,y-3,14+random()*6,z.r*.21,z.r*.10,z.r*.12,a)}}
 // Distinct objective scenery, low ornaments stay inside existing objective pads.
 for(let z of w.camps.concat(w.bosses)){let big=z.kind!=='camp',rr=big?83:46,c=z.kind==='lord'?'#b799e8':z.kind==='guardian'?'#99d8d7':z.type==='red'?'#d98765':z.type==='blue'?'#73bcd9':'#d3ba78';for(let j=0;j<(big?12:6);j++){let a=j*TAU/(big?12:6),x=z.x+Math.cos(a)*rr,y=z.y+Math.sin(a)*rr;put('box',palette.dark,x,y,2.5,9,6,5,a);put('box',c,x,y,5.2,6,3,1.2,a);if(big&&j%3===0)put('crystal',c,x,y,11,3,3,6,a)}}
 // Gateways outside the battlefield give the whole map a coherent silhouette, not isolated floating objects.
 let S=w.size;
 // Continuous exterior landscape, entirely outside the collision domain.
 for(let side=0;side<4;side++){for(let i=0;i<Math.ceil(S/95);i++){let t=i*95+45,d=95+random()*115,x=side===0?-d:side===1?S+d:t,y=side===2?-d:side===3?S+d:t;let rr=35+random()*42;put('rock',w.index===3?'#869fa9':'#647b72',x,y,-8,rr*1.5,rr,rr*.85,random()*TAU);if(i%2===0){let z={x,y,r:22+random()*15};if(w.index===0||w.index===4||w.index===3)tree(z,i+side*13);else tech(z,i+side*13)}if(i%4===0){let xx=side===0?x-110:side===1?x+110:x,yy=side===2?y-110:side===3?y+110:y;put('box','#435860',xx,yy,35,42,42,95+random()*50);put('roof',palette.roof,xx,yy,112,62,62,22);for(let j=0;j<4;j++)put('box','#afc6ba',xx,yy-22,18+j*17,25,2,3)}}}

 for(let i=0;i<Math.ceil(S/145);i++){
  let t=(i+.5)*145;if(t>S)break;
  for(let s of [-1,1]){let x=s<0?-22:S+22,y=t;put('box',palette.stone,x,y,18,33,137,36);put('box',palette.edge,x,y,37,40,142,6);put('box',palette.roof,x,y,43,43,142,6);let yy=s<0?-22:S+22;put('box',palette.stone,t,yy,18,137,33,36);put('box',palette.edge,t,yy,37,142,40,6);put('box',palette.roof,t,yy,43,142,43,6)}
 }
 for(let x of [-24,S+24])for(let y of [-24,S+24]){put('box',palette.limestone,x,y,35,55,55,70);put('roof',palette.roof,x,y,77,72,72,30);put('ball',palette.gold,x,y,96,6,6,6)}
 // Small flush ground ornaments only: they do not create invisible obstacles.
 const all=w.paths.concat(w.cross),objectives=w.bases.concat(w.camps,w.bosses);
 for(let p of w.paths){for(let i=1;i<p.length;i++){let a=p[i-1],b=p[i],dx=b.x-a.x,dy=b.y-a.y,L=Math.hypot(dx,dy);if(!L)continue;for(let d=76;d<L-76;d+=125){for(let sign of [-1,1]){let x=a.x+dx*d/L-dy/L*91*sign,y=a.y+dy*d/L+dx/L*91*sign;let pt={x,y};if(x<30||y<30||x>S-30||y>S-30||all.some(l=>pathDist(pt,l)<(w.paths.includes(l)?82:43))||w.rocks.some(z=>Math.hypot(x-z.x,y-z.y)<z.r+15)||w.bush.some(z=>Math.hypot(x-z.x,y-z.y)<z.r+10)||objectives.some(z=>Math.hypot(x-z.x,y-z.y)<110))continue;put('box',palette.limestone,x,y,.65,18,8,1.3,Math.atan2(dy,dx));put('box',palette.gold,x,y,1.4,11,3,1.2,Math.atan2(dy,dx))}}}}
 for(let b of batches.values()){let m=mats.get(b.col);if(!m){m=surface?surface.material([palette.wood,palette.trunk].includes(b.col)?'wood': [palette.gold,palette.blue,palette.roof,palette.roofLight].includes(b.col)?'metal':'stone',{color:b.col}):new T.MeshLambertMaterial({color:b.col});mats.set(b.col,m)}let mesh=new T.InstancedMesh(b.geo,m,b.transforms.length);mesh.userData.surfaceKind=[palette.wood,palette.trunk].includes(b.col)?'wood':[palette.leaf,palette.leaf2,palette.leaf3,palette.pink,palette.pink2,palette.pink3].includes(b.col)?'foliage':b.col===palette.blue?'energy':w.index===3&&['#b6ced6','#a9dce5','#628da7','#edf4f6','#b5e9ed','#6caccb'].includes(b.col)?'ice':[palette.gold,palette.roof,palette.roofLight,palette.dark].includes(b.col)?'metal':'stone';for(let i=0;i<b.transforms.length;i++)mesh.setMatrixAt(i,b.transforms[i]);mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();mesh.castShadow=!mobile;mesh.receiveShadow=!mobile;root.add(mesh)}
 root.userData.dispose=()=>{for(let g of Object.values(geos))g.dispose();for(let m of mats.values())m.dispose();for(let o of root.children)o.dispose?.()};return root
}
