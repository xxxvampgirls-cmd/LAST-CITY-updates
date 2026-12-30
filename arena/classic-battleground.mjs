// Sakura Battleground is a presentation layer for Classic map 0.
// Coordinates, lanes, water collisions, cover, and camp anchors are still authored by Classic.
const sat=t=>Math.max(0,Math.min(1,t)),mix=(a,b,t)=>a+(b-a)*t;
const smooth=t=>{t=sat(t);return t*t*(3-2*t)};
const tau=Math.PI*2;
const pointDistance=(x,y,p)=>Math.hypot(x-p.x,y-p.y);
const segmentDistance=(x,y,a,b)=>{
  const dx=b.x-a.x,dy=b.y-a.y,t=sat(((x-a.x)*dx+(y-a.y)*dy)/(dx*dx+dy*dy||1));
  return Math.hypot(x-a.x-dx*t,y-a.y-dy*t);
};
export function biomeAt(S,x,y){
  const v=(x-y)/(S*.36);
  return Math.sign(v)*smooth((Math.abs(v)-.04)/.76);
}
export function roadEdge(t,side){
  return 2.8*Math.sin(t/25+side*1.4)+2*Math.sin(t/67-side*.8)+1.2*Math.sin(t/11+side);
}
export function buildBattleground(w,river,mode='pilot'){
  if(w.index!==0||!['pilot','full'].includes(mode))return null;
  const S=w.size;
  const anchor=[{x:S*.5,y:S*.5},...w.towers.filter(t=>t.lane===1&&t.rank!==0),...w.camps.filter(c=>c.name==='Скарабей')];
  const homes=[...w.bases,...w.towers,...w.camps,...w.bosses].map(p=>({...p,r:p.kind==='base'?111:p.kind==='tower'?65:p.kind==='camp'?74:131}));
  const allRoads=[...w.paths,...w.cross].flatMap((p,i)=>p.slice(1).map((b,j)=>[p[j],b,i<w.paths.length?61:34]));
  function coverage(x,y){
    return mode==='full'?1:smooth((302-Math.min(...anchor.map(p=>pointDistance(x,y,p))))/110);
  }
  function relief(x,y) {
    const area=coverage(x,y);
    if(!area)return 0;
    let safe=smooth((Math.abs(river.bank(x,y))-51)/41);
    if(!safe)return 0;
    for(const [a,b,r] of allRoads){
      if(x<Math.min(a.x,b.x)-r-76||x>Math.max(a.x,b.x)+r+76||y<Math.min(a.y,b.y)-r-76||y>Math.max(a.y,b.y)+r+76)continue;
      safe=Math.min(safe,smooth((segmentDistance(x,y,a,b)-r)/75));
      if(!safe)return 0;
    }
    for(const p of homes){
      safe=Math.min(safe,smooth((pointDistance(x,y,p)-p.r)/62));
      if(!safe)return 0;
    }
    let out=0;
    for(const p of w.rocks){
      const dx=x-p.x,dy=y-p.y,r=p.r*1.95+12;
      if(Math.abs(dx)>r||Math.abs(dy)>r)continue;
      const d=Math.hypot(dx,dy);
      out=Math.max(out,(p.zone==='canyon'?36:25)*smooth(1-d/r)+9*smooth(1-d/(p.r*.84)));
    }
    return out*safe*area;
  }
  return {coverage,relief,theme:(x,y)=>biomeAt(S,x,y)};
}

function tone(a,b,t){
  const ch=i=>Math.round(mix(parseInt(a.slice(i,i+2),16),parseInt(b.slice(i,i+2),16),sat(t))).toString(16).padStart(2,'0');
  return '#'+ch(1)+ch(3)+ch(5);
}

