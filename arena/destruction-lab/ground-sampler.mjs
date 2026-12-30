// Visual debris support only. Adapted from factory-21 exact native terrain
// triangle sampler: world transforms, spatial bins, topmost barycentric hit.
// No simulation/nav/physics state reads or writes. Do not pass building/bridge
// mesh, water, debris, or gameplay collisions into this static surface list.
const finite=Number.isFinite;
const ID=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];
const world=(m,x,y,z)=>[m[0]*x+m[4]*y+m[8]*z+m[12],m[1]*x+m[5]*y+m[9]*z+m[13],m[2]*x+m[6]*y+m[10]*z+m[14]];
export function createDebrisGround(surfaces,{cellSize=48}={}){
 if(!Array.isArray(surfaces)||!finite(cellSize)||cellSize<=0)throw Error('invalid terrain surfaces/cellSize');
 const bins=new Map(),key=(x,z)=>Math.floor(x/cellSize)+','+Math.floor(z/cellSize);
 let triangles=0;
 for(const {positions:P,indices:I,matrix=ID} of surfaces){
  if(!P?.length||P.length%3||!I?.length||I.length%3||matrix.length!==16||!Array.from(matrix).every(finite)||matrix[3]!==0||matrix[7]!==0||matrix[11]!==0||matrix[15]!==1)throw Error('invalid mesh or affine transform');
  const N=P.length/3,points=[];
  for(let i=0;i<P.length;i+=3){const p=world(matrix,P[i],P[i+1],P[i+2]);if(!p.every(finite))throw Error('invalid vertex');points.push(p)}
  for(let j=0;j<I.length;j+=3){
   const ids=[I[j],I[j+1],I[j+2]];if(ids.some(i=>!Number.isInteger(i)||i<0||i>=N))throw Error('invalid index');
   const [a,b,c]=ids.map(i=>points[i]),det=(b[2]-c[2])*(a[0]-c[0])+(c[0]-b[0])*(a[2]-c[2]);
   if(Math.abs(det)<1e-7)continue; // vertical/degenerate projected face
   const loX=Math.min(a[0],b[0],c[0]),hiX=Math.max(a[0],b[0],c[0]),loZ=Math.min(a[2],b[2],c[2]),hiZ=Math.max(a[2],b[2],c[2]);
   const t={a,b,c,det,loX,hiX,loZ,hiZ};triangles++;
   for(let x=Math.floor(loX/cellSize);x<=Math.floor(hiX/cellSize);x++)for(let z=Math.floor(loZ/cellSize);z<=Math.floor(hiZ/cellSize);z++){
    const k=x+','+z;let list=bins.get(k);if(!list)bins.set(k,list=[]);list.push(t);
   }
  }
 }
 function ground(x,z){
  if(!finite(x)||!finite(z))return null;
  let best=null;
  for(const {a,b,c,det,loX,hiX,loZ,hiZ} of bins.get(key(x,z))||[]){
   if(x<loX||x>hiX||z<loZ||z>hiZ)continue;
   const u=((b[2]-c[2])*(x-c[0])+(c[0]-b[0])*(z-c[2]))/det,v=((c[2]-a[2])*(x-c[0])+(a[0]-c[0])*(z-c[2]))/det,w=1-u-v;
   if(Math.min(u,v,w)<-1e-9)continue;const y=u*a[1]+v*b[1]+w*c[1];if(best===null||y>best)best=y;
  }
  return best;
 }
 return Object.freeze({ground,triangles,bins:bins.size});
}
