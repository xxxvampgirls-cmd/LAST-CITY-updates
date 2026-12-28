// Existing atlas/instance budget; no gameplay object or height-map writes.
import {edgeBandClear,planEdgeDecor} from './nature-edge-band.mjs';
const rng=n=>()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296);
const tau=2*Math.PI;
export function coherentDecor(w,v,patches){
  const old=planEdgeDecor(w,v,patches),out=[];
  for(let i=0;i<old.length;i+=2){
    const a=old[i],b=old[i+1],rand=rng(Math.round(a.x*237+a.y*127)),r=a.r*(1.15+rand()*.28),height=a.height*(1.38+rand()*.25);
    const p={...a,r,height},q={...b,r,height};
    out.push(...(edgeBandClear(w,v,p)&&edgeBandClear(w,v,q)?[p,q]:[a,b]));
  }
  return out;
}
export function paintLandscape(g,w,v,halo,patches){
  // Contiguous irregular meadow/moss beds, beneath the original road layer.
  // Low frequency color structure survives the mip chain at MOBA scale.
  for(let i=0;i<patches.length;i++){
    const p=patches[i],{x,y,r,rot,phase}=p,rand=rng(phase),a=p.zone==='foundation',b=p.zone==='river';
    const color=a?'#8795589c':b?'#759d689a':'#829d529c';
    for(let j=0;j<5;j++){
      const along=(j-2)*r*.66,across=(rand()-.5)*r*.88;
      halo(g,x+along*Math.cos(rot)-across*Math.sin(rot),y+along*Math.sin(rot)+across*Math.cos(rot),r*(1.9+rand()*.65),r*(1.03+rand()*.48),color,rot+(rand()-.5)*.42);
    }
    halo(g,x,y,r*1.65,r*.93,'#446c3779',rot);
    // Soft contiguous centers and scattered grass leaf/litter silhouettes.
    const pal=['#a4bb6688','#708f467e','#c0c8887f','#415e3770','#abb77b8c','#87995787'];
    for(let j=0;j<Math.floor(r*2.7);j++){
      const z=rand()*tau,d=r*Math.sqrt(rand())*1.45,dx=Math.cos(z)*d,dy=Math.sin(z)*d*.62;
      const cx=x+dx*Math.cos(rot)-dy*Math.sin(rot),cy=y+dx*Math.sin(rot)+dy*Math.cos(rot);
      if(Math.abs(v.bank(cx,cy))<62)continue;
      const h=1.5+rand()*5,k=.7+rand()*1.4;
      g.fillStyle=pal[j%pal.length];g.beginPath();g.moveTo(cx-k,cy);g.quadraticCurveTo(cx-k*.8,cy-h*.59,cx+h*.45,cy-h);g.quadraticCurveTo(cx+k*.45,cy-h*.15,cx+k,cy);g.fill();
      if(j%11===0){g.fillStyle='#babe8767';g.beginPath();g.ellipse(cx,cy,1+rand()*2.6,.65+rand(),rot,0,tau);g.fill()}
    }
  }
  return patches.length;
}
function sideWidth(t,S,side,base,amount){
  const u=side>0?t:S-t;
  return base+amount*(.55*Math.sin(u*.024)+.30*Math.sin(u*.067+1.7)+.15*Math.sin(u*.151));
}
export function channelOutline(v,r,amp){
  const S=v.S||3000,seg=Math.ceil(S/6),points=[];
  for(const side of [1,-1])for(let i=0;i<=seg;i++){
    const t=(side===1?i:seg-i)*S/seg,o=v.stream(t),d=side*sideWidth(t,S,side,r,amp);
    points.push({x:o.x+d,y:o.y-d});
  }
  return points;
}
export function paintNaturalChannel(g,v){
  // Same river footprint/geometry. Nested curved edges avoid hard parallel
  // black bands. Warm pebbled silt transitions into cool shallow water.
  const layers=[[54,9,'#526d4940'],[51,8,'#6b7b5268'],[48,7,'#93956c9a'],[45,6,'#adab80a5'],[41,5,'#9b9d7bd0'],[37,4,'#819487'],[32,3.5,'#65897e'],[26,2.8,'#527b75'],[19,2,'#3b6465'],[11,1.2,'#345660']];
  for(const [r,amp,c] of layers){const p=channelOutline(v,r,amp);g.beginPath();p.forEach((q,i)=>i?g.lineTo(q.x,q.y):g.moveTo(q.x,q.y));g.closePath();g.fillStyle=c;g.fill()}
}
