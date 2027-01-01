// Render-only continuous weathered ground apron on exact existing plasma gardens.
// Reuses existing stone atlas, no getImageData, GPU allocation or world-state writer.
const S=3000,sites=[{camp:[830,712],anchor:[902,537],team:0},{camp:[2170,2288],anchor:[2098,2463],team:1}];
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const dist=(p,q)=>Math.hypot(p.x-q.x,p.y-q.y);
const seg=(p,a,b)=>{const x=b.x-a.x,y=b.y-a.y,t=clamp(((p.x-a.x)*x+(p.y-a.y)*y)/(x*x+y*y||1),0,1);return Math.hypot(p.x-a.x-t*x,p.y-a.y-t*y)};
const near=(p,lines)=>Math.min(Infinity,...lines.flatMap(l=>l.slice(1).map((b,i)=>seg(p,l[i],b))));
function safe(p,r,w,v,actor,anchor){
 if(!Number.isFinite(p.x+p.y+r)||Math.min(p.x,p.y,S-p.x,S-p.y)<r)return false;
 if(near(p,w.paths||[])<64+r||near(p,w.cross||[])<44+r)return false;
 if((w.bush||[]).some(q=>dist(p,q)<(q.r||0)+r+5))return false;
 if((w.rocks||[]).some(q=>q!==anchor&&dist(p,q)<(q.r||0)+r+4)||(w.camps||[]).some(q=>q!==actor&&dist(p,q.home??q)<(q.r||45)+r+8))return false;
 if([...(w.towers||[]),...(w.bases||[]),...(w.bosses||[])].some(q=>dist(p,q)<(q.r||0)+r+65))return false;
 return [[0,0],...Array.from({length:16},(_,i)=>[Math.cos(i*Math.PI/8)*r,Math.sin(i*Math.PI/8)*r])].every(([x,y])=>!w.river.blocked(p.x+x,p.y+y)&&Math.abs(v.bank(p.x+x,p.y+y))>=52&&v.land(p.x+x,p.y+y)>=0);
}
export function planReactorApproach(w,v,marks){
 if(w?.index!==0||w.size!==S||!(marks instanceof Map)||marks.size!==2||!w.river?.blocked||!v?.bank||!v?.land)return {ok:false,reason:'scope'};
 const pairs=[];
 for(const a of sites){
 const item=[...marks].find(([z,r])=>z.owner===a.team&&(z.home??z).x===a.camp[0]&&(z.home??z).y===a.camp[1]&&r.x===a.anchor[0]&&r.y===a.anchor[1]&&r.r===42&&r.zone==='ruins');
 if(!item)return {ok:false,reason:'exact anchors'};
 const [actor,anchor]=item,p=actor.home??actor,L=dist(p,anchor),ux=(anchor.x-p.x)/L,uy=(anchor.y-p.y)/L;
 // Outside the original 41-unit gameplay floor and 42-unit strategic rock.
 // Overlap the paint-only feather discs deliberately: one worn, narrowing band.
 const band=[];
 for(let l=55;l<=L-48;l+=6){
  const t=(l-55)/(L-103),bend=Math.sin(t*Math.PI)*7,width=12+6*Math.sin(t*Math.PI);
  const q={x:p.x+ux*l-uy*bend,y:p.y+uy*l+ux*bend,r:width,angle:Math.atan2(uy,ux),tile:5};
  if(!safe(q,width+10,w,v,actor,anchor))return {ok:false,reason:'continuous approach obstructed',team:a.team,at:q};
  band.push(q);
 }
 if(band.length<8)return {ok:false,reason:'insufficient connected area'};
 pairs.push({team:a.team,band});
 }
 return {ok:true,pairs,addedObjects:0,addedGeometry:0,addedDraws:0,addedTextures:0};
}
export function paintReactorApproach(canvas,{w,v,marks,atlas,enabled=false,captureQA=false}={}){
 if(!enabled)return {ok:true,applied:false,reason:'off'};
 if(canvas?.width!==2048||canvas.height!==2048||(atlas?.naturalWidth||atlas?.width)!==1024||(atlas?.naturalHeight||atlas?.height)!==512)return {ok:false,applied:false,reason:'source dimensions'};
 const result=planReactorApproach(w,v,marks);if(!result.ok)return {...result,applied:false};
 // One clipped continuous texture strip per site. No scattered stamped
 // stones: all atlas tiles are composed into one feathered connected mask.
 const g=canvas.getContext('2d'),scale=canvas.width/S;
 const strips=result.pairs.map(({band})=>{
  const x0=Math.floor(Math.min(...band.map(p=>p.x-p.r))*scale)-4,y0=Math.floor(Math.min(...band.map(p=>p.y-p.r))*scale)-4;
  const x1=Math.ceil(Math.max(...band.map(p=>p.x+p.r))*scale)+4,y1=Math.ceil(Math.max(...band.map(p=>p.y+p.r))*scale)+4;
  const s=document.createElement('canvas'),mask=document.createElement('canvas');s.width=mask.width=x1-x0;s.height=mask.height=y1-y0;
  const c=s.getContext('2d'),m=mask.getContext('2d');if(!c||!m)throw Error('approach scratch canvas');
  // existing weathered sediment (tile5), muted lichen (tile6); broad grain
  // with continuous mask instead of circular stone patches.
  const T=54;
  for(let y=0;y<s.height;y+=T)for(let x=0;x<s.width;x+=T)c.drawImage(atlas,256+18,256+18,218,218,x,y,T,T);
  m.lineCap='round';m.lineJoin='round';m.strokeStyle='rgba(255,255,255,.68)';m.lineWidth=24*scale;m.filter='blur(2px)';
  m.beginPath();for(const [i,p] of band.entries()){const x=p.x*scale-x0,y=p.y*scale-y0;if(i)m.lineTo(x,y);else m.moveTo(x,y);}m.stroke();
  c.globalCompositeOperation='destination-in';c.drawImage(mask,0,0);return {s,x0,y0,temporaryBytes:s.width*s.height*8};
 });
 // QA-only retain two small before/after crops. No getImageData or new
 // GPU textures; production retains neither. Full existing atlas upload on
 // toggle is a test operation and must not be timed as frame work.
 const copy=(p)=>{const c=document.createElement('canvas');c.width=p.s.width;c.height=p.s.height;c.getContext('2d').drawImage(canvas,p.x0,p.y0,c.width,c.height,0,0,c.width,c.height);return c};
 const saved=captureQA?strips.map(p=>({p,before:copy(p)})):null;
 g.save();try{g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;g.globalCompositeOperation='source-over';for(const p of strips)g.drawImage(p.s,p.x0,p.y0);}finally{g.restore();}
 const out={...result,applied:true,temporaryBytes:strips.reduce((n,p)=>n+p.temporaryBytes,0),readbacks:0,source:'existing sediment atlas'};
 if(saved){for(const q of saved)q.after=copy(q.p);Object.defineProperty(out,'qa',{value:{restore(ctx,on){ctx.save();try{ctx.setTransform(1,0,0,1,0,0);ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';for(const {p,before,after} of saved){const image=on?after:before;ctx.clearRect(p.x0,p.y0,image.width,image.height);ctx.drawImage(image,p.x0,p.y0)}}finally{ctx.restore()}},regions:saved.map(({p})=>({x:p.x0,y:p.y0,w:p.s.width,h:p.s.height}))}});}
 return out;
}
