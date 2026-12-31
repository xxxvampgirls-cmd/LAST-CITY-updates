// Existing Sakura citadel: connected traditional gravel-and-moss garden flanks,
// anchored to the existing outside radial court, without touching the clean crest,
// travel lanes, physical terrain, objects, or tactical footprint.
const D=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),clamp=x=>Math.max(0,Math.min(1,x));
const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)};
const pins=[[160,2600,33],[143,2574,44],[132,2541,55],[124,2503,55],[119,2468,40]];
const other=([x,y,r])=>[300+2700-y,2700+300-x,r];
const mirror=([x,y,r])=>[3000-x,3000-y,r];
const pathDist=(p,l)=>Math.min(...l.slice(1).map((b,i)=>{const a=l[i],x=b.x-a.x,y=b.y-a.y,t=clamp(((p.x-a.x)*x+(p.y-a.y)*y)/(x*x+y*y||1));return Math.hypot(p.x-a.x-t*x,p.y-a.y-t*y)}));
export function planCitadelVerge(w,v,layout,{enabled=false}={}){
 const no=reason=>({ok:false,applied:false,reason,groups:[]});if(!enabled)return {ok:true,applied:false,groups:[]};
 if(w?.index!==0||w.size!==3000||w.bases?.length!==2||w.paths?.length!==3||!Array.isArray(layout)||!Array.isArray(w.cross))return no('source scope drift');
 const expected=[{x:165,y:2835},{x:2835,y:165}],j=[{x:300,y:2700},{x:2700,y:300}];
 for(let t=0;t<2;t++){if(!w.bases.some(b=>D(b,expected[t])<.001&&b.team===t)||!w.paths.every(l=>l.some(p=>D(p,j[t])<.001)))return no('citadel source pins drift');}
 const strategic=[...w.bases,...w.towers,...w.rocks,...w.bush,...w.camps,...w.bosses];
 const safe=(p,r,c)=>Math.min(p.x,p.y,w.size-p.x,w.size-p.y)>r+8&&D(p,c)>r+124&&Math.abs(v.bank(p.x,p.y))>r+70&&v.land(p.x,p.y)>0&&!w.river.blocked(p.x,p.y)&&w.paths.every(l=>pathDist(p,l)>r+77)&&w.cross.every(l=>pathDist(p,l)>r+44)&&strategic.every(o=>D(p,o.home??o)>r+(o.r||({base:108,tower:44,camp:46}[o.kind]||96))+12)&&v.bridges.every(o=>D(p,o)>r+125)&&layout.every(a=>!['house','forge','merchant','inn','villa','castle','shrine','ruin','gate'].some(k=>(a.asset||'').startsWith(k))||D(p,a)>r+(a.bound||a.r||0)+6);
 const groups=[];
 for(let team=0;team<2;team++)for(let flank=0;flank<2;flank++){
   const points=pins.map(a=>flank?other(a):a).map(a=>team?mirror(a):a).map(([x,y,r])=>({x,y,r}));
   if(points.some(p=>!safe(p,p.r+2,j[team])))return no('protected citadel verge '+team+':'+flank);
   if(points.some((p,i)=>i&&D(p,points[i-1])>=p.r+points[i-1].r-7))return no('disconnected garden flank');
   groups.push({team,flank,center:j[team],points});
 }
 return {ok:true,applied:true,groups,report:{addedObjects:0,addedDraws:0,addedTextures:0,addedGeometry:0,readbacks:0,sites:groups.map(g=>({team:g.team,flank:g.flank,center:g.center,points:g.points}))}};
}
export function citadelVergeField(group,x,y){
 let opacity=0;for(const p of group.points)opacity=Math.max(opacity,1-smooth(.32,1,Math.hypot(x-p.x,y-p.y)/p.r));
 if(!opacity)return [0,0,0];
 const c=group.center,xx=group.team?3000-x:x,yy=group.team?3000-y:y,r=Math.hypot(x-c.x,y-c.y);
 // Crushed stone wraps the old stone circle and tapers into garden earth.
 // Moss tracks irregular broad lobes rather than outlining another uniform ring.
 const irregular=Math.sin(xx*.052+Math.sin(yy*.037)*1.8)*Math.sin(yy*.071+xx*.011),wave=.5+.5*irregular;
 const joint=1-smooth(173+irregular*11,211+irregular*17,r);
 const apron=1-smooth(193+irregular*16,262+irregular*28,r);
 const turf=smooth(190+irregular*16,286+irregular*21,r);
 return [opacity*(.20+.60*turf)*(.75+.25*wave),opacity*(.15+.63*apron)*(.82+.18*wave),opacity*joint*(.48+.16*wave)];
}
export function paintCitadelVerge(canvas,atlas,plan,{makeCanvas=()=>document.createElement('canvas')}={}){
 if(!plan?.applied)return {painted:0};if((atlas.naturalWidth||atlas.width)!==1024||(atlas.naturalHeight||atlas.height)!==512||canvas.width!==canvas.height)return {painted:0,reason:'atlas/canvas drift'};
 const scale=canvas.width/3000,staged=[],stats=[];let activePixels=0,scratch=0,textureOps=0;
 for(const g of plan.groups){
  const x0=Math.floor(Math.min(...g.points.map(p=>p.x-p.r))*scale),y0=Math.floor(Math.min(...g.points.map(p=>p.y-p.r))*scale),x1=Math.ceil(Math.max(...g.points.map(p=>p.x+p.r))*scale),y1=Math.ceil(Math.max(...g.points.map(p=>p.y+p.r))*scale),W=x1-x0,H=y1-y0;
  if(!(W*H>0&&W*H<=65000))return {painted:0,reason:'scratch bound'};
  const masks=[makeCanvas(),makeCanvas(),makeCanvas()],surfaces=[makeCanvas(),makeCanvas(),makeCanvas()];for(const c of [...masks,...surfaces]){c.width=W;c.height=H;}
  const mc=masks.map(c=>c.getContext('2d')),rgba=mc.map(c=>c.createImageData(W,H));let n=0;const layers=[0,0,0];
  for(let py=0;py<H;py++)for(let px=0;px<W;px++){const a=citadelVergeField(g,(x0+px+.5)/scale,(y0+py+.5)/scale);if(a.some(v=>Math.round(v*255)>0))n++;const k=(py*W+px)*4;for(let i=0;i<3;i++){const d=rgba[i].data;d[k]=d[k+1]=d[k+2]=255;d[k+3]=Math.round(a[i]*255);if(d[k+3]>0)layers[i]++;}}
  if(n<4000||layers.some(n=>n<500))return {painted:0,reason:'garden coverage insufficient'};
  // Existing 1024x512 nature atlas: moss=tile1, gravel=tile5, stone=tile3.
  for(let i=0;i<3;i++){
   mc[i].putImageData(rgba[i],0,0);const c=surfaces[i].getContext('2d'),src=[1,5,3][i],tile=Math.max(18,Math.round([74,62,80][i]*scale));
   for(let y=0,k=0;y<H;y+=tile,k++)for(let x=0,j=0;x<W;x+=tile,j++){c.save();c.translate(x+(j%2?tile:0),y+(k%2?tile:0));c.scale(j%2?-1:1,k%2?-1:1);c.drawImage(atlas,src%4*256+8,Math.floor(src/4)*256+8,240,240,0,0,tile,tile);c.restore();textureOps++;}
   c.globalCompositeOperation='destination-in';c.drawImage(masks[i],0,0);c.globalCompositeOperation='source-over';staged.push({surface:surfaces[i],x0,y0});
  }
  activePixels+=n;scratch+=W*H*36;stats.push({team:g.team,flank:g.flank,region:[x0,y0,x1,y1],activePixels:n,layers});
 }
 const dest=canvas.getContext('2d');// Pixel-coordinate composite: paintValley leaves a world-to-atlas CTM.
 // Scope identity and preserve the existing caller state (also works on decoded prebake).
 dest.save();try{dest.setTransform(1,0,0,1,0,0);dest.globalAlpha=1;dest.globalCompositeOperation='source-over';for(const s of staged)dest.drawImage(s.surface,s.x0,s.y0);}finally{dest.restore();}
 return {painted:plan.groups.length,activePixels,stats,mainComposites:staged.length,textureOps,scratchBytesUpper:scratch,readbacks:0,source:'existing terrain-albedo-atlas.jpg'};
}
