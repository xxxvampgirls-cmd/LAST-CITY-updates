// EXP011. Reusable render-only stone quarry module. No world-state or collision
// writers, no resource downloads or new runtime texture.
import {mergeShoals} from './river-shoal-kit.mjs?v=1';
const TAU=Math.PI*2,clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),rng=seed=>()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
const OUTER=[[-36,-9],[-28,-25],[-8,-34],[14,-33],[31,-22],[38,0],[31,22],[14,33],[-8,34],[-28,25],[-36,9]];
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1],centroid=p=>[p.reduce((a,x)=>a+x[0],0)/p.length,p.reduce((a,x)=>a+x[1],0)/p.length];
function halfplane(poly,n,limit){const out=[];for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length],da=dot(a,n)-limit,db=dot(b,n)-limit;if(da<=1e-8)out.push(a);if((da<0&&db>0)||(da>0&&db<0)){const t=da/(da-db);out.push([a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1])])}}return out}
const area=pts=>Math.abs(pts.reduce((a,p,i)=>a+p[0]*pts[(i+1)%pts.length][1]-p[1]*pts[(i+1)%pts.length][0],0))/2;
export function quarryCells(seed=41){
 const rand=rng(seed),sites=[];
 for(let row=0;row<4;row++)for(let j=0;j<5;j++){const x=-29+j*14+(rand()-.5)*6,z=-24+row*16+(rand()-.5)*6;if(Math.hypot(x,z)<36)sites.push([x,z])}
 const out=[];
 for(let i=0;i<sites.length;i++){const a=sites[i];let poly=OUTER.map(x=>[...x]);for(let j=0;j<sites.length&&poly.length;j++)if(i!==j){const b=sites[j],n=[b[0]-a[0],b[1]-a[1]],limit=(dot(b,b)-dot(a,a))/2;poly=halfplane(poly,n,limit)}
  if(poly.length>=3&&area(poly)>12){const center=centroid(poly);out.push({center,poly,seed:Math.floor(rand()*1e9),tile:[1,4,5,2,1,0,4][i%7]})}
 }
 return out;
}
const buffer=()=>({positions:[],normals:[],colors:[],uvs:[],indices:[]});
function face(out,pts,uv,color,desired){
 // Compute *indexed* winding exactly. Keep explicit outward or up normal.
 const cross=(a,b,c)=>{const u=b.map((x,i)=>x-a[i]),v=c.map((x,i)=>x-a[i]);return [u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]]};
 for(let k=1;k<pts.length-1;k++){
  let ii=[0,k,k+1],n=cross(...ii.map(i=>pts[i]));
  if(n.reduce((a,x,i)=>a+x*desired[i],0)<0){ii=[0,k+1,k];n=n.map(x=>-x)}
  const len=Math.hypot(...n);if(len<1e-8)continue;const b=out.positions.length/3;
  for(const i of ii){out.positions.push(...pts[i]);out.normals.push(...n.map(x=>x/len));out.colors.push(...color,1);out.uvs.push(...uv[i]);}
  out.indices.push(b,b+1,b+2);
 }
}
function tileUV(tile,x,z,center,scale,angle=0){const co=Math.cos(angle),si=Math.sin(angle),dx=x-center[0],dz=z-center[1],u=clamp(.5+(dx*co+dz*si)/scale,.06,.94),v=clamp(.5+(-dx*si+dz*co)/scale,.06,.94);
 return [(tile%4+u)/4,1-(Math.floor(tile/4)+v)/2]}
