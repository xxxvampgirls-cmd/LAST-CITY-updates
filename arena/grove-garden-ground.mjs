// GROVE-E: a connected garden floor assembled from the existing albedo atlas.
// One bake into the same terrain canvas. No new ground geometry/render pass;
// no writes to height, roads, cover, collision or strategic state.
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)};
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),mirror=(p,S)=>({x:S-p.x,y:S-p.y});
const sd=(x,y,a,b)=>{const dx=b.x-a.x,dy=b.y-a.y,t=clamp(((x-a.x)*dx+(y-a.y)*dy)/(dx*dx+dy*dy||1));return Math.hypot(x-a.x-dx*t,y-a.y-dy*t)};
const segments=lines=>(lines||[]).flatMap(l=>l.slice(1).map((b,i)=>[l[i],b]));
const nearest=(x,y,ss)=>{let d=Infinity;for(const [a,b] of ss)d=Math.min(d,sd(x,y,a,b));return d};
const wave=(x,y)=>.5+.5*Math.sin(x*.035+Math.sin(y*.021)*1.4)*Math.sin(y*.043+Math.cos(x*.026));
export function buildGardenGroundField(w,v,plan,{refine=false}={}){
 const S=w.size,focus=plan.focus;
 if(!focus)return {S,w,v,focus:null,anchors:[],links:[],groups:[]};
 const other=mirror(focus,S),anchors=(w.rocks||[]).filter(a=>Math.min(dist(a,focus),dist(a,other))<=435&&Math.abs(v.bank(a.x,a.y))>a.r+60),canonical=anchors.filter(a=>dist(a,focus)<dist(a,other));
 const groups=(plan.groups||[]).filter(a=>dist(a,focus)<dist(a,other)),links=[],keys=new Set();
 function link(a,b,width){if(!a||!b||dist(a,b)<4||dist(a,b)>220)return;
  const key=[a.x.toFixed(2)+','+a.y.toFixed(2),b.x.toFixed(2)+','+b.y.toFixed(2)].sort().join(':');
  if(keys.has(key))return;keys.add(key);links.push({a,b,width});
 }
 // Connect adjacent existing rock groups, then their actual planted beds.
 // This creates a continuous sloping moss/readable worn-earth carpet rather than circles.
 for(const a of canonical){const near=canonical.filter(q=>q!==a).sort((x,y)=>dist(a,x)-dist(a,y));for(const q of near.slice(0,2))if(dist(a,q)<192)link(a,q,Math.max(35,Math.min(61,(a.r+q.r)*.65)))}
 for(const g of groups){const a=g.anchor&&Number.isFinite(g.anchor.x+g.anchor.y)?g.anchor:canonical.slice().sort((a,b)=>dist(a,g)-dist(b,g))[0];link(a,g,43)}
 const nearby=b=>Math.min(dist(b,focus),dist(b,other))<530;
 return {S,w,v,focus,other,anchors,canonical,groups,links,refine,bushes:(w.bush||[]).filter(nearby),lanes:segments(w.paths),cross:segments(w.cross)};
}
export function gardenGroundField(f,x,y){
 if(!f.focus)return {weight:0,moss:0,soil:0};
 const z={x,y},flip=dist(z,f.other)<dist(z,f.focus),p=flip?mirror(z,f.S):z,q=mirror(p,f.S),d=dist(p,f.focus);
 if(d>445)return {weight:0,moss:0,soil:0};
 const edge=1-smooth(365,445,d),lane=Math.min(nearest(p.x,p.y,f.lanes),nearest(q.x,q.y,f.lanes)),cross=Math.min(nearest(p.x,p.y,f.cross),nearest(q.x,q.y,f.cross));
 const wet=Math.min(Math.abs(f.v.bank(p.x,p.y)),Math.abs(f.v.bank(q.x,q.y)));
 let guard=edge*smooth(65,88,lane)*smooth(28,46,cross)*smooth(60,82,wet);
 for(const b of f.bushes||[])guard=Math.min(guard,smooth((b.r||0)+1,(b.r||0)+22,Math.min(dist(p,b),dist(q,b))));
 if(guard<.005)return {weight:0,moss:0,soil:0};
 let anchor=0,base=0,green=0,link=0;
 const n=wave(p.x,p.y),fine=wave(p.x*1.9+71,p.y*1.7);
 for(const a of f.canonical){
  const r=a.r||32,z=dist(p,a)/(r*(2.15+.25*n));anchor=Math.max(anchor,1-smooth(.43,1.15,z));
  base=Math.max(base,1-smooth(.3,1.25,dist(p,a)/(r*1.17)));
 }
 for(const g of f.groups){green=Math.max(green,1-smooth(15,75+(n-.5)*18,dist(p,g)))}
 for(const l of f.links){link=Math.max(link,1-smooth(l.width*.26,l.width*(1.14+.12*n),sd(p.x,p.y,l.a,l.b)))}
 const bed=Math.max(anchor,green,link*.83);if(bed<.006)return {weight:0,moss:0,soil:0};
 const moss=f.refine?clamp(.40+.39*green+.22*link+.12*n-.30*base):clamp(.28+.54*green+.29*link+.18*n-.38*base);
 const soil=f.refine?clamp(.04+.24*base+.09*(1-n)-.25*green):clamp(.12+.54*base+.2*(1-n)-.28*green);
 return {weight:guard*bed*(f.refine?.66+.09*fine:.57+.13*fine),moss,soil};
}
function downsampleAtlas(atlas){
 const canvas=document.createElement('canvas');canvas.width=384;canvas.height=128;const c=canvas.getContext('2d',{willReadFrequently:true});
 const w=atlas.naturalWidth||atlas.width,h=atlas.naturalHeight||atlas.height,tileW=w/4,tileH=h/2;
 for(let i=0;i<3;i++)c.drawImage(atlas,i*tileW+tileW*.05,tileH*.05,tileW*.9,tileH*.9,i*128,0,128,128);
 return c.getImageData(0,0,384,128).data;
}
const mod=(x,y)=>((x%y)+y)%y;
const rots=[.31,-.56,.13].map(a=>[Math.cos(a),Math.sin(a)]);
function uv(x,y,p,rot){const [c,s]=rot,u=(x*c+y*s)/p,v=(-x*s+y*c)/p;return [Math.min(127,Math.floor(127*(1-Math.abs(mod(u,2)-1)))),Math.min(127,Math.floor(127*(1-Math.abs(mod(v,2)-1))))]}
function sample(data,k,x,y){const [u,v]=uv(x,y,[88,94,71][k],rots[k]);const j=(v*384+k*128+u)*4;return [data[j],data[j+1],data[j+2]]}
export function paintGardenGround(canvas,w,v,plan,atlas,{refine=false}={}){
 const start=performance.now(),f=buildGardenGroundField(w,v,plan,{refine});
 if(!f.focus||!atlas)return {painted:0,links:0,anchors:0,ms:0};
 const c=canvas.getContext('2d',{willReadFrequently:true}),W=canvas.width,H=canvas.height,S=w.size,scale=W/S,tex=downsampleAtlas(atlas),mean=[104.25,86.02,133.08];
 let painted=0,bytes=tex.byteLength,maxWeight=0;
 for(const focus of [f.focus,f.other]){
  const x0=Math.max(0,Math.floor((focus.x-445)*scale)),y0=Math.max(0,Math.floor((focus.y-445)*scale)),x1=Math.min(W,Math.ceil((focus.x+445)*scale)),y1=Math.min(H,Math.ceil((focus.y+445)*scale));
  const width=x1-x0,height=y1-y0,img=c.getImageData(x0,y0,width,height),data=img.data;bytes+=data.byteLength;
  // Low-frequency composition mask at stride 4 texels, material itself
  // samples every existing atlas texel. Bilinear masks avoid rough edges.
  const step=4,nx=Math.ceil((width-1)/step)+1,ny=Math.ceil((height-1)/step)+1,grid=new Float32Array(nx*ny*3);
  for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
   const g=gardenGroundField(f,(x0+i*step+.5)/scale,(y0+j*step+.5)/scale),k=(j*nx+i)*3;
   grid[k]=g.weight;grid[k+1]=g.moss;grid[k+2]=g.soil;
  }
  bytes+=grid.byteLength;
  function mask(i,j){const a=Math.min(nx-2,Math.floor(i/step)),b=Math.min(ny-2,Math.floor(j/step)),u=i/step-a,v=j/step-b,k=(b*nx+a)*3,kx=k+3,ky=k+nx*3,kxy=ky+3;
   const q=n=>(grid[k+n]*(1-u)+grid[kx+n]*u)*(1-v)+(grid[ky+n]*(1-u)+grid[kxy+n]*u)*v;
   return {weight:q(0),moss:q(1),soil:q(2)};
  }
  for(let j=0;j<height;j++)for(let i=0;i<width;i++){
   const x=(x0+i+.5)/scale,y=(y0+j+.5)/scale,g=mask(i,j);if(g.weight<.002)continue;
   const k=(j*width+i)*4,old=[data[k],data[k+1],data[k+2]],lum=.2126*old[0]+.7152*old[1]+.0722*old[2],m=g.moss,s=g.soil;
   const weights=[(1-m)*(1-s),m*(1-s),s],parts=weights.map((_,n)=>sample(tex,n,x,y));
   const neutral=weights.reduce((a,b,n)=>a+b*mean[n],0),color=[0,0,0];
   for(let n=0;n<3;n++)for(let channel=0;channel<3;channel++)color[channel]+=parts[n][channel]*weights[n];
   // Preserve authored local shading but bring back actual stone/moss/earth color
   // and mid-scale texture from the original material atlas, not a blurry flat tint.
   for(let ch=0;ch<3;ch++){
    const tint=refine?([.93,1.065,.91][ch]):1;
    const rgb=(.62*color[ch]*clamp(lum/neutral,.70,1.40)+.38*color[ch])*tint;
    data[k+ch]=Math.round(clamp(old[ch]*(1-g.weight)+rgb*g.weight,0,255));
   }
   painted++;maxWeight=Math.max(maxWeight,g.weight);
  }
  c.putImageData(img,x0,y0);
 }
 return {painted,links:f.links.length,anchors:f.anchors.length,temporaryBytesUpper:bytes,maxWeight,ms:performance.now()-start,source:'existing terrain-albedo-atlas.jpg'};
}
