// Ground contact art for existing landmark anchor plan; no source/game geometry changes.
// Existing color atlases only. One temporary stamp reused; no new runtime texture or pass.
import {safeEllipse,mirrorPatch,atlasCrop,weatheredOutline} from './village-courtyard-premium-paint.mjs';
const kinds=new Set(['bedrock','talus','moss','petals']),N=128,T=2*Math.PI;
const rng=n=>()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296);
export function planLandmarkPaint(w,v,plan,clear){
 if(!w||!plan||typeof clear!=='function')return [];
 return (plan.groundPatches||[]).map(safeEllipse).filter(p=>p&&kinds.has(p.kind)&&clear(w,v,p,p.r)&&clear(w,v,mirrorPatch(p,w.size),p.r));
}
export function talusFragments(seed){
 const rand=rng(seed),pieces=[];
 for(let j=0;j<10;j++){
  const a=j*2.39996+rand()*.4,d=.14+.53*Math.sqrt(rand()),x=Math.cos(a)*d,y=Math.sin(a)*d;
  const r=.055+rand()*.135,phi=rand()*T,n=4+Math.floor(rand()*4),points=[];
  for(let k=0;k<n;k++){const b=phi+k*T/n+(rand()-.5)*.4,s=r*(.65+rand()*.35);const px=x+Math.cos(b)*s,py=y+Math.sin(b)*s;
   if(Math.hypot(px,py)>.98)continue;points.push([px,py]);}
  if(points.length<3)continue;
  let area=0;for(let i=0;i<points.length;i++){const [a,b]=points[i],[c,d]=points[(i+1)%points.length];area+=a*d-b*c}
  pieces.push({points,area:Math.abs(area)*.5,seed:Math.floor(rand()*1e9)});
 }
 return pieces;
}
const path=(g,points)=>{g.beginPath();for(let i=0;i<points.length;i++){const [x,y]=points[i],a=N/2+x*(N/2-1),b=N/2+y*(N/2-1);i?g.lineTo(a,b):g.moveTo(a,b)}g.closePath()};
const dims=a=>[a.naturalWidth||a.width,a.naturalHeight||a.height];
function drawTile(g,a,tile,seed,x,y,w,h){const [aw,ah]=dims(a),c=atlasCrop(seed,tile,aw,ah);g.drawImage(a,c.x,c.y,c.w,c.h,x,y,w,h)}
export function paintGroveLandmarkPremium(canvas,w,v,plan,stoneAtlas,terrainAtlas,clear){
 const empty={patches:0,fragments:0,extraTextures:0,temporaryBytes:0,ms:0};if(!canvas||!stoneAtlas||!terrainAtlas)return empty;
 const patches=planLandmarkPaint(w,v,plan,clear);if(!patches.length)return empty;
 const start=performance.now(),g=canvas.getContext('2d'),stamp=document.createElement('canvas');stamp.width=stamp.height=N;const c=stamp.getContext('2d');
 const order={bedrock:0,talus:1,moss:2,petals:3};let fragments=0;const S=w.size;
 g.save();g.setTransform(canvas.width/S,0,0,canvas.height/S,0,0);
 for(const p of patches.slice().sort((a,b)=>order[a.kind]-order[b.kind])){
  const seed=p.seed??Math.round(p.x*47+p.y*83),rand=rng(seed),kind=p.kind,outline=weatheredOutline(seed,kind==='bedrock');
  c.clearRect(0,0,N,N);c.save();path(c,outline);c.clip();
  if(kind==='bedrock'){
   drawTile(c,stoneAtlas,rand()<.55?4:1,seed,0,0,N,N);
   c.fillStyle='rgba(106,112,85,.12)';c.fillRect(0,0,N,N);
   for(let i=0;i<3;i++){let y=26+i*29+rand()*8;c.strokeStyle='rgba(45,48,39,.19)';c.lineWidth=1.1;c.beginPath();c.moveTo(5,y);c.lineTo(40,y-5+rand()*7);c.lineTo(83,y+2+rand()*5);c.lineTo(120,y-8);c.stroke();}
   c.globalAlpha=.36;drawTile(c,terrainAtlas,1,seed^551,0,24,N,N*.8);c.globalAlpha=1;
  }else if(kind==='talus'){
   drawTile(c,terrainAtlas,1,seed,0,0,N,N);c.fillStyle='rgba(83,78,60,.12)';c.fillRect(0,0,N,N);
   for(const f of talusFragments(seed)){c.save();path(c,f.points);c.clip();
    const xs=f.points.map(p=>N/2+p[0]*(N/2-1)),ys=f.points.map(p=>N/2+p[1]*(N/2-1)),x=Math.min(...xs),y=Math.min(...ys),w=Math.max(...xs)-x,h=Math.max(...ys)-y;
    drawTile(c,stoneAtlas,f.seed%3===0?5:4,f.seed,x,y,w,h);
    c.strokeStyle='rgba(54,58,42,.25)';c.lineWidth=.75;path(c,f.points);c.stroke();c.restore();fragments++;}
  }else{
   drawTile(c,terrainAtlas,1,seed,0,0,N,N);
   if(kind==='petals'){for(let k=0;k<22;k++){const a=rand()*T,d=Math.sqrt(rand())*N*.42,x=N/2+Math.cos(a)*d,y=N/2+Math.sin(a)*d;
    c.save();c.translate(x,y);c.rotate(rand()*T);c.fillStyle=rand()<.6?'rgba(218,151,175,.60)':'rgba(186,116,144,.42)';c.beginPath();c.ellipse(0,0,.8+rand()*1.6,.45+rand()*.7,0,0,T);c.fill();c.restore();}}
  }
  // Mask entire stamp (not just its center); feather source material into existing terrain.
  c.globalCompositeOperation='destination-in';const f=c.createRadialGradient(N/2,N/2,N*.14,N/2,N/2,N*.495);
  f.addColorStop(0,'rgba(0,0,0,1)');f.addColorStop(.64,'rgba(0,0,0,.91)');f.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=f;c.fillRect(0,0,N,N);c.restore();
  for(const a of [p,mirrorPatch(p,S)]){g.save();g.translate(a.x,a.y);g.rotate(a.angle);g.globalAlpha=kind==='bedrock'?.88:kind==='talus'?.83:kind==='petals'?.52:.72;g.drawImage(stamp,-a.rx,-a.ry,a.rx*2,a.ry*2);g.restore();}
 }
 g.restore();return {patches:patches.length*2,fragments:fragments*2,extraTextures:0,temporaryBytes:N*N*4,ms:performance.now()-start};
}
