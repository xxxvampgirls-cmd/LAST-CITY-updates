// One paired natural outcrop reference. F030 remains baseline elsewhere. No
// geometry/strategy writes, new assets, runtime meshes or new texture bindings.
import {edgeBandClear} from './nature-edge-band.mjs';
const ref={x:1047.4931018714735,y:2279.8348831050707};
const targets=[{x:1070,y:2260},{x:1190,y:2320},{x:1268.73469378285,y:2204.903507393403},{x:1193.2726370121788,y:2097.8411716541873},{x:1065.3334579794546,y:2137.869703748671},{x:837.7745160303803,y:2352.358375758336}];
const d=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const mirror=(p,S)=>({...p,x:S-p.x,y:S-p.y,angle:(p.angle||0)+Math.PI});
const near=(p,list)=>list.reduce((a,b)=>!a||d(p,b)<d(p,a)?b:a,null);
const random=n=>()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296);
const same=(a,b)=>d(a,b)<.01;
// Ground is visual only: permit selected strategic rock footprints beneath
// their model bases, reject all other rocks, cover, roads, river and camps.
export function clearLandmarkFloor(w,v,p,r,anchors=[]){
 if(!Number.isFinite(p.x+p.y+r)||r<0)return false;
 const S=w.size,rocks=(w.rocks||[]).filter(a=>!anchors.some(q=>same(a,q)||same(a,mirror(q,S))));
 if(!edgeBandClear({...w,rocks},v,{...p,r}))return false;
 if(v.bridges?.some(a=>d(a,p)<r+116))return false;
 for(let i=0;i<8;i++){const a=i*Math.PI/4,x=p.x+r*Math.cos(a),y=p.y+r*Math.sin(a);if(Math.abs(v.bank(x,y))<65||v.land?.(x,y)<-.1||w.river?.blocked?.(x,y))return false}
 return true
}
export function planGroveLandmarkPremium(w,v,layout,decor){
 const out={layout:layout.slice(),decor:decor.slice(),groups:[],groundPatches:[],anchors:[],focus:null,mirror:null,moved:0,changes:{ledges:0},version:'grove-landmark-premium-v1'};
 const S=w.size;if(S!==3000||w.index!==undefined&&w.index!==0||decor.length%2)return out;
 const focus=layout.find(a=>['sakura','sakura-landmark'].includes(a.asset)&&d(a,ref)<.01);if(!focus)return out;
 const anchors=targets.map(t=>near(t,w.rocks||[]));if(anchors.some((a,i)=>!a||d(a,targets[i])>1))return out;
 const c={x:focus.x,y:focus.y},mate=mirror(c,S),rand=random(214793),patches=[];
 const canon=p=>d(p,c)<d(p,mate)?p:mirror(p,S);
 const local=p=>d(c,canon(p))<=360;
 // Use the prior certified radius and keep source angle/scale/mesh. Rotate the
 // decorative toes into one directional fan under each physical rock, with
 // broad shoulders facing their next constituent, not a repeated round triplet.
 const nextAnchor=[1,2,0,4,3,0];
 const oldGroups=anchors.map(a=>layout.filter(p=>p.gardenRole==='connected-ledge'&&same({x:p.gardenAnchorX,y:p.gardenAnchorY},a)));
 let ledges=0;
 for(let i=0;i<anchors.length;i++){
  const a=anchors[i],b=anchors[nextAnchor[i]],angle=Math.atan2(b.y-a.y,b.x-a.x),parts=oldGroups[i].slice().sort((p,q)=>q.r-p.r);
  for(let j=0;j<parts.length;j++){
   const p=parts[j],prior=Math.hypot(p.gardenSourceX-a.x,p.gardenSourceY-a.y),current=d(p,a),radius=Math.min(current,prior,a.r-p.r*1.04-.04);
   if(radius<=1)continue;
   let chosen=null;
   // Talus fan, varied by anchor and varying ledge size; avoid the trunk of
   // the unique tree (its canopy interaction is intentional, trunk clipping is not).
   for(const adj of [0,.35,-.35,.7,-.7,1.05,-1.05,1.4,-1.4]){
    const bearing=angle+[.8,-.82,.06][j%3]+adj,q={x:a.x+Math.cos(bearing)*radius,y:a.y+Math.sin(bearing)*radius};
    if(d(a,c)>a.r+20||d(q,c)>=Math.min(p.r*.52+6,d(p,c))) {chosen=q;break}
   }
   if(!chosen)continue;
   const matching=layout.findIndex(q=>q!==p&&q.gardenRole==='connected-ledge'&&Math.abs(q.r-p.r)<1e-6&&d(q,mirror(p,S))<1e-4);
   if(matching<0)continue;
   const k=layout.indexOf(p),other=layout[matching],q=mirror(chosen,S);
   if(!same(p,chosen)){out.layout[k]={...p,...chosen,landmarkPremium:true,landmarkRole:'directional-ledge',landmarkSourceX:p.x,landmarkSourceY:p.y};out.layout[matching]={...other,x:q.x,y:q.y,landmarkPremium:true,landmarkRole:'directional-ledge',landmarkSourceX:other.x,landmarkSourceY:other.y};ledges+=2}
  }
 }
 // Conservative canonical footprint and 180° mate safety for every raster patch.
 const safeFloor=(p,r)=>local(p)&&clearLandmarkFloor(w,v,p,r,anchors)&&clearLandmarkFloor(w,v,mirror(p,S),r,anchors);
 function patch(p,max,min,kind,angle=0,ratio=.8){
  let r=max;while(r>=min&&!safeFloor(p,r))r-=2;if(r<min)return null;
  const q={x:p.x,y:p.y,r,rx:r,ry:r*ratio,angle,kind,seed:Math.floor(rand()*1e6)};patches.push(q);return q
 }
 // Bedrock terraces are layered under six physical outcrop anchors. The
 // strongest region spans tree-root + stones 0/1/2, secondary 3/4, isolated 5.
 // Links have interrupted edge shelves instead of a paved/path look.
 const joins=[[0,1],[1,2],[2,0],[3,4]];
 for(let i=0;i<anchors.length;i++){
  const a=anchors[i],b=anchors[nextAnchor[i]],angle=Math.atan2(b.y-a.y,b.x-a.x);
  patch(a,a.r+24,16,'bedrock',angle,.79);
  for(let j=0;j<4;j++){const t=angle+[-.75,-.3,.41,1.5][j],r=a.r*(.5+.17*j),p={x:a.x+Math.cos(t)*r,y:a.y+Math.sin(t)*r};patch(p,22+Math.round(rand()*10),10,j===3?'moss':'talus',t+.3,.62+rand()*.2)}
 }
 for(const [i,j] of joins){
  const a=anchors[i],b=anchors[j],angle=Math.atan2(b.y-a.y,b.x-a.x),len=d(a,b),step=Math.ceil(len/14);
  for(let k=1;k<step;k++){const t=k/step,side=8*Math.sin(t*Math.PI)*Math.sin(i*.8+t*4.3),p={x:a.x+(b.x-a.x)*t-Math.sin(angle)*side,y:a.y+(b.y-a.y)*t+Math.cos(angle)*side};
   patch(p,23+Math.round(8*Math.sin(t*Math.PI)),12,k%3===0?'talus':'bedrock',angle+(rand()-.5)*.6,.60+rand()*.27)
  }
 }
 // Retain F donor list and exact paired species. Re-seat only paired integrated
 // grass/flowers inside reference, into coherent anchor-side asymmetric beds.
 const actualComplexAnchors=[anchors[0],anchors[1],anchors[5],anchors[4]];
 const donors=actualComplexAnchors.map(()=>[]);
 for(let i=0;i<decor.length;i+=2){const [a,b]=decor.slice(i,i+2),p=canon(a);if(!a.gardenRole||!b.gardenRole||!a.integrated||!b.integrated||!['grass','flower'].includes(a.asset)||a.asset!==b.asset||!Number.isInteger(a.gardenComplex)||a.gardenComplex<0||a.gardenComplex>=4||!local(a)||!local(b)||d(mirror(a,S),b)>1e-4)continue;donors[a.gardenComplex].push({i,p})}
 const fixed=decor.filter((_,i)=>!donors.some(q=>q.some(a=>a.i===i||a.i+1===i))),used=[],groups=[];
 const plantSafe=(p,r)=>local(p)&&edgeBandClear(w,v,{...p,r:r+2})&&edgeBandClear(w,v,{...mirror(p,S),r:r+2})&&fixed.every(q=>d(p,q)>(r+(q.r||0))*.42&&d(mirror(p,S),q)>(r+(q.r||0))*.42);
 for(let j=0;j<4;j++){
  const a=actualComplexAnchors[j],toward=near(a,anchors.filter(q=>q!==a)),angle=Math.atan2(toward.y-a.y,toward.x-a.x);
  const candidates=[];
  for(let x=Math.ceil((a.x-130)/7)*7;x<=a.x+130;x+=7)for(let y=Math.ceil((a.y-130)/7)*7;y<=a.y+130;y+=7){
   const p={x,y};if(d(p,a)<a.r+29||d(p,a)>a.r+107||!plantSafe(p,16))continue;
   const t=Math.atan2(y-a.y,x-a.x),u=Math.cos(t-angle);
   candidates.push({...p,rank:Math.abs(d(p,a)-(a.r+43))*.58+Math.abs(u-.24)*12+d(p,c)*.08})
  }
  candidates.sort((a,b)=>a.rank-b.rank);
  const bests=[];
  // Select paired compact pods sharing one coherent ground bed on adjacent
  // shoulder contours; higher flower clusters close to rock, low grass toes.
  for(const donor of donors[j]){
   const p=donor.p,rr=p.r,flower=p.asset==='flower',opts=candidates.filter(q=>plantSafe(q,rr)&&used.every(a=>d(a,q)>(a.r+rr)*.47));
   let best=null,rank=Infinity;
   for(const q of opts){const sd=bests.length?Math.min(...bests.map(a=>d(q,a))):26;
    const group=bests.length?d(q,bests[0]):0;
    const z=q.rank+Math.abs(sd-19)*1.2+group*.19+(flower?Math.abs(d(q,a)-(a.r+35))*.42:Math.abs(d(q,a)-(a.r+51))*.23);
    if(z<rank){best=q;rank=z}
   }
   if(!best)continue;
   const first=decor[donor.i],other=decor[donor.i+1],isCanonical=d(first,c)<d(first,mate),q=mirror(best,S),target=isCanonical?best:q,mirrorTarget=isCanonical?q:best;
   const rSeed=rand(),bearing=Math.atan2(best.y-a.y,best.x-a.x)+Math.PI/2+(rSeed-.5)*1.6;
   const make=(o,t,ang)=>({...o,x:t.x,y:t.y,angle:ang,seed:t.x*.4+t.y*.25,landmarkPremium:true,landmarkRole:flower?'root-flower-pocket':'layered-understory'});
   const p1=make(first,target,isCanonical?bearing:bearing+Math.PI),p2=make(other,mirrorTarget,isCanonical?bearing+Math.PI:bearing);
   out.decor[donor.i]=p1;out.decor[donor.i+1]=p2;const canonical=isCanonical?p1:p2;used.push(canonical);bests.push(canonical)
  }
  if(bests.length){const q=bests[0],t=Math.atan2(q.y-a.y,q.x-a.x)+Math.PI/2;
   for(let k=0;k<bests.length;k++){const p=bests[k];if(k%2===0)patch(p,19+Math.round(rand()*10),10,p.asset==='flower'?'petals':'moss',t+(rand()-.5)*.9,.75);}
   groups.push({id:'landmark-'+j,x:q.x,y:q.y,anchor:a,angle:t,points:bests})
  }
 }
 out.groups=groups;out.groundPatches=patches;out.anchors=anchors;out.focus=c;out.mirror=mate;out.moved=used.length*2;out.changes={ledges};return out
}
