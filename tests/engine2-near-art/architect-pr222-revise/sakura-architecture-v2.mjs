// Procedural exterior kit. +Z entrance, +Y up. One unit = 1/48 of a Classic hero.
const add=(a,b)=>a.map((x,i)=>x+b[i]),sub=(a,b)=>a.map((x,i)=>x-b[i]);
const mul=(a,t)=>a.map(x=>x*t);
const cross=([x,y,z],[u,v,w])=>[y*w-z*v,z*u-x*w,x*v-y*u];
const unit=v=>mul(v,1/Math.hypot(...v));
const rng=seed=>()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
const clamp=x=>Math.max(0,Math.min(1,x));
const WOOD=0,STONE=1,TILE=2,PLASTER=3;
export function materials(seed,age){
  const tex=new Uint8Array(512*512*4),rand=rng(seed);
  const grid=Array.from({length:256*256},rand);
  function noise(x,y){
    const i=Math.floor(x),j=Math.floor(y),p=x-i,q=y-j;
    const g=(u,v)=>grid[(u&255)+256*(v&255)];
    return (1-q)*((1-p)*g(i,j)+p*g(i+1,j))+q*((1-p)*g(i,j+1)+p*g(i+1,j+1));
  }
  for(let k=0;k<4;k++)for(let y=0;y<256;y++)for(let x=0;x<256;x++){
    const a=noise(x/28,y/27),b=noise(x/7,y/6),f=rand();
    const streak=noise(x/4,y/70);
    let light=201+28*a+13*b+12*f;
    if(k===WOOD){
      const line=x+6*noise(x/26,y/75)+2*Math.sin(y*.04);
      light=164+49*streak+13*Math.sin(line*1.42)+16*f+7*Math.sin(line*.33);
    }else if(k===STONE){
      const joint=(x+((y>>6)%2)*62+4*b)%128;
      light=161+49*a+28*b+16*f;
      if((y+3*b)%64<2.5||joint<2.5)light*=.68;
    }else if(k===TILE){
      const t=(x%32)/32,edge=(y+4*Math.cos(t*6.283))%48;
      light=(176+21*Math.sin(t*3.14)+13*Math.exp(-((t-.14)**2)*120)+14*a+9*f);
      if(edge<3)light*=.69;
    }else light-=age*(36*(1-streak)+18*(1-a));
    const moss=age*clamp((.58*a+.34*b+.08*f+.19*y/256-(k===STONE?.59:.69))*8);
    const i=4*((k%2)*256+x+512*((k>>1)*256+y));
    tex.set([.64,.84,.38].map(c=>Math.round(Math.min(255,light*(1-moss+c*moss)))).concat(255),i);
  }
  return tex;
}
export function architecture({kind='house',seed=44,x=0,z=0,yaw=0,height,allow,age, budget=6500}){
  const temple=kind==='temple',ruin=kind==='ruin',random=rng(seed),detail=rng(seed^0x643a21);
  age??=ruin?.97:.24+.26*random();
  if(!['house','temple','ruin'].includes(kind)||!Number.isInteger(seed)||![x,z,yaw,age].every(Number.isFinite)||
    age<0||age>1||!Number.isInteger(budget)||budget<1||typeof height!=='function'||typeof allow!=='function')throw Error('recipe');
  const bays=temple?5:random()<.55?3:4,rows=temple?4:random()<.55?2:3;
  const bay=temple?51+random()*4:48+random()*5, W=bay*bays/2,D=bay*rows/2;
  const wall=temple?85+random()*5:68+random()*5,over=temple?38:23+random()*5;
  const cs=Math.cos(yaw),sn=Math.sin(yaw);
  const world=(a,b)=>[x+cs*a-sn*b,z+sn*a+cs*b];
  const ground=(a,b)=>{const y=height(...world(a,b));if(!Number.isFinite(y))throw Error('terrain');return y};
  const radius=Math.max(Math.hypot(W+over+7,D+over+6),Math.hypot(49,D+55));
  if(!allow(x,z,radius,kind))throw Error('occupied');
  const heights=[];
  for(let i=0;i<=bays*4;i++)for(let j=0;j<=rows*4;j++)
    heights.push(ground(-W-8+i*(2*W+16)/(bays*4),-D-8+j*(2*D+16)/(rows*4)));
  const high=Math.max(...heights),low=Math.min(...heights);
  if(high-low>34)throw Error('slope');
  const floor=high+(temple?19:10),eave=floor+wall;
  const timber=temple?0xb2452b:random()<.5?0x875335:0x764933;
  const dark=temple?0x692820:0x4a3029,stone=0x96958b,cream=0xffebc8;
  const tile=[0x526779,0x455768,0x627377][Math.floor(random()*3)];
  const mesh={positions:[],indices:[],uvs:[],colors:[]};
  const {positions,indices,uvs,colors}=mesh;
  const counts={};
  let part='base';
  const semantic={footings:[],stairs:[],roofBreaks:[],rafters:[],debris:[],eaveBrackets:[],panels:[]};
  function face(points,material,color,shade=1,project=null){
    const start=positions.length/3;
    let n=cross(sub(points[1],points[0]),sub(points[2],points[0]));if(Math.hypot(...n)<1e-7)return;
    const axis=n.map(Math.abs).indexOf(Math.max(...n.map(Math.abs))),dims=axis===1?[0,2]:axis===0?[2,1]:[0,1];
    const uvLocal=points.map(p=>project?project(p):[p[dims[0]],p[dims[1]]]);
    const pitch=material===TILE?51:material===STONE?63:material===WOOD?77:113;
    const ranges=[0,1].map(k=>{const v=uvLocal.map(q=>q[k]),lo=Math.min(...v),hi=Math.max(...v),span=hi-lo,d=Math.max(pitch,span),offset=(1-span/d)*(.28+.34*Math.abs(Math.sin((points[0][0]+points[0][2])*0.031+k*2.77)));return {lo,d,offset}});
    for(let j=0;j<points.length;j++){
      const [a,h,b]=points[j],[u,v]=world(a,b);positions.push(u,h,v);
      const [s,t]=uvLocal[j].map((x,k)=>clamp(ranges[k].offset+(x-ranges[k].lo)/ranges[k].d));
      uvs.push(((material%2)*256+4+247*s)/512,((material>>1)*256+4+247*t)/512);
      const local=typeof shade==='function'?shade(points[j]):shade;
      colors.push(...[16,8,0].map(q=>clamp(((color>>q)&255)*local/255)),1);
    }
    for(let i=2;i<points.length;i++){indices.push(start,start+i-1,start+i);counts[part]=(counts[part]||0)+1;}
  }
  function faceOut(points,want,material,color,shade=1,project=null){const n=cross(sub(points[1],points[0]),sub(points[2],points[0]));if(n.reduce((v,x,i)=>v+x*want[i],0)<0)points=points.slice().reverse();face(points,material,color,shade,project)}
  function solid(a,b,side,depth,m,c,shade=1){
    const ring=p=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v])=>add(p,add(mul(side,u),mul(depth,v))));
    const lo=ring(a),hi=ring(b);
    face([...lo].reverse(),m,c,shade);face(hi,m,c,shade);
    for(let i=0;i<4;i++){
      const j=(i+1)%4;
      face([lo[i],lo[j],hi[j],hi[i]],m,c,shade);
    }
  }
  function box(a,h,b,w,t,d,m,c,s){
    if(Math.min(w,t,d)<=0)throw Error('box');
    solid([a,h-t/2,b],[a,h+t/2,b],[w/2,0,0],[0,0,-d/2],m,c,s);
  }
  function beam(a,b,w,d,c,m=WOOD){
    const n=unit(sub(b,a)),s=unit(cross(n,Math.abs(n[1])>.96?[0,0,1]:[0,1,0]));
    solid(a,b,mul(s,w/2),mul(cross(n,s),d/2),m,c);
  }
  // Receding individual foundation courses, close to the source wall line.
  // The outer ring follows actual local terrain; all lower edges are sampled
  // before geometry construction, not stretched after UV mapping.
  function contactBottom(ring,embed=2){
    const bottom=ring.map(p=>ground(p[0],p[2])-embed),deficit=bottom.map(()=>0);
    for(let i=0;i<ring.length;i++){const j=(i+1)%ring.length,length=Math.hypot(ring[j][0]-ring[i][0],ring[j][2]-ring[i][2]),n=Math.max(1,Math.ceil(length/4));for(let k=0;k<=n;k++){const t=k/n,x=ring[i][0]+(ring[j][0]-ring[i][0])*t,z=ring[i][2]+(ring[j][2]-ring[i][2])*t,y=bottom[i]+(bottom[j]-bottom[i])*t,d=y-ground(x,z)+embed;deficit[i]=Math.max(deficit[i],d);deficit[j]=Math.max(deficit[j],d)}}
    return ring.map((p,i)=>[p[0],bottom[i]-deficit[i],p[2]]);
  }
  function stonePier(a,b,w,d,tone,k){
    const top=floor-3,ring=(sx,sz,y)=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v],i)=>[a+u*w/2*sx+(i%2?1:-1)*.7,y,b+v*d/2*sz]);
    const outer=ring(.96,.96,0),base=contactBottom(outer),mid=base.map((p,i)=>p[1]+(top-p[1])*(.43+.10*Math.sin(k*2.1+i*1.9))),lower=ring(.95,.95,0).map((p,i)=>[p[0],mid[i],p[2]]),upper=ring(.83,.83,0).map((p,i)=>[p[0],mid[i],p[2]]),cap=ring(.88,.88,top);
    if(base.some(p=>top-p[1]>46||top<=p[1]))throw Error('foundation exposure');
    for(let i=0;i<4;i++){const j=(i+1)%4,n=[(outer[i][0]+outer[j][0])/2-a,0,(outer[i][2]+outer[j][2])/2-b];
      faceOut([base[i],base[j],lower[j],lower[i]],n,STONE,stone,p=>tone*(p[1]<mid[i]-2?.84:1));
      faceOut([lower[i],lower[j],upper[j],upper[i]],[0,1,0],STONE,stone,tone*1.08);
      faceOut([upper[i],upper[j],cap[j],cap[i]],n,STONE,stone,tone*.94);
    }
    semantic.footings.push({base,top,kind:'masonry-footing'});
  }
  for(let i=0;i<bays;i++)for(let j=0;j<rows;j++){
    const a=-W+(i+.5)*bay,b=-D+(j+.5)*bay,tone=.86+random()*.14;
    if(i!==0&&i!==bays-1&&j!==0&&j!==rows-1)continue; // hidden interior plinth volume not rendered
    stonePier(a+(i===0?-2:i===bays-1?2:0),b+(j===0?-2:j===rows-1?2:0),
      bay+(i===0||i===bays-1?4:0),bay+(j===0||j===rows-1?4:0),tone,i*rows+j);
  }
  box(0,floor-2,0,W*2+16,4,D*2+16,WOOD,dark);
  const entry=bays%2?0:-bay/2,steps=temple?6:4;
  const rise=(floor-ground(entry,D+8+steps*7))/(steps+1);
  if(rise<=0||rise>9)throw Error('approach');
  for(let i=0;i<steps;i++){
    const z0=D+8+i*7,z1=z0+7.05,w=(temple?79:51)/2,top=floor-(i+1)*rise;
    const outer=[[entry-w,0,z0],[entry+w,0,z0],[entry+w,0,z1],[entry-w,0,z1]],base=contactBottom(outer),g=[];
    for(let k=0;k<=8;k++)for(let j=0;j<=4;j++)g.push(ground(entry-w+2*w*k/8,z0+(z1-z0)*j/4));
    // Some native viewpoints cross small slopes; reject unusable stair rather than bury tread.
    if(top<Math.max(...g)-.3)throw Error('approach terrain');
    const front=[[entry-w,top-.7,z1],[entry+w,top-.7,z1]],t=[[entry-w,top,z0],[entry+w,top,z0],[entry+w,top,z1-.85],[entry-w,top,z1-.85]],tone=.91+.06*Math.sin(i*2.1);
    faceOut(t,[0,1,0],STONE,stone,tone);faceOut([t[3],t[2],front[1],front[0]],[0,1,1],STONE,stone,tone*1.13);
    faceOut([base[3],base[2],front[1],front[0]],[0,0,1],STONE,stone,tone*.83);
    faceOut([base[0],base[3],front[0],t[3],t[0]],[-1,0,0],STONE,stone,tone*.91);
    faceOut([base[1],t[1],t[2],front[1],base[2]],[1,0,0],STONE,stone,tone*.91);
    semantic.stairs.push({base,top,entry,z0,z1,w,minClearance:top-Math.max(...g)});
  }
  const side=random()<.5?-1:1,scar=W*(.34+.19*random());
  const collapse=(a,b)=>ruin&&a*side>scar-.66*b+4*Math.sin(a*.16+b*.1);
  part='frame';
  for(const sign of [-1,1])for(const front of [true,false]){
    const n=front?bays:rows,len=n*bay/2,at=(a,off=0)=>front?[a,sign*(D+off)]:[sign*(W+off),a];
    const panel=(a,h,off,w,t,d,m,c,s)=>{const [u,v]=at(a,off);if(d<1.6){const p=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([k,l])=>{const [qx,qz]=at(a+k*w/2,off+d/2);return [qx,h+l*t/2,qz]});face((front?sign:-sign)>0?p:p.reverse(),m,c);return}box(u,h,v,front?w:d,t,front?d:w,m,c,s)};
    for(let j=0;j<=n;j++){
      const a=-len+j*bay,[u,v]=at(a),broken=collapse(u,v);
      if(front||j>0&&j<n){
        const t=broken?wall*(.12+.38*random()):wall;
        panel(a,floor+t/2,0,5,t,5,WOOD,timber);
        panel(a,floor+3,0,7,6,7,STONE,stone);
        if(!broken){
          panel(a,eave-5,0,10,5,9,WOOD,dark);
          if(temple){
            panel(a,eave-1,1,17,4,15,WOOD,timber);
            if(front&&sign===1&&Math.abs(a-entry)<bay*.7){
              panel(a,eave-9,2,12,4,10,WOOD,timber);
              panel(a,eave-13,2,8,4,8,WOOD,dark);
              semantic.eaveBrackets.push({x:u,z:v,y:eave-13,root:eave-5});
            }
          }
        }else beam([u,floor+t-3,v],[u+side*2,floor+t+5,v],1.7,2,timber);
      }
      if(j===n)continue;
      const mid=a+bay/2,[px,pz]=at(mid);
      if(collapse(px,pz)){
        const t=5+random()*12;
        panel(mid,floor+t/2,0,bay-5,t,2,PLASTER,0xd2bd98);
        let prev=4+random()*10;
        for(let l=0;l<6;l++){
          const [x0,z0]=at(a+3+l*(bay-6)/6),[x1,z1]=at(a+3+(l+1)*(bay-6)/6);
          const next=1+random()*7+(l>3?4:0);
          const p=[[x0,floor+t,z0],[x1,floor+t,z1],[x1,floor+t+next,z1],[x0,floor+t+prev,z0]];
          face(p,PLASTER,0xb1a68a);face(p.reverse(),PLASTER,0xb1a68a);
          prev=next;
        }
        continue;
      }
      const door=front&&sign===1&&Math.abs(mid-entry)<1;
      panel(mid,eave-2,0,bay,5,6,WOOD,dark);
      panel(mid,floor+wall-10,0,bay-5,12,2,PLASTER,cream,.84);
      panel(mid,floor+wall-16,0,bay,3,5,WOOD,timber);
      if(door){
        panel(mid,floor+26,0,bay-5,52,2,WOOD,dark);
        for(let k=-1;k<=1;k++)panel(mid+k*10,floor+25,1.6,2,50,2,WOOD,timber);
        panel(mid,floor+52,1, bay-4,3,4,WOOD,dark);
        if(temple){
          panel(mid,floor+62,0,bay-5,19,2,WOOD,dark);
          panel(mid,floor+62,3,30,13,3,WOOD,0xe0ae53);
          panel(mid,floor+62,5,27,10,2,WOOD,0x263e3c);
          for(let k=-1;k<=1;k++)panel(mid+7*k,floor+62,6,3,5,1.2,PLASTER,0xffcd62);
        }
        for(const s of [-1,1]){
          panel(mid+s*3,floor+24,2.5,2,4,1.2,WOOD,0xffcd65);
          if(front&&sign>0){
            panel(mid+s*17,floor+42,5,6,11,6,PLASTER,0xffac52);
            for(const t of [-1,1])panel(mid+s*17,floor+42+t*5.5,5,7,1.5,7,WOOD,dark);
          }
        }
      }else{
        const window=(front&&sign===1)||((j+(front?1:sign===1?0:2))%3!==1);
        panel(mid,floor+9,0,bay-5,18,2,WOOD,dark);
        panel(mid,floor+(wall+2)/2,0,bay-5,wall-34,2,window?PLASTER:WOOD,window?0xffdea2:timber,.92);semantic.panels.push({kind:window?'shoji':'timber',front:front&&sign===1,mid,side:sign});
        panel(mid,floor+18,0,bay-4,2.6,4,WOOD,timber);
        if(window){
          for(let k=-2;k<=2;k++)panel(mid+k*(bay-5)/6,floor+(wall+2)/2,1.5,1.25,wall-34,1.4,WOOD,dark);
          for(let k=1;k<3;k++)panel(mid,floor+18+k*(wall-34)/3,1.5,bay-4,1.3,1.5,WOOD,dark);
        }else{
          for(let k=-1;k<=1;k++)panel(mid+k*(bay-5)/4,floor+(wall+2)/2,1.5,1.0,wall-34,1.5,WOOD,dark);
        }
      }
    }
  }

  for(const dir of [-1,1])for(let j=0;j<bays;j++){
    const a=-W+(j+.5)*bay;
    if(!collapse(a,dir*D))box(a,eave+2,dir*D,bay,7,4,WOOD,dark);
  }
  part='roof';
  const pitch=temple?.58:.48+.17*random();
  function roof(A,B,y,hip,peak,n){
    const ridge=A-hip,thickness=temple?2.6:2.4,damage=p=>side*p[0]-scar+.66*p[2]-4*Math.sin(p[0]*.16+p[2]*.1)+3.5*Math.sin(p[0]*.062-p[2]*.19);
    const breakPoint=(a,b)=>{const va=damage(a),vb=damage(b),t=clamp(va/(va-vb));return add(a,mul(sub(b,a),t))};
    function clip(poly){if(!ruin)return poly;const out=[];for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length],A=damage(a)<=0,B=damage(b)<=0;if(A)out.push(a);if(A!==B)out.push(breakPoint(a,b))}return out.filter((p,i)=>Math.hypot(...sub(p,out[(i+out.length-1)%out.length]))>1e-6)}
    for(let f=0;f<4;f++){
      if(f>=2&&!hip)continue;
      const cols=f<2?n:8,sign=f%2?-1:1;
      function at(i,j){
        const t=j/4,u=2*i/cols-1,h=y+peak*(.52*t+.48*t*t)+(temple?11:4)*u**4*(1-t)**2;
        return f<2?[sign*u*(A-t*hip),h,sign*B*(1-t)]:[sign*(A-t*hip),h,-sign*u*B*(1-t)];
      }
      const project=p=>f<2?[p[0],p[2]]:[p[2],p[0]];
      for(let i=0;i<cols;i++)for(let j=0;j<4;j++){
        const a=at(i,j),b=at(i+1,j),c=at(i+1,j+1),d=at(i,j+1),poly=f>=2&&j===3?[a,b,c]:[a,b,c,d];
        // Jagged clipping is solved at actual roof mesh edge intersections;
        // intact tile courses stay curved, the fracture is never a deleted rectangle.
        const surface=clip(poly);if(surface.length<3)continue;
        faceOut(surface,[0,1,0],TILE,tile,.90+detail()*.10,project);
        faceOut(surface.map(p=>add(p,[0,-thickness,0])),[0,-1,0],WOOD,dark,.91,project);
        for(let k=0;k<surface.length;k++){
          const l=surface[k],r=surface[(k+1)%surface.length];
          const cut=ruin&&!poly.some(q=>Math.hypot(...sub(q,l))<1e-5)&&!poly.some(q=>Math.hypot(...sub(q,r))<1e-5);
          if(cut){
            const ll=add(l,[0,-thickness,0]),rr=add(r,[0,-thickness,0]),dir=[side,0,.25];
            faceOut([l,r,rr,ll],dir,WOOD,timber,.78);
            // Exposed interrupted clay edge and one irregular tile tongue per local break.
            const t=.27+.39*detail(),tip=add(add(l,mul(sub(r,l),t)),[side*(1.9+2.5*detail()),-(.7+1.3*detail()),.5*detail()]);
            faceOut([l,tip,r],[0,1,0],TILE,tile,.82,project);
            const l2=add(l,[0,-.75,0]),r2=add(r,[0,-.75,0]),tip2=add(tip,[0,-.75,0]);
            faceOut([l2,r2,tip2],[0,-1,0],TILE,0x75624d,.85,project);
            faceOut([l,tip,tip2,l2],[side,0,-.5],TILE,0x75624d,.87,project);
            faceOut([tip,r,r2,tip2],[side,0,.5],TILE,0x75624d,.87,project);
            semantic.roofBreaks.push({edge:[l,r],thickness,tongue:tip,face:f,row:j});
          }
        }
        if(!j){
          // Eave fascia only on surviving actual outside boundary.
          const A=damage(a)<=0,B=damage(b)<=0;
          if(!ruin||A&&B)beam(add(a,[0,-thickness,0]),add(b,[0,-thickness,0]),2.5,3.2,timber);
          else if(A!==B){const q=breakPoint(a,b),u=A?a:q,v=A?q:b;if(Math.hypot(...sub(u,v))>1)beam(add(u,[0,-thickness,0]),add(v,[0,-thickness,0]),2.5,3.2,timber)}
        }
        // Actual narrow ceramic ridge line, not a repeated bright painted stripe.
        if(i%3===0&&j%2===0&&(!ruin||poly.every(q=>damage(q)<0))){
          const aa=add(a,[0,.32,0]),bb=add(add(a,mul(sub(b,a),.075)),[0,.32,0]),cc=add(add(d,mul(sub(c,d),.075)),[0,.32,0]),dd=add(d,[0,.32,0]);
          faceOut([aa,bb,cc,dd],[0,1,0],TILE,tile,1.045,project);
        }
        if(!i&&f<2&&(!ruin||damage(a)<0&&damage(d)<0))beam(a,d,3.4,3.4,tile,TILE);
      }
      if(ruin&&f<2){ // Actual joists sampled along each retained eave-to-ridge line.
        for(let i=1;i<cols;i+=2){
          const points=[0,1,2,3,4].map(j=>at(i,j)),inside=points.map(p=>damage(p)<=0);
          if(!inside.some(Boolean)||inside.every(Boolean))continue;
          let root=-1,end=null,reason;
          if(inside[0]&&!collapse(points[0][0],sign*D)){root=0;for(let j=0;j<4;j++){if(inside[j]&&!inside[j+1]){end=breakPoint(points[j],points[j+1]);break}}reason='eave-wall'}
          else if(inside[4]&&side*points[4][0]<=scar+3){root=4;for(let j=4;j>0;j--){if(inside[j]&&!inside[j-1]){end=breakPoint(points[j],points[j-1]);break}}reason='surviving-ridge'}
          if(root>=0&&end){const a=root===0?[points[0][0],y+1.2,sign*D]:add(points[root],[0,-thickness-1.2,0]),b=add(end,[0,-thickness-2.0,0]);if(Math.hypot(...sub(a,b))>6){splinterBeam(a,b,3.9,3.4,timber);semantic.rafters.push({root:a,end:b,reason,face:f})}}
        }
      }
    }
    const top=y+peak,end=s=>ruin&&s===side?scar+3:ridge+3;
    beam([-end(-1),top+1,0],[end(1),top+1,0],6,5.4,tile,TILE);
    for(const s of [-1,1]){
      if(!ruin||s!==side)beam([s*(ridge-5),top+1,0],[s*(ridge+6),top+7,0],4.8,4,tile,TILE);
      if(!hip){
        const u=s*W;
        if(!collapse(u,0)){const p=[[u,y,-D],[u,top-2,0],[u,y,D]];faceOut(p,[s,0,0],PLASTER,cream);box(u,top-peak/2,0,4,peak,4,WOOD,timber)}
        for(const dir of [-1,1])for(let j=0;j<4;j++){
          const edge=t=>[s*A,y+peak*(.52*t+.48*t*t)+4*(1-t)**2,dir*B*(1-t)];
          const a=edge(j/4),b=edge((j+1)/4);if(!ruin||damage(a)<0&&damage(b)<0)beam(a,b,3.5,3.5,dark);
        }
      }
    }
  }
  function splinterBeam(a,b,w,d,c){
    const axis=unit(sub(b,a)),s=unit(cross(axis,Math.abs(axis[1])>.96?[0,0,1]:[0,1,0])),q=unit(cross(axis,s)),end=add(b,mul(axis,-Math.min(2.1,Math.hypot(...sub(b,a))*.12)));
    const ring=p=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v])=>add(p,add(mul(s,u*w/2),mul(q,v*d/2))));
    const A=ring(a),B=ring(end),tips=ring(b).map((p,i)=>add(p,mul(axis,[-1.3,.8,-.6,1.4][i])));
    faceOut(A,mul(axis,-1),WOOD,c,.85);
    for(let i=0;i<4;i++){const j=(i+1)%4,n=sub(add(A[i],A[j]),mul(a,2));faceOut([A[i],A[j],B[j],B[i]],n,WOOD,c,.9+detail()*.10);faceOut([B[i],B[j],tips[j],tips[i]],n,WOOD,c,.88)}
    const tipCenter=add(end,mul(axis,.6));for(let i=0;i<4;i++){const j=(i+1)%4;faceOut([tips[i],tips[j],tipCenter],axis,WOOD,0xb08a62,.89)}
  }
  if(temple){
    roof(W+over,D+over,eave,77,65,16);
    box(0,eave+59,0,161,32,91,WOOD,dark);
    for(const s of [-1,1])for(let i=-3;i<=3;i++)box(i*25,eave+62,s*46,5,23,5,WOOD,timber);
    roof(106,72,eave+74,54,54,12);
    for(const s of [-1,1]){
      box(s*39,floor+wall*.49,D+17,6,wall*.98,6,WOOD,timber);
      box(s*39,floor+4,D+17,9,8,9,STONE,stone);
      box(s*39,eave-4,D+17,15,7,11,WOOD,timber);
      box(s*29,eave-16,D+12,7,13,7,PLASTER,0xffb041);
      box(s*29,eave-9,D+12,9,2,9,WOOD,dark);
    }
    box(0,eave-1,D+17,94,5,6,WOOD,timber);
    for(const s of [-1,1]){
      const edge=s*40;
      beam([edge,floor+21,D+9],[edge,floor+21-6*rise,D+49],4,4,timber);
      for(const i of [0,3,6]){
        const y=floor-i*rise,b=D+9+i*6.65;
        box(edge,y+10,b,4,23,4,WOOD,timber);
        box(edge,y+23,b,5,4,5,WOOD,0xe7a643);
      }
    }
  }else roof(W+over,D+over,eave,0,(D+over)*pitch,12);
  if(ruin){
    part='debris';
    // One collapse fan outward from actual damaged corner; preserve center door / approach.
    const safe=(a,b,r=0)=>Math.abs(a-entry)>28+r||b<D-12-r;
    const floorAt=(a,b)=>Math.abs(a)<W+7&&Math.abs(b)<D+7?floor:ground(a,b);
    const supported=(a,b,half)=>[a,floorAt(a,b)+half,b];
    function shard(a,b,r,dir,kind){
      if(!safe(a,b,r))return;
      const points=[[a-r*.85,b-r*.37],[a+r*.91,b-r*.22],[a+r*.36,b+r*.78]].map(([u,v])=>[a+(u-a)*Math.cos(dir)-(v-b)*Math.sin(dir),b+(u-a)*Math.sin(dir)+(v-b)*Math.cos(dir)]);
      if(points.some(([u,v])=>!safe(u,v,0)))return;
      const base=points.map(([u,v])=>[u,floorAt(u,v)-.10,v]),t=kind==='tile'?.7+detail()*.65:2.4+detail()*r*.45,top=base.map((p,i)=>[p[0],p[1]+t*(.75+.25*Math.sin(i*2.3+dir)),p[2]]);
      const material=kind==='tile'?TILE:STONE,color=kind==='tile'?tile:stone;
      faceOut(top,[0,1,0],material,color,.88+detail()*.12);
      for(let i=0;i<3;i++){const j=(i+1)%3,n=[(base[i][0]+base[j][0])/2-a,0,(base[i][2]+base[j][2])/2-b];faceOut([base[i],base[j],top[j],top[i]],n,material,kind==='tile'?0x806954:stone,.82)}
      semantic.debris.push({kind,base,top,source:'collapse-fan'});
    }
    for(let i=0;i<32;i++){
      const f=i/31,a=side*(scar+3+(W-scar)*(.2+.6*detail())),b=D*(.10+.85*f)+detail()*8,r=2.5+(1-f)*(3.8+3.2*detail());
      shard(a,b,r,detail()*Math.PI*2,i%5===0?'masonry':'tile');
    }
    for(let i=0;i<7;i++){
      const a=side*(scar+8+detail()*(W-scar-8)),b=D*(.22+.60*detail()),len=12+detail()*21,w=2.5+detail()*1.4,d=2.1+detail()*1.5,aa=a-side*len*.8,bb=b-7-detail()*8;
      if(!safe(a,b,w)||!safe(aa,bb,w))continue;
      const A=supported(a,b,d*.5-.06),B=supported(aa,bb,d*.5-.06);splinterBeam(A,B,w,d,i%2?timber:dark);semantic.debris.push({kind:'timber',ends:[A,B],support:[floorAt(a,b),floorAt(aa,bb)],thickness:d,source:'collapse-fan'});
    }
  }
  if(indices.length/3>budget)throw Error('triangle budget');
  const info={kind,seed,x,z,yaw,hero:48,doorHeight:52,doorWidth:bay-5,entry,bays,rows,bay,wall,floor,low,high,radius,age,counts,semantic,source:'PR222 revised lab-only'};
  return {name:'Sakura '+kind,mesh,texture:materials(seed,age),accepted:[info]};
}

