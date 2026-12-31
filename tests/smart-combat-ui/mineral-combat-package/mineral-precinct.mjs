// Visual-only organic geology for the existing mirrored plasma precincts.
// Baked into the existing landscape canvas, not an extra mesh, shader, or texture.
const TAU=Math.PI*2,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const d=(x,y,p)=>Math.hypot(x-p.x,y-p.y);
const distLine=(x,y,line)=>Math.min(...line.slice(1).map((b,i)=>{
 const a=line[i],dx=b.x-a.x,dy=b.y-a.y,t=clamp(((x-a.x)*dx+(y-a.y)*dy)/(dx*dx+dy*dy||1),0,1);
 return Math.hypot(x-a.x-dx*t,y-a.y-dy*t);
}));
const anchors=[{owner:0,camp:[830,712],rock:[902,537]},{owner:1,camp:[2170,2288],rock:[2098,2463]}];
export function planMineralPrecinct(w,v,marks){
 const hold=reason=>({ok:false,reason,patches:[]});
 if(w?.index!==0||w.size!==3000||!v||typeof v.bank!=='function'||!marks)return hold('scope');
 const pairs=anchors.map(s=>{
  const camp=w.camps?.find(c=>c.owner===s.owner&&c.species==='plasmabeast'&&(c.home??c).x===s.camp[0]&&(c.home??c).y===s.camp[1]);
  const rock=camp&&marks.get(camp);
  return camp&&rock&&rock.zone==='ruins'&&rock.r===42&&rock.x===s.rock[0]&&rock.y===s.rock[1]?{camp,rock,p:camp.home??camp}:null;
 });
 if(pairs.some(x=>!x))return hold('exact original mirrored plasma pair absent');
 const source=pairs[0],vx=source.rock.x-source.p.x,vy=source.rock.y-source.p.y,L=Math.hypot(vx,vy),a=Math.atan2(vy,vx),ux=vx/L,uy=vy/L;
 // A weathered broken seam, not a ring: clustered slate/granite/lichen on
 // both sides of the existing rock. Central combat disk (41), feed lines
 // and actual entrance remain unpainted. Mirror only if both halves clear.
 const specs=[
  [69,-20,23,1,.80],[82,-37,27,4,.88],[100,-24,29,5,.84],
  [116,-38,31,1,.87],[136,-23,31,4,.89],[150,-7,30,5,.86],
  [162,19,29,1,.80],[181,27,24,4,.88],[197,13,25,5,.78],
  [94,30,23,5,.82],[119,43,26,4,.77],[144,41,29,1,.84],
  [173,-33,25,5,.75],[188,-28,26,4,.81]
 ];
 const legal=(q,s)=>{const {x,y,r}=q;if(x-r<0||y-r<0||x+r>w.size||y+r>w.size)return false;
  if(d(x,y,s.p)<55+r)return false;
  const entranceAngle=Math.atan2(w.size*.5-s.p.y,w.size*.5-s.p.x),theta=Math.atan2(y-s.p.y,x-s.p.x),diff=Math.abs(Math.atan2(Math.sin(theta-entranceAngle),Math.cos(theta-entranceAngle)));
  if(diff<.48&&d(x,y,s.p)<95+r)return false;
  if((w.paths??[]).some(l=>distLine(x,y,l)<30+r)||(w.cross??[]).some(l=>distLine(x,y,l)<18+r))return false;
  if((w.bush??[]).some(o=>d(x,y,o)<(o.r||0)+r+4)||(w.towers??[]).some(o=>d(x,y,o)<38+r)||(w.bases??[]).some(o=>d(x,y,o)<100+r))return false;
  if((w.camps??[]).some(o=>o!==s.camp&&d(x,y,o.home??o)<65+r)||(w.bosses??[]).some(o=>d(x,y,o.home??o)<110+r))return false;
  return Array.from({length:16},(_,i)=>i*TAU/16).every(t=>Math.abs(v.bank(x+Math.cos(t)*r,y+Math.sin(t)*r))>=52&&!w.river?.blocked?.(x+Math.cos(t)*r,y+Math.sin(t)*r));
 };
 const patches=[];
 for(const [i,[u,side,r,tile,alpha]] of specs.entries()){
  const x=source.p.x+ux*u-uy*side,y=source.p.y+uy*u+ux*side,seed=8831+i*113,angle=a+(.24*(i%3)-.24);
  const west={owner:0,x,y,r,tile,alpha,angle,seed},east={...west,owner:1,x:w.size-x,y:w.size-y,angle:angle+Math.PI};
  if(legal(west,pairs[0])&&legal(east,pairs[1]))patches.push(west,east);
 }
 if(patches.length<6)return hold('not enough mutually legal seamless geology');
 return {ok:true,patches,scope:'existing two plasma precincts, no render objects, same terrain canvas'};
}
const rng=seed=>()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
export function paintMineralPrecinct(canvas,w,v,marks,atlas){
 const plan=planMineralPrecinct(w,v,marks);if(!plan.ok)return plan;
 if(!atlas||atlas.width!==1024||atlas.height!==512)return {ok:false,reason:'exact existing stone atlas dimensions unavailable',patches:[]};
 const g=canvas.getContext('2d'),stamp=document.createElement('canvas');stamp.width=stamp.height=128;const c=stamp.getContext('2d');
 g.save();try{g.setTransform(canvas.width/w.size,0,0,canvas.height/w.size,0,0);
 for(const q of plan.patches){const random=rng(q.seed),col=q.tile%4,row=(q.tile/4)|0,sz=125+random()*72,ox=col*256+12+random()*(230-sz),oy=row*256+12+random()*(230-sz);
  c.clearRect(0,0,128,128);c.globalCompositeOperation='source-over';c.drawImage(atlas,ox,oy,sz,sz,0,0,128,128);
  // Irregular offset gradient & elongated shape blend soil at the outer edge.
  c.globalCompositeOperation='destination-in';const grad=c.createRadialGradient(53+random()*12,60+random()*8,12,64,64,64);
  grad.addColorStop(0,'rgba(0,0,0,.94)');grad.addColorStop(.52,'rgba(0,0,0,.76)');grad.addColorStop(.82,'rgba(0,0,0,.28)');grad.addColorStop(1,'rgba(0,0,0,0)');
  c.fillStyle=grad;c.fillRect(0,0,128,128);c.globalCompositeOperation='source-over';
  g.save();try{g.translate(q.x,q.y);g.rotate(q.angle);g.globalAlpha=q.alpha;g.drawImage(stamp,-q.r,-q.r*.73,2*q.r,1.46*q.r);}finally{g.restore();}
 }
 }finally{g.restore();}
 return {...plan,temporaryBytes:128*128*4,addedDraws:0,addedMeshes:0,addedTextures:0};
}
