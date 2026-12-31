// World-only weathered ore court apron. Existing atlas tiles, bounded canvas
// composite after canonical ground bake. No readback, no new GPU texture.
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),pin=z=>z.home??z;
const sites=[[1115,1515],[1885,1485]],TAU=2*Math.PI;
function pDist(q,l){let best=Infinity;for(let j=1;j<l.length;j++){const a=l[j-1],b=l[j],x=b.x-a.x,y=b.y-a.y,t=Math.max(0,Math.min(1,((q.x-a.x)*x+(q.y-a.y)*y)/(x*x+y*y||1)));best=Math.min(best,Math.hypot(q.x-a.x-x*t,q.y-a.y-y*t));}return best;}
export function planOreCampAprons(w,v,layout,{enabled=false}={}){
 const no=reason=>({ok:false,applied:false,reason,groups:[]});if(!enabled)return {ok:true,applied:false,groups:[]};
 if(w.index!==0||w.size!==3000)return no('map drift');
 const camps=sites.map(([x,y])=>w.camps.find(z=>z.name==='Рудный жук'&&Math.hypot(pin(z).x-x,pin(z).y-y)<.001));if(camps.some(z=>!z)||new Set(camps).size!==2)return no('ore site drift');
 const groups=[];
 for(const z of camps){const c=pin(z),blocked=[...w.rocks,...w.bush,...w.camps.filter(q=>q!==z),...w.bases,...w.towers,...w.bosses];
  function safe(p,r){return Math.min(p.x,p.y,w.size-p.x,w.size-p.y)>r+30&&Math.abs(v.bank(p.x,p.y))>r+65&&v.land(p.x,p.y)>=0&&!w.river.blocked(p.x,p.y)&&!w.paths.some(l=>pDist(p,l)<r+72)&&!w.cross.some(l=>pDist(p,l)<r+38)&&!blocked.some(q=>dist(p,pin(q))<r+(q.r||({camp:46,tower:44,base:111}[q.kind]||96))+10)&&!layout.some(q=>['house','forge','merchant','inn','villa','shrine','castle','ruin','gate'].includes(q.asset)&&dist(p,q)<r+(q.bound||q.r||0)+3);}
  const lobes=[];for(let j=0;j<16;j++){const a=j*TAU/16+(c.x>1500?Math.PI:0),d=43+3*Math.sin(j*1.7),r=20+4*Math.cos(j*2.3),p={x:c.x+d*Math.cos(a),y:c.y+d*Math.sin(a),r};lobes.push(safe(p,r)?p:null);}
  let best=[];for(let start=0;start<16;start++){const run=[];for(let n=0;n<16;n++){const p=lobes[(start+n)%16];if(!p)break;if(run.length&&dist(p,run.at(-1))>p.r+run.at(-1).r-3)break;run.push(p);}if(run.length>best.length)best=run;}
  if(best.length<4)return no('no continuous safe ore shoulder at '+c.x);
  groups.push({x:c.x,y:c.y,points:best});
 }
 return {ok:true,applied:true,groups,report:{sites:groups.map(g=>({x:g.x,y:g.y,lobes:g.points.length,points:g.points})),addedGeometry:0,addedTextures:0,addedDraws:0,readbacks:0}};
}
export function paintOreCampAprons(canvas,atlas,plan,{makeCanvas=()=>document.createElement('canvas')}={}){
 if(!plan?.applied)return {painted:0};const aw=atlas.naturalWidth||atlas.width,ah=atlas.naturalHeight||atlas.height;if(aw!==1024||ah!==512)return {painted:0,reason:'terrain atlas dimensions drift'};
 const S=3000,scale=canvas.width/S;if(!(scale>0)||canvas.width!==canvas.height)return {painted:0,reason:'ground canvas drift'};
 const g=canvas.getContext('2d'),staged=[];let painted=0,pixels=0,maxScratch=0;
 for(const G of plan.groups){const loX=Math.max(0,Math.floor(Math.min(...G.points.map(p=>p.x-p.r))*scale)),loY=Math.max(0,Math.floor(Math.min(...G.points.map(p=>p.y-p.r))*scale)),hiX=Math.min(canvas.width,Math.ceil(Math.max(...G.points.map(p=>p.x+p.r))*scale)),hiY=Math.min(canvas.height,Math.ceil(Math.max(...G.points.map(p=>p.y+p.r))*scale));const W=hiX-loX,H=hiY-loY;if(!(W>0&&H>0&&W*H<25000))return {painted,reason:'apron scratch budget'};
  const mask=makeCanvas(),tex=makeCanvas();mask.width=tex.width=W;mask.height=tex.height=H;const m=mask.getContext('2d'),t=tex.getContext('2d');
  for(const p of G.points){const x=p.x*scale-loX,y=p.y*scale-loY,r=p.r*scale,grad=m.createRadialGradient(x,y,0,x,y,r);grad.addColorStop(0,'rgba(255,255,255,.56)');grad.addColorStop(.55,'rgba(255,255,255,.43)');grad.addColorStop(1,'rgba(255,255,255,0)');m.fillStyle=grad;m.fillRect(x-r,y-r,r*2,r*2);}
  const tile=Math.max(12,Math.round(74*scale));
  for(let y=0,k=0;y<H;y+=tile,k++)for(let x=0,j=0;x<W;x+=tile,j++){t.save();t.translate(x+(j%2?tile:0),y+(k%2?tile:0));t.scale(j%2?-1:1,k%2?-1:1);t.drawImage(atlas,264,8,240,240,0,0,tile,tile);t.restore();}
  // Warm worn soil softly layered through existing moss, not a separate path.
  t.globalAlpha=.24;for(let y=0;y<H;y+=tile)for(let x=0;x<W;x+=tile)t.drawImage(atlas,520,8,240,240,x,y,tile,tile);t.globalAlpha=1;
  m.globalCompositeOperation='source-in';m.drawImage(tex,0,0);m.globalCompositeOperation='source-over';staged.push({mask,loX,loY});pixels+=W*H;maxScratch=Math.max(maxScratch,W*H*8);
 }
 for(const q of staged){g.save();g.globalAlpha=.88;g.drawImage(q.mask,q.loX,q.loY);g.restore();painted++;}
 return {painted,boundingPixels:pixels,maxScratchBytes:maxScratch,readbacks:0,source:'existing terrain-albedo-atlas.jpg'};
}
