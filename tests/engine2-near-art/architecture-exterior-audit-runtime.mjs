// Read-only exterior terrain sampling of actual native mesh triangles; includes straddling footprint.
const keys=new Set(['house','merchant','inn','villa','forge','castle','shrine','wall','gate','ruin','ruin-smart','ruin-architect']);
const world=(m,p)=>[m[0]*p[0]+m[4]*p[1]+m[8]*p[2]+m[12],m[1]*p[0]+m[5]*p[1]+m[9]*p[2]+m[13],m[2]*p[0]+m[6]*p[1]+m[10]*p[2]+m[14]];
const bounds=p=>{const l=[Infinity,Infinity,Infinity],h=[-Infinity,-Infinity,-Infinity];for(let i=0;i<p.length;i++){let k=i%3;l[k]=Math.min(l[k],p[i]);h[k]=Math.max(h[k],p[i])}return [l,h]};
const get=(p,i)=>[p[3*i],p[3*i+1],p[3*i+2]];
function terrainIndex(B,scene,S){const bins=new Map(),size=48,meshes=[],triCounts={};
 const key=(x,z)=>Math.floor(x/size)+','+Math.floor(z/size);
 const eligible=m=>/^(exterior|cedar ridges|night hunt mountain shoulder|garden paths|garden sector |honour shrine island|honour shrine foundation|honour shrine fighting floor)/.test(m.name)&&m.getTotalVertices()>0&&m.getIndices()?.length;
 for(const m of scene.meshes.filter(eligible)){const p=m.getVerticesData(B.VertexBuffer.PositionKind),ix=m.getIndices();if(!p?.length)continue;m.computeWorldMatrix(true);const mat=Array.from(m.getWorldMatrix().m),pts=[];for(let i=0;i<p.length;i+=3)pts.push(world(mat,get(p,i/3)));meshes.push(m.name);triCounts[m.name]=0;
  for(let i=0;i<ix.length;i+=3){const q=[pts[ix[i]],pts[ix[i+1]],pts[ix[i+2]]],xmin=Math.min(...q.map(x=>x[0])),xmax=Math.max(...q.map(x=>x[0])),zmin=Math.min(...q.map(x=>x[2])),zmax=Math.max(...q.map(x=>x[2]));if(xmin>180&&zmin>180&&xmax<S-180&&zmax<S-180)continue;
   const [a,b,c]=q,det=(b[2]-c[2])*(a[0]-c[0])+(c[0]-b[0])*(a[2]-c[2]);if(Math.abs(det)<1e-7)continue;
   const t={q,det,name:m.name};triCounts[m.name]++;for(let x=Math.floor(xmin/size);x<=Math.floor(xmax/size);x++)for(let z=Math.floor(zmin/size);z<=Math.floor(zmax/size);z++){const k=x+','+z;if(!bins.has(k))bins.set(k,[]);bins.get(k).push(t)}
  }
 }
 function height(x,z){let best=null;for(const t of bins.get(key(x,z))||[]){const [a,b,c]=t.q,u=((b[2]-c[2])*(x-c[0])+(c[0]-b[0])*(z-c[2]))/t.det,v=((c[2]-a[2])*(x-c[0])+(a[0]-c[0])*(z-c[2]))/t.det,w=1-u-v;if(Math.min(u,v,w)<-1e-5)continue;const y=u*a[1]+v*b[1]+w*c[1];if(!best||y>best.y)best={y,surface:t.name}}return best}
 return {height,meshes,triCounts};
}
export function auditExteriorSupports(B,scene,w,batches){
 const S=w.size,idx=terrainIndex(B,scene,S),rows=[];
 for(const b of batches){if(!keys.has(b.key))continue;const p=b.mesh.getVerticesData(B.VertexBuffer.PositionKind),ix=b.mesh.getIndices();if(!p?.length||!ix?.length)continue;const [lo,hi]=bounds(p),cut=lo[1]+(hi[1]-lo[1])*.025;
  for(const a of b.items){if(a.x>=0&&a.y>=0&&a.x<=S&&a.y<=S)continue;
   const m=a.matrix,samples=[],seen=new Set(),edges=new Set();let missing=0;
   const add=lp=>{const q=world(m,lp),k=q.map(x=>x.toFixed(4)).join(':');if(seen.has(k))return;seen.add(k);const f=idx.height(q[0],q[2]);if(!f){missing++;return}samples.push({x:q[0],z:q[2],supportY:q[1],terrainY:f.y,gap:q[1]-f.y,surface:f.surface})};
   for(let i=0;i<p.length;i+=3)if(p[i+1]<=cut)add(get(p,i/3));
   for(let i=0;i<ix.length;i+=3)for(let j=0;j<3;j++){const A=ix[i+j],B=ix[i+(j+1)%3],a=get(p,A),b=get(p,B);if(Math.max(a[1],b[1])>cut)continue;const k=[A,B].sort((x,y)=>x-y).join(':');if(edges.has(k))continue;edges.add(k);const qa=world(m,a),qb=world(m,b),n=Math.max(1,Math.ceil(Math.hypot(qa[0]-qb[0],qa[2]-qb[2])/4));for(let k=0;k<=n;k++){const t=k/n;add(a.map((x,j)=>x+(b[j]-x)*t))}}
   const worst=samples.slice().sort((a,b)=>b.gap-a.gap)[0]||null;rows.push({id:'static:'+a.asset+':'+a.x+':'+a.y,key:b.key,x:a.x,z:a.y,scope:(a.x>S+800||a.y>S+800||a.x< -800||a.y< -800)?'separate-duel-island':'outer-district',samples:samples.length,missing,maxGap:worst?.gap??null,worst,status:missing?'partial':!worst?'unknown':worst.gap>8?'severe':worst.gap>2?'moderate':worst.gap>.65?'minor':'contact-sampled'});
  }
 }
 return {schema:'exterior-architecture-support-audit-v1',surfaceMeshes:idx.meshes,triCounts:idx.triCounts,rows,sourceCount:rows.length,allReadOnly:true,limitations:['highest native ground surface at sample position, not gameplay support','does not classify habitability or visible occlusion','decorative scenery outside playable terrain; do not change placement automatically']};
}
