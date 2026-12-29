// F: individual rock supports, never a rectangular plinth pigment halo.
import {edgeBandClear} from './nature-edge-band.mjs';
import {planRuinFoundationContact} from './ruin-foundation-contact.mjs';
export const PIER_SUPPORTS=Object.freeze([[-1.20,-1.02,.62,.54],[1.23,-1.06,.60,.55],[1.23,1.01,.66,.53],[-1.17,1.05,.58,.51]]);
const sat=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),smooth=(a,b,v)=>{const t=sat((v-a)/(b-a));return t*t*(3-2*t)};
const hash=(x,y)=>{let h=Math.imul(x,374761393)^Math.imul(y,668265263)^826321;h=Math.imul(h^(h>>>13),1274126177);return ((h^(h>>>16))>>>0)/4294967295};
const noise=(x,y)=>{let i=Math.floor(x),j=Math.floor(y),u=smooth(0,1,x-i),v=smooth(0,1,y-j);return (hash(i,j)*(1-u)+hash(i+1,j)*u)*(1-v)+(hash(i,j+1)*(1-u)+hash(i+1,j+1)*u)*v};
const world=(p,u,z)=>({x:p.x+p.c*u+p.s*z,y:p.y-p.s*u+p.c*z});
const local=(p,x,y)=>({u:(x-p.x)*p.c-(y-p.y)*p.s,z:(x-p.x)*p.s+(y-p.y)*p.c});
export function planRuinPierContact(w,v,model){
 const p=planRuinFoundationContact(w,v,model);if(!p)return null;
 const scale=p.halfX/2.225;
 const supports=PIER_SUPPORTS.map(([cx,cz,rx,rz],k)=>{
  const u=cx*scale,z=cz*scale,polygon=Array.from({length:4},(_,j)=>{const a=.23+k*.83+j*Math.PI/2,wobble=1+.17*Math.sin(k*2.3+j*3.1);return [u+rx*scale*wobble*Math.cos(a),z+rz*scale*wobble*Math.sin(a)]});
  const dir=Math.atan2(z,u),shards=[];
  for(let j=0;j<4;j++){const a=dir+(j-1.5)*.58,r=10+hash(k,j)*6;shards.push({u:u+Math.cos(a)*r,z:z+Math.sin(a)*r,rx:2.2+hash(k+5,j)*3,rz:1.4+hash(k+7,j)*2,angle:a+.38})}
  return {id:k,u,z,...world(p,u,z),rx:rx*scale,rz:rz*scale,polygon,shards,dir}
 });
 return {...p,supports,shards:supports.flatMap(q=>q.shards),version:'ruin-pier-contact-v1'}
}
const empty={alpha:0,earth:0,moss:0,stone:0,contact:0,support:-1};
function safe(p,x,y,r){return Math.hypot(x-p.x,y-p.y)+r<=p.maxRadius&&edgeBandClear(p.w,p.v,{x,y,r})&&!(p.v.bridges||[]).some(b=>Math.hypot(x-b.x,y-b.y)<116+r)&&!p.w.river?.blocked?.(x,y)}
function sd(poly,u,z){let min=Infinity,inside=true;for(let i=0;i<poly.length;i++){const [x,y]=poly[i],[X,Y]=poly[(i+1)%poly.length],dx=X-x,dy=Y-y,t=sat(((u-x)*dx+(z-y)*dy)/(dx*dx+dy*dy||1));min=Math.min(min,Math.hypot(u-x-dx*t,z-y-dy*t));if(dx*(z-y)-dy*(u-x)<0)inside=false}return inside?-min:min}
export function pierContactField(p,x,y,pixelRadius=0){
 if(!p||!safe(p,x,y,pixelRadius))return empty;
 const {u,z}=local(p,x,y);if(Math.hypot(u,z)<8)return empty;let best=empty;
 for(const a of p.supports){const du=u-a.u,dz=z-a.z,r=Math.hypot(du,dz);if(r>25)continue;
  const n=noise(u/8,z/8),fine=noise(u/2.6,z/2.6),edge=sd(a.polygon,u,z),toward=(du*Math.cos(a.dir)+dz*Math.sin(a.dir))/(r||1);
  const reach=8+4*toward+4*n,mask=(1-smooth(reach*.49,reach,edge))*smooth(-7,-1,edge);if(mask<.002)continue;
  let chip=0;for(const b of a.shards){const dx=u-b.u,dz=z-b.z,c=Math.cos(b.angle),s=Math.sin(b.angle),i=(dx*c+dz*s)/b.rx,j=(-dx*s+dz*c)/b.rz;chip=Math.max(chip,1-smooth(.68,.99,Math.max(Math.abs(i)+Math.abs(j)*.22,Math.abs(j)+Math.abs(i)*.32)))}
  const contact=(1-smooth(0,4.6,Math.abs(edge)))*mask*(.38+.2*n);
  const earth=mask*(.48+.32*n),moss=mask*smooth(.18,.75,.45*n+.55*noise(u/18+a.id,z/16))*(.55+.39*fine)*(1-.8*chip),stone=mask*chip*(.67+.29*fine);
  const alpha=sat(Math.max(contact*.55,earth*.70,moss*.84,stone*.94));
  if(alpha>best.alpha)best={alpha,earth,moss,stone,contact,support:a.id}
 }
 return best
}
function tiles(atlas,ids){const c=document.createElement('canvas');c.width=96*ids.length;c.height=96;const g=c.getContext('2d',{willReadFrequently:true}),w=(atlas.naturalWidth||atlas.width)/4,h=(atlas.naturalHeight||atlas.height)/2;ids.forEach((i,j)=>g.drawImage(atlas,i%4*w+w*.05,Math.floor(i/4)*h+h*.05,w*.9,h*.9,j*96,0,96,96));return g.getImageData(0,0,c.width,96).data}
function sample(tex,num,i,x,z,p){const f=x=>{let a=((x%2)+2)%2;return Math.floor(sat(1-Math.abs(a-1),0,.999999)*96)};const u=f(x/p+i*.13),v=f(z/p-i*.23),k=(v*96*num+i*96+u)*4;return [tex[k],tex[k+1],tex[k+2]]}
export function paintRuinPierContact(canvas,w,v,model,stoneAtlas,terrainAtlas){
 const start=performance.now(),p=planRuinPierContact(w,v,model),empty={paintedPixels:0,maxRadius:72,patches:0,supports:0,shards:0,extraTextures:0,extraDraws:0,ms:0};if(!p||!canvas||!stoneAtlas||!terrainAtlas)return empty;
 const g=canvas.getContext('2d',{willReadFrequently:true}),sx=canvas.width/w.size,sy=canvas.height/w.size,ix=Math.max(0,Math.floor(p.bounds.minX*sx)),iy=Math.max(0,Math.floor(p.bounds.minY*sy)),width=Math.min(canvas.width-ix,Math.ceil(p.bounds.maxX*sx)-ix),height=Math.min(canvas.height-iy,Math.ceil(p.bounds.maxY*sy)-iy);
 const im=g.getImageData(ix,iy,width,height),data=im.data,terrain=tiles(terrainAtlas,[2,1]),stone=tiles(stoneAtlas,[4,5]),pixelR=.5*Math.hypot(1/sx,1/sy);let paintedPixels=0,maxChangedRadius=0;const supports=new Set();
 for(let j=0;j<height;j++)for(let i=0;i<width;i++){const x=(ix+i+.5)/sx,y=(iy+j+.5)/sy,q=pierContactField(p,x,y,pixelR);if(q.alpha<.002)continue;
  const {u,z}=local(p,x,y),k=(j*width+i)*4,e=sample(terrain,2,0,u,z,40),m=sample(terrain,2,1,u,z,27),a=sample(stone,2,noise(u/12,z/12)>.48?0:1,u,z,12),sum=q.earth+q.moss+q.stone||1,shadow=1-q.contact*.19;
  for(let c=0;c<3;c++){const rgb=(q.earth*e[c]+q.moss*m[c]+q.stone*a[c])/sum*shadow;data[k+c]=Math.round(sat(data[k+c]*(1-q.alpha)+rgb*q.alpha,0,255))}
  paintedPixels++;supports.add(q.support);maxChangedRadius=Math.max(maxChangedRadius,Math.hypot(x-p.x,y-p.y)+pixelR)
 }
 g.putImageData(im,ix,iy);return {version:p.version,paintedPixels,maxRadius:72,maxChangedRadius,bounds:p.bounds,patches:supports.size,supports:supports.size,supportProfiles:p.supports.map(q=>({id:q.id,x:q.x,y:q.y,rx:q.rx,rz:q.rz,polygon:q.polygon})),shards:p.shards.length,extraTextures:0,extraDraws:0,temporaryBytes:data.byteLength+terrain.byteLength+stone.byteLength,ms:performance.now()-start}
}
