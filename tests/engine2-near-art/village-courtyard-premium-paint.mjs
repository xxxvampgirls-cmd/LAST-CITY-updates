// Premium precinct: finished terrain canvas only. Existing source atlas pixels
// are scaled to architectural paving rather than scattered pebble spots.
const rng=n=>()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296);
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),tau=Math.PI*2;
export function safeEllipse(p){
 if(!p||!Number.isFinite(p.x+p.y+p.r)||p.r<=0)return null;
 return {...p,rx:clamp(p.rx||p.r,1,p.r),ry:clamp(p.ry||p.r,1,p.r),angle:p.angle||0};
}
export function mirrorPatch(p,S){return {...p,x:S-p.x,y:S-p.y,angle:(p.angle||0)+Math.PI}}
export function weatheredOutline(seed,stone=false){
 const rand=rng(seed),n=stone?5+Math.floor(rand()*3):11+Math.floor(rand()*3),pts=[];
 for(let i=0;i<n;i++){const a=(i+(rand()-.5)*.35)*tau/n,r=(stone?.78:.84)+rand()*(stone?.19:.145);pts.push([Math.cos(a)*r,Math.sin(a)*r])}return pts;
}
export function atlasCrop(seed,tile,W,H){
 const rand=rng(seed),cw=W/4,ch=H/2,sz=Math.min(cw,ch)*(.52+rand()*.29);
 return {x:tile%4*cw+4+rand()*(cw-8-sz),y:Math.floor(tile/4)*ch+4+rand()*(ch-8-sz),w:sz,h:sz};
}
const dims=a=>[a.naturalWidth||a.width,a.naturalHeight||a.height];
const N=128;
function radial(c,r0,r1,mid,end){
 const f=c.createRadialGradient(N/2,N/2,r0,N/2,N/2,r1);
 f.addColorStop(0,'rgba(0,0,0,1)');f.addColorStop(mid,'rgba(0,0,0,'+end+')');f.addColorStop(1,'rgba(0,0,0,0)');return f;
}
export function paintPremiumVillageCourtyard(canvas,w,v,plan,stoneAtlas,terrainAtlas,clear){
 const empty={patches:0,stones:0,ms:0};
 if(!canvas||!w||!plan?.groundPatches||!stoneAtlas||!terrainAtlas||typeof clear!=='function')return empty;
 const start=performance.now(),S=w.size,g=canvas.getContext('2d');
 // Entire shape, not just center or corner, is guarded before compositing.
 // A failed mirrored safe mask rejects both sides together.
 const legal=(p)=>{let q=safeEllipse(p);return q&&clear(w,v,q,q.r)&&clear(w,v,mirrorPatch(q,S),q.r)?q:null};
 const patches=plan.groundPatches.map(legal).filter(Boolean),stones=(plan.stones||[]).map(legal).filter(Boolean);
 if(!patches.length&&!stones.length)return empty;
 const stamp=document.createElement('canvas');stamp.width=stamp.height=N;const c=stamp.getContext('2d');
 const paint=(p,mode,atlas,tile,seed,opacity)=>{
  const [aw,ah]=dims(atlas),src=atlasCrop(seed,tile,aw,ah),outline=weatheredOutline(seed,mode==='stone'),rand=rng(seed^19761);
  c.clearRect(0,0,N,N);c.save();c.beginPath();
  for(let i=0;i<outline.length;i++){const [x,y]=outline[i],xx=N/2+x*(N/2-2),yy=N/2+y*(N/2-2);i?c.lineTo(xx,yy):c.moveTo(xx,yy)}
  c.closePath();c.clip();c.drawImage(atlas,src.x,src.y,src.w,src.h,0,0,N,N);
  // Local authored pigment only, not artificial flat monotone. Terra-cotta
  // mineral tone softens the slate; weathered stone retains texture contrast.
  c.globalCompositeOperation='source-atop';
  c.fillStyle=mode==='stone'?'rgba(129,111,85,.15)':mode==='moss'?'rgba(90,99,58,.06)':'rgba(115,96,62,.075)';
  c.fillRect(0,0,N,N);
  if(mode==='stone'){
   // One or two discontinuous hairlines; original albedo carries finer cracks.
   c.strokeStyle='rgba(47,43,35,.16)';c.lineWidth=1.3;c.beginPath();
   const a=rand()*tau,ux=Math.cos(a),uy=Math.sin(a),x=N/2+(rand()-.5)*22,y=N/2+(rand()-.5)*22;
   c.moveTo(x-ux*48,y-uy*48);c.lineTo(x-ux*17+uy*5,y-uy*17-ux*5);c.lineTo(x+ux*9-uy*5,y+uy*9+ux*5);c.lineTo(x+ux*33,y+uy*33);c.stroke();
  }
  c.globalCompositeOperation='destination-in';c.fillStyle=mode==='stone'?radial(c,22,62,.78,.86):radial(c,8,62,.57,.89);c.fillRect(0,0,N,N);c.restore();
  g.save();g.translate(p.x,p.y);g.rotate(p.angle);g.globalAlpha=opacity;g.drawImage(stamp,-p.rx,-p.ry,p.rx*2,p.ry*2);g.restore();
 };
 const halo=(p,tone,alpha)=>{
  g.save();g.translate(p.x,p.y);g.rotate(p.angle);g.scale(p.rx,p.ry);g.globalAlpha=alpha;
  const h=g.createRadialGradient(0,0,0,0,0,.985);h.addColorStop(0,tone);h.addColorStop(.65,tone);h.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=h;g.fillRect(-1,-1,2,2);g.restore();
 };
 g.save();g.setTransform(canvas.width/S,0,0,canvas.height/S,0,0);
 for(const flip of [false,true]){
  const paired=p=>flip?mirrorPatch(p,S):p;
  // Foundation beds, soil paths and central stone court are overlapping broad
  // fields; no unrelated terrain pixel is touched and no new lane is created.
  for(const p0 of patches){
   const p=paired(p0),seed=p0.seed??Math.round(p0.x*47+p0.y*83),rand=rng(seed);
   const planted=['bed','moss'].includes(p.kind),court=p.kind==='court';
   if(planted){
    halo(p,'#45553c',.24);paint(p,'moss',terrainAtlas,1,seed,.78);
   }else{
    halo(p,'#736853',.27);paint(p,'earth',terrainAtlas,rand()>.55?2:4,seed,.80);
    if(court)paint({...p,rx:p.rx*.92,ry:p.ry*.88},'earth',terrainAtlas,3,seed^31337,.73);
   }
  }
  // Worn paving pieces, with dark contact only within each validated footprint.
  // Larger stones preserve recognizable weathered slab shapes at game camera.
  for(const p0 of stones){
   const p=paired(p0),seed=p0.seed??Math.round(p0.x*83+p0.y*101),rand=rng(seed);
   halo(p,'#514a3b',p.kind==='rubble'?.24:.56);
   const tile=rand()<.52?3:rand()<.72?4:5;
   paint({...p,rx:p.rx*.91,ry:p.ry*.90},'stone',stoneAtlas,tile,seed,p.kind==='rubble'?.64:.92);
   if((p0.moss||0)>.33)paint({...p,rx:p.rx*.65,ry:p.ry*.55},'moss',terrainAtlas,1,seed^9381,.25);
  }
 }g.restore();
 return {patches:patches.length*2,stones:stones.length*2,ms:performance.now()-start,temporaryBytes:N*N*4,atlas:'existing stone-moss + terrain albedo',extraTextures:0};
}
