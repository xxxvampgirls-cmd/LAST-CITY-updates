// Read-only focal-area verification using actual rendered terrain triangles and batch transforms.
// Never called by normal Classic; installed exclusively in the existing native test candidate.
const mul=(m,x,y,z)=>[m[0]*x+m[4]*y+m[8]*z+m[12],m[1]*x+m[5]*y+m[9]*z+m[13],m[2]*x+m[6]*y+m[10]*z+m[14]];
const lower=(p,i)=>[p[3*i],p[3*i+1],p[3*i+2]];
const terrainName=/^(garden paths|garden sector )/;
export function createNativeTerrainHeight(B,scene,{x,z,radius=180}){
 const bins=new Map(),size=24,terrainMeshes=[],bin=(x,z)=>Math.floor(x/size)+','+Math.floor(z/size);
 for(const m of scene.meshes.filter(m=>terrainName.test(m.name)&&m.getTotalIndices()>0)){
  const v=m.getVerticesData(B.VertexBuffer.PositionKind),ix=m.getIndices();if(!v?.length||!ix?.length)continue;
  m.computeWorldMatrix(true);const M=m.getWorldMatrix().m,pts=[];for(let j=0;j<v.length;j+=3)pts.push(mul(M,v[j],v[j+1],v[j+2]));
  let used=0;
  for(let i=0;i<ix.length;i+=3){const a=pts[ix[i]],b=pts[ix[i+1]],c=pts[ix[i+2]],xmin=Math.min(a[0],b[0],c[0]),xmax=Math.max(a[0],b[0],c[0]),zmin=Math.min(a[2],b[2],c[2]),zmax=Math.max(a[2],b[2],c[2]);
   if(xmax<x-radius-80||xmin>x+radius+80||zmax<z-radius-80||zmin>z+radius+80)continue;
   const det=(b[2]-c[2])*(a[0]-c[0])+(c[0]-b[0])*(a[2]-c[2]);if(Math.abs(det)<1e-7)continue;
   const t={a,b,c,det,mesh:m.name};used++;for(let xx=Math.floor(xmin/size);xx<=Math.floor(xmax/size);xx++)for(let zz=Math.floor(zmin/size);zz<=Math.floor(zmax/size);zz++){const k=xx+','+zz;if(!bins.has(k))bins.set(k,[]);bins.get(k).push(t)}
  }if(used)terrainMeshes.push({name:m.name,triangles:used});
 }
 const height=(x,z)=>{let high=null;for(const t of bins.get(bin(x,z))||[]){const {a,b,c,det}=t,u=((b[2]-c[2])*(x-c[0])+(c[0]-b[0])*(z-c[2]))/det,v=((c[2]-a[2])*(x-c[0])+(a[0]-c[0])*(z-c[2]))/det,w=1-u-v;if(Math.min(u,v,w)<-1e-5)continue;const y=u*a[1]+v*b[1]+w*c[1];if(high===null||y>high)high=y}return high};
 return {height,terrainMeshes};
}
export function focalStructuralNativeProbe(B,scene,batches,{x,z,radius=180}){
 const {height,terrainMeshes}=createNativeTerrainHeight(B,scene,{x,z,radius});
 const rows=[];
 for(const b of batches){
  const key=b.key.replace(':root-reference','');if(!/^(crag|basalt|limestone|peak|pine|maple|maple-rich|sakura|sakura-rich|sakura-landmark|bamboo)$/.test(key))continue;
  const allP=b.mesh.getVerticesData(B.VertexBuffer.PositionKind);if(!allP?.length)continue;
  for(const a of b.items){if(Math.hypot(a.x-x,a.y-z)>radius||!a.matrix)continue;
   const M=a.matrix,range=b.mergedFooting?.ranges.get(a),p=range?allP.slice(range.start*3,(range.start+range.count)*3):allP,pts=[];let ymin=Infinity,ymax=-Infinity;
   for(let i=0;i<p.length;i+=3){let q=range?[p[i],p[i+1],p[i+2]]:mul(M,p[i],p[i+1],p[i+2]);pts.push(q);ymin=Math.min(ymin,q[1]);ymax=Math.max(ymax,q[1])}
   const eps=Math.max(.10,(ymax-ymin)*.025),bottom=ymin+eps;
   let n=0,missing=0,min=Infinity,max=-Infinity,most=null,deep=null;
   const seen=new Set();
   for(const q of pts){if(q[1]>bottom)continue;const id=q.map(v=>v.toFixed(4)).join(':');if(seen.has(id))continue;seen.add(id);const h=height(q[0],q[2]);if(h===null){missing++;continue;}n++;const gap=q[1]-h;if(gap>max){max=gap;most={x:q[0],z:q[2],supportY:q[1],terrainY:h}}if(gap<min){min=gap;deep={x:q[0],z:q[2],supportY:q[1],terrainY:h}}}
   rows.push({key,asset:a.asset,x:a.x,z:a.y,authoredRadius:a.r,ground:a.renderGround,matrix:Array.from(M),sourceVertices:p.length/3,triangles:range?range.levels[b.level].length/3:b.mesh.getTotalIndices()/3,adaptedFooting:Boolean(range),lowerCut:bottom,samples:n,missing,maxGap:n?max:null,minGap:n?min:null,worst:most,deepest:deep});
  }
 }
 return {schema:'focal-natural-native-support-v1',region:{x,z,radius},terrainMeshes,rows,limitations:['lowest 2.5% world-space vertices; samples terrain triangle heights, not all silhouette or root-lateral arch contacts','negative gaps are burial depths; inspect screenshots, not every geometry surface is support','render diagnostic only, no gameplay collision claim']};
}