function shrink(poly,center,amount){return poly.map(p=>{const d=Math.hypot(p[0]-center[0],p[1]-center[1]),f=Math.max(0,(d-amount)/(d||1));return [center[0]+(p[0]-center[0])*f,center[1]+(p[1]-center[1])*f]})}
export function buildQuarryFloor(actor,{height=()=>0,entryAngle=0,clip=(x,z)=>[x,z],profile='B'}={}){
 const p=actor.home??actor,c=Math.cos(entryAngle),s=Math.sin(entryAngle),g=buffer(),place=(u,v,h)=>{const [x,z]=clip(p.x+c*u-s*v,p.y+s*u+c*v);return [x,height(x,z)+h,z]};
 const emit=(poly,ys,center,tile,tint,dir=[0,1,0],angle=0,scale=36)=>face(g,poly.map((q,i)=>place(...q,Array.isArray(ys)?ys[i]:ys)),poly.map(q=>tileUV(tile,...q,center,scale,angle)),tint,dir);
 // Underlying dark mortar slab remains flush with original floor footprint.
 emit(OUTER,.23,[0,0],0,[.72,.77,.76],[0,1,0],.18,90);
 for(const cell of quarryCells(41)){
  const r=rng(cell.seed),inner=shrink(cell.poly,cell.center,1.08),outer=shrink(cell.poly,cell.center,.63),h=.46+r()*.12,angle=(r()-.5)*1.5,variation=.88+r()*.12;
  const tint=[variation,variation*.99,variation*.96],tile=cell.tile;
  emit(inner,h,cell.center,tile,tint,[0,1,0],angle,24);
  if(profile==='B')for(let i=0;i<inner.length;i++){
    const j=(i+1)%inner.length,a=outer[i],b=outer[j],m=[(a[0]+b[0])*.5-cell.center[0],(a[1]+b[1])*.5-cell.center[1]],dir=[c*m[0]-s*m[1],0,s*m[0]+c*m[1]];
    emit([a,b,inner[j],inner[i]],[.29,.29,h,h],cell.center,tile,tint.map(x=>x*.84),dir,angle,24);
  }
 }
 return g;
}
// A: same authored polygon geometry with existing atlas UVs; no extra geometry.
export function textureLegacyQuarryFloor(g,actor,entryAngle){
 const p=actor.home??actor,c=Math.cos(entryAngle),s=Math.sin(entryAngle),uvs=[],colors=Array.from(g.colors);
 for(let i=0;i<g.positions.length;i+=3){const x=g.positions[i]-p.x,z=g.positions[i+2]-p.y,u=x*c+z*s,v=-x*s+z*c;
  uvs.push(...tileUV(1,u,v,[0,0],80,.1));const j=i/3*4;for(let k=0;k<3;k++)colors[j+k]=.84+.15*colors[j+k]}
 return {...g,colors,uvs};
}
export function quarryAnchorPlan(actor,anchor,height){
 if(!anchor||anchor.r<20)return [];
 const p=actor.home??actor,a=Math.atan2(p.y-anchor.y,p.x-anchor.x),c=Math.cos(a),s=Math.sin(a),r=anchor.r;
 return [[-.19,-.07,.64,.68,'crag'],[.16,-.40,.46,.42,'limestone'],[.18,.39,.43,.47,'basalt']].map(([u,v,rad,h,kind],i)=>{
  const x=anchor.x+(c*u-s*v)*r,z=anchor.y+(s*u+c*v)*r;
  return {x,z,y:height(x,z)-.8,radius:r*rad,height:Math.min(30,r*h),kind,angle:a+.4*i,squash:i===0?.76:.83,tint:.94+i*.02};
 });
}
export function textureQuarryTrim(g){const colors=Array.from(g.colors),uvs=[];for(let i=0;i<g.positions.length/3;i++){uvs.push(.875,.25);for(let k=0;k<3;k++)colors[i*4+k]=clamp(colors[i*4+k]*1.75)}return {...g,colors,uvs}}
export function addQuarryAnchor(g,actor,anchor,height,art){
 const old=textureQuarryTrim(g),plan=quarryAnchorPlan(actor,anchor,height),d=mergeShoals(plan,art),base=old.positions.length/3;
 return {geometry:{positions:[...old.positions,...d.positions],normals:[...old.normals,...d.normals],colors:[...old.colors,...d.colors],uvs:[...old.uvs,...d.uvs],indices:[...old.indices,...d.indices.map(i=>i+base)]},plan,rockTriangles:d.indices.length/3};
}
const pathDist=(p,line)=>{let best=Infinity;for(let i=1;i<line.length;i++){const a=line[i-1],b=line[i],dx=b.x-a.x,dz=b.y-a.y,t=clamp(((p.x-a.x)*dx+(p.z-a.y)*dz)/(dx*dx+dz*dz||1));best=Math.min(best,Math.hypot(p.x-a.x-t*dx,p.z-a.y-t*dz))}return best};
export function planQuarryApron(w,v,anchors){
 if(w.index!==0)return [];
 const out=[];
 for(const a of anchors){
  const rseed=rng(7447+Math.round(Math.min(a.x,w.size-a.x))*17+Math.round(Math.min(a.y,w.size-a.y))*31);
  const n=a.kind==='anchor'?8:12;
  for(let i=0;i<n;i++){
   const theta=a.angle+(i-n/2)*.41+(rseed()-.5)*.32,r=a.kind==='anchor'?11+rseed()*8:8+rseed()*10;
   const dist=a.kind==='anchor'?(a.r||34)*(.65+.35*rseed())+r*.55:48+rseed()*19;
   const x=a.x+Math.cos(theta)*dist,z=a.y+Math.sin(theta)*dist,p={x,z,r,angle:theta+.65,tile:[4,5,6,1][i%4],seed:Math.floor(rseed()*1e9),kind:a.kind};
   if((w.paths||[]).some(l=>pathDist(p,l)<30+r)||(w.cross||[]).some(l=>pathDist(p,l)<18+r))continue;
   if((w.bush||[]).some(q=>Math.hypot(x-q.x,z-q.y)<(q.r||0)+r+4))continue;
   if((w.towers||[]).some(q=>Math.hypot(x-q.x,z-q.y)<38+r)||(w.bases||[]).some(q=>Math.hypot(x-q.x,z-q.y)<100+r))continue;
   if([0,1,2,3,4,5,6,7].some(j=>{const xx=x+r*Math.cos(j*TAU/8),zz=z+r*Math.sin(j*TAU/8);return w.river?.blocked?.(xx,zz)||Math.abs(v.bank(xx,zz))<52}))continue;
   if(Math.min(x,z,w.size-x,w.size-z)<r)continue;
   out.push(p);
  }
 }
 return out;
}
// Use the exact existing texture; local off-screen feathered stamp with varied
// atlas sample, then bake on existing terrain canvas. No runtime texture.
export function paintQuarryApron(canvas,w,v,anchors,atlas){
 const plan=planQuarryApron(w,v,anchors),g=canvas.getContext('2d'),start=performance.now(),stamp=document.createElement('canvas');stamp.width=stamp.height=96;const ctx=stamp.getContext('2d');
 g.save();g.setTransform(canvas.width/w.size,0,0,canvas.height/w.size,0,0);
 for(const a of plan){const r=rng(a.seed),col=a.tile%4,row=Math.floor(a.tile/4),sz=90+r()*70,ox=col*256+12+r()*(230-sz),oy=row*256+12+r()*(230-sz);
  ctx.clearRect(0,0,96,96);ctx.globalCompositeOperation='source-over';ctx.drawImage(atlas,ox,oy,sz,sz,0,0,96,96);
  ctx.globalCompositeOperation='destination-in';const f=ctx.createRadialGradient(48,48,12,48,48,48);f.addColorStop(0,'rgba(0,0,0,.88)');f.addColorStop(.55,'rgba(0,0,0,.61)');f.addColorStop(1,'rgba(0,0,0,0)');ctx.fillStyle=f;ctx.fillRect(0,0,96,96);ctx.globalCompositeOperation='source-over';
  g.save();g.translate(a.x,a.z);g.rotate(a.angle);g.globalAlpha=a.tile===6?.45:.78;g.drawImage(stamp,-a.r,-a.r*.68,a.r*2,a.r*1.36);g.restore();
 }
 g.restore();return {patches:plan.length,plan,temporaryBytes:96*96*4,ms:performance.now()-start};
}
const cache=new WeakMap();
export function registerQuarryKit(w,art,atlas){if(w&&art&&atlas)cache.set(w,{art,atlas});}
export function getQuarryKit(w){return cache.get(w)}
