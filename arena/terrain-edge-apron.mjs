// Non-playable perimeter mesh: exact original edge and the existing shelf below it.
// Same vertex and triangle count as the old vertical banks, no new collision data.
export function makeTerrainEdgeApron({n,S,step,samples,normals,width=96}){
 const positions=[],indices=[],uvs=[],outNormals=[],span=(n+1)*2;
 if(!Number.isInteger(n)||n<1||!(S>0&&step>0&&width>0)||samples.length!==(n+1)**2||normals.length!==samples.length*3)throw Error('invalid terrain edge lattice');
 for(let edge=0;edge<4;edge++)for(let i=0;i<=n;i++){
  const ix=[i,n,n-i,0][edge],iz=[0,i,n,n-i][edge],k=iz*(n+1)+ix,h=samples[k],t=i/n;
  const x=ix*step,z=iz*step,along=-width+(S+2*width)*t;
  const ox=[along,S+width,S-along,-width][edge],oz=[-width,along,S+width,S-along][edge];
  const a=edge*span+i*2;
  positions.push(x,h,z,ox,Math.min(-5,h-1),oz);
  outNormals.push(normals[k*3],normals[k*3+1],normals[k*3+2],0,1,0);
  // Use the existing painted edge's neighboring texels instead of stretching one line.
  const inset=.016;
  uvs.push(ix/n,iz/n,(ix/n)*(1-2*inset)+inset,(iz/n)*(1-2*inset)+inset);
  if(i<n)indices.push(a,a+2,a+1,a+1,a+2,a+3);
 }
 return {positions,indices,uvs,normals:outNormals};
}
