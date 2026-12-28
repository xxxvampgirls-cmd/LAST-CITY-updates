// WorldArt QA v1: objective, reproducible diagnostic rules. No universal art
// rating, no simulation or render pipeline mutations. Review candidates are
// not automatic failures; only explicit cosmetic clearance violations fail.
export const RULESET=Object.freeze({
 version:'1.0.0',schema:1,grid:12,subsamples:5,repeatRadius:155,
 repeatCount:4,angleBin:Math.PI/12,ratioTolerance:2.15,
 emptyMax:.12,emptyEligibleMin:.45,smallPx:28,expensiveTris:300,
 highDetailMinSmall:.6,paletteMeanChroma:.25,paletteHueDispersion:.68
});
const prominent=/^(sakura|maple|pine|bamboo|crag|basalt|limestone|peak|house|merchant|inn|villa|forge|castle|shrine|ruin)/;
const exempt=/landmark|castle|shrine|peak/;
const D=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const median=a=>{const b=[...a].sort((a,b)=>a-b),n=b.length;return n?(b[(n-1)>>1]+b[n>>1])/2:0};
const pointSeg=(a,b,p)=>{const dx=b.x-a.x,dy=b.y-a.y,k=Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.y-a.y)*dy)/(dx*dx+dy*dy||1)));return D(p,{x:a.x+dx*k,y:a.y+dy*k})};
const lineDist=(lines,p)=>Math.min(Infinity,...(lines||[]).flatMap(line=>line.slice(1).map((b,i)=>pointSeg(line[i],b,p))));
const round=(a,n=3)=>Math.round(a*10**n)/10**n;
const finite=n=>Number.isFinite(n);
function hsv(r,g,b){r/=255;g/=255;b/=255;const mx=Math.max(r,g,b),mn=Math.min(r,g,b),d=mx-mn;let h=0;if(d>0)h=(mx===r?((g-b)/d+6)%6:mx===g?(b-r)/d+2:(r-g)/d+4)*Math.PI/3;return {h,s:mx?d/mx:0,l:.2126*r+.7152*g+.0722*b}}
function bankAt(s,p){if(!s.bank?.width||!Array.isArray(s.bank.values))return Infinity;const n=s.bank.width,i=Math.max(0,Math.min(n-1,Math.round(p.x/s.w.size*(n-1)))),j=Math.max(0,Math.min(n-1,Math.round(p.y/s.w.size*(n-1))));return Math.abs(s.bank.values[j*n+i])}
function eligible(s,p){
 const w=s.w;if(Math.min(p.x,p.y,w.size-p.x,w.size-p.y)<65||bankAt(s,p)<88)return false;
 if(lineDist(w.paths,p)<105||lineDist(w.cross,p)<58)return false;
 return [[w.bush,24],[w.bases,170],[w.towers,85],[w.camps,115],[w.bosses,155]].every(([ls,pad])=>(ls||[]).every(a=>D(a,p)>(a.r||0)+pad))
}
export function auditWorldArt(s){
 const w=s?.w,r=RULESET;if(!w||!finite(w.size)||w.size<=0||!Array.isArray(s.items))throw Error('Invalid world art snapshot');
 const items=s.items.filter(a=>finite(a.x)&&finite(a.y)&&finite(a.r)&&a.r>0&&finite(a.h)&&a.h>0);
 const inside=items.filter(a=>a.x>=0&&a.x<=w.size&&a.y>=0&&a.y<=w.size);
 const big=inside.filter(a=>prominent.test(a.key)&&!exempt.test(a.key)&&!a.decorative);
 const repeatGroups=[],seen=new Set();
 for(let i=0;i<big.length;i++){
  const a=big[i],near=big.filter(b=>a.key===b.key&&D(a,b)<=r.repeatRadius&&Math.abs(Math.log(a.h/b.h))<.16&&Math.abs(Math.log(a.r/b.r))<.16&&Math.abs(Math.atan2(Math.sin(a.angle-b.angle),Math.cos(a.angle-b.angle)))<=r.angleBin);
  if(near.length>=r.repeatCount){
   const id=near.map(b=>big.indexOf(b)).sort((a,b)=>a-b).join(',');if(seen.has(id))continue;seen.add(id);
   repeatGroups.push({key:a.key,x:round(a.x,1),y:round(a.y,1),count:near.length,reason:'same rendered key, similar height/radius/angle in local radius; review deliberate patterns'});
  }
 }
 const by=new Map();for(const a of big){if(!by.has(a.key))by.set(a.key,[]);by.get(a.key).push(a)}
 const proportionOutliers=[];for(const [key,list] of by){if(list.length<5)continue;const mid=median(list.map(a=>a.h/(2*a.r)));for(const a of list){const ratio=a.h/(2*a.r);if(ratio/mid>r.ratioTolerance||mid/ratio>r.ratioTolerance)proportionOutliers.push({key,x:round(a.x,1),y:round(a.y,1),h:round(a.h,1),ratio:round(ratio),assetMedian:round(mid)})}}
 const cells=[],emptyCandidates=[],paletteCandidates=[],n=r.grid,unit=w.size/n;
 const palette=s.palette;
 for(let iy=0;iy<n;iy++)for(let ix=0;ix<n;ix++){
  let walk=0,occupied=0;
  for(let sy=0;sy<r.subsamples;sy++)for(let sx=0;sx<r.subsamples;sx++){
   const p={x:(ix+(sx+.5)/r.subsamples)*unit,y:(iy+(sy+.5)/r.subsamples)*unit};if(!eligible(s,p))continue;walk++;
   if(inside.some(a=>D(a,p)<a.r+Math.min(20,a.h*.14)))occupied++;
  }
  const cell={ix,iy,x:round((ix+.5)*unit,1),y:round((iy+.5)*unit,1),eligible:round(walk/r.subsamples**2),coverage:walk?round(occupied/walk):null};
  if(cell.eligible>=r.emptyEligibleMin&&cell.coverage<r.emptyMax)emptyCandidates.push(cell);
  if(palette?.width>0&&palette.rgba?.length===palette.width**2*4){
   const size=palette.width,arr=[];for(let y=Math.floor(iy*size/n);y<Math.max(Math.floor((iy+1)*size/n),Math.floor(iy*size/n)+1);y++)for(let x=Math.floor(ix*size/n);x<Math.max(Math.floor((ix+1)*size/n),Math.floor(ix*size/n)+1);x++){
    if(x>=size||y>=size)continue;const off=(y*size+x)*4;arr.push(hsv(...palette.rgba.slice(off,off+3)))
   }
   if(arr.length){const sat=arr.reduce((v,a)=>v+a.s,0)/arr.length;const sum=arr.reduce((v,a)=>v+a.s,0)||1;const hx=arr.reduce((v,a)=>v+Math.cos(a.h)*a.s,0)/sum,hy=arr.reduce((v,a)=>v+Math.sin(a.h)*a.s,0)/sum;const dispersion=1-Math.hypot(hx,hy);
    cell.palette={meanSaturation:round(sat),hueDispersion:round(dispersion),luminance:round(arr.reduce((v,a)=>v+a.l,0)/arr.length)};
    if(cell.eligible>=r.emptyEligibleMin&&sat>r.paletteMeanChroma&&dispersion>r.paletteHueDispersion)paletteCandidates.push(cell)
   }
  }
  cells.push(cell);
 }
 const decor=items.filter(a=>a.decorative);
 const violations=decor.filter(a=>a.clear===false).map(a=>({key:a.key,x:round(a.x,1),y:round(a.y,1),r:round(a.r,1),h:round(a.h,1)}));
 const unknown=decor.filter(a=>typeof a.clear!=='boolean').length;
 const budgetCandidates=[],frameBudgets=[];
 for(const f of s.frames||[]){
  const costs=(f.batches||[]).map(b=>({...b,estimatedTriangles:b.visible*b.triangles})).sort((a,b)=>b.estimatedTriangles-a.estimatedTriangles);
  frameBudgets.push({label:f.label,draws:f.draws,triangles:f.triangles,topBatches:costs.slice(0,5)});
  for(const b of costs)if(b.visible>=4&&b.level<=1&&b.triangles>=r.expensiveTris&&b.small/b.visible>=r.highDetailMinSmall)budgetCandidates.push({frame:f.label,key:b.key,level:b.level,visible:b.visible,small:b.small,estimatedTriangles:b.estimatedTriangles,reason:'most instances small on screen while shared batch uses high LOD; investigate split overhead before changing'});
 }
 return {schema:r.schema,version:r.version,worldSize:w.size,counts:{items:items.length,inside:inside.length,prominent:big.length,decorative:decor.length},repeatGroups,proportionOutliers,emptyCandidates:emptyCandidates.sort((a,b)=>a.coverage-b.coverage||b.eligible-a.eligible),paletteCandidates,decorSafety:{checked:decor.length-unknown,unknown,violations},budgetCandidates,frameBudgets,cells,limitations:'Spatial, shape, baked-pigment and submission proxies, not visual scores or proof of bad art. Open combat space may be intentional; symmetry/asset repetition may be deliberate. Camera occlusion/lighting and real mobile GPU cost need independent review. Never auto-move objects.'};
}
export function compareAudits(a,b){if(a.schema!==b.schema||a.version!==b.version)throw Error('Audit versions differ');return {decorSafetyChange:b.decorSafety.violations.length-a.decorSafety.violations.length,emptyCandidateChange:b.emptyCandidates.length-a.emptyCandidates.length,repeatGroupChange:b.repeatGroups.length-a.repeatGroups.length,proportionCandidateChange:b.proportionOutliers.length-a.proportionOutliers.length,paletteChange:b.paletteCandidates.length-a.paletteCandidates.length,budgetCandidateChange:b.budgetCandidates.length-a.budgetCandidates.length}}
