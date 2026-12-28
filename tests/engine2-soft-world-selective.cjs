// Private A/B/A visual pilot: alter only genuine static Sakura scenery, never gameplay.
module.exports=async function softenWorld(){
 const B=BABYLON,s=B.EngineStore.LastCreatedScene;
 if(modernWorld?.index!==0||s.activeCamera.mode!==B.Camera.PERSPECTIVE_CAMERA)throw Error('Sakura perspective only');
 const oldFog={mode:s.fogMode,start:s.fogStart,end:s.fogEnd,color:s.fogColor.clone()},saved=[],result=[];
 const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),unit=a=>{const l=Math.hypot(...a)||1;return a.map(v=>v/l)},dot=(a,b)=>a.reduce((sum,v,i)=>sum+v*b[i],0);
 function smoothNormals(p,n,I,rock){
  const buckets=new Map(),key=i=>[p[i*3],p[i*3+1],p[i*3+2]].map(v=>Math.round(v*100000)).join(':');
  for(let i=0;i<p.length/3;i++){const k=key(i);if(!buckets.has(k))buckets.set(k,[]);buckets.get(k).push(i);}
  const out=new Float32Array(n.length);
  for(const ids of buckets.values())for(const i of ids){
   const base=[n[i*3],n[i*3+1],n[i*3+2]],a=[0,0,0];
   for(const j of ids){const v=[n[j*3],n[j*3+1],n[j*3+2]];if(!rock&&dot(base,v)<-.1)continue;for(let k=0;k<3;k++)a[k]+=v[k];}
   const z=unit(a);out.set(Math.hypot(...z)>.5?z:base,i*3);
  }return out;
 }
 function extract(m){return B.VertexData.ExtractFromMesh(m,true,true)}
 function cloneData(d){const q=new B.VertexData();for(const key of ['positions','normals','indices','colors','uvs','uvs2','tangents'])if(d[key])q[key]=Array.from(d[key]);return q;}
 function apply(m,d){d.applyToMesh(m,false);if(m.hasThinInstances)m.thinInstanceRefreshBoundingInfo(true);}
 for(const m of s.meshes.filter(m=>/^classic \/ (crag|limestone|basalt|peak|sakura|maple|pine|bamboo|bush)$/.test(m.name))){
  const source=cloneData(extract(m));if(!source.normals||!source.indices||!source.positions)continue;
  const rock=/ (crag|limestone|basalt|peak)$/.test(m.name);
  const d=cloneData(source),P=source.positions,I=source.indices,N=smoothNormals(P,source.normals,I,rock);
  d.normals=Array.from(N);
  if(rock){
   const M=new Map(),indices=[];
   const midpoint=(a,b)=>{
    const k=a<b?a+':'+b:b+':'+a;if(M.has(k))return M.get(k);
    const i=d.positions.length/3,p=P.slice(a*3,a*3+3),q=P.slice(b*3,b*3+3),n=Array.from(N.slice(a*3,a*3+3)),o=Array.from(N.slice(b*3,b*3+3));
    const mid=p.map((x,j)=>(x+q[j])*.5),delta=p.map((x,j)=>q[j]-x),L=Math.hypot(...delta);
    // Phong edge projection rounds sharp silhouette without moving authored vertices.
    const dp=dot(mid.map((x,j)=>x-p[j]),n),dq=dot(mid.map((x,j)=>x-q[j]),o);
    let shift=n.map((x,j)=>-.45*(dp*x+dq*o[j])),len=Math.hypot(...shift);
    if(len>L*.075)shift=shift.map(x=>x*L*.075/len);
    d.positions.push(...mid.map((x,j)=>x+shift[j]));d.normals.push(...unit(n.map((x,j)=>x+o[j])));
    for(const [key,count] of [['colors',4],['uvs',2],['uvs2',2],['tangents',4]])if(d[key])for(let j=0;j<count;j++)d[key].push((d[key][a*count+j]+d[key][b*count+j])*.5);
    M.set(k,i);return i;
   };
   for(let k=0;k<I.length;k+=3){const a=I[k],b=I[k+1],c=I[k+2],ab=midpoint(a,b),bc=midpoint(b,c),ca=midpoint(c,a);indices.push(a,ab,ca,ab,b,bc,ca,bc,c,ab,bc,ca);}
   d.indices=indices;
  }
  saved.push({m,data:source});apply(m,d);result.push({name:m.name,before:I.length/3,after:d.indices.length/3,vertices:d.positions.length/3});
 }
 const ridge=s.getMeshByName('cedar ridges');
 if(ridge){
  const original=cloneData(extract(ridge)),d=cloneData(original),P=original.positions,rows=12,steps=91,stride=steps*rows;
  if(P.length/3===stride*4){
   for(let side=0;side<4;side++)for(let i=1;i<steps-1;i++)for(let j=1;j<rows-1;j++){
    const k=(side*stride+i*rows+j)*3;
    const avg=(P[k-rows*3+1]+P[k+rows*3+1]+P[k-3+1]+P[k+3+1])/4;
    d.positions[k+1]=.35*P[k+1]+.65*avg;
   }
   const normals=[];B.VertexData.ComputeNormals(d.positions,d.indices,normals,{useRightHandedSystem:true});
   const a=original.normals.slice(3,6),b=normals.slice(3,6);if(dot(a,b)<0)for(let i=0;i<normals.length;i++)normals[i]*=-1;d.normals=normals;
   saved.push({m:ridge,data:original});apply(ridge,d);result.push({name:ridge.name,before:d.indices.length/3,after:d.indices.length/3});
  }
 }
 // Only horizon/ridgeline geometry receives fog. Avoid a new fog shader and fog
 // fragment cost on all combat actors, terrain, HUD and near architecture.
 const oldMeshFog=new Map(),select=m=>{oldMeshFog.set(m,m.applyFog);m.applyFog=m.name==='cedar ridges'||m.name==='classic / peak';};
 for(const m of s.meshes)select(m);
 const obs=s.onNewMeshAddedObservable.add(select);
 s.fogMode=B.Scene.FOGMODE_LINEAR;s.fogStart=600;s.fogEnd=2200;
 const sky=window.ClassicDayNight.sample(time,classicHUD.dayNight||'dynamic');
 const n=sky.audioNight||0;s.fogColor=new B.Color3(.64-.41*n,.72-.48*n,.73-.41*n);
 window.engine2SoftWorld={updateSky(){const sky=window.ClassicDayNight.sample(time,classicHUD.dayNight||'dynamic'),n=sky.audioNight||0;s.fogColor.set(.64-.41*n,.72-.48*n,.73-.41*n)},restore(){s.onNewMeshAddedObservable.remove(obs);for(const [m,v] of oldMeshFog)if(!m.isDisposed())m.applyFog=v;for(const {m,data} of saved)apply(m,data);s.fogMode=oldFog.mode;s.fogStart=oldFog.start;s.fogEnd=oldFog.end;s.fogColor=oldFog.color;}};
 return{changed:result,fog:{start:s.fogStart,end:s.fogEnd,color:s.fogColor.asArray(),meshes:s.meshes.filter(m=>m.applyFog).map(m=>m.name)}};
};
