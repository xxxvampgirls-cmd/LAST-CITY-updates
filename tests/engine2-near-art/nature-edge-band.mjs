// Cosmetic-only deterministic paired verges. The road, water, hiding map and
// original strategy geometry are not edited. Reuse the previous patch budget.
const rng=n=>()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296);
const seg=(x,y,a,b)=>{const dx=b.x-a.x,dy=b.y-a.y,t=Math.max(0,Math.min(1,((x-a.x)*dx+(y-a.y)*dy)/(dx*dx+dy*dy||1)));return {d:Math.hypot(x-a.x-t*dx,y-a.y-t*dy),rot:Math.atan2(dy,dx)}};
function nearest(x,y,lines){let q={d:Infinity,rot:0};for(const l of lines||[])for(let i=1;i<l.length;i++){const z=seg(x,y,l[i-1],l[i]);if(z.d<q.d)q=z}return q}
const groups=w=>[[w.rocks,12],[w.bush,20],[w.bases,116],[w.towers,53],[w.bosses,112],[w.camps,75]];
const mirror=(p,S)=>({...p,x:S-p.x,y:S-p.y,rot:p.rot+Math.PI});
export function edgeBandClear(w,v,p){
 const {x,y,r}=p,S=w.size;
 if(Math.min(x,y,S-x,S-y)<r+38||Math.abs(v.bank(x,y))<r+65)return false;
 if(nearest(x,y,w.paths).d<r+83||nearest(x,y,w.cross).d<r+42)return false;
 if(v.land&&v.land(x,y)<-.1)return false;
 return groups(w).every(([list,extra])=>(list||[]).every(q=>Math.hypot(x-q.x,y-q.y)>r+(q.r||0)+extra))
}
function classify(w,v,p){
 const lane=nearest(p.x,p.y,w.paths),cross=nearest(p.x,p.y,w.cross),bank=Math.abs(v.bank(p.x,p.y));
 let f=Infinity;for(const [list,extra] of [[w.bases,116],[w.towers,53],[w.bosses,112],[w.camps,75],[w.rocks,12]])for(const q of list||[])f=Math.min(f,Math.hypot(p.x-q.x,p.y-q.y)-(q.r||0)-extra);
 if(lane.d-p.r<142)return {zone:'lane',rot:lane.rot};
 if(cross.d-p.r<84)return {zone:'lane',rot:cross.rot};
 if(bank-p.r<125)return {zone:'river',rot:-Math.PI/4};
 if(f-p.r<65)return {zone:'foundation',rot:lane.rot};
 return null;
}
export function edgeBandLayout(w,v){
 const S=w.size,rand=rng(926317),out=[],pool=[];
 for(let k=0;k<18000;k++){
  const p={x:Math.round(80+rand()*(S*.5-80)),y:Math.round(80+rand()*(S-160)),r:Math.round(16+rand()*22),phase:Math.floor(rand()*1e6),rot:0};
  const z=classify(w,v,p);if(!z)continue;Object.assign(p,z);
  const q=mirror(p,S);if(!edgeBandClear(w,v,p)||!edgeBandClear(w,v,q))continue;
  pool.push(p)
 }
 // Start at multiple anchor clusters; favour a nearby accepted patch so verges
 // become ribbons rather than regularly scattered lawn islands.
 const quota={lane:74,river:28,foundation:18},picked={lane:0,river:0,foundation:0};
 for(const zone of ['lane','river','foundation']){
  const items=pool.filter(p=>p.zone===zone);
  while(picked[zone]<quota[zone]&&out.length<240){
   let best=null,score=-Infinity;
   for(const p of items){
    if(p.used)continue;
    const q=mirror(p,S);
    if(out.some(a=>Math.min(Math.hypot(p.x-a.x,p.y-a.y),Math.hypot(q.x-a.x,q.y-a.y))<.66*(p.r+a.r)+10)){p.used=true;continue}
    let d=Infinity;for(const a of out)if(a.zone===zone)d=Math.min(d,Math.hypot(p.x-a.x,p.y-a.y));
    const phase=(p.phase%193)/193,rank=Number.isFinite(d)&&picked[zone]%6!==0?4*Math.exp(-Math.abs(d-67)/65)+phase:phase;
    if(rank>score){best=p;score=rank}
   }
   if(!best)break;best.used=true;const {used,...p}=best;out.push(p,mirror(p,S));picked[zone]++;
  }
 }
 // Fill any unavailable quota from other legal edge candidates only, not lawns.
 for(const p of pool){if(out.length>=240)break;if(p.used)continue;const q=mirror(p,S);if(out.some(a=>Math.min(Math.hypot(p.x-a.x,p.y-a.y),Math.hypot(q.x-a.x,q.y-a.y))<.66*(p.r+a.r)+10))continue;out.push({...p},q)}
 return out;
}
export function planEdgeDecor(w,v,patches=edgeBandLayout(w,v)){
 const S=w.size,out=[];for(let i=0;i<patches.length;i+=2){const p=patches[i],rand=rng(p.phase^0x3509ca),count=2+(rand()<.45?1:0);
 for(let j=0;j<count;j++){
  const a=p.rot+(rand()-.5)*2.2,offset=5+rand()*8,x=p.x+Math.cos(a)*offset,y=p.y+Math.sin(a)*offset*.7;
  const q={asset:j===2&&i%6===0?'flower':'grass',x,y,r:9+rand()*4,height:8.4+rand()*3.2,angle:a,seed:x*.4+y*.25,decorative:true};
  const b={...q,x:S-x,y:S-y,angle:a+Math.PI,seed:(S-x)*.4+(S-y)*.25};
  if(out.length+2<=578&&edgeBandClear(w,v,q)&&edgeBandClear(w,v,b))out.push(q,b)
 }}return out;
}
export function paintEdgeBands(g,w,v,halo,patches=edgeBandLayout(w,v)){
 const pal=['#a5ab6170','#8899557a','#526f4260','#c4bb7774','#c8c18b59','#78895675'];
 patches.forEach((p,i)=>{const {x,y,r,rot,phase}=p,rand=rng(phase);
 halo(g,x,y,r,r*.55,i%6===0?'#bdb67242':'#7692484f',rot);
 for(let j=0;j<Math.floor(r*.95);j++){
  const a=rand()*Math.PI*2,d=r*Math.sqrt(rand())*.87,dx=Math.cos(a)*d,dy=Math.sin(a)*d*.46,cx=x+dx*Math.cos(rot)-dy*Math.sin(rot),cy=y+dx*Math.sin(rot)+dy*Math.cos(rot),h=1+rand()*3,k=.5+rand()*1.2;
  g.fillStyle=pal[j%pal.length];g.beginPath();g.moveTo(cx-k,cy);g.quadraticCurveTo(cx-k*.7,cy-h*.67,cx+h*.46,cy-h);g.quadraticCurveTo(cx+k*.4,cy-h*.18,cx+k,cy);g.fill()
 }});return patches.length
}
export function shoreVergePoints(w,v){
 const S=w.size,rand=rng(98132),out=[];
 for(let i=0;i<450;i++){
  const t=72+rand()*(S-144),o=v.stream(t),side=rand()<.5?-1:1,across=side*(43+rand()*17),x=o.x+across,y=o.y-across;
  if(Math.min(x,y,S-x,S-y)<28||Math.abs(v.bank(x,y))<54||(v.bridges||[]).some(b=>Math.hypot(x-b.x,y-b.y)<122))continue;
  out.push({x,y,r:2+rand()*5,rot:Math.PI/4+(rand()-.5)*1.8})
 }return out
}
export function paintShoreVerge(g,w,v,halo){
 const points=shoreVergePoints(w,v);for(const [i,p] of points.entries()){
 const {x,y,r,rot}=p;halo(g,x,y,r*3,r*.9,i%3===0?'#a8a08342':'#4a615356',rot);
 g.save();g.translate(x,y);g.rotate(rot);g.fillStyle=['#6e745e9a','#c2b38e75','#52665b83'][i%3];g.beginPath();g.ellipse(0,0,r,r*.48,0,0,2*Math.PI);g.fill();g.restore()
 }return points.length
}
