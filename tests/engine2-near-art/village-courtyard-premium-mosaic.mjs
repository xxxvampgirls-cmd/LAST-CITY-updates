// Contiguous worn Japanese stone court: CPU bake into existing terrain canvas.
// One locally masked Voronoi tiling; no new runtime texture, pass or geometry.
import {paintPremiumVillageCourtyard as paintGround,safeEllipse,mirrorPatch,atlasCrop} from './village-courtyard-premium-paint.mjs';
const rng=n=>()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296);
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export function mosaicBounds(patches){return {minX:Math.floor(Math.min(...patches.map(p=>p.x-p.r))),minY:Math.floor(Math.min(...patches.map(p=>p.y-p.r))),maxX:Math.ceil(Math.max(...patches.map(p=>p.x+p.r))),maxY:Math.ceil(Math.max(...patches.map(p=>p.y+p.r)))}}
export function polygonArea(p){let a=0;for(let i=0;i<p.length;i++){let [x,y]=p[i],[u,v]=p[(i+1)%p.length];a+=x*v-y*u}return Math.abs(a)*.5}
function halfplane(poly,nx,ny,k){
 const out=[];for(let j=0;j<poly.length;j++){const a=poly[j],b=poly[(j+1)%poly.length],da=nx*a[0]+ny*a[1]-k,db=nx*b[0]+ny*b[1]-k;
  if(da<=0)out.push(a);if((da<=0)!==(db<=0)){const t=da/(da-db);out.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]);}
 }return out;
}
export function mosaicCells(bounds,pitch=19,seed=39451){
 const rng2=rng(seed),seeds=[],{minX,minY,maxX,maxY}=bounds,nx=Math.ceil((maxX-minX)/pitch)+2,ny=Math.ceil((maxY-minY)/pitch)+2;
 for(let j=-1;j<ny-1;j++)for(let i=-1;i<nx-1;i++){const x=minX+(i+.5+(rng2()-.5)*.65)*pitch,y=minY+(j+.5+(rng2()-.5)*.65)*pitch;seeds.push({x,y,i,j,seed:Math.floor(rng2()*1e9)})}
 const cells=[];for(const a of seeds){
  let points=[[minX,minY],[maxX,minY],[maxX,maxY],[minX,maxY]];
  // Cells are clipped against every seed; bounded local precinct only.
  for(const b of seeds){if(a===b||points.length===0)continue;let dx=b.x-a.x,dy=b.y-a.y,k=(b.x*b.x+b.y*b.y-a.x*a.x-a.y*a.y)/2;points=halfplane(points,dx,dy,k);}
  if(points.length>=3&&polygonArea(points)>1e-7)cells.push({...a,points});
 }return cells;
}
export function pointInPatch(p,x,y){const q=safeEllipse(p);if(!q)return false;const dx=x-q.x,dy=y-q.y,a=q.angle,c=Math.cos(a),s=Math.sin(a);return ((dx*c+dy*s)/q.rx)**2+((-dx*s+dy*c)/q.ry)**2<=1}
export function mosaicPlan(w,v,plan,clear){
 const allowed=(p)=>{const q=safeEllipse(p);return q&&clear(w,v,q,q.r)&&clear(w,v,mirrorPatch(q,w.size),q.r)?q:null};
 const valid=(plan.groundPatches||[]).map(allowed).filter(Boolean);
 return {paving:valid.filter(q=>q.kind==='walk'||q.kind==='court'),beds:valid.filter(q=>q.kind==='bed'||q.kind==='moss')};
}
function path(g,points){g.beginPath();points.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath()}
function gradientDisc(g,p,alpha=1){
 g.save();g.translate(p.x,p.y);g.rotate(p.angle);g.scale(p.rx,p.ry);
 const f=g.createRadialGradient(0,0,0,0,0,.985);
 // Flat opaque interior with soft irregular patch-edge connectivity.
 f.addColorStop(0,'rgba(0,0,0,'+alpha+')');f.addColorStop(.67,'rgba(0,0,0,'+alpha+')');f.addColorStop(.83,'rgba(0,0,0,'+alpha*.74+')');f.addColorStop(1,'rgba(0,0,0,0)');
 g.fillStyle=f;g.fillRect(-1,-1,2,2);g.restore();
}
export function paintPremiumVillageMosaic(canvas,w,v,plan,stoneAtlas,terrainAtlas,clear){
 const empty={patches:0,stones:0,mosaicCells:0,ms:0};
 if(!canvas||!w||!plan?.groundPatches||!stoneAtlas||!terrainAtlas||typeof clear!=='function')return empty;
 const start=performance.now(),S=w.size,{paving,beds}=mosaicPlan(w,v,plan,clear);
 if(!paving.length)return empty;
 const base=paintGround(canvas,w,v,{...plan,stones:[]},stoneAtlas,terrainAtlas,clear);
 const b=mosaicBounds(paving),W=b.maxX-b.minX,H=b.maxY-b.minY,scale=clamp(canvas.width/S*1.35,1.3,2.2);
 const make=()=>{const c=document.createElement('canvas');c.width=Math.ceil(W*scale);c.height=Math.ceil(H*scale);const g=c.getContext('2d');g.setTransform(scale,0,0,scale,-b.minX*scale,-b.minY*scale);return [c,g]};
 const [layer,g]=make(),[mask,m]=make();
 for(const p of paving)gradientDisc(m,p);
 m.globalCompositeOperation='destination-out';for(const p of beds)gradientDisc(m,p,.83);
 m.globalCompositeOperation='source-over';
 // Build a contiguous moss-lined bedding; texture behind the cells reads as
 // actual seams instead of isolated circular stones on plain soil.
 g.fillStyle='#565846';g.fillRect(b.minX,b.minY,W,H);
 const [tw,th]=[terrainAtlas.naturalWidth||terrainAtlas.width,terrainAtlas.naturalHeight||terrainAtlas.height];
 const seam=atlasCrop(151,1,tw,th);g.globalAlpha=.50;
 g.drawImage(terrainAtlas,seam.x,seam.y,seam.w,seam.h,b.minX,b.minY,W,H);g.globalAlpha=1;
 const [sw,sh]=[stoneAtlas.naturalWidth||stoneAtlas.width,stoneAtlas.naturalHeight||stoneAtlas.height];
 const cells=mosaicCells(b,20,8413);let count=0;
 for(const cell of cells){
  const rand=rng(cell.seed),pts=cell.points,a=polygonArea(pts);
  // Small edge fragments fade away in the mask; weathered missing flagstones
  // expose moss and packed soil at a few deterministic locations.
  if(a<9||rand()<.055)continue;
  const cx=pts.reduce((s,p)=>s+p[0],0)/pts.length,cy=pts.reduce((s,p)=>s+p[1],0)/pts.length;
  if(!paving.some(p=>pointInPatch(p,cx,cy)||pts.some(([x,y])=>pointInPatch(p,x,y))))continue;
  const gap=.91+rand()*.045,poly=pts.map(([x,y])=>[cx+(x-cx)*gap,cy+(y-cy)*gap]);
  const x0=Math.min(...poly.map(p=>p[0])),y0=Math.min(...poly.map(p=>p[1])),x1=Math.max(...poly.map(p=>p[0])),y1=Math.max(...poly.map(p=>p[1]));
  // One authentic source stone tile, varied source crop and muted warm pigment.
  const pick=rand(),tile=pick<.47?3:pick<.81?4:5,src=atlasCrop(cell.seed,tile,sw,sh);
  g.save();path(g,poly);g.clip();
  const r=rand()*Math.PI*2,size=Math.hypot(x1-x0,y1-y0)*1.12;g.save();g.translate(cx,cy);g.rotate(r);
  g.drawImage(stoneAtlas,src.x,src.y,src.w,src.h,-size/2,-size/2,size,size);g.restore();
  g.fillStyle=pick<.47?'rgba(129,118,93,.23)':'rgba(125,106,77,.19)';g.fillRect(x0,y0,x1-x0,y1-y0);
  // Thin cut edge contrast rather than black grout; small moss growth runs
  // along the seam and does not hide stone's visible roughness.
  g.strokeStyle='rgba(224,216,192,.29)';g.lineWidth=.85;path(g,poly);g.stroke();
  if(rand()<.33){g.strokeStyle='rgba(65,58,48,.20)';g.lineWidth=.65;g.beginPath();g.moveTo(cx-8,cy-4);g.lineTo(cx-2,cy+1);g.lineTo(cx+2,cy-1);g.lineTo(cx+7,cy+4);g.stroke()}
  if(rand()<.36){g.strokeStyle='rgba(69,85,44,.34)';g.lineWidth=1.3;const i=Math.floor(rand()*poly.length);g.beginPath();g.moveTo(...poly[i]);g.lineTo(...poly[(i+1)%poly.length]);g.stroke()}
  g.restore();count++;
 }
 // Mask texture in local pixel coordinates after all cells; no layer data
 // beyond safe union and no shadow/paint beyond bed protection.
 g.save();g.setTransform(1,0,0,1,0,0);g.globalCompositeOperation='destination-in';g.drawImage(mask,0,0);g.restore();
 const dst=canvas.getContext('2d');dst.save();dst.setTransform(canvas.width/S,0,0,canvas.height/S,0,0);dst.globalAlpha=.94;
 dst.drawImage(layer,b.minX,b.minY,W,H);dst.translate(S,S);dst.rotate(Math.PI);dst.drawImage(layer,b.minX,b.minY,W,H);dst.restore();
 return {...base,stones:count*2,mosaicCells:count*2,temporaryBytes:(layer.width*layer.height+mask.width*mask.height)*4+(base.temporaryBytes||0),ms:performance.now()-start};
}
export const paintPremiumVillageCourtyard=paintPremiumVillageMosaic;
