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
      light=155+57*streak+22*Math.sin(line*1.42)+20*f+12*Math.sin(line*.33);
    }else if(k===STONE){
      const joint=(x+((y>>6)%2)*62+4*b)%128;
      light=161+49*a+28*b+16*f;
      if((y+3*b)%64<3||joint<3)light*=.54;
    }else if(k===TILE){
      const t=(x%32)/32,edge=(y+4*Math.cos(t*6.283))%48;
      light=(168+40*Math.sin(t*3.14)+36*Math.exp(-((t-.14)**2)*120)+10*f);
      if(edge<4)light*=.55;
    }else light-=age*(36*(1-streak)+18*(1-a));
    const moss=age*clamp((.58*a+.34*b+.08*f+.19*y/256-(k===STONE?.59:.69))*8);
    const i=4*((k%2)*256+x+512*((k>>1)*256+y));
    tex.set([.64,.84,.38].map(c=>Math.round(Math.min(255,light*(1-moss+c*moss)))).concat(255),i);
  }
  return tex;
}
export function architecture({kind='house',seed=44,x=0,z=0,yaw=0,height,allow,age, budget=6500}){
  const temple=kind==='temple',ruin=kind==='ruin',random=rng(seed);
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
  function face(points,material,color,shade=1){
    const start=positions.length/3;
    for(let j=0;j<points.length;j++){
      const [a,h,b]=points[j],[u,v]=world(a,b);
      positions.push(u,h,v);
      const s=(j===1||j===2)?1:0,t=j>=2?1:0;
      uvs.push(((material%2)*256+4+247*s)/512,((material>>1)*256+4+247*t)/512);
      colors.push(...[16,8,0].map(q=>clamp(((color>>q)&255)*shade/255)),1);
    }
    for(let i=2;i<points.length;i++){
      indices.push(start,start+i-1,start+i);
      counts[part]=(counts[part]||0)+1;
    }
  }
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
  // Independent footings share one level deck. Stair risers use the actual approach.
  for(let i=0;i<bays;i++)for(let j=0;j<rows;j++){
    const a=-W+(i+.5)*bay,b=-D+(j+.5)*bay;
    let y=Infinity;
    for(const u of [-1,0,1])for(const v of [-1,0,1])y=Math.min(y,ground(a+u*(bay/2+4),b+v*(bay/2+4)));
    y-=4;
    box(a+(i===0?-2:i===bays-1?2:0),(floor+y-3)/2,b+(j===0?-2:j===rows-1?2:0),
      bay+(i===0||i===bays-1?4:0),floor-y-3,bay+(j===0||j===rows-1?4:0),STONE,stone,.86+random()*.14);
  }
  box(0,floor-2,0,W*2+16,4,D*2+16,WOOD,dark);
  const entry=bays%2?0:-bay/2,steps=temple?6:4;
  const rise=(floor-ground(entry,D+8+steps*7))/(steps+1);
  if(rise<=0||rise>9)throw Error('approach');
  for(let i=0;i<steps;i++){
    const b=D+11.5+i*7,top=floor-(i+1)*rise,base=Math.min(top-2,...[-1,0,1].map(k=>ground(entry+24*k,b)-4));
    box(entry,(base+top)/2,b,temple?79:51,top-base,7.1,STONE,stone);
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
          if(temple)panel(a,eave-1,1,17,4,15,WOOD,timber);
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
        const window=front||j%2===0;
        panel(mid,floor+9,0,bay-5,18,2,WOOD,dark);
        panel(mid,floor+(wall+2)/2,0,bay-5,wall-34,2,PLASTER,window?0xffdea2:cream);
        panel(mid,floor+18,0,bay-4,2.6,4,WOOD,timber);
        if(window){
          for(let k=-2;k<=2;k++)panel(mid+k*(bay-5)/6,floor+(wall+2)/2,1.5,1.25,wall-34,1.4,WOOD,dark);
          for(let k=1;k<3;k++)panel(mid,floor+18+k*(wall-34)/3,1.5,bay-4,1.3,1.5,WOOD,dark);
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
    const ridge=A-hip;
    for(let f=0;f<4;f++){
      if(f>=2&&!hip)continue;
      const cols=f<2?n:8,sign=f%2?-1:1;
      function at(i,j){
        const t=j/4,u=2*i/cols-1;
        const h=y+peak*(.52*t+.48*t*t)+(temple?11:4)*u**4*(1-t)**2;
        return f<2?[sign*u*(A-t*hip),h,sign*B*(1-t)]:
          [sign*(A-t*hip),h,-sign*u*B*(1-t)];
      }
      for(let i=0;i<cols;i++){
        for(let j=0;j<4;j++){
          const a=at(i,j),b=at(i+1,j),c=at(i+1,j+1),d=at(i,j+1);
          if(collapse((a[0]+b[0])*.5,a[2])){
            // Torn tile courses leave small uneven tongues at the break line.
            if(!collapse((a[0]+b[0])*.5-side*2*A/cols,a[2])){
              const edge=side*sign>0?[a,d]:[c,b];
              const [l,r]=edge;
              const tip=add(add(l,mul(sub(r,l),.24+.52*random())),[side*(4+random()*9),-2-random()*4,0]);
              face([l,tip,r],TILE,tile);
              face([r,tip,l],WOOD,dark);
            }
            continue;
          }
          const surface=f>=2&&j===3?[a,b,c]:[a,b,c,d];
          face(surface,TILE,tile,.91+random()*.09);
          face(surface.map(p=>add(p,[0,-2,0])).reverse(),WOOD,dark);
          if(!j)beam(add(a,[0,-2,0]),add(b,[0,-2,0]),3.4,4,timber);
          if(i%2===0){
            const rib=(p,q)=>add(add(p,mul(sub(q,p),.11)),[0,.6,0]);
            if(f<2||j<3)face([add(a,[0,.6,0]),rib(a,b),rib(d,c),add(d,[0,.6,0])],TILE,0x8996a1);
          }
          if(!i&&f<2)beam(a,d,4,4,tile,TILE);
        }
      }
    }
    const top=y+peak;
    const end=s=>ruin&&s===side?scar+3:ridge+3;
    beam([-end(-1),top+1,0],[end(1),top+1,0],7,6,tile,TILE);
    for(const s of [-1,1]){
      if(!ruin||s!==side)beam([s*(ridge-5),top+1,0],[s*(ridge+6),top+7,0],5,4,tile,TILE);
      if(!hip){
        const u=s*W;
        if(!collapse(u,0)){
          const p=[[u,y,-D],[u,top-2,0],[u,y,D]];
          face(s>0?p:p.reverse(),PLASTER,cream);
          box(u,top-peak/2,0,4,peak,4,WOOD,timber);
        }
        for(const dir of [-1,1])for(let j=0;j<4;j++){
          const edge=t=>[s*A,y+peak*(.52*t+.48*t*t)+4*(1-t)**2,dir*B*(1-t)];
          if(!collapse(s*A,dir*B*(1-j/4)))beam(edge(j/4),edge((j+1)/4),4,4,dark);
        }
      }
    }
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
    for(let i=0;i<6;i++){
      const a=side*(scar+random()*(W-scar)),b=D*(.13+random()*.81);
      beam([a,floor+2,b],[a-side*(16+random()*23),floor+3+random()*10,b-22],4,4,dark);
    }
    for(let i=0;i<58;i++){
      const a=side*(W-45+random()*63),b=D*(.27+random()*.92),inside=Math.abs(a)<W+8&&b<D+8;
      const h=inside?floor:ground(a,b);
      beam([a,h+.35,b],[a+random()*12-6,h+1+random()*6,b+4+random()*8],5+random()*6,2+random()*4,
        i%3?tile:0xb8ab8a,i%3?TILE:STONE);
    }
    // Broken timbers rest against the remaining ridge and the rubble on the deck.
    const top=eave+(D+over)*pitch;
    beam([side*(scar-6),top-1,0],[side*(W-11),floor+2,D*.78],6,6,dark);
    beam([side*(scar-7),top-2,0],[side*(scar-7),floor,-3],5,6,timber);
    for(let j=0;j<3;j++){
      const a=side*(scar-6-j*12),b=(D+over)*(.31+random()*.43);
      beam([a,top-2,0],[a+random()*6,eave+5-random()*23,b],3.6,4,timber);
    }
    for(let i=0;i<12;i++){
      const a=side*(W-33+random()*25),b=D*(.38+.5*random());
      beam([a,floor+2,b],[a-side*(13+random()*34),floor+2+random()*9,b-15],5,4,i%2?timber:dark);
    }
  }
  if(indices.length/3>budget)throw Error('triangle budget');
  const info={kind,seed,x,z,yaw,hero:48,bays,rows,bay,wall,floor,low,high,radius,age,counts};
  return {name:'Sakura '+kind,mesh,texture:materials(seed,age),accepted:[info]};
}
