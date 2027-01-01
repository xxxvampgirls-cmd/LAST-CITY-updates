// C: one coherent geological quarry and a small relic built out of the
// original stone retaining base, approved existing lantern and ore source.
import {quarryAnchorPlan,textureQuarryTrim,registerQuarryKit} from './quarry-world-kit.mjs?v=1';
import {mergeShoals} from './river-shoal-kit.mjs?v=1';
import {buildMineralOutcrop} from './mineral-outcrop.mjs?v=1';
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),TAU=Math.PI*2,rng=seed=>()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
export function coherentQuarryFloor(d){
 const uvs=Array.from(d.uvs),colors=Array.from(d.colors);
 for(let i=0;i<uvs.length;i+=2){const u=uvs[i]*4,v=(1-uvs[i+1])*2,col=clamp(Math.floor(u),0,3),row=clamp(Math.floor(v),0,1),tile=col+row*4;
  // Cultivated slate with a few lichen-weathered blocks; not a random mosaic.
  const newTile=[0,1,1,3,1,5,6,7][tile],gain=tile===0?.92:.72;
  uvs[i]=(newTile%4+.5+(u-col-.5)*gain)/4;uvs[i+1]=1-(Math.floor(newTile/4)+.5+(v-row-.5)*gain)/2;
  const j=i/2*4,base=tile===0?.94:1;
  colors[j]=clamp(colors[j]*base*1.04);colors[j+1]=clamp(colors[j+1]*base);colors[j+2]=clamp(colors[j+2]*base*.95);
 }
 return {...d,uvs,colors};
}
export function quarryLandmarkPlan(actor,anchor,height,{naturalOre=false}={}){
 const p=actor.home??actor,a=Math.atan2(p.y-anchor.y,p.x-anchor.x),co=Math.cos(a),si=Math.sin(a),r=anchor.r,k=r/34,land=height(anchor.x,anchor.y);
 function pos(u,v,y,rad,h,kind,angle){return {x:anchor.x+(u*co-v*si)*k,z:anchor.y+(u*si+v*co)*k,y,radius:rad*k,height:h*k,kind,angle:a+angle,squash:.88,tint:1.03}}
 // Original tier top is 13*k*1.37. Actual lantern scaled inside the tier.
 const lamp=pos(-2,0,land+13*k*1.37,6.6,23.8,'lamp',0);
 if(naturalOre){
  const rooted=(u,v,rad,h,angle)=>{const q=pos(u,v,0,rad,h,'ore',angle);return {...q,y:height(q.x,q.z)-.6*k}};
  // The old ore props were perched on terraces and carried their own pedestals.
  // Instead grow asymmetric clusters inside the original reserved quarry-rock footprint.
  return [lamp,rooted(18,11,10,12,.85),rooted(-17,-12,9,9,-.63)];
 }
 return [lamp,pos(10,13,land+9*k,7.6,15.5,'ore',.85),pos(-12,-10,land+5.5*k,7.5,13,'ore',-.63)]
}
export function trimToRetainingBase(full,base){
 const baseN=base.positions.length/3,n=Math.min(full.positions.length/3,baseN+80);const indices=[];
 for(let i=0;i<full.indices.length;i+=3){const tri=Array.from(full.indices.slice(i,i+3));if(tri.length===3&&tri.every(k=>k<n))indices.push(...tri)}
 const d={positions:Array.from(full.positions.slice(0,n*3)),normals:Array.from(full.normals.slice(0,n*3)),colors:Array.from(full.colors.slice(0,n*4)),indices};
 // Correct normals on the four original retaining tiers if sides face inward.
 const P=d.positions,N=d.normals;
 for(let b=baseN;b+20<=n;b+=20){const center=[0,0];for(let j=0;j<4;j++){center[0]+=P[(b+j)*3]/4;center[1]+=P[(b+j)*3+2]/4}
  for(let j=0;j<20;j+=4){const i=b+j;if(!j){for(let k=0;k<4;k++)N.splice((i+k)*3,3,0,1,0);continue}
   let cx=0,cz=0;for(let k=0;k<4;k++){cx+=P[(i+k)*3]/4;cz+=P[(i+k)*3+2]/4}
   const nx=N[i*3],nz=N[i*3+2];if(nx*(cx-center[0])+nz*(cz-center[1])<0)for(let k=0;k<12;k++)N[i*3+k]*=-1;
  }
 }
 return d;
}
export function neutralSource(asset){
 const d=asset.data,colors=Array.from(d.colors??Array(d.positions.length/3*4).fill(1)),uvs=[];
 for(let i=0;i<d.positions.length/3;i++){uvs.push(.875,.25);for(let k=0;k<3;k++)colors[i*4+k]=clamp(colors[i*4+k]*1.82)}
 return {data:{...d,uvs,colors},lods:asset.lods};
}
function append(a,b){const n=a.positions.length/3;return {positions:[...a.positions,...b.positions],normals:[...a.normals,...b.normals],colors:[...a.colors,...b.colors],uvs:[...a.uvs,...b.uvs],indices:[...a.indices,...b.indices.map(i=>i+n)]}}
export function buildQuarryLandmark(full,base,actor,anchor,height,kit,{naturalOre=false}={}){
 const retain=textureQuarryTrim(trimToRetainingBase(full,base));
 const stonePlan=quarryAnchorPlan(actor,anchor,height).map((p,i)=>({...p,height:p.height*(i===0?.88:.94)})),rocks=mergeShoals(stonePlan,kit.art);
 const candidate=naturalOre?buildMineralOutcrop('quarry',kit.art.ore.data):null,active=!!candidate?.ok;
 let ore=neutralSource(kit.art.ore);
 if(active){
  const d=candidate.data,uvs=[],colors=Array.from(d.colors);
  for(let i=0;i<d.positions.length/3;i++){uvs.push(.875,.25);for(let c=0;c<3;c++)colors[i*4+c]=clamp(colors[i*4+c]*1.25)}
  ore={data:{...d,uvs,colors},lods:[d.indices]};
 }
 const plan=quarryLandmarkPlan(actor,anchor,height,{naturalOre:active}),art={lamp:neutralSource(kit.art.lamp),ore},props=mergeShoals(plan,art);
 return {geometry:append(append(retain,rocks),props),plan:stonePlan,landmarkPlan:plan,rockTriangles:rocks.indices.length/3,propTriangles:props.indices.length/3,retainedTriangles:retain.indices.length/3,...(naturalOre?{naturalOre:{active,report:candidate?.report??null,reason:candidate?.reason??null}}:{})};
}
const pathDist=(p,line)=>{let best=Infinity;for(let i=1;i<line.length;i++){const a=line[i-1],b=line[i],dx=b.x-a.x,dz=b.y-a.y,t=clamp(((p.x-a.x)*dx+(p.z-a.y)*dz)/(dx*dx+dz*dz||1));best=Math.min(best,Math.hypot(p.x-a.x-t*dx,p.z-a.y-t*dz))}return best};
export function planQuarryTerrace(w,v,actor,anchor){
 const p=actor.home??actor,dx=anchor.x-p.x,dz=anchor.y-p.y,L=Math.hypot(dx,dz);if(!L||w.index!==0||L>245)return [];
 const ux=dx/L,uz=dz/L,out=[];
 for(const [t,side,size,tile] of [[.38,-12,28,5],[.58,13,32,1],[.75,-10,28,4],[.87,15,22,5]]){
  const x=p.x+dx*t-uz*side,z=p.y+dz*t+ux*side;let q=null;
  for(let r=size;r>=16;r-=4){const b={x,z,r,angle:Math.atan2(uz,ux)+.25*side/12,tile};
   if((w.paths||[]).some(l=>pathDist(b,l)<28+r)||(w.cross||[]).some(l=>pathDist(b,l)<16+r))continue;
   if((w.bush||[]).some(y=>Math.hypot(x-y.x,z-y.y)<(y.r||0)+r+4))continue;
   if((w.towers||[]).some(y=>Math.hypot(x-y.x,z-y.y)<38+r)||(w.bases||[]).some(y=>Math.hypot(x-y.x,z-y.y)<100+r))continue;
   if(Array.from({length:12},(_,i)=>i*TAU/12).some(theta=>{const xx=x+r*Math.cos(theta),zz=z+r*Math.sin(theta);return w.river?.blocked?.(xx,zz)||Math.abs(v.bank(xx,zz))<52}))continue;
   q=b;break;
  }
  if(q)out.push(q);
 }
 return out;
}
export function paintQuarryTerrace(canvas,w,v,pairs,atlas){
 const start=performance.now(),g=canvas.getContext('2d'),stamp=document.createElement('canvas');stamp.width=stamp.height=128;const ctx=stamp.getContext('2d'),plan=pairs.flatMap(({actor,anchor})=>planQuarryTerrace(w,v,actor,anchor));g.save();g.setTransform(canvas.width/w.size,0,0,canvas.height/w.size,0,0);
 for(const [i,a] of plan.entries()){const rr=rng(93177+i*19),col=a.tile%4,row=Math.floor(a.tile/4),sz=160+rr()*48,ox=col*256+12+rr()*(230-sz),oy=row*256+12+rr()*(230-sz);
  ctx.clearRect(0,0,128,128);ctx.globalCompositeOperation='source-over';ctx.drawImage(atlas,ox,oy,sz,sz,0,0,128,128);
  // Broad irregular polished/silted patch: jittered silhouette, radial falloff
  // keeps it a geological exposed shelf, not a rectangular fake path.
  ctx.globalCompositeOperation='destination-in';const radial=ctx.createRadialGradient(58,62,19,64,64,64);radial.addColorStop(0,'rgba(0,0,0,.96)');radial.addColorStop(.58,'rgba(0,0,0,.83)');radial.addColorStop(1,'rgba(0,0,0,0)');ctx.fillStyle=radial;ctx.fillRect(0,0,128,128);ctx.globalCompositeOperation='source-over';
  g.save();g.translate(a.x,a.z);g.rotate(a.angle);g.globalAlpha=.87;g.drawImage(stamp,-a.r,-a.r*.79,a.r*2,a.r*1.58);g.restore();
 }
 g.restore();return {patches:plan.length,plan,temporaryBytes:128*128*4,ms:performance.now()-start};
}
