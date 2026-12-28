// World Builder experiment: submerged bank shelves built from the existing
// stone kit, merged into one render-only mesh. No terrain/physics mutations.
const TAU=Math.PI*2,clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const random=seed=>()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
const pathDist=(p,line)=>{let best=Infinity;for(let i=1;i<line.length;i++){const a=line[i-1],b=line[i],dx=b.x-a.x,dz=b.y-a.y,t=clamp(((p.x-a.x)*dx+(p.z-a.y)*dz)/(dx*dx+dz*dz||1),0,1);best=Math.min(best,Math.hypot(p.x-a.x-t*dx,p.z-a.y-t*dz))}return best};
export function planShoals(w,v,b,profile='B'){
 const t0=(b.x+b.y)*.5,plan=[];
 // Hero-scale irregular pockets, long intervals, independent bank phases.
 const groups=[[-1,-246],[-1,-154],[-1,188],[-1,267],[1,-279],[1,-179],[1,151],[1,236]];
 for(let k=0;k<groups.length;k++){
  const [side,off]=groups[k],rng=random(83712+k*716),n=profile==='A'?3:4;
  for(let j=0;j<n;j++){
   const targetT=t0+off+(j===0?0:(j%2?1:-1)*(9+j*7+6*rng())),radius=j===0?9.5:5.0+rng()*2.7;
   let found=null;
   for(const dt of [0,9,-11,23,-25,36,-39]){if(found)break;
    for(const dd of [22,19,16,13,10,7]){const t=targetT+dt,d=side*dd,p=v.stream(t),x=p.x+d,z=p.y-d;
     if(!w.river?.blocked(x,z)||Array.from({length:16},(_,i)=>i*TAU/16).some(a=>!w.river.blocked(x+radius*Math.cos(a),z+radius*Math.sin(a))))continue;
     if((v.bridges||[]).some(c=>Math.hypot(x-c.x,z-c.y)<120+radius)||(w.rocks||[]).some(c=>Math.hypot(x-c.x,z-c.y)<(c.r||0)+radius))continue;
     if(plan.some(q=>Math.hypot(q.x-x,q.z-z)<.60*(q.radius+radius)))continue;
     const y=Math.min(-.6,v.land(x,z)-.2);if(!Number.isFinite(y))continue;
     // A shoal may be within a route's broad visual margin but entirely below
     // the water plane there. No false obstacle in a movement corridor.
     const margin=(w.paths||[]).some(l=>pathDist({x,z},l)<64+radius)||(w.cross||[]).some(l=>pathDist({x,z},l)<36+radius);
     const top=margin?-1.4:j===0?3.4+rng()*3.8:.75+rng()*1.9;
     const height=clamp(top-y,.25,15.5);
     if(margin&&y+height>-.8)continue;
     found={x,y,z,radius,height,t,side,group:k,kind:['crag','limestone','basalt'][(k+j)%3],angle:rng()*TAU,squash:j===0?.66:.82+rng()*.12,clear:true,submerged:margin,tint:.83+rng()*.17};break;
    }
   }
   if(found)plan.push(found);
  }
 }
 return plan;
}
export function mergeShoals(plan,art){
 const positions=[],normals=[],colors=[],uvs=[],indices=[];
 for(const a of plan){
  const asset=art[a.kind]||art.crag,src=asset?.data;if(!src)continue;
  const P=src.positions,N=src.normals,U=src.uvs,C=src.colors,lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
  for(let i=0;i<P.length;i++){lo[i%3]=Math.min(lo[i%3],P[i]);hi[i%3]=Math.max(hi[i%3],P[i])}
  const cx=(lo[0]+hi[0])*.5,cz=(lo[2]+hi[2])*.5;
  let max=0;for(let i=0;i<P.length;i+=3)max=Math.max(max,Math.hypot(P[i]-cx,P[i+2]-cz));
  const sx=a.radius/(max||1),sz=sx*a.squash,sy=a.height/(hi[1]-lo[1]||1),co=Math.cos(a.angle),si=Math.sin(a.angle);
  const L=asset.lods?.at(-1)||src.indices,map=new Map(),ch=C?.length/(P.length/3);
  for(const i of L){
   if(!map.has(i)){
    const k=positions.length/3;map.set(i,k);
    const x=(P[i*3]-cx)*sx,z=(P[i*3+2]-cz)*sz,y=(P[i*3+1]-lo[1])*sy;
    positions.push(a.x+x*co+z*si,a.y+y,a.z-x*si+z*co);
    const nx=N[i*3]/sx,ny=N[i*3+1]/sy,nz=N[i*3+2]/sz,nl=Math.hypot(nx,ny,nz)||1;
    normals.push((nx*co+nz*si)/nl,ny/nl,(-nx*si+nz*co)/nl);
    const h=clamp(y/a.height,0,1),shade=a.tint*(.78+.22*h);
    colors.push((C?.[i*ch]??.85)*shade,(C?.[i*ch+1]??.85)*shade,(C?.[i*ch+2]??.85)*shade,1);
    uvs.push(U[i*2],U[i*2+1]);
   }
   indices.push(map.get(i));
  }
 }
 return {positions,normals,colors,uvs,indices};
}
