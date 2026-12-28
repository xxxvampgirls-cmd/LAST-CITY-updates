/* Sunken Sun shrine, original Classic architecture. Geometry is baked into the
 * existing camp batches. Tall scenery is confined to the non-walkable river. */
const TAU=Math.PI*2, clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
export const sanctuaryOn=(w,q)=>w.index===0&&!!w.river?.blocked&&!q.has('legacyWorld')
  && !['off','pilot'].includes(q.get('battleground'))&&q.get('sanctuary')!=='off';

export function planLordSanctuary(home,river){
  if(!river?.bank||!river?.blocked)return null;
  const d=river.bank(home.x,home.y),side=Math.sign(d);
  if(Math.abs(d)<36||Math.abs(d)>155)return null;
  const halfLength=67,halfDepth=20;
  const grad=(x,z)=>{
    let dx=river.bank(x+1,z)-river.bank(x-1,z),
        dz=river.bank(x,z+1)-river.bank(x,z-1),n=Math.hypot(dx,dz)||1;
    return [dx/n,dz/n];
  };
  const [gx,gz]=grad(home.x,home.y);
  // Choose the upriver backdrop, leaving an unoccupied sightline behind the Lord.
  for(const lateral of [52,44,60,36,68,28,20,12,0]){
    let x=home.x-gz*lateral,z=home.y+gx*lateral;
    for(let j=0;j<12;j++){
      const k=river.bank(x,z)-side*1.5,[nx,nz]=grad(x,z);
      if(Math.abs(k)<.1)break;
      x-=k*nx*.85;z-=k*nz*.85;
    }
    if(Math.hypot(home.x-x,home.y-z)>165)continue;
    if((river.bridges??[]).some(p=>Math.hypot(p.x-x,p.y-z)<155))continue;
    const [nx,nz]=grad(x,z);
    const point=(u,v)=>[x-u*nz+v*nx,z+u*nx+v*nz];
    let safe=true;
    for(let u=-halfLength;u<=halfLength&&safe;u+=1)for(let v=-halfDepth;v<=halfDepth;v+=1){
      const p=point(u,v);
      if(Math.abs(river.bank(...p))>30||!river.blocked(...p)){safe=false;break;}
    }
    if(safe)return {x,z,point,halfLength,halfDepth,side};
  }
  return null;
}
// Reuse the existing fortress trim: upper-left ceramic, upper-right timber,
 // lower-left worked stone, lower-right plaster, and the neutral edge.
const roofing=new Set(['202f42','344b61','283c52','486068','537985','263748','689391','427175']);
const timber=new Set(['604244','814d45']);
const metal=new Set(['cbab6b','bdad8c','e6cc95','b29265','be9e72','825f3f','c5a16a','92744d','d2aa6b','483627','c2a870','a28b5d','b39b66','837553','5f5849']);
export function shrineAtlasSlot(col){return roofing.has(col)?0:timber.has(col)?1:metal.has(col)?4:2;}
const grade={'485e6f':'69736c','637b88':'81877b','7a8f98':'92978b','4e6573':'646d65','687982':'788275','82939a':'969b8b','5a6f77':'68746a','74828c':'879083','728590':'7e887e','435760':'566359','4b6068':'69716b','75888d':'91978b','919f9d':'acafa1','a4acaa':'b1b0a1','abb7bb':'bdbeab','cbab6b':'bca46c'};
const buffer=(mode='off',home=null,kind='floor')=>{const g={positions:[],normals:[],colors:[],indices:[]};if(mode!=='off'){g.uvs=[];Object.defineProperty(g,'art',{value:{mode,home,kind}})}return g};
function shrineUV(slot,points,normal,ctx,local){
 if(slot===5)return points.map(()=>[.94,.017]);
 if(slot===4)return points.map(()=>[.994,.006]);
 const atlas=(u,v)=>[slot%2*.5+(12+clamp(u,.025,.975)*488)/1024,1-(Math.floor(slot/2)*.5+(12+clamp(v,.025,.975)*488)/1024)];
 // Floor is world-continuous, preserving material joints at all ring boundaries.
 if(ctx.kind==='floor'||!local)return points.map(p=>atlas(.5+(p[0]-ctx.home.x)/174,.5+(p[2]-ctx.home.y)/174));
 // Local architectural coordinates avoid stretching when the shrine is rotated.
 const P=local||points,extent=k=>Math.max(...P.map(p=>p[k]))-Math.min(...P.map(p=>p[k]));
 const axes=[0,1,2].sort((a,b)=>extent(b)-extent(a));let [a,b]=axes;
 if(slot===0&&extent(0)>.01&&extent(2)>.01){a=0;b=2}
 if(slot===1&&extent(1)>.01){a=axes.find(i=>i!==1);b=1}
 if(b===0&&a!==0)[a,b]=[b,a];
 const scale=k=>slot===0?(k===0?96:34):slot===1?(k===1?76:86):112;
 return P.map(p=>atlas((a===1?.1:.5)+p[a]/scale(a),(b===1?.1:.5)+p[b]/scale(b)));
}

