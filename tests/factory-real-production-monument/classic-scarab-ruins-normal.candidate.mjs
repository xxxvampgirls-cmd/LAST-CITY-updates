// Original Classic map art. No new collision shapes or gameplay state.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const home=z=>z.home&&Number.isFinite(z.home.x+z.home.y)?z.home:z;

export function scarabRuinsOn(w,settings){
 return w.index===0&&!!w.river&&!settings.has('legacyWorld')&&
 !['off','pilot'].includes(settings.get('battleground'))&&settings.get('scarabRuins')!=='off';
}

export function scarabRuinAnchors(w){
 const scarabs=(w.camps??[]).filter(z=>z.species==='scarab'||z.name==='Скарабей');
 const first=scarabs.find(z=>z.owner===0),second=scarabs.find(z=>z.owner===1);
 const anchors=new Map();
 if(!first||!second)return anchors;
 const near=(w.rocks??[]).filter(z=>z.zone==='bamboo'&&distance(z,home(first))<235&&z.r>=30);
 near.sort((a,b)=>distance(a,home(first))-distance(b,home(first)));
 const chosen=near.find(z=>distance(z,home(first))>=153);
 if(!chosen)return anchors;
 const mate=w.rocks.find(z=>z.zone===chosen.zone&&z.r===chosen.r&&
   Math.hypot(z.x+chosen.x-w.size,z.y+chosen.y-w.size)<.1&&distance(z,home(second))<235);
 if(mate){anchors.set(first,chosen);anchors.set(second,mate);}
 return anchors;
}

const buffer=()=>({positions:[],normals:[],colors:[],indices:[]});
function face(g,points,col,shade=1,horizontal=false){
 const value=parseInt(col,16),i=g.positions.length/3,[a,b,c]=points;
 const u=b.map((v,i)=>v-a[i]),v=c.map((v,i)=>v-a[i]);
 const n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],l=Math.hypot(...n)||1;
 const rgb=[value>>16,value>>8&255,value&255].map(x=>clamp(shade*x/255,0,1));
 for(const p of points){
  g.positions.push(...p);g.normals.push(...(horizontal?[0,1,0]:n.map(x=>x/l)));g.colors.push(...rgb,1);
 }
 for(let k=1;k+1<points.length;k++)g.indices.push(i,i+k+1,i+k);
}
const slate=['485c6a','4f6271','556c79','4a626e','5b6e79'];
const stone=['c5bca0','cfc6a8','aaa48a','b9ae90','d3cab2'], seam='737d77',bronze='b89d59';
const pigment=(i,p)=>p[((i%p.length)+p.length)%p.length];

