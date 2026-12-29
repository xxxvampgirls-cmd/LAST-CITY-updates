// Original, baked Sakura Garden art. Simulation paths, height and collision
// geometry are read-only; the same single diffuse atlas is used by every tier.
const TAU=Math.PI*2, clamp=(t,a=0,b=1)=>Math.max(a,Math.min(b,t));
const rand=seed=>()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
const mix=(a,b,t)=>a+(b-a)*t;
function tint(a,b,t){
 const v=i=>Math.round(mix(parseInt(a.slice(i,i+2),16),parseInt(b.slice(i,i+2),16),clamp(t))).toString(16).padStart(2,'0');
 return '#'+v(1)+v(3)+v(5);
}
function length(a,b){return Math.hypot(b.x-a.x,b.y-a.y)}
function roadSamples(path,step=6){
 const pts=[];let d=0;
 for(let i=1;i<path.length;i++){
  const a=path[i-1],b=path[i],L=length(a,b),n=Math.max(1,Math.ceil(L/step));
  if(L<.01)continue;
  for(let k=0;k<n;k++){const u=k/n;pts.push({x:mix(a.x,b.x,u),y:mix(a.y,b.y,u),d:d+L*u})}
  d+=L;
 }
 if(path.length)pts.push({...path.at(-1),d});
 for(let i=0;i<pts.length;i++){const a=pts[Math.max(0,i-1)],b=pts[Math.min(pts.length-1,i+1)],L=length(a,b)||1;
  Object.assign(pts[i],{nx:-(b.y-a.y)/L,ny:(b.x-a.x)/L,angle:Math.atan2(b.y-a.y,b.x-a.x)});
 }
 return {pts,total:d};
}
const edge=(d,side,phase)=>2.9*Math.sin(d*.038+phase+side*1.1)+1.5*Math.sin(d*.101-phase*1.4+side)+1.1*Math.cos(d*.17+side*2);
function ribbon(samples,width,phase,taper=0){
 const p=new Path2D(),{pts,total}=samples;
 for(const side of [1,-1]){
  const list=side===1?pts:pts.slice().reverse();
  for(let i=0;i<list.length;i++){
   const a=list[i],end=Math.min(a.d,total-a.d),f=1-taper*(1-clamp(end/22));
   const w=Math.max(1,(width+edge(a.d,side,phase))*f),shift=1.6*Math.sin(a.d*.028+phase);
   const x=a.x+a.nx*(side*w+shift),y=a.y+a.ny*(side*w+shift);
   if(side===1&&i===0)p.moveTo(x,y);else p.lineTo(x,y);
  }
 }
 p.closePath();return p;
}
function grad(g,samples,a,b,alpha=1){
 const p=samples.pts[0],q=samples.pts.at(-1),r=g.createLinearGradient(p.x,p.y,q.x+.01,q.y+.01);
 const rgb=(c)=>'#'+c.slice(1)+Math.round(alpha*255).toString(16).padStart(2,'0');
 r.addColorStop(0,rgb(a));r.addColorStop(.48,rgb(tint(a,b,.44)));r.addColorStop(1,rgb(b));return r;
}
function blob(g,x,y,rx,ry,col,rot=0){
 g.fillStyle=col;g.beginPath();g.ellipse(x,y,rx,ry,rot,0,TAU);g.fill();
}
function pebble(g,x,y,r,angle,colour,random){
 g.save();g.translate(x,y);g.rotate(angle);
 const q=.45+random()*.35;
 g.fillStyle='#34423452';g.beginPath();g.ellipse(.8,1.1,r*1.1,r*q,0,0,TAU);g.fill();
 g.beginPath();g.moveTo(-r*.93,-r*.12);g.lineTo(-r*.53,-r*q);g.lineTo(r*.36,-r*q*.85);g.lineTo(r*.96,-r*.02);
 g.lineTo(r*.5,r*q*.7);g.lineTo(-r*.4,r*q*.82);g.closePath();g.fillStyle=colour;g.fill();
 if(r>3){g.strokeStyle='#d1c6a052';g.lineWidth=.75;g.beginPath();g.moveTo(-r*.7,-r*.12);g.lineTo(-r*.4,-r*q*.73);g.lineTo(r*.36,-r*q*.62);g.stroke()}
 g.restore();
}
function moss(g,x,y,r,random){
 for(let i=0;i<3;i++)blob(g,x+(random()-.5)*r*1.5,y+(random()-.5)*r,r*(.45+random()*.7),r*(.38+random()*.46),['#56684b7a','#71805a86','#3f59475a'][i],random()*TAU);
}
function petals(g,x,y,t,random,count=5){
 for(let i=0;i<count;i++){const dx=(random()-.5)*12,dy=(random()-.5)*9,a=random()*TAU;
  blob(g,x+dx,y+dy,1.6+random()*1.7,1.0+random()*.75,t<0?'#d99baba0':'#bd704c9c',a);
 }
}
function root(g,x,y,a,random){
 g.save();g.translate(x,y);g.rotate(a);g.strokeStyle='#624b3a9b';g.lineWidth=1.7;g.beginPath();g.moveTo(-6,2);g.quadraticCurveTo(-1,-3,6,1);g.quadraticCurveTo(9,3,13,0);g.stroke();
 g.lineWidth=.75;g.beginPath();g.moveTo(5,1);g.quadraticCurveTo(6,-3,11,-5);g.stroke();g.restore();
}
// Dirt shoulders and all crossings are painted in common layers first. No
// abrupt traffic stripes, bright curb strip, or a new navigation path.
export function paintPremiumTrails(g,w,art){
 const tracks=w.cross.map((p,i)=>({s:roadSamples(p,5),phase:i*1.91+1.4,seed:8273+i*751})).filter(q=>q.s.pts.length>1);
 for(const [width,a,b,alpha] of [[30,'#4f6452','#5b5849',.25],[26,'#85826a','#857461',.66],[22,'#a19479','#9b866c',.94],[17,'#a89b81','#a38b70',.38]]){
  for(const q of tracks){g.fillStyle=grad(g,q.s,a,b,alpha);g.fill(ribbon(q.s,width,q.phase,.33))}
 }
 for(const q of tracks){const random=rand(q.seed);
  for(let i=0;i<q.s.pts.length;i+=2){
   const a=q.s.pts[i],t=art.theme(a.x,a.y),side=random()<.5?-1:1;
   const edgeWidth=22+edge(a.d,side,q.phase),offset=side*(edgeWidth+random()*6-3);
   const x=a.x+a.nx*offset,y=a.y+a.ny*offset;
   if(random()<.70)moss(g,x,y,2.8+random()*5.7,random);
   if(random()<.65)pebble(g,x+a.nx*side*3,y+a.ny*side*3,2.8+random()*5.4,a.angle+(random()-.5)*1.6,t<0?'#989580':'#8f8170',random);
   if(random()<.22)root(g,x,y,a.angle+side*.8,random);
   if(random()<.29)petals(g,x,y,t,random,3+Math.floor(random()*4));
   const d=(random()-.5)*28,ux=a.x+a.nx*d,uy=a.y+a.ny*d;
   blob(g,ux,uy,3+random()*7,1.6+random()*3,random()<.5?'#655b4140':'#d1c1a334',a.angle+(random()-.5));
   if(random()<.36)pebble(g,ux,uy,1.9+random()*3.7,a.angle+random()*2,t<0?'#b1a78a':'#a68f77',random);
  }
 }
}
const blue=['#b7b4a0','#c2bdab','#b0b09b','#a7aa98','#c9c1ae','#aeb4a1','#bdb6a0'];
const red=['#a69a89','#b4a595','#9e9283','#bfb29e','#a8a08e','#978d7e','#b0a293'];
function stoneColor(t,i){return tint(blue[i%blue.length],red[i%red.length],clamp((t+1)*.5))}
function slab(g,x0,y0,x1,y1,t,random){
 const w=x1-x0,h=y1-y0;if(w<4||h<4)return;
 const a=1+random()*3,b=1+random()*3,c=1+random()*2.8,d=1+random()*2.5,i=Math.floor(random()*7);
 g.beginPath();g.moveTo(x0+a,y0+.8);g.lineTo(x1-b,y0+random()*1.2);g.lineTo(x1-.6,y0+c);
 g.lineTo(x1-random()*1.3,y1-d);g.lineTo(x1-c,y1-.7);g.lineTo(x0+b,y1-random()*1.2);
 g.lineTo(x0+.7,y1-a);g.lineTo(x0+random()*1.1,y0+d);g.closePath();
 g.fillStyle=stoneColor(t,i);g.fill();
 g.strokeStyle='#e0d7bc52';g.lineWidth=.9;g.beginPath();g.moveTo(x0+a+1,y0+1.6);g.lineTo(x1-b-1,y0+1.4);g.stroke();
 if(w>13&&random()<.25){const k=x0+w*(.25+random()*.4);g.strokeStyle='#676b5b58';g.lineWidth=.85;g.beginPath();g.moveTo(k,y0+1.5);g.lineTo(k+2,y0+h*.38);g.lineTo(k-1,y0+h*.58);g.lineTo(k+3,y1-1.4);g.stroke()}
 if(w>12&&random()<.17){blob(g,x0+w*.47,y0+h*.56,w*.16,h*.22,'#64765736',.35)}
}
function pavements(g,path,art,seed){
 const random=rand(seed);
 for(let i=1;i<path.length;i++){
  const a=path[i-1],b=path[i],L=length(a,b);if(L<.1)continue;
  const angle=Math.atan2(b.y-a.y,b.x-a.x),co=Math.cos(angle),si=Math.sin(angle);
  g.save();g.translate(a.x,a.y);g.rotate(angle);
  let y=-51,row=0;
  while(y<51){
   const y1=Math.min(51,y+15+random()*8);let x=-(row%2?10+random()*11:random()*7);
   while(x<L){const nx=x+16+random()*19,u=Math.max(0,x),v=Math.min(L,nx),m=(u+v)*.5,n=(y+y1)*.5;
    const t=art.theme(a.x+m*co-n*si,a.y+m*si+n*co);slab(g,u,y,v-1.2,y1-1.3,t,random);x=nx;
   }
   y=y1;row++;
  }
  g.restore();
 }
}
export function paintPremiumLanes(g,w,art){
 const lanes=w.paths.map((p,i)=>({p,s:roadSamples(p,5),phase:2.45+i*2.1,seed:91023+i*683})).filter(q=>q.s.pts.length>1);
 for(const q of lanes){g.fillStyle='#64745a43';g.fill(ribbon(q.s,67,q.phase));g.fillStyle=grad(g,q.s,'#9c987f','#8c7c69',.88);g.fill(ribbon(q.s,59,q.phase));g.fillStyle=grad(g,q.s,'#858b7b','#7d7465',1);g.fill(ribbon(q.s,50,q.phase))}
 for(const q of lanes){
  g.save();g.clip(ribbon(q.s,50,q.phase));pavements(g,q.p,art,q.seed);g.restore();
  const random=rand(q.seed+414);
  for(let i=0;i<q.s.pts.length;i+=2){
   const a=q.s.pts[i],t=art.theme(a.x,a.y);
   for(const side of [-1,1]){
    const e=side*(54+edge(a.d,side,q.phase)+random()*8),x=a.x+a.nx*e,y=a.y+a.ny*e;
    if(random()<.60)moss(g,x,y,3+random()*5,random);
    if(random()<.61)pebble(g,x,y,3.8+random()*6,a.angle+(random()-.5)*1.6,t<0?'#a6a28c':'#948674',random);
    if(random()<.21)petals(g,x,y,t,random,3);
   }
  }
 }
}
// Convex hull around the actual citadel and its existing three-lane junction.
// Both teams have equal world-space radii and identical entrance topology.
function hull(points){
 const s=points.slice().sort((a,b)=>a.x-b.x||a.y-b.y),cross=(a,b,c)=>(b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x);
 const chain=list=>{const h=[];for(const p of list){while(h.length>1&&cross(h.at(-2),h.at(-1),p)<=0)h.pop();h.push(p)}return h};
 return chain(s).slice(0,-1).concat(chain(s.slice().reverse()).slice(0,-1));
}
function courtOutline(b,j,r0,r1,wave=0){
 let points=[];
 for(const [p,r] of [[b,r0],[j,r1]])for(let n=0;n<48;n++){const a=n*TAU/48,rr=r+wave*Math.sin(a*7+.5);points.push({x:p.x+rr*Math.cos(a),y:p.y+rr*Math.sin(a)})}
 const poly=hull(points),path=new Path2D();poly.forEach((p,i)=>i?path.lineTo(p.x,p.y):path.moveTo(p.x,p.y));path.closePath();return {path,poly};
}
function segmentDistance(x,y,a,b){const dx=b.x-a.x,dy=b.y-a.y,t=clamp(((x-a.x)*dx+(y-a.y)*dy)/(dx*dx+dy*dy||1));return Math.hypot(x-a.x-dx*t,y-a.y-dy*t)}
function roadGap(x,y,w){return Math.min(...w.paths.flatMap(path=>path.slice(1).map((b,i)=>segmentDistance(x,y,path[i],b))))}
function entranceJunction(w,b){
 // Classic extends each lane to the keep itself. The next point is the
 // original common three-lane junction, not the endpoint at the keep.
 const candidates=w.paths.flatMap(p=>[p[1],p.at(-2)]).filter(p=>p&&length(b,p)>1);
 return candidates.reduce((x,y)=>length(b,x)<=length(b,y)?x:y);
}
const cleanCrestStone=['#b8b7b2','#afaea9','#c0bfb9','#b5b4ae','#c6c5bf','#b0afaa','#bcbbb6'];
function ringTile(g,c,r0,r1,n,team,phase=0,clean=false){
 const t=team?1:-1;
 for(let i=0;i<n;i++){
  const a=phase+i*TAU/n+.012,b=phase+(i+1)*TAU/n-.012;
  g.beginPath();g.arc(c.x,c.y,r1,a,b);g.arc(c.x,c.y,r0,b,a,true);g.closePath();
  const slot=(i*3+Math.floor(r0))%7;
  g.fillStyle=clean?cleanCrestStone[slot]:stoneColor(t,slot);g.fill();
 }
}
function circleStroke(g,c,r,col,width){g.strokeStyle=col;g.lineWidth=width;g.beginPath();g.arc(c.x,c.y,r,0,TAU);g.stroke()}
function crest(g,c,team,phase,clean=false){
 const ink=team?'#80605a':'#527d78',gold=team?'#c3a27b':'#c3b08b';
 ringTile(g,c,101,120,30,team,phase,clean);
 ringTile(g,c,78,98,24,team,phase+.04,clean);
 circleStroke(g,c,99,ink,3.8);circleStroke(g,c,121,gold,3.2);circleStroke(g,c,76,'#827e6d',1.8);
 blob(g,c.x,c.y,73,73,clean?'#bab9b4':team?'#aaa091':'#b9bba7');
 if(clean){const grain=rand(0x73b6);g.save();g.beginPath();g.arc(c.x,c.y,72,0,TAU);g.clip();for(let k=0;k<600;k++){const a=grain()*TAU,r=72*Math.sqrt(grain()),x=c.x+Math.cos(a)*r,y=c.y+Math.sin(a)*r,rr=.35+grain()*.75;blob(g,x,y,rr*1.5,rr,k%2?'#72716b1f':'#f3f1e720',a);}g.restore();}
 g.save();g.translate(c.x,c.y);g.rotate(phase);
 // Incised, stylised sakura crest; subdued inlay, never a target marker.
 for(let i=0;i<5;i++){
  g.rotate(TAU/5);g.beginPath();g.moveTo(0,1);g.bezierCurveTo(-32,-12,-38,-45,-12,-61);g.quadraticCurveTo(0,-48,12,-61);g.bezierCurveTo(38,-45,32,-12,0,1);g.closePath();
  g.fillStyle=ink+'b6';g.fill();g.strokeStyle=gold;g.lineWidth=2;g.stroke();
  g.beginPath();g.moveTo(0,-8);g.quadraticCurveTo(3,-30,0,-47);g.strokeStyle=gold+'a0';g.lineWidth=1.4;g.stroke();
 }
 blob(g,0,0,8.5,8.5,gold);blob(g,0,0,4.5,4.5,ink);g.restore();
}
export function paintPremiumPlazas(g,w,art){
 for(const b of w.bases){
  const j=entranceJunction(w,b),team=b.team,random=rand(3319+team*9821),theta=Math.atan2(j.y-b.y,j.x-b.x);
  const outer=courtOutline(b,j,176,194,5),inner=courtOutline(b,j,159,177,0);
  g.fillStyle=team?'#6a6958a3':'#7a8a6e9c';g.fill(outer.path);
  g.fillStyle=team?'#a69a88':'#b6b4a1';g.fill(inner.path);
  // Broad courtyard field, clipped to the two connected circles. Shared tile
  // atlas, not separate 3D meshes or a new navigation footprint.
  g.save();g.clip(inner.path);g.translate(b.x,b.y);g.rotate(theta);
  const L=length(b,j);let y=-186,row=0;
  while(y<186){const h=20+random()*9;let x=-169-(row%2?13:0);
   while(x<L+185){const w=19+random()*18;slab(g,x,y,x+w-1.35,y+h-1.3,team?1:-1,random);x+=w}y+=h;row++;
  }
  g.restore();
  // Main keep and open spawn court use related but distinct radial paving.
  g.save();g.clip(inner.path);
  ringTile(g,b,108,131,36,team,theta);
  ringTile(g,b,134,153,40,team,theta+.045);
  circleStroke(g,b,132,team?'#79685d':'#708a81',3.2);circleStroke(g,b,154,team?'#b6a18a':'#aaa99a',2.4);
  crest(g,j,team,theta-Math.PI/2);
  g.restore();
  // Boundary stones and planted beds only outside travel corridors; these are
  // baked markings/vegetation on already existing surface, not colliders.
  for(let i=0;i<outer.poly.length;i++){
   const a=outer.poly[i],z=outer.poly[(i+1)%outer.poly.length],L=length(a,z),angle=Math.atan2(z.y-a.y,z.x-a.x);
   for(let k=2;k<L;k+=12){const x=mix(a.x,z.x,k/L),y=mix(a.y,z.y,k/L);
    if(x<9||y<9||x>w.size-9||y>w.size-9||roadGap(x,y,w)<77)continue;
    pebble(g,x,y,4.5+random()*3.4,angle,team?'#918472':'#aaa18c',random);
    if(random()<.72)moss(g,x,y,4+random()*4,random);
    if(random()<.30)petals(g,x,y,team?1:-1,random,6);
   }
  }
 }
}

