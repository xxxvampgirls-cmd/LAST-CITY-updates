// Existing Sakura village precinct: faded courtyard ground and moss using the
// existing rock atlas. One bake, no gameplay route creation, geometry or texture.
const rng=n=>()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296),tau=2*Math.PI;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export function paverOutline(seed,r){const q=rng(seed),n=5+Math.floor(q()*4),out=[];for(let i=0;i<n;i++){const a=(i+(q()-.5)*.28)*tau/n,length=r*(.82+.16*q());out.push([length*Math.cos(a),length*Math.sin(a)*(.71+.16*q())])}return out}
export function stoneSource(seed,tile,W,H){const q=rng(seed),cw=W/4,ch=H/2,t=clamp(tile,0,6),sz=Math.min(cw,ch)*(.35+.22*q()),x=t%4*cw+cw*.055+q()*(cw*.89-sz),y=Math.floor(t/4)*ch+ch*.055+q()*(ch*.89-sz);return {x,y,w:sz,h:sz}}
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const pair=(p,S,flip)=>flip?{...p,x:S-p.x,y:S-p.y,angle:(p.angle||0)+Math.PI}:p;
function halo(g,x,y,rx,ry,c,angle=0){
 g.save();g.translate(x,y);g.rotate(angle);g.scale(rx,ry);const h=g.createRadialGradient(0,0,0,0,0,1);h.addColorStop(0,c);h.addColorStop(.54,c.slice(0,7)+'77');h.addColorStop(1,c.slice(0,7)+'00');g.fillStyle=h;g.fillRect(-1,-1,2,2);g.restore();
}
export function paintVillageCourtyard(canvas,w,v,plan,atlas,clear){
 if(!plan?.stones?.length||!atlas||typeof clear!=='function')return {stones:0,routes:0,ms:0};
 const start=performance.now(),S=w.size,g=canvas.getContext('2d'),stamp=document.createElement('canvas');stamp.width=stamp.height=96;const ctx=stamp.getContext('2d');
 const aw=atlas.naturalWidth||atlas.width,ah=atlas.naturalHeight||atlas.height;
 g.save();g.setTransform(canvas.width/S,0,0,canvas.height/S,0,0);
 let drawn=0,pigment=0,courtyardBeds=0;
 // Irregular direct stone foundation fields, distinct from road paving and
 // only at the legal old courtyard. Subslabs connect the paver fragments.
 function bed(p,r,seed,tile){
  if(!clear(w,v,p,r))return false;
  const shape=paverOutline(seed,r),source=stoneSource(seed,tile,aw,ah);
  ctx.clearRect(0,0,96,96);ctx.save();ctx.beginPath();
  shape.forEach(([x,y],i)=>{const a=48+x/r*46,b=48+y/r*46;i?ctx.lineTo(a,b):ctx.moveTo(a,b)});ctx.closePath();ctx.clip();
  ctx.drawImage(atlas,source.x,source.y,source.w,source.h,0,0,96,96);
  ctx.globalCompositeOperation='destination-in';const f=ctx.createRadialGradient(48,48,4,48,48,49);f.addColorStop(0,'rgba(0,0,0,.85)');f.addColorStop(.55,'rgba(0,0,0,.65)');f.addColorStop(1,'rgba(0,0,0,0)');ctx.fillStyle=f;ctx.fillRect(0,0,96,96);ctx.restore();
  g.save();g.translate(p.x,p.y);g.rotate((seed%23)*.14);g.globalAlpha=.78;g.drawImage(stamp,-r,-r,r*2,r*2);g.restore();
  courtyardBeds++;return true;
 }
 for(const flip of [false,true]){
  // Broad low-contrast clay/moss contact connects existing building thresholds
  // and the planted edges. Faded, narrow garden traces never look like a new lane.
  for(const route of plan.routes||[]){
   const points=Array.isArray(route)?route:route.points||[];
   for(let i=1;i<points.length;i++){
    const a=points[i-1],b=points[i],len=distance(a,b),steps=Math.max(1,Math.ceil(len/9)),dir=Math.atan2(b.y-a.y,b.x-a.x)+(flip?Math.PI:0);
    for(let j=0;j<=steps;j++){
     const t=j/steps,p=pair({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t},S,flip);if(!clear(w,v,p,12))continue;
     const r=clear(w,v,p,22)?24:14;
     halo(g,p.x,p.y,r*1.2,r*.78,'#897a5d9b',dir);halo(g,p.x,p.y,r*.68,r*.55,'#8d91729f',dir);pigment++;
    }
   }
  }
  const hub=plan.focus&&pair(plan.focus,S,flip);if(hub&&clear(w,v,hub,26)){
   halo(g,hub.x,hub.y,37,28,'#918773b1',.4);halo(g,hub.x,hub.y,25,19,'#a09a819e',.4);
   bed(hub,25,93721,4);
   for(const [dx,dy,r,tile,seed] of [[-14,5,15,5,717],[13,-11,14,2,971],[9,13,12,6,137]]){const p={x:hub.x+(flip?-dx:dx),y:hub.y+(flip?-dy:dy)};bed(p,r,seed,tile)}
  }
  const anchorList=plan.anchors||(plan.routes||[]).map(r=>r.anchor).filter(Boolean);
  for(const a0 of anchorList){
   const a=pair(a0,S,flip),r=a.r||32;
   // ground shadows/feathered mineral contact under actual existing architecture;
   // old strategic objects themselves remain exact, no new obstacle.
   if(Math.abs(v.bank(a.x,a.y))<r+55)continue;
   halo(g,a.x,a.y,r*1.82,r*1.38,'#6d75549a',a.angle||0);halo(g,a.x,a.y,r*1.24,r*.98,'#4d4c3ca0',a.angle||0);
  }
  for(const q0 of plan.groups||[]){
   const q=pair(q0,S,flip),angle=q.angle||0,co=Math.cos(angle),si=Math.sin(angle),rand=rng(Math.round(q.x*61+q.y*43));
   for(let i=0;i<4;i++){
    const u=(i-1.5)*13,off=(rand()-.5)*14,x=q.x+u*co-off*si,y=q.y+u*si+off*co;
    if(clear(w,v,{x,y},10))halo(g,x,y,27,20,i%2?'#587746a2':'#758e56a2',angle+.2*rand());
   }
  }
  for(const s0 of plan.stones){
   const s=pair(s0,S,flip),r=s.r,seed=s.seed??Math.round(s0.x*83+s0.y*101);
   if(!clear(w,v,s,r))continue;
   const rand=rng(seed),tile=s.tile??[4,5,2,3,5,6][Math.floor(rand()*6)],source=stoneSource(seed^7919,tile,aw,ah),poly=paverOutline(seed,r);
   // Irregular weathered flat slabs, softened edges, original rock/lichen pixels.
   ctx.clearRect(0,0,96,96);ctx.save();ctx.beginPath();
   for(let i=0;i<poly.length;i++){const x=48+poly[i][0]/r*46,y=48+poly[i][1]/r*46;i?ctx.lineTo(x,y):ctx.moveTo(x,y)}
   ctx.closePath();ctx.clip();ctx.drawImage(atlas,source.x,source.y,source.w,source.h,0,0,96,96);
   ctx.globalCompositeOperation='source-atop';ctx.fillStyle=tile===6?'rgba(78,102,45,.12)':'rgba(100,100,78,.09)';ctx.fillRect(0,0,96,96);
   ctx.globalCompositeOperation='destination-in';const h=ctx.createRadialGradient(48,48,14,48,48,49);h.addColorStop(0,'rgba(0,0,0,.94)');h.addColorStop(.74,'rgba(0,0,0,.86)');h.addColorStop(1,'rgba(0,0,0,.04)');ctx.fillStyle=h;ctx.fillRect(0,0,96,96);ctx.restore();
   halo(g,s.x,s.y,r*1.08,r*.84,'#56594a82',s.angle||0);
   g.save();g.translate(s.x,s.y);g.rotate(s.angle||0);g.globalAlpha=s.kind==='rubble'?.64:.83;g.drawImage(stamp,-r,-r,r*2,r*2);g.restore();drawn++;
  }
 }
 g.restore();return {stones:drawn,courtyardBeds,routePigment:pigment,routes:plan.routes?.length||0,groups:plan.groups?.length||0,temporaryBytes:96*96*4,ms:performance.now()-start,atlas:'stone-moss-albedo-atlas.jpg'};
}
