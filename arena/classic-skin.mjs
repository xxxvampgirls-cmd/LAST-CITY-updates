// Landmarks in fractions of height from the front silhouette.
// shoulder x/y, elbow x/y, wrist x/y, hip x/y, base of neck
export const landmarks={
 mayk:[.16,.48,.22,.39,.28,.31,.119,.30,.53],
 voron:[.20,.59,.30,.46,.36,.35,.135,.32,.64],
 iskra:[.23,.51,.33,.40,.40,.31,.15,.29,.56],
 oni:[.145,.59,.22,.49,.29,.40,.113,.32,.63],
 zhbec:[.17,.44,.26,.34,.35,.26,.096,.24,.49],
 nexia:[.14,.50,.19,.41,.245,.31,.091,.31,.55],
 krayn:[.30,.71,.445,.55,.50,.36,.183,.39,.78],
 'magnific_image-to-3d_lJQ0Xsfgv9':[.24,.685,.343,.52,.39,.36,.19,.39,.74],
 'magnific_image-to-3d_WD4HkERcXe':[.26,.68,.405,.51,.44,.34,.171,.37,.755]
};
const clamp=t=>Math.max(0,Math.min(1,t));
export function paint(p,tri,ids,weights,file,H,world,cx,low){
 const [sx,sy,ex,ey,wx,wy,hx,hy,neck]=landmarks[file];
 const n=p.length/3,X=new Float32Array(n),Y=new Float32Array(n);
 const reach=new Float32Array(n).fill(Infinity),body=reach.slice();
 const mat=world.m;
 for(let i=0;i<n;i++){
  const j=i*3;
  const x=X[i]=(mat[0]*p[j]+mat[4]*p[j+1]+mat[8]*p[j+2]+mat[12]-cx)/H;
  const y=Y[i]=(mat[1]*p[j]+mat[5]*p[j+1]+mat[9]*p[j+2]+mat[13]-low)/H;
  const ax=Math.abs(x);
  if(y>wy-.115&&y<sy+.018&&ax>sx*.78){
   const t=clamp(((ax-sx)*(wx-sx)+(y-sy)*(wy-sy))/((wx-sx)**2+(wy-sy)**2));
   if(Math.hypot(ax-sx-t*(wx-sx),y-sy-t*(wy-sy))<.041&&t>.28)reach[i]=0;
  }
  const tank=file==='krayn'||file.endsWith('WD4HkERcXe');
  if(tank&&ax>sx+.062&&y<ey+.09&&y>wy-.22)reach[i]=0;
  if(ax<sx*.65||y>sy+.056||y<wy-(tank?.235:.14))body[i]=0;
 }
 // Propagate labels over the surface (including split UV seams).
 const weld=new Map(),links=[];
 for(let i=0;i<n;i++){
  const k=p[3*i]+','+p[3*i+1]+','+p[3*i+2];
  if(weld.has(k))links.push(i,weld.get(k));else weld.set(k,i);
 }
 const edges=new Uint32Array(tri.length*2+links.length);
 edges.set(links,tri.length*2);
 const cost=new Float32Array(edges.length/2);
 for(let i=0;i<tri.length;i++){
  const a=edges[i*2]=tri[i],b=edges[i*2+1]=tri[i%3===2?i-2:i+1];
  cost[i]=Math.hypot(p[3*a]-p[3*b],p[3*a+1]-p[3*b+1],p[3*a+2]-p[3*b+2])/H;
 }
 for(const dist of [reach,body])for(let k=0;k<48;k++){
  let changed=false;
  for(let e=0;e<edges.length;e+=2){
   const a=edges[e],b=edges[e+1],c=cost[e/2];
   if(dist[a]>dist[b]+c+1e-7){dist[a]=dist[b]+c;changed=true}
   else if(dist[b]>dist[a]+c+1e-7){dist[b]=dist[a]+c;changed=true}
  }
  if(!changed)break;
 }
 const score=new Float32Array(17);
 for(let i=0;i<n;i++){
  score.fill(0);
  const x=Math.abs(X[i]),y=Y[i],base=X[i]<0?5:11;
  const line=sx+(wx-sx)*clamp((sy-y)/(sy-wy));
  const lateral=clamp(.5+(x-line+.105)/.16);
  const likely=Number.isFinite(reach[i])?clamp(.5+(body[i]-reach[i])/.22):lateral;
  const arm=(file==='iskra'?likely*clamp((x-.215)/.11):file==='zhbec'?likely*clamp((x-.15)/.12):likely)*clamp((sy+.075-y)/.14)*clamp((x-sx*.45)/(sx*.55));
  const t=((x-ex)*(wx-sx)+(y-ey)*(wy-sy))/Math.hypot(wx-sx,wy-sy);
  const fore=clamp(.5+t/.105),hand=clamp(.5+(t-Math.hypot(wx-ex,wy-ey))/.07);
  score[base]=arm*(1-fore);score[base+1]=arm*fore*(1-hand);score[base+2]=arm*fore*hand;
  // Keep apron, cloak and centreline panels on the pelvis.
  const depth=Math.abs(p[3*i+2]/H);
  const cloth=file==='iskra'||file==='zhbec';
  const panel=file==='zhbec'?clamp((.235-depth)/.09):cloth?Math.max(clamp((.235-depth)/.09),clamp((.15-y)/.07)):1;
  const leg=(1-arm)*clamp((hy+.015-y)/(.33*hy))*clamp((x-.08*hx)/(.66*hx))*panel;
  const shin=clamp((hy*.69-y)/(.30*hy)),foot=clamp((hy*.34-y)/(.15*hy));
  score[base+3]=leg*(1-shin);score[base+4]=leg*shin*(1-foot);score[base+5]=leg*shin*foot;
  const trunk=1-arm-leg;
  const j=clamp((y-hy)/(sy-hy))*2;
  const head=clamp((y-neck+.045)/.09);
  score[0]=trunk*Math.max(0,1-j);
  score[1]=trunk*(1-Math.abs(1-j));
  score[2]=trunk*Math.max(0,j-1)*(1-head);
  score[4]=trunk*Math.max(0,j-1)*head;
  for(let k=0;k<4;k++){
   let b=0;for(let r=1;r<17;r++)if(score[r]>score[b])b=r;
   ids[4*i+k]=b;weights[4*i+k]=score[b];score[b]=0;
  }
 }
 const extra=relaxSkin(p,tri,ids,weights,17,file.endsWith('WD4HkERcXe')?100:46);
 if(file!=="iskra"&&!file.endsWith("lJQ0Xsfgv9"))return extra;
 // Preserve soles as rigid contact patches, feathering into the ankle cuff.
 for(let i=0;i<n;i++){
  const pin=clamp((.09-Y[i])/.06)*clamp(Math.abs(X[i])/(.48*hx));
  if(!pin)continue;
  const foot=X[i]<0?10:16;
  let best=-1,min=Infinity;
  for(let k=0;k<8;k++){
   const j=4*i+k%4,ix=k<4?ids:extra.moreIds,w=k<4?weights:extra.moreWeights;
   if(ix[j]===foot){best=k;break}
   if(w[j]<min){min=w[j];best=k}
  }
  for(let k=0;k<8;k++){
   const j=4*i+k%4,ix=k<4?ids:extra.moreIds,w=k<4?weights:extra.moreWeights;
   w[j]*=1-pin;
   if(k===best){ix[j]=foot;w[j]+=pin}
  }
 }
 return extra;
}
// Diffuse weights along the triangle surface only. UV splits share one
// virtual vertex. Positions, indices, normals and the texture seams stay intact.
export function relaxSkin(p,tri,ids,weights,count,passes){
 const n=p.length/3,canonical=new Uint32Array(n),weld=new Map();
 let size=0;
 for(let i=0;i<n;i++){
  const key=p[3*i]+','+p[3*i+1]+','+p[3*i+2];
  if(!weld.has(key))weld.set(key,size++);
  canonical[i]=weld.get(key);
 }
 const edges=new Uint32Array(tri.length*2),degree=new Uint32Array(size);
 for(let e=0;e<tri.length;e++){
  const a=canonical[tri[e]],b=canonical[tri[e%3===2?e-2:e+1]];
  edges[e*2]=a;edges[e*2+1]=b;degree[a]++;degree[b]++;
 }
 const width=4,score=new Float32Array(size*count);
 for(let i=0;i<n;i++)for(let j=4*i;j<4*i+4;j++)if(weights[j])score[canonical[i]*count+ids[j]]=weights[j];
 let current=score,next=new Float32Array(score.length);
 for(let pass=0;pass<passes;pass++){
  next.fill(0);
  for(let e=0;e<edges.length;e+=2){
   const a=edges[e]*count,b=edges[e+1]*count;
   for(let j=0;j<count;j++){
    next[a+j]+=current[b+j];next[b+j]+=current[a+j];
   }
  }
  for(let i=0;i<size;i++){
   const k=degree[i] ? .75/degree[i]:0;
   for(let j=i*count;j<(i+1)*count;j++)
    next[j]=degree[i]?next[j]*k+current[j]*.246+score[j]*.004:current[j];
  }
  if(current===score)current=new Float32Array(score.length);
  [current,next]=[next,current];
 }
 // Preserve secondary influences at seams instead of dropping the fifth
 // weight abruptly where two nearby joints exchange rank.
 const moreIds=new Float32Array(ids.length),moreWeights=new Float32Array(weights.length);
 const sorted=new Uint8Array(count);
 for(let i=0;i<n;i++){
  const start=i*width,base=canonical[i]*count;
  let sum=0;
  for(let j=0;j<count;j++){
   let slot=j;
   while(slot&&current[base+sorted[slot-1]]<current[base+j]){
    sorted[slot]=sorted[slot-1];slot--;
   }
   sorted[slot]=j;
  }
  for(let j=0;j<8;j++)sum+=current[base+sorted[j]];
  for(let j=0;j<8;j++){
   const id=sorted[j],slot=start+(j%4);
   (j<4?ids:moreIds)[slot]=id;
   (j<4?weights:moreWeights)[slot]=current[base+id]/sum;
  }
 }
 return {moreIds,moreWeights};
}
