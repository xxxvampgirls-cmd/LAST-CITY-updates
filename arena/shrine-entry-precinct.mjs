// One west shrine visual entrance intervention. Existing mirror, other
// precincts and authored world remain exact. Replaces old local giant pavers.
import {clearVillageGround} from './village-precinct.mjs';
import {paintPremiumVillageCourtyard as paintOld} from './village-courtyard-premium-mosaic.mjs';
const D=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),clamp=(t,a=0,b=1)=>Math.max(a,Math.min(b,t)),smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)};
export const SHRINE_ENTRY={anchor:{x:1090,y:743},threshold:{x:1070.31065,y:759.73363},outward:{x:-.762,y:.648},outerStep:{x:1062.823,y:766.105},root:{x:1062,y:771}};
export const SHRINE_ENTRY_MASK=[{x:1051,y:749},{x:1088,y:747},{x:1120,y:777},{x:1247,y:783},{x:1249,y:955},{x:1091,y:955},{x:1050,y:815}];
const entry=[SHRINE_ENTRY.outerStep,{x:1073,y:779},{x:1082,y:791},{x:1095,y:807},{x:1108,y:820},{x:1130,y:839},{x:1150,y:857},{x:1176,y:864}];
function segment(p,a,b){const dx=b.x-a.x,dy=b.y-a.y,t=clamp(((p.x-a.x)*dx+(p.y-a.y)*dy)/(dx*dx+dy*dy||1));return Math.hypot(p.x-a.x-t*dx,p.y-a.y-t*dy)}
function routeDist(p,points){let m=Infinity;for(let i=1;i<points.length;i++)m=Math.min(m,segment(p,points[i-1],points[i]));return m}
export function withinShrineEntryMask(p){let b=false;for(let i=0,j=SHRINE_ENTRY_MASK.length-1;i<SHRINE_ENTRY_MASK.length;j=i++){const a=SHRINE_ENTRY_MASK[i],c=SHRINE_ENTRY_MASK[j];if((a.y>p.y)!==(c.y>p.y)&&p.x<(c.x-a.x)*(p.y-a.y)/(c.y-a.y)+a.x)b=!b}return b}
const ownWorld=w=>({...w,rocks:(w.rocks||[]).filter(q=>D(q,SHRINE_ENTRY.anchor)>.001)});
function ownEntrance(p){const t=SHRINE_ENTRY.threshold,o=SHRINE_ENTRY.outward;return D(p,SHRINE_ENTRY.anchor)<61&&(p.x-t.x)*o.x+(p.y-t.y)*o.y>-2&&routeDist(p,entry.slice(0,5))<16}
export function clearShrineEntryPigment(w,v,p,r=0){if(!withinShrineEntryMask(p))return false;if(D(p,SHRINE_ENTRY.root)<4.5+r)return false;
 return clearVillageGround(ownEntrance(p)?ownWorld(w):w,v,p,r)
}
function valid(w,layout){return w.size===3000&&(w.index===undefined||w.index===0)&&(w.rocks||[]).some(a=>D(a,SHRINE_ENTRY.anchor)<.001)&&layout.some(a=>(a.asset??a.key)==='shrine'&&D(a,SHRINE_ENTRY.anchor)<.001)}
export function planShrineEntryPrecinct(w,v,layout,village){
 const out={version:'shrine-entry-precinct-v1',mask:SHRINE_ENTRY_MASK,bounds:{minX:1050,maxX:1249,minY:747,maxY:955},entry:SHRINE_ENTRY,routes:[],beds:[],hero:{x:1030,y:790},moved:0,added:0,layout,decor:village?.decor||[],oldVillage:village};
 if(!valid(w,layout)||!village?.focus||D(village.focus,{x:1176,y:864})>12)return out;
 // The entrance is only paint: existing stair handled by architecture. Preserve
 // the maple trunk/root and bend southeast before connecting the existing hub.
 out.routes=[{id:'doorway',primary:true,points:[...entry.slice(0,-1),village.focus]},...village.routes.filter(q=>q.asset!=='shrine').map((q,i)=>({id:'existing-ruin-approach-'+i,primary:false,points:q.points}))];
 out.beds=(village.groundPatches||[]).filter(a=>['bed','moss'].includes(a.kind)&&withinShrineEntryMask(a));
 return out;
}
function hash(x,y){let h=Math.imul(x|0,374761393)^Math.imul(y|0,668265263)^81719;h=Math.imul(h^(h>>>13),1274126177);return ((h^(h>>>16))>>>0)/4294967295}
function noise(x,y){const i=Math.floor(x),j=Math.floor(y),u=smooth(0,1,x-i),v=smooth(0,1,y-j);return (hash(i,j)*(1-u)+hash(i+1,j)*u)*(1-v)+(hash(i,j+1)*(1-u)+hash(i+1,j+1)*u)*v}
function atlasPixels(atlas,ids){const c=document.createElement('canvas');c.width=96*ids.length;c.height=96;const g=c.getContext('2d',{willReadFrequently:true}),w=(atlas.naturalWidth||atlas.width)/4,h=(atlas.naturalHeight||atlas.height)/2;ids.forEach((i,j)=>g.drawImage(atlas,i%4*w+w*.05,Math.floor(i/4)*h+h*.05,w*.9,h*.9,j*96,0,96,96));return g.getImageData(0,0,c.width,96).data}
function sample(tex,num,i,x,z,p){const f=x=>{const q=((x%2)+2)%2;return Math.floor(clamp(1-Math.abs(q-1),0,.999999)*96)},u=f(x/p+i*.13),v=f(z/p-i*.23),k=(v*96*num+i*96+u)*4;return [tex[k],tex[k+1],tex[k+2]]}
function bedField(p,b){const a=b.angle||0,c=Math.cos(a),s=Math.sin(a),dx=p.x-b.x,dy=p.y-b.y;return 1-smooth(.25,1,Math.hypot((dx*c+dy*s)/(b.rx||b.r),(-dx*s+dy*c)/(b.ry||b.r)))}
export function shrineEntryField(plan,p){let trail=0,stone=0,bed=0;
 const n=noise(p.x/8,p.y/9),f=noise(p.x/2.7,p.y/3.2);
 for(const q of plan.routes){const d=routeDist(p,q.points),width=q.primary?10.8:7.2,alpha=1-smooth(width*.45,width,d+(n-.5)*3.8);trail=Math.max(trail,alpha);stone=Math.max(stone,alpha*(q.primary?1:.68))}
 for(const b of plan.beds)bed=Math.max(bed,bedField(p,b));
 // Deliberately a small irregular worn threshold apron, not the old 150x150
 // giant grey court. Pavers 4-10 world units; mixed dirt/moss in missing gaps.
 const hub=plan.routes[0]?.points.at(-1);if(hub){const d=Math.hypot((p.x-hub.x)/17,(p.y-hub.y)/12),a=1-smooth(.22,1,d+(n-.5)*.26);trail=Math.max(trail,a*.9);stone=Math.max(stone,a)}
 const rootFade=smooth(4.5,11,D(p,SHRINE_ENTRY.root));
 return {trail:trail*rootFade,stone:stone*rootFade,bed:bed*(1-trail*.75),fine:f,coarse:n};
}
function paver(p){const pitch=10,ix=Math.floor(p.x/pitch),iy=Math.floor(p.y/pitch);let best=Infinity,second=Infinity,choice=0;
 for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){const x=ix+i,y=iy+j,px=(x+.18+.64*hash(x+17,y))*pitch,py=(y+.18+.64*hash(x,y+92))*pitch,d=Math.hypot(p.x-px,p.y-py);if(d<best){second=best;best=d;choice=hash(x-31,y+57)}else if(d<second)second=d}
 return {alpha:choice<.16?0:smooth(.7,2.0,second-best)*(1-smooth(4.8,6.7,best)),choice};
}
// Single replacement of old painter: existing painter called once with a
// canvas clip that excludes only canonical west mask; mirrored side untouched.
// Then new atlas pigment baked only inside the polygon, strict per-pixel guard.
export function paintShrineEntryPrecinct(canvas,w,v,plan,stoneAtlas,terrainAtlas,clear=clearVillageGround){
 if(!plan?.routes?.length)return paintOld(canvas,w,v,plan.oldVillage,stoneAtlas,terrainAtlas,clear);
 const start=performance.now(),g=canvas.getContext('2d',{willReadFrequently:true}),sx=canvas.width/w.size,sy=canvas.height/w.size;
 g.save();g.setTransform(1,0,0,1,0,0);g.beginPath();g.rect(0,0,canvas.width,canvas.height);
 // Pixel-aligned row strips make the canonical replacement exact at mask
 // edges, without antialias leakage into otherwise unchanged neighboring pixels.
 const m=plan.bounds;for(let j=Math.floor(m.minY*sy);j<Math.ceil(m.maxY*sy);j++){let from=-1;for(let i=Math.floor(m.minX*sx);i<=Math.ceil(m.maxX*sx);i++){const inside=i<Math.ceil(m.maxX*sx)&&withinShrineEntryMask({x:(i+.5)/sx,y:(j+.5)/sy});if(inside&&from<0)from=i;if(!inside&&from>=0){g.rect(from,j,i-from,1);from=-1}}}
 g.clip('evenodd');
 const legacy=paintOld(canvas,w,v,plan.oldVillage,stoneAtlas,terrainAtlas,clear);g.restore();
 const b=plan.bounds,ix=Math.floor(b.minX*sx),iy=Math.floor(b.minY*sy),width=Math.ceil(b.maxX*sx)-ix,height=Math.ceil(b.maxY*sy)-iy,im=g.getImageData(ix,iy,width,height),data=im.data,terrain=atlasPixels(terrainAtlas,[1,2,4]),rock=atlasPixels(stoneAtlas,[3,4,5]),px=.5*Math.hypot(1/sx,1/sy);let painted=0,paved=0,plantBed=0,maxAlpha=0;
 for(let j=0;j<height;j++)for(let i=0;i<width;i++){
  const p={x:(ix+i+.5)/sx,y:(iy+j+.5)/sy};if(!withinShrineEntryMask(p))continue;const f=shrineEntryField(plan,p);if(Math.max(f.trail,f.bed)<.015||!clearShrineEntryPigment(w,v,p,px))continue;
  const {x,y}=p,k=(j*width+i)*4,moss=sample(terrain,3,0,x,y,15),earth=sample(terrain,3,1,x,y,18),grit=sample(terrain,3,2,x,y,13),q=paver(p),stone=sample(rock,3,Math.floor(q.choice*3),x,y,10),sw=f.stone*q.alpha*(.70+.21*f.fine),mw=f.bed*.83+(1-f.trail)*.12,ew=(1-sw)*(.65+.15*f.coarse),gw=Math.max(0,1-sw-ew),alpha=clamp(Math.max(f.trail*.86,f.bed*.64),0,.92);
  for(let c=0;c<3;c++){const base=earth[c]*ew+grit[c]*gw+stone[c]*sw,value=base*(1-mw)+moss[c]*mw;data[k+c]=Math.round(clamp(data[k+c]*(1-alpha)+value*alpha,0,255))}
  painted++;if(sw>.25)paved++;if(f.bed>.18)plantBed++;maxAlpha=Math.max(maxAlpha,alpha);
 }
 g.putImageData(im,ix,iy);
 return {version:plan.version,bounds:plan.bounds,mask:plan.mask,paintedPixels:painted,pavedPixels:paved,bedPixels:plantBed,maxAlpha,oldPainterClipped:true,mirrorPreserved:true,moved:0,added:0,legacy,extraTextures:0,extraDraws:0,temporaryBytes:data.byteLength+terrain.byteLength+rock.byteLength,ms:performance.now()-start};
}