export function underpaintBattleground(g,S,valley,world,halo,rand){
  const art=valley.battleground;
  if(!art)return;
  // Asymmetrical pigments, mirrored terrain. Shade is baked into the shared diffuse atlas.
  const n=97,overlay=document.createElement('canvas');overlay.width=overlay.height=n;
  const pixels=overlay.getContext('2d'),data=pixels.createImageData(n,n);
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const x=i*S/(n-1),y=j*S/(n-1),a=art.coverage(x,y);
    const t=art.theme(x,y),bank=Math.abs(valley.bank(x,y));
    const patch=.5+.5*Math.sin((x+y)/157)*Math.cos((x-y)/223);
    let c=tone('#698c73',t<0?'#809982':'#65594f',Math.abs(t)*.95);
    c=tone(c,'#aa986f',Math.abs(t)*patch*.22);
    if(bank<143)c=tone(c,'#667c75',smooth((143-bank)/100)*.8);
    const k=(j*n+i)*4,v=parseInt(c.slice(1),16);
    data.data[k]=v>>16;data.data[k+1]=(v>>8)&255;data.data[k+2]=v&255;data.data[k+3]=a*229;
  }
  pixels.putImageData(data,0,0);g.drawImage(overlay,0,0,S,S);
  for(const p of world.rocks){
    const a=art.coverage(p.x,p.y);
    if(a<.03)continue;
    const t=art.theme(p.x,p.y);
    g.globalAlpha=a;
    halo(g,p.x,p.y,p.r*2.4,p.r*1.67,t<-.22?'#a69f7970':t>.22?'#865b4e86':'#90a09a6b',-.64);
    halo(g,p.x+11,p.y+18,p.r*1.9,p.r*1.34,'#233b45b1',.57);
    for(let n=0;n<5;n++){
      const a=n*1.257+p.x*.08,r=p.r*(.65+rand()*.75);
      halo(g,p.x+r*Math.cos(a),p.y+r*Math.sin(a),19+rand()*30,11+rand()*11,'#c5b68b38',a);
    }
  }
  g.globalAlpha=1;
}

export function stoneVerge(g,path,art,rand){
  if(!art)return;
  for(let i=1;i<path.length;i++){
    const a=path[i-1],b=path[i],dx=b.x-a.x,dy=b.y-a.y,L=Math.hypot(dx,dy);
    if(!L)continue;
    g.save();g.translate(a.x,a.y);g.rotate(Math.atan2(dy,dx));
    for(let j=0;j<L;j+=6){
      const x=a.x+dx*j/L,y=a.y+dy*j/L,amount=art.coverage(x,y);
      if(amount<.02)continue;
      const t=art.theme(x,y),w=6+rand()*3;
      for(const side of [-1,1]){
        const e=roadEdge(j+L*.31,side);
        g.globalAlpha=amount*.8;
        g.fillStyle=tone('#8c9b83',t<0?'#a6a794':'#695b55',Math.abs(t));
        g.fillRect(j,side*(58+e)-5,w,10+rand()*7);
        g.globalAlpha=amount*.5;
        g.fillStyle=tone('#b5ad8f',t<0?'#c6bc9e':'#8a735e',Math.abs(t));
        g.fillRect(j+.2,side*(54+e)-1,w-1,2.4);
        if(rand()<.32){
          g.fillStyle='#233b37';g.fillRect(j+2,side*(65+e),2.1+rand()*4,2);
          g.fillStyle='#c3b383';g.fillRect(j+6,side*(68+e),1.9,1.8);
        }
      }
    }
    g.restore();
  }
}

