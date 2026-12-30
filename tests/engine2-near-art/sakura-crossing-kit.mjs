// Reuse the same style and exporter as Sakura architecture. +Y up, XY map -> XZ.
import {sakura} from './sakura-recipes.mjs';
export const finishes=Object.freeze({
  bark:[0,0x735345],rail:[0,sakura.trim],deck:[0,0xac7950],
  rock:[1,sakura.stone],lichen:[1,sakura.moss],slate:[2,sakura.roof],
  leaf:[3,sakura.leaf],blossom:[3,sakura.bloom],lime:[3,0xffebc8]
});
const plus=(a,b)=>a.map((x,i)=>x+b[i]),minus=(a,b)=>a.map((x,i)=>x-b[i]);
const scale=(v,k)=>v.map(x=>x*k),unit=v=>scale(v,1/Math.hypot(...v));
const cross=([a,b,c],[x,y,z])=>[b*z-c*y,c*x-a*z,a*y-b*x];

export function crossingKit(v,bridge,seed,{allow,lod=0,budget=2000}={}){
  if(![0,1].includes(lod)||typeof allow!=='function'||!Number.isInteger(seed))throw Error('inputs');
  const {x,y,c,s}=bridge;
  const point=(u,d,h)=>[x+u*c-d*s,h,y+u*s+d*c];
  const sample=(u,d,fn=v.height)=>{const [a,,b]=point(u,d,0);return fn(a,b)};
  const hero=48,roots=[],occupied=[];
  const mesh={positions:[],indices:[],uvs:[],colors:[]};
  const {positions,indices,uvs,colors}=mesh;
  let state=seed;
  const rng=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296);
  function face(points,key,factor=1){
    const [cell,color]=finishes[key],start=positions.length/3;
    for(const [j,p] of points.entries()){
      positions.push(...p);
      uvs.push(((cell%2)*256+5+(j===1||j===2?246:0))/512,((cell>>1)*256+5+(j>=2?246:0))/512);
      colors.push(...[16,8,0].map(shift=>((color>>shift)&255)*factor/255),1);
    }
    for(let k=2;k<points.length;k++)indices.push(start,start+k-1,start+k);
  }
  function band(a,b,key,shade){
    a.forEach((p,i)=>{const j=(i+1)%a.length;face([p,a[j],b[j],b[i]],key,shade)});
  }
  function rod(a,b,r,t,key){
    const n=unit(minus(b,a)),u=unit(cross(n,Math.abs(n[1])>.98?[0,0,1]:[0,1,0])),w=cross(n,u);
    const N=key==='bark'&&!lod?7:4;
    const ring=(p,d)=>Array.from({length:N},(_,i)=>{
      const a=2*Math.PI*(i+.5)/N;
      return plus(p,plus(scale(u,d*Math.cos(a)),scale(w,d*Math.sin(a))));
    });
    const lo=ring(a,r),hi=ring(b,t);
    band(lo,hi,key);face(lo.reverse(),key);face(hi,key);
  }
  function crown(a,b,h,r,t,key,angle){
    const n=lod?5:7;
    const ring=(height,k)=>Array.from({length:n},(_,i)=>{
      const q=angle-i*Math.PI*2/n;
      return point(a+r*k*Math.cos(q),b+.78*r*k*Math.sin(q),h+height*t+.07*t*Math.sin(q));
    });
    const low=ring(-.45,.66),mid=ring(0,1),top=ring(.55,.58);
    band(low,mid,key,.8);band(mid,top,key,.96);
    face(top,key==='rock'?'lichen':key);face(low.reverse(),key,.72);
  }
  // The deck follows Classic bridge heights; rails are outside the navigable |d|<=32 strip.
  if(!allow(x,y,86,'bridge'))throw Error('bridge excluded');
  const steps=lod?12:24;
  const row=u=>[-35,35].map(d=>point(u,d,sample(u,d)));
  for(let i=0;i<steps;i++){
    const a=-86+172*i/steps,b=-86+172*(i+1)/steps;
    const [l,r]=row(a),[p,q]=row(b);
    const top=[l,r,q,p];
    const bottom=top.map(t=>plus(t,[0,-3,0]));
    face(top,'deck',i%2?.93:1);face([...bottom].reverse(),'bark');
    for(const j of [1,3])face([bottom[j],bottom[(j+1)%4],top[(j+1)%4],top[j]],'bark');
  }
  for(const sign of [-1,1]){
    let prev;
    for(let j=0;j<=8;j++){
      const u=-86+21.5*j,d=sign*35,h=sample(u,d),tip=point(u,d,h+hero*.39);
      const base=j===0||j===8?Math.min(h-3,sample(u,d,v.land)-2):h-3;
      rod(point(u,d,base),tip,2.4,2,'rail');
      if(prev)rod(prev,tip,1.7,1.7,'rail');
      prev=tip;
    }
  }
  // Cell centres stay identical across LODs, including rejected sites.
  for(const [u,d,r,kind] of [[-177,69,54,'sakura'],[178,-69,54,'sakura'],
    [-148,130,10,'rock'],[145,-130,11,'rock'],[-192,138,7,'shrub'],[193,-138,7,'shrub']]){
    const [px,,pz]=point(u,d,0),h=sample(u,d,v.land);
    if(!allow(px,pz,r,kind)||Math.abs(v.bank(px,pz))<65+r||h<0||
       occupied.some(p=>Math.hypot(px-p.x,pz-p.z)<r+p.r))continue;
    const heights=Array.from({length:8},(_,i)=>v.land(px+r*Math.cos(i*Math.PI/4),pz+r*Math.sin(i*Math.PI/4)));
    if(Math.max(...heights)-Math.min(...heights)>14)continue;
    const root=Math.min(h,...heights)-1;
    const first=positions.length;
    occupied.push({x:px,z:pz,r});
    if(kind==='sakura'){
      const lean=(rng()-.5)*9,branch=point(u+lean,d,h+.98*hero);
      rod(point(u,d,root),branch,5,3.3,'bark');
      for(let i=0;i<5;i++){
        const q=i*2.4+rng()*.25,A=u+lean+Math.cos(q)*20,B=d+Math.sin(q)*19;
        const H=h+hero*(1.36+i*.139);
        rod(branch,point(A,B,H),2.7,1.1,'bark');
        crown(A,B,H,21+rng()*6,30,'blossom',q);
        if(i%2===0)crown(A-6*Math.sin(q),B+6*Math.cos(q),H-7,21,18,'leaf',q);
        if(i%2===1&&!lod)crown(A+9*Math.cos(q),B+9*Math.sin(q),H-3,14,23,'blossom',q+.4);
      }
    }else if(kind==='rock'){
      crown(u,d,h+1,r,16,'rock',rng());
    }else{
      for(let i=0;i<3;i++)crown(u+3*Math.cos(i*2),d+2*Math.sin(i*2),h+1,4,10,'leaf',rng());
    }
    let gap=Infinity;
    for(let j=first;j<positions.length;j+=3){
      const [X,Y,Z]=positions.slice(j,j+3);
      gap=Math.min(gap,Y-v.land(X,Z));
      if(Math.hypot(X-px,Z-pz)>r+.001)throw Error(kind+' footprint');
    }
    if(gap>.05)throw Error(kind+' floating');
    roots.push({kind,x:px,z:pz,base:root,ground:h,contact:true});
  }
  for(const p of roots){
    if(p.base>p.ground||!Number.isFinite(p.base))throw Error('unsupported');
  }
  if(indices.length/3>budget||!positions.every(Number.isFinite))throw Error('bridge budget or height');
  return {mesh,accepted:[{seed,hero,lod,roots,bridge:{x,y},triangles:indices.length/3}]};
}