function surface(g,pts,col,shade=1,up=false,local=null){
  const [a,b,c]=pts, u=b.map((n,i)=>n-a[i]),v=c.map((n,i)=>n-a[i]);
  const N=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
  const n=Math.hypot(...N)||1,i=g.positions.length/3,slot=g.art?.mode==='C'&&col==='e6cc95'?5:g.art?shrineAtlasSlot(col):4,paint=['B','C'].includes(g.art?.mode)?(grade[col]||col):col,value=parseInt(paint,16);
  if(g.art)g.uvs.push(...shrineUV(slot,pts,N,g.art,local).flat());
  for(const p of pts){
    g.positions.push(...p);g.normals.push(...(up?[0,1,0]:N.map(a=>a/n)));
    g.colors.push(...[value>>16,value>>8&255,value&255].map(n=>clamp(n*shade/255,0,1)),1);
  }
  for(let j=1;j+1<pts.length;j++)g.indices.push(i,i+j+1,i+j);
}
export function buildLordSanctuary(home,{height,river,entryAngle=0,artMode='off'}){
  const plan=planLordSanctuary(home,river);
  if(!plan)return null;
  const {x,z,point,side}=plan, floor=buffer(artMode,home,'floor'), details=buffer(artMode,home,'details');
  const stone=['687982','82939a','5a6f77','74828c','728590'];
  const metal=['202f42','344b61','283c52'];
  const calm='485e6f',sand='abb7bb',gold='cbab6b',wood='604244',beam='814d45',teal='427175';

  // Clipped cliff-side landing; clean slate under the colorful boss, masonry at the rim.
  const radius=77, N=32, ring=(i,r,h)=>{
    const a=entryAngle+(i%N)*TAU/N,xx=Math.cos(a)*r,zz=Math.sin(a)*r;
    let k=1;
    if(side*river.bank(home.x+xx,home.y+zz)<46.9){
      let lo=0,hi=1;
      for(let j=0;j<12;j++){
        const m=(lo+hi)/2;
        if(side*river.bank(home.x+xx*m,home.y+zz*m)>=46.9)lo=m;else hi=m;
      }
      k=lo;
    }
    const u=home.x+xx*k,v=home.y+zz*k;
    return [u,height(u,v)+h,v];
  };
  for(let i=0;i<N;i++){
    const ripple=(j,r)=>r?r+[0,-1.3,.8,1.7,0][j%5]:0;
    for(const [ri,ro,h,c] of [[0,31,.44,calm],[31,45,.46,'637b88'],[45,58,.48,'7a8f98'],
      [58,68,.50,stone[i%5]],[68,73,.53,'4e6573'],[73,radius,.55,stone[(i+2)%5]]]){
      const pts=[ring(i,ripple(i,ri),h),ring(i,ripple(i,ro),h),ring(i+1,ripple(i+1,ro),h),ring(i+1,ripple(i+1,ri),h)];
      if(ri===0)pts.splice(3,1);
      surface(floor,pts,c,1,true);
    }
    const f=ring(i,radius,.51),g=ring(i+1,radius,.51);
    surface(floor,[f,g,[g[0],g[1]-2,g[2]],[f[0],f[1]-2,f[2]]],'435760');
    if(i%2===0){
      surface(details,[ring(i-.09,35,.61),ring(i,52,.61),ring(i+.09,35,.61),ring(i,33,.61)],sand,.85,true);
      surface(details,[ring(i+.22,70,.66),ring(i+.34,73,.66),ring(i+.46,70,.66),ring(i+.34,67,.66)],gold,.88,true);
    }
  }
  // C: the ancient sun crest is made of flush stone/bronze inlay, not a new
  // collision platform or emissive combat effect. Existing outer outline stays exact.
  if(artMode==='C'){
    const crest='a28b5d',rim='b39b66',worn='837553',joint='5f5849';
    const segment=(i,ri,ro,half,color,h=.71)=>surface(details,[ring(i-half,ri,h),ring(i-half,ro,h),ring(i+half,ro,h),ring(i+half,ri,h)],color,1,true);
    for(let i=0;i<N;i++){
      // two narrow concentric engraved seal lines, not a luminous boundary
      surface(details,[ring(i,13.7,.71),ring(i,15.2,.71),ring(i+1,15.2,.71),ring(i+1,13.7,.71)],rim,1,true);
      surface(details,[ring(i,42.7,.72),ring(i,44.0,.72),ring(i+1,44.0,.72),ring(i+1,42.7,.72)],worn,1,true);
      if(i%2===0){
        surface(details,[ring(i-.28,17.3,.73),ring(i,29.8+(i%4===0?3:0),.73),ring(i+.28,17.3,.73),ring(i,20.1,.73)],crest,.94,true);
        segment(i,57,72,.032,joint,.7);
      }
      if(i%4===0)segment(i,44.5,53.1,.054,worn,.71);
    }
  }
  // Inlaid path references the real lane; every tile stays flush with the movement surface.
  for(let i=0;i<6;i++){
    const u=76+i*5.7,w=11.8-i*.92;
    const xy=(r,v)=>{
      const xx=home.x+Math.cos(entryAngle)*r-Math.sin(entryAngle)*v, zz=home.y+Math.sin(entryAngle)*r+Math.cos(entryAngle)*v;
      return [xx,height(xx,zz)+.39,zz];
    };
    const pts=[xy(u,-w),xy(u+3.3,-w+1),xy(u+3.3,w),xy(u,w+1.1)];
    if(pts.every(p=>side*river.bank(p[0],p[2])>43))surface(floor,pts,stone[(i+2)%5],1,true);
  }

  // Monument sits above the water in three levels. No overlap with bridges.
  const Y=height(x,z);
  const v=(u,y,d)=>{const a=point(u,d);return [a[0],Y+y,a[1]]};
  const f=(pts,c,s,up)=>surface(details,pts.map(p=>v(...p)),c,s,up,pts);
  function ringRect(u,d,l,w,y){
    const k=Math.min(l,w)*.46;
    return [[u-l+k,y,d-w],[u+l-k,y,d-w],[u+l,y,d-w+k],[u+l,y,d+w-k],
      [u+l-k,y,d+w],[u-l+k,y,d+w],[u-l,y,d+w-k],[u-l,y,d-w+k]];
  }
  function plinth(u,d,l,w,y,h,c,l2=l,w2=w){
    const shape=(Math.min(l,w)<4.5?((u,d,l,w,y)=>[[u-l,y,d-w],[u+l,y,d-w],[u+l,y,d+w],[u-l,y,d+w]]):ringRect);
    const A=shape(u,d,l,w,y), B=shape(u,d,l2,w2,y+h);
    f([...B].reverse(),c,1,true);
    for(let i=0;i<A.length;i++){const j=(i+1)%A.length;f([A[i],A[j],B[j],B[i]],c,.73+(i%4)*.055);}
  }
  plinth(0,0,61,18,-3,6,'4b6068',59,17);
  plinth(0,0,58,16,3,5,'75888d',54,15);
  plinth(0,0,52,14,8,2.8,'919f9d',51,13.8);
  // Mapped joints, metal edge bands and reliefs individual to this building.
  for(let i=-5;i<=5;i++){
    plinth(i*9.3,side*15.1,4.4,.75,5.0,2.4,stone[(i+8)%5]);
    if(i%2)plinth(i*9.3,side*15.8,1.5,.6,5.4,1.55,'bdad8c');
  }
  for(const u of [-46,46]){
    plinth(u,0,9,9.1,10.8,3,'9ca9a8',7.9,8.1);
    plinth(u,0,7.3,7.5,13.8,4,'536c74',5.0,5.2);
    plinth(u,0,2.8,3.4,17.8,8,'65787e');
    plinth(u,0,6.2,6.4,25.8,2.4,metal[1],5.4,5.4);
    plinth(u,0,3.7,4.1,28.2,5.5,'e6cc95');
    for(const du of [-4.15,4.15])for(const dz of [-4.45,4.45])
      plinth(u+du,dz,.7,.7,28.2,5.7,wood);
    plinth(u,0,6.75,6.8,33.8,1.4,teal);
    plinth(u,0,6.8,6.8,35.2,5.8,metal[1],1,1);
    plinth(u,0,1.3,1.3,40.7,2.9,gold);
  }
  plinth(0,0,36,11.8,10.8,2.35,'a4acaa');
  for(const u of [-26,26]){
    for(const [w,d,y,h,c,w2,d2] of [[6.2,6.4,13.1,2.7,'687a7d',5.4,5.5],
      [4.2,4.8,15.8,7.2,wood,3.7,4.25],[3.7,4.25,23,22,beam,3.3,3.9],
      [4.7,5,44.5,2.9,teal,4.7,5.0],[5.8,6.2,47.4,4.1,wood,5.4,5.9]]){
      plinth(u,0,w,d,y,h,c,w2,d2);
    }
    plinth(u,0,4,4.55,23,1.6,'b29265');
    plinth(u,0,3.7,4.3,41,1.35,'be9e72');
  }
  plinth(0,0,35,4.45,38.9,3.0,wood);
  plinth(0,0,34,5.28,49.4,4.5,beam);
  plinth(0,0,37,6.7,52.9,2.4,teal);
  for(const u of [-31,-26,-21,21,26,31])plinth(u,0,2.1,6.5,54.3,2.25,'486068');
  // Swept ceramic kawara roof: individual standing tile seams; dark eaves and light ridgeline.
  const edge=u=>4.8*(Math.abs(u)/45)**4, slope=(t,u)=>56+(1-Math.abs(t))**1.64*9.9+edge(u);
  for(let i=0;i<25;i++){
    const u=-45+i*3.6, next=u+3.6;
    for(const s of [-1,1]){
      for(const [t,q] of [[0,.42],[.42,.77],[.77,1]]){
        f([[u,slope(t,u),s*t*12],[next,slope(t,next),s*t*12],[next,slope(q,next),s*q*12],[u,slope(q,u),s*q*12]],metal[(i+i%4)%3],1,true);
        f([[u,slope(t,u)+.55,s*t*12],[u+.47,slope(t,u)+.55,s*t*12],[u+.47,slope(q,u)+.55,s*q*12],[u,slope(q,u)+.55,s*q*12]],'537985',.86,true);
      }
      f([[u,slope(1,u),s*12],[next,slope(1,next),s*12],[next,slope(1,next)-2.2,s*11.6],[u,slope(1,u)-2.2,s*11.6]],'263748');
    }
    plinth(u+1.8,0,1.83,1.1,slope(0,u+1.8)-.4,1.4,'689391',1.84,.8);
  }
  // A suspended bronze bell and radial seal; no luminous surface behind the boss silhouette.
  plinth(0,0,1.15,1.15,34.6,17,'825f3f');
  plinth(0,0,3.15,3.25,34.1,2.2,'c5a16a',3.3,3.35);
  plinth(0,0,8.4,7.2,23.9,10.2,'92744d',4.7,4.1);
  plinth(0,0,9.08,7.75,22.6,1.55,'d2aa6b',8.6,7.4);
  plinth(0,0,8.15,7.4,22.3,.4,'483627');
  for(let i=0;i<12;i++){
    const a=i*TAU/12,b=(i+.58)*TAU/12,P=(a,r)=>[Math.cos(a)*r,42+Math.sin(a)*r,side*5.5];
    f([P(a,7.5),P(a,9.3),P(b,9.3),P(b,7.5)],'c2a870',1);
  }
  return {floor,details,anchor:{x,y:z}};
}

// The renderer's orthographic horizontal axes, in simulation coordinates.
export function lordShrineOpacity(shrine,actor,view){
  if(!shrine||!actor||!view||!Number.isFinite(actor.x+actor.y+view.sa+view.ca+view.sin+view.cos))return 1;
  const dx=shrine.x-actor.x,dz=shrine.y-actor.y;
  const depth=-view.sa*dx+view.ca*dz, across=Math.abs(view.ca*dx+view.sa*dz);
  if(depth<=0||across>=91||depth*view.sin>68*view.cos+16)return 1;
  return 1-.78*clamp((91-across)/17,0,1)*clamp((68*view.cos+16-depth*view.sin)/16,0,1)*clamp(depth/13,0,1);
}