// Hand-built stone bridge. The deck conforms to Classic's exact walkable elevation;
// railing occupies only the existing blocked edge (32 < lateral < 50).
export function battlegroundBridge(valley,p,{premiumRails=false}={}) {
  const positions=[],indices=[],colors=[];
  const xyz=(l,r,y)=>[p.x+l*p.c+r*p.s,y,p.y+l*p.s-r*p.c];
  const level=(l,r)=>{const [x,,z]=xyz(l,r,0);return valley.height(x,z)};
  function quad(a,b,c,d,rgb){
    const n=positions.length/3;positions.push(...a,...b,...c,...d);
    indices.push(n,n+1,n+2,n,n+2,n+3);
    for(let i=0;i<4;i++)colors.push(...rgb,1);
  }
  function beam(a,b,r0,r1,y0,y1,depth,top,side,profile=null){
    // Only rail groups opt in. Ten triangles and face/vertex ordering are unchanged.
    const sx=profile?.topLength??1,sz=profile?.topWidth??1,mx=(a+b)*.5,mz=(r0+r1)*.5;
    const ta=profile?mx+(a-mx)*sx:a,tb=profile?mx+(b-mx)*sx:b,tr0=profile?mz+(r0-mz)*sz:r0,tr1=profile?mz+(r1-mz)*sz:r1;
    const A=xyz(ta,tr0,y0),B=xyz(tb,tr0,y1),C=xyz(tb,tr1,y1),D=xyz(ta,tr1,y0);
    const LA=xyz(a,r0,y0-depth),LB=xyz(b,r0,y1-depth),LC=xyz(b,r1,y1-depth),LD=xyz(a,r1,y0-depth);
    quad(A,B,C,D,top);
    quad(LB,LA,A,B,side);quad(LD,LC,C,D,side);
    quad(LA,LD,D,A,side);quad(LC,LB,B,C,side);
  }
  const dark=[.31,.35,.36], trim=[.64,.57,.43], base=[.35,.44,.43], lacquer=[.43,.18,.15], red=[.64,.27,.19];
  const stones=[[.69,.70,.64],[.65,.68,.62],[.74,.73,.66],[.71,.69,.63],[.63,.65,.62]];
  for(let j=0;j<16;j++){
    const a=-84+j*10.5,b=a+10.5;
    // Physical slab joints without two coplanar surfaces. The main floor is a
    // continuous elevation-sampled deck. A darker eighth-unit edge is authored
    // into the same skin; nothing is overlaid.
    for(let k=0;k<4;k++){
      const l=-36+k*18,r=l+18,w=.58;
      const vertex=(u,v)=>xyz(u,v,level(u,v)+.55);
      quad(vertex(a,l),vertex(a+w,l),vertex(a+w,r),vertex(a,r),dark);
      quad(vertex(a+w,l),vertex(b,l),vertex(b,l+w),vertex(a+w,l+w),dark);
      quad(vertex(a+w,l+w),vertex(b,l+w),vertex(b,r),vertex(a+w,r),stones[(j*3+k*2)%5]);
    }
    for(const sign of [-1,1]){
      const r0=sign<0?-43:34,r1=sign<0?-34:43;
      beam(a,b,r0,r1,level(a,sign*39)+1.7,level(b,sign*39)+1.7,10,base,dark);
    }
  }
  for(const sign of [-1,1]){
    const m=sign*40;
    for(let i=0;i<=6;i++){
      const l=-72+i*24,h=level(l,m),end=i===0||i===6;
      beam(l-3.2,l+3.2,m-3.4,m+3.4,h+3,h+3,4,base,dark);
      // Tapered timber shaft; end shaft reaches into the stone foot instead
      // of floating one unit above it. Same slot/group and outer footprint.
      beam(l-2.1,l+2.1,m-2.1,m+2.1,h+(end?20:16),h+(end?20:16),premiumRails&&end?17.1:16,red,lacquer,premiumRails?{topLength:.86,topWidth:.86}:null);
      // Restrained pyramidal bronze/stone cap, not a box or extra finial.
      beam(l-2.9,l+2.9,m-2.9,m+2.9,h+(end?22:18),h+(end?22:18),2,trim,premiumRails?[.43,.35,.23]:dark,premiumRails?{topLength:.48,topWidth:.48}:null);
      if(i<6){
        const n=level(l+24,m);
        beam(l,l+24,m-1.65,m+1.65,h+14,n+14,3,red,lacquer);
        beam(l,l+24,m-.8,m+.8,h+8,n+8,1.75,trim,lacquer);
      }
    }
  }
  return {positions,indices,colors};
}
