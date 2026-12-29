// LIVING NATURE — four actual Sakura reference trees, rooted from existing
// model vertices and transforms. No new tree meshes, authored coordinates,
// navigation/collision, bed/platform shapes, or propagation across the map.
import {edgeBandClear} from './nature-edge-band.mjs';
export const TREE_REFERENCE_TARGETS=[
 {species:'sakura',key:'sakura-landmark',x:1047.4931018714735,y:2279.8348831050707},
 {species:'maple',key:'maple-rich',x:1806.7416231989412,y:710.3850865742131},
 {species:'pine',key:'pine',x:1906.3022747541258,y:722.9377120634128},
 {species:'bamboo',key:'bamboo',x:1160.7014694024738,y:2323.4606372783905}
];
const d=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const near=(p,a)=>a.reduce((q,b)=>!q||d(p,b)<d(p,q)?b:q,null);
const same=(a,b)=>d(a,b)<.001;
function bounds(data){if(data.bounds)return data.bounds;const a=[Infinity,Infinity,Infinity],b=[-Infinity,-Infinity,-Infinity];for(let i=0;i<data.positions.length;i++){const j=i%3;a[j]=Math.min(a[j],data.positions[i]);b[j]=Math.max(b[j],data.positions[i])}return [a,b]}
export function treeMatrix(v,model,data){
 if(model.matrix?.length===16)return Array.from(model.matrix);
 const b=bounds(data),h=b[1][1]-b[0][1],span=Math.max(b[1][0]-b[0][0],b[1][2]-b[0][2]),cx=(b[0][0]+b[1][0])*.5,cz=(b[0][2]+b[1][2])*.5,c=Math.cos(model.angle||0),s=Math.sin(model.angle||0);
 const rendered=Number.isFinite(model.authoredRadius)&&Number.isFinite(model.h),scale=rendered?model.r*2/span:Math.min(model.height/h,model.r*2.08/span),sx=model.sx||scale,sy=rendered?model.h/h:(model.sy||Math.min(model.height/h,scale*1.34)),sz=model.sz||scale;
 const ground=model.renderGround??model.base??v.land(model.x,model.y),baseY=ground-b[0][1]*sy-(model.base==null?.45:0);
 return [sx*c,0,-sx*s,0,0,sy,0,0,sz*s,0,sz*c,0,model.x-cx*sx*c-cz*sz*s,baseY,model.y+cx*sx*s-cz*sz*c,1]
}
export function clearTreeGround(w,v,p,r,site){
 if(!site||!Number.isFinite(p.x+p.y+r)||r<0||d(p,site)+r>site.radius+10)return false;
 // Root paint can pass beneath the exact existing rock which already carries
 // this tree. Do not remove any other blocker/cover or change actual collision.
 const rocks=(w.rocks||[]).filter(a=>!site.anchor||!same(a,site.anchor));
 if(!edgeBandClear({...w,rocks},v,{...p,r}))return false;
 return !(v.bridges||[]).some(a=>d(a,p)<116+r)&&!w.river?.blocked?.(p.x,p.y)
}
function rootsFor(w,v,site,mesh,matrix){
 const p=mesh.positions,b=bounds(mesh),y0=b[0][1],h=b[1][1]-y0,cx=(b[0][0]+b[1][0])*.5,cz=(b[0][2]+b[1][2])*.5,candidates=[],seen=new Set();
 for(let i=0;i<p.length;i+=3){const x=p[i],y=p[i+1],z=p[i+2];if(y-y0>h*(site.species==='bamboo'?.018:.055))continue;
  const key=x.toFixed(4)+','+z.toFixed(4);if(seen.has(key))continue;seen.add(key);
  const worldX=matrix[0]*x+matrix[8]*z+matrix[12],worldY=matrix[5]*y+matrix[13],worldZ=matrix[2]*x+matrix[10]*z+matrix[14],terrainY=v.land(worldX,worldZ),gap=worldY-terrainY,radial=Math.hypot(worldX-site.x,worldZ-site.y);
  // Root base/source tip is real. Avoid drawing contact under a dangling
  // model tip or an entirely buried one; report the gap for native QA.
  if(!Number.isFinite(gap)||gap>6||gap<-5||radial<.75)continue;
  const q={x:worldX,y:worldZ,worldY,terrainY,gap,localX:x,localY:y,localZ:z,sourceIndex:i/3,radial};if(!clearTreeGround(w,v,q,3,site))continue;
  q.score=radial*.85-Math.abs(gap)*.8-(y-y0)*matrix[5]*.35;candidates.push(q)
 }
 candidates.sort((a,b)=>b.score-a.score||a.sourceIndex-b.sourceIndex);
 const roots=[],count=site.species==='bamboo'?5:site.species==='sakura'?6:5;
 for(const a of candidates){
  if(roots.length>=count)break;if(roots.some(q=>d(a,q)<(site.species==='bamboo'?3.5:4.5)))continue;
  const angle=Math.atan2(a.y-site.y,a.x-site.x);
  if(site.species!=='bamboo'&&roots.some(q=>Math.cos(angle-q.angle)>.92))continue;
  const r=clamp(a.radial*.3+3,4,8);let rr=r;while(rr>2.5&&!clearTreeGround(w,v,a,rr,site))rr-=.5;if(rr<2.5)continue;
  roots.push({...a,angle,radius:rr,contactRadius:rr});
 }
 return roots
}
function patchKind(species,i){return {sakura:['petals','moss','earth','petals','moss','petals'],maple:['leaves','earth','moss','leaves','moss'],pine:['needles','earth','moss','needles','earth'],bamboo:['litter','moss','earth','litter','moss']}[species][i%5]}
export function planTreeGroundIntegration(w,v,layout,decor,art){
 const result={version:'tree-ground-integration-v1',layout:layout.slice(),decor:decor.slice(),sites:[],patches:[],moved:0,failed:[]};if(w.size!==3000||w.index!==undefined&&w.index!==0)return result;
 for(const target of TREE_REFERENCE_TARGETS){
  const model=layout.find(q=>same(q,target)&&[target.key,target.species].includes(q.key??q.asset));const mesh=art[target.key]?.data||art[target.key];
  if(!model||!mesh?.positions){result.failed.push({species:target.species,reason:'exact source model or pack data unavailable'});continue}
  const matrix=treeMatrix(v,model,mesh),b=bounds(mesh),span=Math.max(b[1][0]-b[0][0],b[1][2]-b[0][2]),scale=Math.hypot(matrix[0],matrix[2]),radius=span*scale*.5,anchor=near(model,w.rocks||[]);
  const site={species:target.species,key:target.key,x:model.x,y:model.y,radius,angle:model.angle,seed:Math.round(model.x*71+model.y*31),matrix,anchor:anchor&&d(model,anchor)<=anchor.r?anchor:null,roots:[],patches:[],existingPlants:[]};
  site.roots=rootsFor(w,v,site,mesh,matrix);
  if(site.roots.length<2){result.failed.push({species:target.species,reason:'fewer than two real near-ground legal roots',roots:site.roots.length});continue}
  // Narrow root-shaped texture strips, each centered on an actual source
  // projection. No circular bed, no fabricated root anchors. Root-directed
  // asymmetry comes from source geometry; species determines litter material.
  for(let i=0;i<site.roots.length;i++){
   const root=site.roots[i],r=root.contactRadius,angle=root.angle+(site.species==='bamboo'?.6:0);
   const q={x:root.x,y:root.y,r,rx:r,ry:r*(site.species==='bamboo'?.63:.42+(i%3)*.11),angle,kind:patchKind(site.species,i),seed:(site.seed+i*713)>>>0,species:site.species,sourceIndex:root.sourceIndex};
   if(clearTreeGround(w,v,q,r,site)){site.patches.push(q);result.patches.push(q)}
  }
  // Preserve F030 donor positions and paired totals: use existing nearby
  // grass/flower shapes as the actual environment reference, not added clones.
  for(let i=0;i<decor.length;i++){const p=decor[i],key=p.asset??p.key;if(!['grass','flower'].includes(key)||d(site,p)>site.radius+45||!edgeBandClear(w,v,{...p,r:p.r+2}))continue;
   const root=near(p,site.roots);if(root&&d(root,p)<48)site.existingPlants.push({index:i,asset:key,x:p.x,y:p.y,r:p.r,recipe:p.integrated??null,distance:d(root,p)})
  }
  site.existingPlants.sort((a,b)=>a.distance-b.distance);site.existingPlants=site.existingPlants.slice(0,8);result.sites.push(site)
 }
 return result
}
