const keys=new Set(['house','merchant','inn','villa','forge','castle','shrine','wall','gate','ruin','ruin-smart','ruin-architect']);
const world=(m,p)=>[m[0]*p[0]+m[4]*p[1]+m[8]*p[2]+m[12],m[1]*p[0]+m[5]*p[1]+m[9]*p[2]+m[13],m[2]*p[0]+m[6]*p[1]+m[10]*p[2]+m[14]];
const bounds=p=>{const l=[Infinity,Infinity,Infinity],h=[-Infinity,-Infinity,-Infinity];for(let i=0;i<p.length;i++){let k=i%3;l[k]=Math.min(l[k],p[i]);h[k]=Math.max(h[k],p[i])}return [l,h]};
const get=(p,i)=>[p[3*i],p[3*i+1],p[3*i+2]];
export function terrainIndex(B,scene,S,excludeRidge=false){const bins=new Map(),size=48,meshes=[],triCounts={};
 const key=(x,z)=>Math.floor(x/size)+','+Math.floor(z/size);
 const eligible=m=>!(excludeRidge&&m.name==='cedar ridges')&&/^(exterior|cedar ridges|night hunt mountain shoulder|garden paths|garden sector |honour shrine island|honour shrine foundation|honour shrine fighting floor|valley shelf)/.test(m.name)&&m.getTotalVertices()>0&&m.getIndices()?.length;
 for(const m of scene.meshes.filter(eligible)){const p=m.getVerticesData(B.VertexBuffer.PositionKind),ix=m.getIndices();if(!p?.length)continue;m.computeWorldMatrix(true);const mat=Array.from(m.getWorldMatrix().m),pts=[];for(let i=0;i<p.length;i+=3)pts.push(world(mat,get(p,i/3)));meshes.push(m.name);triCounts[m.name]=0;
  for(let i=0;i<ix.length;i+=3){const q=[pts[ix[i]],pts[ix[i+1]],pts[ix[i+2]]],xmin=Math.min(...q.map(x=>x[0])),xmax=Math.max(...q.map(x=>x[0])),zmin=Math.min(...q.map(x=>x[2])),zmax=Math.max(...q.map(x=>x[2]));if(xmin>180&&zmin>180&&xmax<S-180&&zmax<S-180)continue;
   const [a,b,c]=q,det=(b[2]-c[2])*(a[0]-c[0])+(c[0]-b[0])*(a[2]-c[2]);if(Math.abs(det)<1e-7)continue;
   const t={q,det,name:m.name};triCounts[m.name]++;for(let x=Math.floor(xmin/size);x<=Math.floor(xmax/size);x++)for(let z=Math.floor(zmin/size);z<=Math.floor(zmax/size);z++){const k=x+','+z;if(!bins.has(k))bins.set(k,[]);bins.get(k).push(t)}
  }
 }
 function height(x,z){let best=null;for(const t of bins.get(key(x,z))||[]){const [a,b,c]=t.q,u=((b[2]-c[2])*(x-c[0])+(c[0]-b[0])*(z-c[2]))/t.det,v=((c[2]-a[2])*(x-c[0])+(a[0]-c[0])*(z-c[2]))/t.det,w=1-u-v;if(Math.min(u,v,w)<-1e-5)continue;const y=u*a[1]+v*b[1]+w*c[1];if(!best||y>best.y)best={y,surface:t.name}}return best}
 return {height,meshes,triCounts};
}
export function appendHeightSampler(positions,indices,startIndex){
 const bins=new Map(),size=48;const key=(x,z)=>Math.floor(x/size)+','+Math.floor(z/size);
 for(let i=startIndex;i<indices.length;i+=3){const q=[indices[i],indices[i+1],indices[i+2]].map(j=>[positions[j*3],positions[j*3+1],positions[j*3+2]]),[a,b,c]=q,det=(b[2]-c[2])*(a[0]-c[0])+(c[0]-b[0])*(a[2]-c[2]);if(Math.abs(det)<1e-7)continue;for(let x=Math.floor(Math.min(...q.map(p=>p[0]))/size);x<=Math.floor(Math.max(...q.map(p=>p[0]))/size);x++)for(let z=Math.floor(Math.min(...q.map(p=>p[2]))/size);z<=Math.floor(Math.max(...q.map(p=>p[2]))/size);z++){const k=x+','+z;if(!bins.has(k))bins.set(k,[]);bins.get(k).push({a,b,c,det})}}
 return (x,z)=>{let best=null;for(const {a,b,c,det} of bins.get(key(x,z))||[]){const u=((b[2]-c[2])*(x-c[0])+(c[0]-b[0])*(z-c[2]))/det,v=((c[2]-a[2])*(x-c[0])+(a[0]-c[0])*(z-c[2]))/det,w=1-u-v;if(Math.min(u,v,w)<-1e-6)continue;let y=u*a[1]+v*b[1]+w*c[1];if(best===null||y>best)best=y;}return best;};
}
