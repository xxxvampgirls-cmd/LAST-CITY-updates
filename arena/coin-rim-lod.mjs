// Reuse every original vertex/normal/UV of the authored mint. Only rim topology
// is reduced; blank/stamp geometry is copied exactly. No gameplay or animation edits.
export function compactRimIndices(vertices,original,major=24,minor=8){
 if(!Number.isInteger(major)||!Number.isInteger(minor)||major<3||minor<4||major%minor||vertices!==(major+1)**2||original?.length!==(major+1)**2*6)return null;
 const n=major+1,k=major/minor;
 // Verify complete Babylon torus topology, including duplicated seam.
 let at=0;for(let i=0;i<=major;i++)for(let j=0;j<=major;j++){
  const a=i*n+j,b=i*n+(j+1)%n,c=((i+1)%n)*n+j,d=((i+1)%n)*n+(j+1)%n;
  for(const x of [a,b,c,b,d,c])if(original[at++]!==x)return null;
 }
 const out=new Uint16Array(major*minor*6);let o=0;
 for(let i=0;i<major;i++)for(let j=0;j<minor;j++){
  const a=i*n+j*k,b=a+k,c=a+n,d=c+k;
  out.set([a,b,c,b,d,c],o);o+=6;
 }
 return out;
}
export function makeMintLod(parts){
 let offset=0,rimCount=0;const original=[],compact=[];
 for(const mesh of parts){
  const count=mesh.getTotalVertices(),indices=mesh.getIndices();
  if(!count||!indices?.length)return null;
  const low=mesh.name==='rim'?compactRimIndices(count,indices):indices;
  if(!low)return null;
  if(mesh.name==='rim')rimCount++;
  for(const i of indices)original.push(i+offset);
  for(const i of low)compact.push(i+offset);
  offset+=count;
 }
 return rimCount===2&&offset<65536?{original:Uint16Array.from(original),compact:Uint16Array.from(compact)}:null;
}
export function selectMintIndices(mesh,plan,enabled){
 if(!plan||!mesh||mesh.isDisposed?.())return false;
 mesh.setIndices(enabled?plan.compact:plan.original,null,false);return true;
}
