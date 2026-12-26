// Original visual-only Ice Citadel landscape. Links are strictly inside
// existing overlapping grotto collision disks. Gardens use existing sites.
const TAU=Math.PI*2;
export function iceGrottoLinks(cave){
 const out=[],posts=cave?.posts||[];
 // Five posts on each arc. Never join the two arcs across their two entrances.
 for(let i=0;i+1<posts.length;i++){
  if(i%5===4)continue;
  const a=posts[i],b=posts[i+1],dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy),r=Math.min(a.r,b.r);
  if(d<=0||d>=2*r-1.1)continue;
  // Conservative rectangular strip lies inside at least one existing disk
  // at every longitudinal coordinate (midpoint is worst case).
  const halfWidth=.88*Math.sqrt(r*r-d*d/4);
  if(halfWidth<1.5)continue;
  out.push({a,b,x:(a.x+b.x)/2,y:(a.y+b.y)/2,length:d,halfWidth,angle:Math.atan2(dy,dx),height:r*1.85});
 }
 return out;
}
function pack(P,U,I,snow,offset=.009){
 const S=P.map((v,i)=>i%3===2?v+offset:v);
 return {rock:{positions:P,uvs:U,indices:I},snow:{positions:S,uvs:U,indices:snow}};
}
export function iceRidgeMesh(){
 const P=[],U=[],I=[],snow=[],X=9,Y=7;
 // Long stratum with an asymmetric, low saddle, not a uniform fence. The
 // whole footprint stays within x +-0.5, y +-0.5; endpoints join old rocks.
 for(let i=0;i<X;i++){
  const u=i/(X-1),x=u-.5,crest=.67+.06*Math.cos(u*TAU)-.07*Math.sin(u*TAU*1.5);
  for(let j=0;j<Y;j++){
   const v=j/(Y-1),y=v-.5,w=[-.04,.25,.50,.69,.45,.22,-.04][j],
    ledge=.045*Math.sin(i*2.32+j*1.7)*Math.sin(v*Math.PI);
   P.push(x,y,w*crest+.04*Math.sin(i*1.8)*Math.sin(v*Math.PI)+ledge);U.push(u*1.4,v*.72+w*.24);
  }
 }
 for(let i=0;i<X-1;i++)for(let j=0;j<Y-1;j++){
  const a=i*Y+j,b=a+Y,c=b+1,d=a+1,t=[a,b,c,a,c,d];I.push(...t);
  if(j===2||j===3||j===4&&i%3!==0||j===1&&i%3===1)snow.push(...t);
 }
 return pack(P,U,I,snow,.012);
}
export function iceGardenMound(){
 const P=[],U=[],I=[],snow=[],N=18,K=4;
 const ringR=[.91,.84,.67,.38],h=[-.025,.055,.115,.148];
 for(let j=0;j<K;j++)for(let i=0;i<=N;i++){
   const a=(i%N)*TAU/N,d=ringR[j]*(.96+.03*Math.sin(3*a+.3)+.03*Math.sin(7*a+.5)),
    x=Math.cos(a)*d,y=Math.sin(a)*d*.91,z=h[j]+(j===0?0:.018*Math.sin(3*a+j*.8));
   P.push(x,y,z);U.push(x*.66+.5,y*.66+.5);
 }
 for(let j=0;j<K-1;j++)for(let i=0;i<N;i++){const a=j*(N+1)+i,b=a+1,c=a+N+1,d=c+1,t=[a,b,c,b,d,c];I.push(...t);if(j>=1||j===0&&i%5===2)snow.push(...t);}
 let c=P.length/3;P.push(0,0,.154);U.push(.5,.5);for(let i=0;i<N;i++){let a=(K-1)*(N+1)+i,t=[a,a+1,c];I.push(...t);snow.push(...t);}
 return pack(P,U,I,snow,.008);
}
export function iceGardenPlan(w,z){
 const flip=z.x>w.size/2||(z.x===w.size/2&&z.y>w.size/2),ox=flip?w.size-z.x:z.x,oy=flip?w.size-z.y:z.y,
  seed=((Math.imul(Math.round(ox*11),73856093)^Math.imul(Math.round(oy*13),19349663))>>>0),
  variant=seed%4,rot=(seed%360)*Math.PI/180+(flip?Math.PI:0);
 // Unequal plant forms and an actual stone lantern, within original radius.
 // radius is conservative horizontal silhouette bound, not a new blocker.
 const options=[
  [{kind:'pine',x:-.13,y:.11,radius:.63,height:1.12},{kind:'pine',x:.47,y:.30,radius:.28,height:.85},{kind:'lantern',x:.50,y:-.37,radius:.24,height:1.03},{kind:'boulder',x:-.39,y:-.47,radius:.29,height:.42}],
  [{kind:'pine',x:.06,y:.04,radius:.72,height:1.04},{kind:'lantern',x:-.53,y:-.30,radius:.24,height:.83},{kind:'boulder',x:.52,y:-.41,radius:.25,height:.54}],
  [{kind:'pine',x:-.24,y:.12,radius:.57,height:.91},{kind:'pine',x:.34,y:.30,radius:.39,height:1.18},{kind:'lantern',x:.35,y:-.43,radius:.24,height:1.08},{kind:'boulder',x:-.34,y:-.40,radius:.32,height:.45}],
  [{kind:'pine',x:.04,y:-.11,radius:.66,height:1.19},{kind:'lantern',x:-.5,y:.35,radius:.24,height:.95},{kind:'boulder',x:.50,y:.35,radius:.31,height:.68}],
 ];
 return {variant,rot,parts:options[variant]};
}
