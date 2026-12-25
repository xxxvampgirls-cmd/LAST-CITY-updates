// Original Japanese winter shrine, modeled around the owner's illustrated visual reference. No copied image textures.
export function iceCitadelPlan(team=0){
 const buckets=new Map(),TAU=Math.PI*2;
 const palette={stone:[.68,.68,.72],stoneHigh:[.82,.81,.82],mortar:[.35,.36,.40],wood:[.70,.37,.18],dark:[.35,.17,.083],warm:[.85,.49,.23],roof:[.29,.43,.65],snow:[.98,.99,1],snowDark:[.70,.81,.93],window:[1,.60,.13],gold:[.93,.63,.20],team:team?[.77,.10,.095]:[.11,.42,.65]};
 function buf(kind){if(!buckets.has(kind))buckets.set(kind,{kind,positions:[],colors:[],uvs:[],indices:[]});return buckets.get(kind)}
 const shade=(c,v=1)=>c.map(x=>Math.max(0,Math.min(1,x*v)));
 function face(kind,pts,c,want=null){const a=buf(kind),off=a.positions.length/3;const u=pts[1].map((x,i)=>x-pts[0][i]),v=pts[2].map((x,i)=>x-pts[0][i]),n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];if(!want&&(kind==='snow'||kind==='roof'))want=[0,1,0];const flip=want&&n.reduce((s,x,i)=>s+x*want[i],0)<0;const axis=n.map(Math.abs).indexOf(Math.max(...n.map(Math.abs)));for(const p of pts){a.positions.push(...p);a.colors.push(...c,1);a.uvs.push((axis===0?p[2]:p[0])/28,(axis===1?p[2]:p[1])/28)}for(let i=1;i+1<pts.length;i++)a.indices.push(off,flip?off+i+1:off+i,flip?off+i:off+i+1)}
 function box(kind,x,y,z,w,h,d,c){const a=x-w/2,b=x+w/2,l=z-d/2,r=z+d/2,t=y+h;face(kind,[[a,y,l],[b,y,l],[b,t,l],[a,t,l]],shade(c,.86),[0,0,-1]);face(kind,[[b,y,r],[a,y,r],[a,t,r],[b,t,r]],shade(c,.98),[0,0,1]);face(kind,[[a,y,r],[a,y,l],[a,t,l],[a,t,r]],shade(c,.90),[-1,0,0]);face(kind,[[b,y,l],[b,y,r],[b,t,r],[b,t,l]],shade(c,.95),[1,0,0]);face(kind,[[a,t,l],[b,t,l],[b,t,r],[a,t,r]],shade(c,1.10),[0,1,0]);}
 function poly(kind,x,z,y,rt,rb,h,n,c,rot=Math.PI/8){const lo=[],hi=[];for(let i=0;i<n;i++){let a=rot+i*TAU/n;lo.push([x+Math.cos(a)*rb,y,z+Math.sin(a)*rb]);hi.push([x+Math.cos(a)*rt,y+h,z+Math.sin(a)*rt])}for(let i=0;i<n;i++){let j=(i+1)%n;let ang=rot+(i+.5)*TAU/n;face(kind,[lo[i],lo[j],hi[j],hi[i]],shade(c,.86+.13*(i%3)/2),[Math.cos(ang),0,Math.sin(ang)])}face(kind,hi,shade(c,1.05),[0,1,0]);}
 // Raised foundation, rough ashlar with bevel-like sloping faces instead of a flat box.
 function rock(x,z,y,w,d,h,k){
   const lo=[],mid=[],top=[],n=7;for(let i=0;i<n;i++){let a=i*TAU/n+.18*k,r=.82+.18*Math.sin(i*2.16+k);lo.push([x+Math.cos(a)*w*.5*r,y,z+Math.sin(a)*d*.5*r]);mid.push([x+Math.cos(a)*w*.48*r,y+h*.64,z+Math.sin(a)*d*.49*r]);top.push([x+Math.cos(a)*w*.39*r,y+h*(.91+.045*Math.sin(i*4+k)),z+Math.sin(a)*d*.39*r]);}
   for(let i=0;i<n;i++){let j=(i+1)%n,a=(i+.5)*TAU/n+.18*k,want=[Math.cos(a),0,Math.sin(a)];face('stone',[lo[i],lo[j],mid[j],mid[i]],shade(palette.stone,.78+.24*Math.sin(i*1.6+k)**2),want);face('stone',[mid[i],mid[j],top[j],top[i]],shade(palette.stoneHigh,.78+.22*Math.sin(i+k)**2),want);}
   face('snow',top.map(p=>[p[0],p[1]+.6,p[2]]),palette.snow);
 }
 // Beveled cutaway terrace leaves the stair flight physically exposed.
 // Its front edge is behind the first tread, rather than a full disk burying the stairs.
 const terrace=[[-55,-50],[55,-50],[67,-35],[69,23],[58,42],[26,46],[-26,46],[-58,42],[-69,23],[-67,-35]];
 const level=(p,y,k)=>[p[0]*k,y,p[1]*k];
 for(let i=0;i<terrace.length;i++){
   const a=terrace[i],b=terrace[(i+1)%terrace.length];
   face('stone',[level(a,0,1.035),level(b,0,1.035),level(b,11,1),level(a,11,1)],shade(palette.stone,.8+.15*Math.sin(i*1.1)**2));
   face('stone',[level(a,11,1),level(b,11,1),level(b,14,.965),level(a,14,.965)],palette.stoneHigh);
   if(i!==5)face('snow',[level(a,14.35,.83),level(b,14.35,.83),level(b,14.35,.965),level(a,14.35,.965)],palette.snow);
 }
 face('stone',terrace.map(p=>level(p,14,.965)),palette.stoneHigh,[0,1,0]);
 for(let i=0;i<20;i++){let a=i*TAU/20;if(Math.sin(a)>.79)continue;rock(Math.cos(a)*70,Math.sin(a)*65,1,16+4*Math.sin(i*2),14,10+i%3*2,i);}
 for(let i=0;i<7;i++){const y=12-i*1.68,z=47+i*4.8;box('stone',0,y,z,37+i*.55,1.68,5.6,shade(palette.stoneHigh,1-.035*i));box('stone',0,y+.99,z+2.2,38+i*.55,.7,1.2,shade(palette.stoneHigh,1.09));}
 // Polished timber architecture. Panel seams and leading beams physically modeled.
 function story(w,d,z,y,h,posts){
   const wall=shade(palette.wood,.91);
   box('trim',0,y,z,w,h,d,wall);
   for(let s of [-1,1]){
     for(let row=1;row<4;row++){
       box('trim',0,y+row*h/4,z+s*(d/2+.12),w,.55,.55,palette.dark);
       box('trim',s*(w/2+.12),y+row*h/4,z,.55,.55,d,palette.dark);
     }
     for(let i=0;i<=posts;i++){
       let x=-w/2+i*w/posts;box('trim',x,y,z+s*(d/2+.8),3.5,h,3.5,palette.warm);
       box('trim',x,y,z+s*(d/2+1.1),4.3,3.0,4.2,palette.gold);
       box('trim',x,y+h-3,z+s*(d/2+.8),5.5,3,4.2,palette.dark);
     }
     for(let i=0;i<=3;i++){
       let zz=z-d/2+i*d/3;box('trim',s*(w/2+.8),y,zz,3.5,h,3.5,palette.warm);
     }
   }
   for(let a of [y+1,y+h-3]){box('trim',0,a,z,w+5,2.8,d+5,palette.dark);box('trim',0,a+2.7,z,w+6,.85,d+6,palette.gold);}
 }
 // Deep inset glowing paper doors and mullions (front/back and side walls).
 function shoji(x,z,y,w,h,sign=1,side=false){
   const T=(p)=>side?[p[2],p[1],p[0]]:p;
   function b(kind,xx,yy,zz,ww,hh,dd,c){if(side)box(kind,zz,yy,xx,dd,hh,ww,c);else box(kind,xx,yy,zz,ww,hh,dd,c)}
   b('trim',x,y-.9,z,w+3,h+2,1.6,palette.dark);
   const Z=z+sign*1.05, pts=[[x-w/2,y,Z],[x+w/2,y,Z],[x+w/2,y+h,Z],[x-w/2,y+h,Z]].map(T);
   face('windows',pts,palette.window,side?[sign,0,0]:[0,0,sign]);
   const n=w>18?6:4,m=h>20?5:3;
   for(let i=0;i<=n;i++)b('trim',x-w/2+i*w/n,y,Z+sign*.2,.62,h,.72,palette.dark);
   for(let i=0;i<=m;i++)b('trim',x,y+i*h/m,Z+sign*.2,w,.65,.72,palette.dark);
   b('trim',x,y-1.5,Z,w+4,1.3,3,palette.warm);
 }
 // Hipped, concave Japanese tiled roof. Raised sweeping corners and rolled ridges.
 // Roof tiles are continuous geometry, snow surfaces have a raised uneven edge.
 function hipped(z,y,w,d,h,cols=22,rows=9){
   const point=(side,u,t,offset=0)=>{
     const e=1-t,hw=w/2*(.42+.58*e),hd=d/2*(.075+.925*e);
     const lift=5.0*Math.pow(Math.abs(u),5)*e*e + h*Math.pow(t,1.48);
     const x=side===0||side===2?u*hw:(side===1?hw:-hw);
     const zz=side===0?hd:side===2?-hd:u*hd;
     return [x,y+lift+offset,z+zz];
   };
   for(let side=0;side<4;side++){
     const N=side%2?Math.round(cols*.66):cols;
     for(let j=0;j<rows;j++)for(let i=0;i<N;i++){
       const u=2*i/N-1,v=2*(i+1)/N-1,t=j/rows,t1=(j+1)/rows;
       const c=shade(palette.roof,.83+.22*(.5+.5*Math.sin(i*3.3+j*1.93+side)));
       face('roof',[point(side,u,t),point(side,v,t),point(side,v,t1),point(side,u,t1)],c);
       // Rounded longitudinal tile seams are ridged at every channel; cross seams stagger slightly.
       const u1=u+.026*(2/N);
       face('roof',[point(side,u,t,.76),point(side,u1+.022,t,.76),point(side,u1+.022,t1,.55),point(side,u,t1,.55)],shade(palette.roof,1.30));
       if(j%2===0){const a=t1-.018;face('roof',[point(side,u,a,.22),point(side,v,a,.22),point(side,v,t1,.44),point(side,u,t1,.44)],shade(palette.roof,.70));}
     }
     // Deep curved wooden fascias at eave and a ribbon of gold below the snow line.
     for(let i=0;i<N;i++){
       let u=2*i/N-1,v=2*(i+1)/N-1;
       face('trim',[point(side,u,0,-2.2),point(side,v,0,-2.2),point(side,v,0,.1),point(side,u,0,.1)],palette.dark);
       face('trim',[point(side,u,0,-1.25),point(side,v,0,-1.25),point(side,v,0,-.45),point(side,u,0,-.45)],palette.gold);
       let a=.23+.028*Math.sin(i*.84+side),b=.23+.028*Math.sin((i+1)*.84+side);
       // Snow drifts accumulated across eaves and an irregular broken ridge cap.
       face('snow',[point(side,u,0,1.55),point(side,v,0,1.55),point(side,v,b,1.75),point(side,u,a,1.75)],shade(palette.snow,.95+.04*Math.sin(i*1.37+side)));
       face('snow',[point(side,u,0,1.55),point(side,v,0,1.55),point(side,v,0,.20),point(side,u,0,.20)],palette.snowDark);
       let t=.72+.026*Math.sin(i*.81+side),q=.72+.026*Math.sin((i+1)*.81+side);
       face('snow',[point(side,u,t,1.9),point(side,v,q,1.9),point(side,v,1,2.0),point(side,u,1,2.0)],palette.snow);
     }
   }
   box('roof',0,y+h-.1,z,w*.42+2.4,2.3,3.9,shade(palette.roof,1.18));
   box('snow',0,y+h+2.2,z,w*.42+3.2,1.35,4.9,palette.snow);
   // Gilded corner finials as actual relief, not decal.
   for(let x of [-1,1])for(let zz of [-1,1]){
     const xx=x*w/2,zz0=z+zz*d/2;
     face('trim',[[xx-2*x,y+4.6,zz0],[xx,y+5.5,zz0],[xx+1.5*x,y+11,zz0-1.7*zz],[xx-2.8*x,y+8,zz0-2*zz]],palette.gold);
   }
 }
 story(103,69,-4,14,38,4);
 for(let s of [-1,1]){
   shoji(-34,-4+s*34.5,25,23,21,s);shoji(34,-4+s*34.5,25,23,21,s);
   if(s<0)shoji(0,-4+s*34.5,25,21,21,s);
   shoji(-18,s*51.5,25,19,21,s,true);shoji(12,s*51.5,25,19,21,s,true);
 }
 hipped(-4,54,137,98,29);
 // Tall compact upper floor and roof; setback keeps silhouette vertical.
 story(66,45,-9,74,32,3);
 for(let s of [-1,1]){for(let x of [-22,0,22])shoji(x,-9+s*22.5,83,15,17,s);for(let x of [-18,1])shoji(x,s*33,83,15,17,s,true);}
 hipped(-9,108,94,70,27,20,8);
 // Arched front canopy: elegant karahafu profile, with the same layered snow.
 const aw=33,z0=31,z1=58,N=22;const arch=(u,v,offset=0)=>[aw*u,50+17*Math.pow(Math.max(0,1-u*u),1.8)+4*Math.pow(Math.abs(u),5)+4*(1-v)+offset,z0+(z1-z0)*v];
 for(let i=0;i<N;i++){const a=2*i/N-1,b=2*(i+1)/N-1;
   for(let j=0;j<5;j++){let t=j/5,v=(j+1)/5;face('roof',[arch(a,t),arch(b,t),arch(b,v),arch(a,v)],shade(palette.roof,.91+.16*Math.sin(i*1.3)**2));}
   face('trim',[arch(a,1,-3),arch(b,1,-3),arch(b,1,.1),arch(a,1,.1)],palette.dark);
   face('trim',[arch(a,1,-1.4),arch(b,1,-1.4),arch(b,1,-.65),arch(a,1,-.65)],palette.gold);
   face('snow',[arch(a,.73,1.55),arch(b,.78,1.55),arch(b,1,1.55),arch(a,1,1.55)],palette.snow);
 }
 // Lit temple doorway, two deep wooden pillars and stone landing.
 box('trim',0,14,38,36,34,12,palette.dark);shoji(0,44.5,16,28,28,1);
 for(let s of [-1,1]){
   box('trim',s*20,14,49,4.9,36,4.9,palette.warm);
   box('trim',s*20,14,49,6.3,4,6.3,palette.gold);
   box('trim',s*20,45,49,7,4,7,palette.gold);
 }
 // Circular sakura crest with five carved petals, two banner poles and warm lanterns.
 function disc(x,y,z,r,c,kind='trim'){
   let a=[];for(let i=0;i<28;i++){let k=i*TAU/28;a.push([x+Math.cos(k)*r,y+Math.sin(k)*r,z]);}face(kind,a,c,[0,0,1]);
 }
 function flower(x,y,z,r){
   for(let i=0;i<5;i++){let a=i*TAU/5+Math.PI/2,pts=[];for(let j=0;j<10;j++){let b=j*TAU/10;let u=r*(.47+.37*Math.cos(b)),v=r*.25*Math.sin(b);pts.push([x+u*Math.cos(a)-v*Math.sin(a),y+u*Math.sin(a)+v*Math.cos(a),z]);}face('team',pts,[1,.93,.76],[0,0,1]);}
   disc(x,y,z+.15,r*.16,palette.gold);
 }
 disc(0,55,58.2,10.4,palette.gold);disc(0,55,58.45,8.9,palette.team,'team');flower(0,55,58.7,8.1);
 function lantern(x,z,y){
   box('trim',x,y,z,7,2,7,palette.stoneHigh);box('trim',x,y+2,z,2.0,9,2.0,palette.dark);
   box('trim',x,y+11,z,7,1.5,7,palette.gold);
   box('windows',x,y+12.5,z,5.5,7.5,5.5,palette.window);
   for(let s of [-1,1])for(let t of [-1,1])box('trim',x+s*2.8,y+12.5,z+t*2.8,.7,7.5,.7,palette.dark);
   poly('trim',x,z,y+20.0,2,4.7,2.8,4,palette.dark,Math.PI*.25);
   box('snow',x,y+22.5,z,3.8,.9,3.8,palette.snow);
 }
 for(let s of [-1,1]){
   lantern(s*25,54,11);lantern(s*47,50,10);
   const x=s*62,z=20;poly('trim',x,z,14,1.1,1.4,72,8,palette.warm);poly('trim',x,z,86,1.6,2,4,8,palette.gold);
   box('trim',x,80,z,20,1.8,1.8,palette.gold);box('team',x,44,z,15,35,.65,palette.team);
   flower(x,65,z+.7,5.5);
 }
 // Two compact winter sakuras, as in the supplied concept (bloom clusters instead of
 // expensive alpha cards). They are contained in the already blocked base footprint.
 function branch(a,b,r1,r2){
   const d=b.map((x,i)=>x-a[i]),L=Math.hypot(...d),u=d.map(x=>x/L),k=Math.abs(u[1])>.9?[1,0,0]:[0,1,0];
   let v=[u[1]*k[2]-u[2]*k[1],u[2]*k[0]-u[0]*k[2],u[0]*k[1]-u[1]*k[0]],vl=Math.hypot(...v);v=v.map(x=>x/vl);
   const q=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
   const p=(o,r,i)=>o.map((x,j)=>x+r*(v[j]*Math.cos(i*TAU/6)+q[j]*Math.sin(i*TAU/6)));
   for(let i=0;i<6;i++)face('trim',[p(a,r1,i),p(a,r1,i+1),p(b,r2,i+1),p(b,r2,i)],shade(palette.dark,1.1+i%3*.13));
 }
 function blossoms(x,y,z,r,seed){
   const P=[],N=9,M=5;
   for(let j=0;j<=M;j++)for(let i=0;i<N;i++){const t=j*Math.PI/M,a=i*TAU/N,f=.86+.12*Math.sin(i*3.2+j+seed);P.push([x+Math.sin(t)*Math.cos(a)*r*f,y+Math.cos(t)*r*.71*f,z+Math.sin(t)*Math.sin(a)*r*f]);}
   const cols=[[.90,.39,.66],[.99,.58,.79],[.84,.30,.57],[1,.72,.85]];
   for(let j=0;j<M;j++)for(let i=0;i<N;i++){let a=j*N+i,b=j*N+(i+1)%N,c=a+N,d=b+N;if(j===0)face('trim',[P[a],P[d],P[c]],cols[(i+j+seed)%4]);else if(j===M-1)face('trim',[P[a],P[b],P[c]],cols[(i+j+seed)%4]);else face('trim',[P[a],P[b],P[d],P[c]],cols[(i+j+seed)%4]);}
 }
 for(let s of [-1,1]){
   const x=s*72,z=-10,root=[x,8,z],fork=[x-s*1.5,28,z-1.8];
   branch(root,fork,2.7,1.8);
   for(let i=0;i<6;i++){const a=i*TAU/6,tip=[x+Math.cos(a)*8,34+i%3*3,z+Math.sin(a)*9];branch(fork,tip,1.25,.5);
     blossoms(...tip,6.9,i+(s>0?1:0));blossoms(tip[0]+Math.cos(a)*2.4,tip[1]+3.8,tip[2]+Math.sin(a)*2.4,4.1,i+2);
   }
   blossoms(x,42,z,7.3,2);
 }
 return {parts:[...buckets.values()],crest:143,banner:palette.team,name:'Ice Citadel • Snow Shrine'};
}
