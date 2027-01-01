// Decorative pixels only. No new mesh, physics, hiding area or route.
const seed=(n)=>()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296);
const seg=(x,y,a,b)=>{const dx=b.x-a.x,dy=b.y-a.y,t=Math.max(0,Math.min(1,((x-a.x)*dx+(y-a.y)*dy)/(dx*dx+dy*dy||1)));return Math.hypot(x-a.x-t*dx,y-a.y-t*dy)};
const dist=(x,y,lines)=>{let min=Infinity;for(const L of lines||[])for(let i=1;i<L.length;i++)min=Math.min(min,seg(x,y,L[i-1],L[i]));return min};
export function meadowClear(w,v,p){
 const {x,y,r}=p,S=w.size;if(Math.min(x,y,S-x,S-y)<r+38||Math.abs(v.bank(x,y))<r+65)return false;
 if(dist(x,y,w.paths)<r+87||dist(x,y,w.cross)<r+42)return false;
 const groups=[[w.rocks,12],[w.bush,20],[w.bases,116],[w.towers,53],[w.bosses,112],[w.camps,75]];
 return groups.every(([list,extra])=>(list||[]).every(q=>Math.hypot(x-q.x,y-q.y)>r+(q.r||0)+extra));
}
export function planMeadow(w,v){
 const S=w.size,rand=seed(926317),out=[];
 for(let i=0;i<4000&&out.length<240;i++){
  const p={x:Math.round(80+rand()*(S*.5-80)),y:Math.round(80+rand()*(S-160)),r:Math.round(19+rand()*36),phase:Math.floor(rand()*1e6)};
  const q={...p,x:S-p.x,y:S-p.y};
  if(!meadowClear(w,v,p)||!meadowClear(w,v,q))continue;
  if(out.some(a=>Math.min(Math.hypot(p.x-a.x,p.y-a.y),Math.hypot(q.x-a.x,q.y-a.y))<.83*(p.r+a.r)+18))continue;
  out.push(p,q);
 }return out;
}
export function paintMeadow(g,w,v,halo){
 const patches=planMeadow(w,v),pal=['#a5ab6170','#8899557a','#526f4260','#c4bb7774','#c8c18b59','#78895675'];
 for(let i=0;i<patches.length;i++){
  const {x,y,r,phase}=patches[i],rand=seed(phase),rot=rand()*Math.PI+(i%2?Math.PI:0);
  halo(g,x,y,r,r*(.54+.24*rand()),i%6===0?'#bdb67242':'#7692484f',rot);
  halo(g,x+r*.18,y-r*.08,r*.57,r*.35,'#a6b86e4a',rot+.7);
  const n=Math.floor(r*.9);
  for(let j=0;j<n;j++){
   const a=rand()*Math.PI*2+rot,d=r*Math.sqrt(rand())*.91,cx=x+Math.cos(a)*d,cy=y+Math.sin(a)*d*.64,h=1.1+rand()*3.4,k=.5+rand()*1.3;
   g.fillStyle=pal[j%pal.length];g.beginPath();g.moveTo(cx-k,cy);g.quadraticCurveTo(cx-k*.7,cy-h*.67,cx+h*.46,cy-h);g.quadraticCurveTo(cx+k*.4,cy-h*.18,cx+k,cy);g.fill();
   if(i%8===0&&j%8===0){g.fillStyle='#e0d8b678';g.beginPath();g.ellipse(cx,cy-h,1.0,.82,a,0,Math.PI*2);g.fill();}
  }
 }return patches.length;
}
