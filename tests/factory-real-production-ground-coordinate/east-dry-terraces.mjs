// Existing eastern bend: above the accepted wet bank, paint two broad,
// irregular material terraces using existing atlas moss and mineral soil.
// No route, terrain height, collision, vegetation or shoreline geometry writes.
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),clamp=x=>Math.max(0,Math.min(1,x));
const smooth=(a,b,x)=>{let t=clamp((x-a)/(b-a));return t*t*(3-2*t)};
function pathDist(q,l){let best=Infinity;for(let j=1;j<l.length;j++){const a=l[j-1],b=l[j],x=b.x-a.x,y=b.y-a.y,t=clamp(((q.x-a.x)*x+(q.y-a.y)*y)/(x*x+y*y||1));best=Math.min(best,Math.hypot(q.x-a.x-x*t,q.y-a.y-y*t));}return best;}
const pin=a=>a.home??a;
export function planEastDryTerraces(w,v,layout,{enabled=false}={}){
 const no=reason=>({ok:false,applied:false,reason,groups:[]});if(!enabled)return {ok:true,applied:false,groups:[]};
 const b=v.bridges?.[2];if(w.index!==0||w.size!==3000||!b||Math.hypot(b.x-2474.23828125,b.y-2544.609375)>.001)return no('east bridge source drift');
 const blocked=[...w.rocks,...w.bush,...w.camps,...w.bases,...w.bosses,...w.towers];
 const safe=(p,r)=>Math.min(p.x,p.y,3000-p.x,3000-p.y)>r+25&&Math.abs(v.bank(p.x,p.y))>r+70&&v.land(p.x,p.y)>0&&!w.river.blocked(p.x,p.y)&&!w.paths.some(l=>pathDist(p,l)<r+78)&&!w.cross.some(l=>pathDist(p,l)<r+44)&&!blocked.some(o=>dist(p,pin(o))<r+(o.r||({camp:46,tower:44,base:111}[o.kind]||96))+12)&&!v.bridges.some(o=>dist(p,o)<r+125)&&!layout.some(a=>['house','forge','merchant','inn','villa','castle','shrine','ruin','gate'].includes(a.asset)&&dist(p,a)<r+(a.bound||a.r||0)+6);
 const groups=[];
 for(const side of [-1,1]){const points=[];
  for(let i=0;i<17;i++){const u=i/16,t=2656+u*140,p=v.stream(t),o=105+8*Math.sin(u*5+side*.6),q={x:p.x+side*o,y:p.y-side*o,r:16+20*Math.sin(Math.PI*u),offset:o,t};if(!safe(q,q.r+3))return no('protected dry terrace at '+side+':'+i);if(points.length&&dist(points.at(-1),q)>points.at(-1).r+q.r-6)return no('broken continuous terrace');points.push(q);}
  groups.push({side,points});
 }
 return {ok:true,applied:true,groups,report:{groups:groups.map(g=>({side:g.side,points:g.points,span:dist(g.points[0],g.points.at(-1)),maxWidth:2*Math.max(...g.points.map(p=>p.r))})),addedObjects:0,addedGeometry:0,addedTextures:0,addedDraws:0,readbacks:0}};
}
// Low-frequency connected material field, not separate stamp islands. The
// zero-alpha envelope is entirely inside prevalidated source discs.
export function eastTerraceField(G,x,y){
 let weight=0,near=null,best=Infinity;
 for(const p of G.points){const d=Math.hypot(x-p.x,y-p.y),n=d/p.r;weight=Math.max(weight,1-smooth(.34,1,n));if(n<best){best=n;near=p;}}
 if(!near||weight<=0)return [0,0];
 // Across-bank signed distance: inner mineral shelf, outer mossed terrace.
 // Irregular material interface follows bend rather than a painted road.
 const cross=((x-near.x)-(y-near.y))*G.side/Math.SQRT2;
 const wave=.5+.5*Math.sin(x*.074+Math.sin(y*.048)*2)*Math.sin(y*.059+Math.cos(x*.042));
 const inner=1-smooth(-8+9*wave,16+7*wave,cross);
 const soil=weight*(.13+.42*inner)*(.82+.18*wave),moss=weight*(.42+.18*(1-inner))*(.87+.13*wave);
 return [clamp(moss),clamp(soil)];
}
export function paintEastDryTerraces(canvas,atlas,plan,{makeCanvas=()=>document.createElement('canvas'),captureQA=false}={}){
 if(!plan?.applied)return {painted:0};const aw=atlas.naturalWidth||atlas.width,ah=atlas.naturalHeight||atlas.height;if(aw!==1024||ah!==512||canvas.width!==canvas.height)return {painted:0,reason:'atlas/canvas dimensions drift'};
 const scale=canvas.width/3000,staged=[],stats=[];let scratchBytes=0,activePixels=0,textureOps=0;
 for(const group of plan.groups){const x0=Math.max(0,Math.floor(Math.min(...group.points.map(p=>p.x-p.r))*scale)),y0=Math.max(0,Math.floor(Math.min(...group.points.map(p=>p.y-p.r))*scale)),x1=Math.min(canvas.width,Math.ceil(Math.max(...group.points.map(p=>p.x+p.r))*scale)),y1=Math.min(canvas.height,Math.ceil(Math.max(...group.points.map(p=>p.y+p.r))*scale)),W=x1-x0,H=y1-y0;
  if(!(W>0&&H>0&&W*H<=35000))return {painted:0,reason:'bounded terrace scratch exceeded'};
  const masks=[makeCanvas(),makeCanvas()],surfaces=[makeCanvas(),makeCanvas()];for(const c of [...masks,...surfaces]){c.width=W;c.height=H;}
  const maskCtx=masks.map(c=>c.getContext('2d')),rgba=maskCtx.map(m=>m.createImageData(W,H));let n=0;
  for(let py=0;py<H;py++)for(let px=0;px<W;px++){const weights=eastTerraceField(group,(x0+px+.5)/scale,(y0+py+.5)/scale);if(weights.some(a=>a>1/255))n++;let k=(py*W+px)*4;for(let i=0;i<2;i++){const d=rgba[i].data;d[k]=d[k+1]=d[k+2]=255;d[k+3]=Math.round(weights[i]*255);}}
  if(n<500)return {painted:0,reason:'insufficient connected actual mask'};
  for(let i=0;i<2;i++){
   maskCtx[i].putImageData(rgba[i],0,0);const c=surfaces[i].getContext('2d'),tile=Math.max(18,Math.round((i===0?86:72)*scale));
   for(let y=0,k=0;y<H;y+=tile,k++)for(let x=0,j=0;x<W;x+=tile,j++){c.save();c.translate(x+(j%2?tile:0),y+(k%2?tile:0));c.scale(j%2?-1:1,k%2?-1:1);c.drawImage(atlas,(i===0?264:520),8,240,240,0,0,tile,tile);c.restore();textureOps++;}
   c.globalCompositeOperation='destination-in';c.drawImage(masks[i],0,0);c.globalCompositeOperation='source-over';staged.push({surface:surfaces[i],x0,y0});
  }
  activePixels+=n;scratchBytes+=W*H*24;stats.push({side:group.side,region:[x0,y0,x1,y1],activePixels:n});
 }
 const dest=canvas.getContext('2d'),qa=captureQA?{width:canvas.width,height:canvas.height,regions:stats.map(({region:[x0,y0,x1,y1]})=>{const before=makeCanvas(),after=makeCanvas();before.width=after.width=x1-x0;before.height=after.height=y1-y0;before.getContext('2d').drawImage(canvas,x0,y0,x1-x0,y1-y0,0,0,x1-x0,y1-y0);return {x:x0,y:y0,before,after};})}:null;// Pixel-coordinate composite: paintValley leaves a world-to-atlas CTM.
 // Scope identity and preserve the existing caller state (also works on decoded prebake).
 dest.save();try{dest.setTransform(1,0,0,1,0,0);dest.globalAlpha=1;dest.globalCompositeOperation='source-over';for(const s of staged)dest.drawImage(s.surface,s.x0,s.y0);}finally{dest.restore();}
 if(qa)for(const q of qa.regions)q.after.getContext('2d').drawImage(canvas,q.x,q.y,q.after.width,q.after.height,0,0,q.after.width,q.after.height);
 const result={painted:plan.groups.length,activePixels,stats,mainComposites:staged.length,textureOps,scratchBytesUpper:scratchBytes,readbacks:0,source:'existing terrain-albedo-atlas.jpg'};if(qa)Object.defineProperty(result,'qa',{value:qa,enumerable:false});return result;
}
export function createEastTerracePreview(tex,qa){
 if(!qa||qa.regions.length!==2||tex.getSize().width!==qa.width||tex.getSize().height!==qa.height)return null;
 let enabled=true;const ctx=tex.getContext();const apply=on=>{for(const q of qa.regions){const crop=on?q.after:q.before;ctx.clearRect(q.x,q.y,crop.width,crop.height);ctx.drawImage(crop,q.x,q.y);}tex.update(false);};
 return {switch(on){if(typeof on!=='boolean')throw Error('boolean required');if(tex.getSize().width!==qa.width||tex.getSize().height!==qa.height)throw Error('terra atlas changed');const prior=enabled;try{apply(on);enabled=on;return {enabled,regions:2,texture:tex.name,width:qa.width,height:qa.height};}catch(e){try{apply(prior)}catch{}throw e;}},state:()=>({enabled,regions:2,texture:tex.name,width:qa.width,height:qa.height})};
}