export const CLEAN_SAKURA_CREST_RADIUS=122.6;
export function cleanSakuraCrestSites(w){
 if(w?.index!==0||!Array.isArray(w.bases)||w.bases.length!==2||!Array.isArray(w.paths)||w.paths.some(p=>p.length<3)||!w.paths.length)return [];
 const sites=w.bases.map((b,i)=>{const j=entranceJunction(w,b),phase=Math.atan2(j.y-b.y,j.x-b.x)-Math.PI/2;return {x:j.x,y:j.y,team:b.team??i,phase,r:CLEAN_SAKURA_CREST_RADIUS}});
 if(sites.some(s=>![s.x,s.y,s.phase].every(Number.isFinite)||s.x<s.r||s.y<s.r||s.x>w.size-s.r||s.y>w.size-s.r)||Math.hypot(sites[0].x+sites[1].x-w.size,sites[0].y+sites[1].y-w.size)>1e-6)return [];
 return sites;
}
export function paintCleanSakuraCrests(canvas,w){
 const sites=cleanSakuraCrestSites(w);if(!sites.length||!canvas?.getContext||!(canvas.width>0&&canvas.height>0))return {applied:0,sites:[]};
 const g=canvas.getContext('2d');g.save();g.setTransform(canvas.width/w.size,0,0,canvas.height/w.size,0,0);g.globalAlpha=1;g.globalCompositeOperation='source-over';g.setLineDash([]);
 for(const c of sites){g.save();g.beginPath();g.arc(c.x,c.y,c.r,0,TAU);g.clip();blob(g,c.x,c.y,c.r+1,c.r+1,'#92918c');crest(g,c,c.team,c.phase,true);g.restore();}
 g.restore();return {applied:sites.length,sites};
}
