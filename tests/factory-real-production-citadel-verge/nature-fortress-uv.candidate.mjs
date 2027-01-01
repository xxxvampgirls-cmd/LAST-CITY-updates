// Original map-0 fortress geometry. Five rigid sections let the existing
// Classic collapse animate meaningful pieces without extra per-frame geometry.
export function fortressOn(index,query){
 return index===0&&!query.has('legacyWorld')&&(query.get('battleground')||'full')==='full'&&query.get('fortress')!=='off';
}
const hex=h=>[0,2,4].map(i=>parseInt(h.slice(i,i+2),16)/255);
const rgb=(v,k)=>v.map(x=>Math.min(1,x*k));
const bevel=(w,d,c)=>[[-w+c,-d],[w-c,-d],[w,-d+c],[w,d-c],[w-c,d],[-w+c,d],[-w,d-c],[-w,-d+c]];
const rect=(w,d)=>[[-w,-d],[w,-d],[w,d],[-w,d]];
const tau=Math.PI*2;
function mesh(anchor,palette){
 const positions=[],colors=[],indices=[],uvs=[];
 const category=c=>c===palette.window?5:c===palette.roof?0:[palette.bracket,palette.shade,palette.rail].includes(c)?1:[palette.plinth,palette.edge,palette.steps].includes(c)?2:c===palette.wall?3:4;
 const atlas=(slot,u,v)=>slot===5?[.94,.017]:slot===4?[.994,.006]:[(slot%2*.5+12/1024+u*488/1024),1-(Math.floor(slot/2)*.5+12/1024+v*488/1024)];
 function surfaceUV(points,slot){
  let min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];for(const p of points)for(let k=0;k<3;k++){min[k]=Math.min(min[k],p[k]);max[k]=Math.max(max[k],p[k])}
  const size=max.map((v,k)=>v-min[k]), axes=[0,1,2].sort((a,b)=>size[b]-size[a]).slice(0,2);if(axes.includes(1)){axes.splice(axes.indexOf(1),1);axes.push(1)};const [a,b]=axes;
  let scale=slot===1?65:slot===2?110:130;return points.map(p=>atlas(slot,.06+Math.min(.88,size[a]/scale)*(p[a]-min[a])/Math.max(.001,size[a]),.06+Math.min(.88,size[b]/scale)*(p[b]-min[b])/Math.max(.001,size[b])));
 }
 function poly(points,c,slot=category(c),custom=null){
  const i=positions.length/3;
  for(const point of points){positions.push(...point.map((v,k)=>v-anchor[k]));colors.push(...c,1);}
  for(const uv of custom?custom.map(([u,v])=>atlas(slot,u,v)):surfaceUV(points,slot))uvs.push(...uv);
  for(let j=1;j<points.length-1;j++)indices.push(i,i+j+1,i+j);
 }
 function ring(p,x,z,y){return p.map(([a,b])=>[x+a,y,z+b]);}
 function bands(low,high,c){
  for(let i=0;i<low.length;i++){
   const j=(i+1)%low.length;
   poly([low[i],low[j],high[j],high[i]],rgb(c,.82+.18*Math.sin((i+.5)*tau/low.length)**2),category(c));
  }
 }
 function prism(p,q,x,z,y,h,c,top=c){
  const a=ring(p,x,z,y),b=ring(q,x,z,y+h);
  bands(a,b,c);poly(b,top);
 }
 function box(x,y,z,w,h,d,c){prism(rect(w/2,d/2),rect(w/2,d/2),x,z,y,h,c);}
 function roof(x,z,y,w,d,h,c,trim,tileRows,tiles,hips,premium=false){
  const levels=[];
  for(let j=0;j<=tileRows;j++){
   const t=j/tileRows,radial=premium&&t>0&&t<1?t-.16*Math.sin(Math.PI*t):t,rx=w*(1-(hips?.77:.84)*radial),rz=d*(1-(hips?.76:.48)*radial),line=[];
   for(let k=0;k<4;k++)for(let i=0;i<tiles;i++){
    const u=i/tiles*2-1, xx=[u*rx,rx,-u*rx,-rx][k],zz=[-rz,u*rz,rz,-u*rz][k];
    line.push([x+xx,y+h*(premium?.72*t+.28*t*t:.41*t+.59*t*t)+2.4*Math.abs(u)**7*(1-t)**2,z+zz]);
   }
   levels.push(line);
  }
  for(let j=1;j<levels.length;j++)for(let i=0;i<levels[j].length;i++){
   const k=(i+1)%levels[j].length;
   const along=(i%tiles*13+j*7)%5;
   poly([levels[j-1][i],levels[j-1][k],levels[j][k],levels[j][i]],rgb(c,.86+along*.04+(j%2)*.04),0,[[i%tiles/tiles,(j-1)/tileRows],[(i%tiles+1)/tiles,(j-1)/tileRows],[(i%tiles+1)/tiles,j/tileRows],[i%tiles/tiles,j/tileRows]]);
  }
  const e=levels[0],bottom=e.map(p=>[p[0]*.997+x*.003,p[1]-2.05,p[2]*.997+z*.003]);
  bands(bottom,e,trim);
  const cap=levels.at(-1);
  poly([cap[0],cap[tiles],cap[2*tiles],cap[3*tiles]],rgb(c,.85),0);
 }
 return {positions,colors,indices,uvs,anchor,poly,prism,box,roof};
}
export function fortressPlan(team,{premiumKeep=false}={}){
 const red=!!team;
 const tones=(red?{
  plinth:'46414c',edge:'7b6970',wall:'9f8580',shade:'423042',roof:'55364a',fascia:'c58a54',bracket:'593b4c',
  banner:'973744',window:'e8a661',rail:'773a47',steps:'7e6570',
 }:{
  plinth:'636f73',edge:'bdbda6',wall:'ddd1ae',shade:'527572',roof:'386d73',fascia:'c9a964',bracket:'4b7571',
  banner:'398a88',window:'edce80',rail:'526e6b',steps:'9eac9b',
 });
 const p=Object.fromEntries(Object.entries(tones).map(([k,v])=>[k,hex(v)]));
 const forms=[];
 const add=(x,y,z)=>{const m=mesh([x,y,z],p);forms.push(m);return m};
 const foundation=add(0,0,0), porch=add(0,18,42);
 const peak=add(0,red?58:46,-15),left=add(-47,11,-6),right=add(47,11,-6);
 foundation.prism(bevel(66,65,25),bevel(61,60,24),0,0,0,12,p.plinth,p.edge);
 foundation.prism(bevel(62,61,24),bevel(60,60,24),0,0,12,3,p.edge,p.steps);
 for(let s of [-1,1])for(let i=0;i<5;i++){
  const x=s*(20+i*7);foundation.box(x,13,-56,1,2,7,p.shade);
 }
 for(let i=0;i<4;i++)foundation.box(0,i*3,70-i*4.4,34,3.1,9,p.steps);
 // The lit gateway is the inviting part of the silhouette on both sides.
 porch.box(0,15,42,53,28,19,p.wall);porch.box(0,15,52,22,23,2,p.shade);
 for(const x of [-23,-12,12,23]){
  porch.box(x,15,53,3.6,29,4.3,p.bracket);porch.box(x,36,54,5,2.4,5,p.fascia);
 }
 for(let k=-4;k<=4;k++)porch.box(k*2.15,16,53.3,.52,18.3,.5,p.window);
 porch.roof(0,43,44,31,20,13,p.roof,p.fascia,3,9,false);
 for(const x of [-21,21]){
  porch.box(x,25,57,4,8,4,p.shade);porch.box(x,26,59.3,2.7,5,.7,p.window);
  porch.box(x,32,57,6,1.8,5.5,p.fascia);
 }
 // Blue is broad: tiled palace and two lighter ceremonial wings. Red is
 // a taller masonry donjon with watchtowers and deep burgundy setbacks.
 const levels=red?[[16,38,31,42,54],[61,29,24,26,82],[87,22,19,18,104],[108,15,13,13,123]]:
  [[16,35,35,34,47],[53,27,26,24,76],[80,16,18,15,96]];
 for(const [y,w,d,h,ro] of levels){
  if(red)peak.prism(bevel(w,d,10),bevel(w-2,d-2,8),0,-14,y,h,p.wall,p.shade);
  else peak.box(0,y,-15,2*w,h,2*d,p.wall);
  const front=-15+d;
  if(!premiumKeep){
  for(const z of [front,-15-d])for(let i=-1;i<=1;i++){
   const x=i*(w*.53);
   peak.box(x,y+h*.3,z,7.8,h*.49,1.8,p.shade);
   for(let k=-1;k<=1;k++)peak.box(x+k*1.65,y+h*.34,z+Math.sign(z+15)*1.05,.62,h*.35,1,p.window);
  }
  }else{
   // Keep the six existing shoji groups: two front/rear, one on each
   // formerly blank side. Retain all window bars, old palette and atlas.
   // On tapered red keep, the existing rectangular frame intersects the
   // inscribed wall throughout its height instead of hovering outside.
   for(const side of [-1,1])for(const i of [-1,1]){
    const z=(red?-14:-15)+side*(d-(red?1.3:0)),x=i*(w*.53);
    peak.box(x,y+h*.3,z,7.8,h*.49,1.8,p.shade);
    for(let k=-1;k<=1;k++)peak.box(x+k*1.65,y+h*.34,z+side*1.05,.62,h*.35,1,p.window);
   }
   for(const side of [-1,1]){
    const x=side*(w-(red?1.3:0)),z=red?-14:-15;
    peak.box(x,y+h*.3,z,1.8,h*.49,7.8,p.shade);
    for(let k=-1;k<=1;k++)peak.box(x+side*1.05,y+h*.34,z+k*1.65,1,h*.35,.62,p.window);
   }
  }
  peak.roof(0,-15,ro,w+7,d+7,red?14:15,p.roof,p.fascia,4,red?8:11,red,premiumKeep);
 }
 peak.box(0,red?134:107,-15,13,5,12,p.fascia);
 peak.box(0,red?139:112,-15,9,4,8,p.shade);
 for(const [m,side] of [[left,-1],[right,1]]){
  const x=side*47,z=-3;
  if(red){
   m.prism(bevel(15,22,5),bevel(13,20,5),x,z,15,43,p.plinth,p.wall);
   m.box(x,52,z,25,5,40,p.edge);
   m.roof(x,z,57,19,25,15,p.roof,p.fascia,3,7,true);
   m.box(x,31,19,3,16,1.4,p.window);
   m.box(x,64,z,2,16,2,p.fascia);
  }else{
   m.box(x,15,z,25,25,42,p.wall);
   m.roof(x,z,40,17,25,13,p.roof,p.fascia,3,8,false);
   for(let j=-1;j<=1;j++){
    m.box(x+j*7,23,19,3.8,12,1.45,p.shade);
    m.box(x+j*7,25,20,1.3,8,1,p.window);
   }
  }
  for(let j=0;j<5;j++){
   m.box(x+side*12,15,20+j*5.6,1.9,9,1.8,p.rail);
  }
  m.box(x+side*12,23,31,2.4,1.8,25,p.fascia);
 }
 return {name:red?'Бастион Багрового клёна':'Дворец Лазурного сада',forms,crest:red?151:125,
  banner:hex(red?'9e3748':'2d9195')};
}

