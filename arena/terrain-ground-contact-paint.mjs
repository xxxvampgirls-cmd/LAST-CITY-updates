import {planTreeGround} from './tree-ground-material.mjs';
import {clearTreeGround} from './tree-ground-integration.mjs';
import {edgeBandClear} from './nature-edge-band.mjs';
const clamp=(x,l=0,h=1)=>Math.max(l,Math.min(h,x));
const world=(m,p)=>({x:m[0]*p[0]+m[8]*p[2]+m[12],y:m[2]*p[0]+m[10]*p[2]+m[14]});
const hash=(x,y)=>((Math.imul((x|0)^Math.imul(y|0,1259),1664525)+1013904223)>>>0)/4294967296;
// One reusable CPU stamp, alpha feather stays entirely within caller-verified ellipse.
function painter(canvas,w){const g=canvas.getContext('2d'),sx=canvas.width/w.size,sy=canvas.height/w.size,scratch=document.createElement('canvas');scratch.width=scratch.height=96;const c=scratch.getContext('2d');
 function patch(q,atlas){const aw=atlas.naturalWidth||atlas.width,ah=atlas.naturalHeight||atlas.height,tw=aw/4,th=ah/2,i=q.tile;
  c.clearRect(0,0,96,96);c.globalCompositeOperation='source-over';c.drawImage(atlas,tw*(i%4+.07),th*(Math.floor(i/4)+.07),tw*.86,th*.86,0,0,96,96);
  c.globalCompositeOperation='destination-in';const f=c.createRadialGradient(48,48,12,48,48,48);f.addColorStop(0,'rgba(0,0,0,1)');f.addColorStop(.55,'rgba(0,0,0,.82)');f.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=f;c.fillRect(0,0,96,96);c.globalCompositeOperation='source-over';
  g.save();g.scale(sx,sy);g.translate(q.x,q.z??q.y);g.rotate(q.angle||0);g.globalAlpha=q.alpha;g.drawImage(scratch,-q.rx,-q.ry,2*q.rx,2*q.ry);g.restore();
 }
 function litter(q){g.save();g.scale(sx,sy);g.translate(q.x,q.z);g.rotate(q.angle);g.globalAlpha=q.alpha;g.fillStyle=q.color;g.strokeStyle=q.color;g.beginPath();
  if(q.kind==='needle'){g.lineWidth=Math.max(.28,q.ry);g.lineCap='round';g.moveTo(-q.rx*.5,0);g.quadraticCurveTo(0,-q.ry,q.rx*.5,.15);g.stroke()}
  else if(q.kind==='maple'){for(let i=0;i<10;i++){let a=i*Math.PI/5,r=i%2?.4:1,x=Math.cos(a)*q.rx*.5*r,y=Math.sin(a)*q.ry*.5*r;if(i)g.lineTo(x,y);else g.moveTo(x,y)}g.closePath();g.fill()}
  else{g.moveTo(-q.rx*.55,0);g.quadraticCurveTo(0,-q.ry,q.rx*.55,0);g.quadraticCurveTo(0,q.ry,-q.rx*.55,0);g.closePath();g.fill()}
  g.restore();
 }return {patch,litter,temporaryBytes:96*96*4};
}
export function paintTreeGroundContacts(canvas,w,v,plan,atlas){const start=performance.now(),p=painter(canvas,w),reports=[];
 for(const s of plan.sites){const clear=(q,r)=>clearTreeGround(w,v,{x:q.x,y:q.z},r,s),site={...s,z:s.y,roots:s.roots.map(q=>({...q,z:q.y}))};
  const generated=planTreeGround(site,clear),saved=site.patches||[];let count=0,litter=0;
  for(const q of saved){const tile=q.kind==='earth'?2:q.kind==='needles'?4:1;if(clear({x:q.x,z:q.y},q.r)){p.patch({...q,z:q.y,tile,alpha:.62},atlas);count++;}}
  for(const q of generated.patches){p.patch(q,atlas);count++}for(const q of generated.litter){p.litter(q);litter++}
  reports.push({species:s.species,x:s.x,y:s.y,roots:s.roots.length,existingPlants:s.existingPlants.length,patches:count,litter,maxRootGap:Math.max(...s.roots.map(q=>q.gap)),minRootGap:Math.min(...s.roots.map(q=>q.gap))});
 }
 return {reports,patches:reports.reduce((n,q)=>n+q.patches,0),litter:reports.reduce((n,q)=>n+q.litter,0),extraTextures:0,extraDraws:0,temporaryBytes:p.temporaryBytes,ms:performance.now()-start};
}
export function paintArchitectureContact(canvas,w,v,model,result,stoneAtlas,terrainAtlas){
 const start=performance.now(),p=painter(canvas,w),foot=result.report.localFoot.map(q=>world(result.matrix,q)),rock=w.rocks.find(q=>Math.hypot(q.x-model.x,q.y-model.y)<.001),safeWorld={...w,rocks:w.rocks.filter(q=>q!==rock)};let count=0,maxRadius=0;
 const clear=(q,r)=>Math.hypot(q.x-model.x,q.y-model.y)+r<=72&&edgeBandClear(safeWorld,v,{...q,r})&&!(v.bridges||[]).some(b=>Math.hypot(q.x-b.x,q.y-b.y)<116+r)&&!w.river?.blocked?.(q.x,q.y);
 for(let i=0;i<foot.length;i++){const a=foot[i],b=foot[(i+1)%foot.length],angle=Math.atan2(b.y-a.y,b.x-a.x);
  for(let j=0;j<2;j++){const t=.22+j*.5,dx=a.x+(b.x-a.x)*t,dy=a.y+(b.y-a.y)*t,r=5+hash(i,j)*5,q={x:dx,y:dy,rx:r,ry:r*(.42+.24*hash(j,i+1)),angle:angle+(hash(i+3,j)-.5)*.65};if(clear(q,r)){p.patch({...q,tile:(i+j)%3?1:2,alpha:.62},terrainAtlas);count++;maxRadius=Math.max(maxRadius,Math.hypot(dx-model.x,dy-model.y)+r);}}
  const r=3+hash(i,77)*3,q={x:a.x,y:a.y,rx:r,ry:r*.65,angle:angle+.3};if(clear(q,r)){p.patch({...q,tile:4,alpha:.72},stoneAtlas);count++;maxRadius=Math.max(maxRadius,Math.hypot(a.x-model.x,a.y-model.y)+r);}
 }
 return {patches:count,maxChangedRadius:maxRadius,extraTextures:0,extraDraws:0,temporaryBytes:p.temporaryBytes,ms:performance.now()-start};
}
