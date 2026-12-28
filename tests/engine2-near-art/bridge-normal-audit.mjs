// Validate authored bridge faces, not Babylon default winding. All positions
// remain unchanged. The 16 deck segments each contain 12 top quads + 2 beams;
// remaining 66 rail beams each contain one top + four side quads.
export function bridgeFaceGroups(vertexCount){
 if(vertexCount!==2728)throw Error('unexpected bridge topology');
 const out=[];let i=0;
 for(let j=0;j<16;j++){for(let k=0;k<12;k++){out.push({top:i,side:[]});i+=4;}for(let k=0;k<2;k++){out.push({top:i,side:[i+4,i+8,i+12,i+16]});i+=20}}
 while(i<vertexCount){out.push({top:i,side:[i+4,i+8,i+12,i+16]});i+=20}
 if(i!==vertexCount)throw Error('bridge face drift');return out;
}
export function bridgePhysicalNormals(positions,normals){
 const groups=bridgeFaceGroups(positions.length/3),center=i=>[0,1,2].map(k=>[0,1,2,3].reduce((s,j)=>s+positions[(i+j)*3+k]/4,0));
 let topUp=0,topDown=0,sideOut=0,sideIn=0,sideUnknown=0;
 for(const g of groups){if(normals[g.top*3+1]>.1)topUp++;else topDown++;const c=center(g.top);
 for(const i of g.side){const q=center(i),n=i*3,d=(q[0]-c[0])*normals[n]+(q[2]-c[2])*normals[n+2];if(d>.001)sideOut++;else if(d<-.001)sideIn++;else sideUnknown++}}
 return {topUp,topDown,sideOut,sideIn,sideUnknown};
}
export function correctBridgeSideNormals(positions,normals){
 const q=Array.from(normals);for(const g of bridgeFaceGroups(positions.length/3))for(const i of g.side){
  const side=[0,2].map(k=>[0,1,2,3].reduce((s,j)=>s+(positions[(i+j)*3+k]-positions[(g.top+j)*3+k])/4,0));
  if(side[0]*q[i*3]+side[1]*q[i*3+2]<-.001)for(let j=i*3;j<(i+4)*3;j++)q[j]*=-1;
 }return q;
}
