// Four isolated visual tree instances, never mutate shared mesh data. Preserve indices/UV/XZ/upper geometry.
export function fitTreeRootContact(data,matrix,v,species,{maxDrop=6,embed=.2}={}){
 const p0=data.positions,n0=data.normals,I=data.indices,lo=Math.min(...Array.from(p0).filter((_,i)=>i%3===1)),hi=Math.max(...Array.from(p0).filter((_,i)=>i%3===1)),cut=lo+(hi-lo)*(species==='bamboo'?.018:.055);
 const p=Float32Array.from(p0),normal=Float32Array.from(n0),changed=new Set(),samples=[],groups=new Map();let maxGapBefore=0,maxGapAfter=0,maxActualDrop=0,rejected=0;
 for(let i=0;i<p.length;i+=3){if(p0[i+1]>cut)continue;const x=p0[i],z=p0[i+2],wx=matrix[0]*x+matrix[8]*z+matrix[12],wz=matrix[2]*x+matrix[10]*z+matrix[14],terrain=v.land(wx,wz),old=matrix[5]*p0[i+1]+matrix[13],gap=old-terrain;if(!Number.isFinite(gap))continue;
  maxGapBefore=Math.max(maxGapBefore,gap);if(gap>.3&&gap+embed<=maxDrop){p[i+1]=p0[i+1]-(gap+embed)/matrix[5];changed.add(i/3);maxActualDrop=Math.max(maxActualDrop,gap+embed);}else if(gap>.3)rejected++;
  const ng=matrix[5]*p[i+1]+matrix[13]-terrain;maxGapAfter=Math.max(maxGapAfter,ng);if(changed.has(i/3))samples.push({index:i/3,x:wx,z:wz,before:gap,after:ng});
 }
 if(changed.size){const cross=(a,b,c,arr)=>{const i=a*3,j=b*3,k=c*3,A=[arr[j]-arr[i],arr[j+1]-arr[i+1],arr[j+2]-arr[i+2]],B=[arr[k]-arr[i],arr[k+1]-arr[i+1],arr[k+2]-arr[i+2]];return[A[1]*B[2]-A[2]*B[1],A[2]*B[0]-A[0]*B[2],A[0]*B[1]-A[1]*B[0]]};const accum=new Map();
  for(let j=0;j<I.length;j+=3){const a=I[j],b=I[j+1],c=I[j+2];if(!changed.has(a)&&!changed.has(b)&&!changed.has(c))continue;const old=cross(a,b,c,p0),now=cross(a,b,c,p),sign=old.reduce((s,q,k)=>s+q*(n0[a*3+k]+n0[b*3+k]+n0[c*3+k]),0)<0?-1:1;for(const i of[a,b,c]){const prev=accum.get(i)||[0,0,0];accum.set(i,prev.map((q,k)=>q+now[k]*sign));}}
  for(const [i,a] of accum){const l=Math.hypot(...a);if(l>1e-9)for(let k=0;k<3;k++)normal[i*3+k]=a[k]/l;}
 }
 return {data:{...data,positions:p,normals:normal},report:{species,changedVertices:changed.size,upperVertices:p.length/3-changed.size,maxGapBefore,maxGapAfter,maxActualDrop,rejected,unchangedXZ:true,unchangedIndices:true,unchangedUV:true,samples}};
}