export function buildScarabRuins(actor,{height,entryAngle,anchor,outwardNormals=false,groundedMonument=false}){
 const p=home(actor),floor=buffer(),details=buffer();
 const cs=Math.cos(entryAngle),sn=Math.sin(entryAngle);
 const at=(u,v,h)=>{
   const x=p.x+u*cs-v*sn,z=p.y+u*sn+v*cs;return [x,height(x,z)+h,z];
 };
 // Herringbone-like staggered tiles follow the terrain vertex by vertex. The
 // cold court separates the gold shell from pale sandstone at the edges.
 const toe=(u,v)=>Math.abs(v)<31&&Math.abs(u)<33||
   (u>0&&u<45&&Math.abs(v)<24)||(u<0&&u>-44&&Math.abs(v)<26);
 for(let row=-6;row<6;row++){
  const u=row*8;
  for(let col=-6;col<6;col++){
   const v=col*7.4+((row+8)%2?3.7:0),x=u+4,y=v+3.7;
   if(!toe(x,y))continue;
   const core=Math.hypot(x,y)<27,outer=Math.abs(y)>22||Math.abs(x)>32;
   const pal=outer?stone:slate, id=Math.abs(row*7+col*3);
   const make=(inset,h)=>[at(u+inset,v+inset,h),at(u+8-inset,v+inset,h),at(u+8-inset,v+7.4-inset,h),at(u+inset,v+7.4-inset,h)];
   face(floor,make(0,.42),core?'465663':seam,1,true);
   face(floor,make(.36,.52),pigment(id,pal),core?.94:1,true);
  }
 }
 const straight=(u1,u2,v,h,col)=>face(details,[at(u1,v-1.3,h),at(u2,v-1.3,h),at(u2,v+1.3,h),at(u1,v+1.3,h)],col,1,true);
 for(const side of [-1,1]) {
  for(let i=0;i<7;i++){
   const u=-35+i*10, v=side*(21+(i%3)*.48);
   straight(u,u+6.6,v,.61,bronze);
  }
  // Worn slabs trace the ruined entrance. All are flush enough to walk over.
  for(let i=0;i<5;i++){
   const u=47+i*7, v=side*(15+i*.19), span=2.8+.5*(i%2);
   face(floor,[at(u,v-span,.36),at(u+5.8,v-span*.8,.44),at(u+6.1,v+span,.46),at(u+.4,v+span,.45)],pigment(i+2,stone),.97,true);
  }
 }
 // Gold beetle glyph in the centre, inlaid rather than emitting light.
 const shape=(pairs,col)=>face(details,pairs.map(([u,v])=>at(u,v,.66)),col,1,true);
 shape([[-8,0],[-5,-3],[3,-2.4],[7,0],[3,2.4],[-5,3]],bronze);
 for(const s of [-1,1]){
  shape([[-8,s*2],[-3,s*3],[3,s*4.5],[2,s*8],[-4,s*10],[-11,s*8]],'a99362');
  shape([[5,s*2],[11,s*4.5],[13,s*4.4],[10,s*2],[10,s*.4]],bronze);
 }
 // Anchor the tall ruin only on an existing solid rock, never by the boss circle.
 if(anchor){
  const toward=Math.atan2(anchor.y-p.y,anchor.x-p.x), length=distance(p,anchor);
  // Half-buried causeway pieces visually link the courtyard with the old
  // ruin. They follow the existing surface, with gaps where only soil is left.
  const C=Math.cos(toward),S=Math.sin(toward);
  const ground=(u,v,h)=>{
   const x=p.x+u*C-v*S,z=p.y+u*S+v*C;
   return [x,height(x,z)+h,z];
  };
  const margins=[0,-1.3,2.4,0,-2.8,1.5,3.2,-2.6,1,0,-2,1];
  for(let i=0;i<12;i++){
   const u=54+i*(length-83)/12, base=11*Math.sin(i*Math.PI/11);
   for(const lane of [-1,1]){
    if((i===4&&lane===1)||(i===8&&lane<0))continue;
    const c=base+lane*(4.6+(i%3)*.8)+margins[i], span=3.0+(i%3)*.8;
    const h=.36+.05*(i%4), z=2.8+(i%2)*1.1;
    face(floor,[ground(u-z,c-span,h),ground(u+z,c-span*.85,h),ground(u+z*.9,c+span,h),ground(u-z*.8,c+span*.82,h)],
       pigment(i+lane,stone),.79+(i%4)*.045,true);
   }
  }
  const a=toward+Math.PI+.91,dx=Math.cos(a),dz=Math.sin(a), Y=height(anchor.x,anchor.y);
  const size=1.075*anchor.r/32;
  const v=(x,y,z)=>[anchor.x+(x*dx-z*dz)*size,Y+y*size,anchor.y+(x*dz+z*dx)*size];
  const wall=(pts,c,s=1,up=false)=>face(details,pts.map(p=>v(...p)),c,s,up);
  function block(u,w,l,d,y,h,c,bevel=.7,jag=0,seat=false){
    const corners=(e,z)=>[[u-l+e,z,w-d+e],[u+l-e,z+jag,w-d+e],[u+l-e,z-jag,w+d-e],[u-l+e,z,w+d-e]];
    const A=corners(0,y),B=corners(0,y+h-bevel),C=corners(bevel*.65,y+h);
    // Ground only this original buried footing (no new vertices, no altered upper silhouette).
    // Sample each authored side, then lower both endpoints enough to avoid a hanging edge.
    if(seat&&groundedMonument&&outwardNormals&&anchor.r===38&&
       ((Math.hypot(anchor.x-557.8224650977588,anchor.y-1827.4645879417076)<1e-7)||
        (Math.hypot(anchor.x-2442.177534902241,anchor.y-1172.5354120582924)<1e-7))){
      const lower=[y,y,y,y];let valid=true;
      for(let i=0;i<4;i++){
        const j=(i+1)%4;let min=Infinity;
        for(let n=0;n<=16;n++){
          const t=n/16,x=A[i][0]+(A[j][0]-A[i][0])*t,z=A[i][2]+(A[j][2]-A[i][2])*t;
          const [X,,Z]=v(x,0,z),ground=height(X,Z);
          if(!Number.isFinite(ground)){valid=false;break;}
          min=Math.min(min,(ground-Y-.5)/size);
        }
        lower[i]=Math.min(lower[i],min);lower[j]=Math.min(lower[j],min);
      }
      // Strict bounded source contact; fail closed on unknown or excessive slope.
      if(valid&&lower.every(h=>Number.isFinite(h)&&h<=y&&h>=y-24))
        for(let i=0;i<4;i++)A[i][1]=lower[i];
    }
    wall([...C].reverse(),c,1.08,true);
    const sideStart=details.normals.length;
    for(let i=0;i<4;i++){const j=(i+1)%4;wall([A[i],A[j],B[j],B[i]],c,.75+i*.06);wall([B[i],B[j],C[j],C[i]],c,.94+i*.03);}
    // Block wall vertices are authored with reversed cross-product orientation
    // relative to the rendered face. Preserve the exact mesh, correct only
    // the side/bevel normals; flat up-facing tops and accents stay intact.
    if(outwardNormals)for(let i=sideStart;i<details.normals.length;i++)details.normals[i]=-details.normals[i];
  }
  block(0,0,16,17,-2.5,4.7,'8f9690',.7,0,true);
  block(0,0,14.3,15.9,2.2,3.2,stone[2]);
  block(-2,0,11.5,13.6,5.4,2.1,stone[1]);
  // Three interrupted sandstone piers; the raised lintel, open windows and
  // broken roof silhouette distinguish the ruin from generic rocky clutter.
  for(const [j,w,n] of [[0,-11.4,6],[1,.6,5],[2,11.2,7]]){
   for(let i=0;i<n;i++){
    const c=pigment(j+i,stone),u=-1.5+Math.sin(i*8.62+j)*.44;
    block(u,w,4.8-(i>4?.4:0),3.40+(i%2)*.31,7.5+i*4.4,4.25,c,.55,i===n-1?.9:0);
   }
   block(-1.3,w,5.05,3.8,8.3,1.0,'bba87c',.30);
  }
  block(-1.9,5.0,5.7,10,31.9,3.6,stone[0],.84,.8);
  block(-2.6,5.0,6.1,8.3,35.6,1.9,'a5aba2',.62,.2);
  block(-2.9,5.0,5.5,6.7,37.5,3.0,stone[3],.67,.55);
  for(const s of [-1,1]){
   block(6.6,s*9.8,3.3,3.0,7.4,2.5,stone[s+1],.6,.34);
   block(10.7,s*10.9,2.1,2.7,3.8,2.3,stone[2],.7,.5);
  }
  // Cut-stone sun and lapis accents on the face pointing to the battlefield.
  const bx=4.21,bw=7.6,by=34.2;
  for(let j=0;j<12;j++){
   const a=j*Math.PI/6,b=a+.34, t=(a,r)=>[bx,by+1.2*r*Math.sin(a),bw+r*Math.cos(a)];
   wall([t(a,1.12),t(a,1.88),t(b,1.88),t(b,1.12)],bronze,1.10);
  }
  for(const w of [-11.4,.6,11.2]){
   wall([[3.61,11,w-1.48],[3.61,11,w+1.48],[3.61,16,w+1.48],[3.61,16,w-1.48]],'3f6269',.94);
   wall([[3.62,13.5,w-1.1],[3.62,15.3,w],[3.62,13.5,w+1.1],[3.62,11.7,w]],bronze,1.02);
  }
 }
 return {floor,details,anchor};
}
