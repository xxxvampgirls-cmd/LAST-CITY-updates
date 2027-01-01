// Visual-only exterior contact: sample the already rendered shelf/ridges.
// Never change playable terrain, navigation, buildings' XZ, geometry or lights.
const allowed=new Set(['valley shelf','cedar ridges','night hunt mountain shoulder','exterior village continuous shoulder']);
const mul=(m,x,y,z)=>[m[0]*x+m[4]*y+m[8]*z+m[12],m[1]*x+m[5]*y+m[9]*z+m[13],m[2]*x+m[6]*y+m[10]*z+m[14]];
export function createExteriorSupport(sources){
 const bins=new Map(),size=128,key=(x,z)=>x+','+z;let triangles=0;
 for(const src of sources){if(!allowed.has(src.name)||!src.positions?.length||!src.indices?.length||src.matrix?.length!==16)continue;const P=[],m=src.matrix;for(let i=0;i<src.positions.length;i+=3)P.push(mul(m,src.positions[i],src.positions[i+1],src.positions[i+2]));
  for(let k=0;k<src.indices.length;k+=3){const a=P[src.indices[k]],b=P[src.indices[k+1]],c=P[src.indices[k+2]];if(!a||!b||!c)continue;const det=(b[2]-c[2])*(a[0]-c[0])+(c[0]-b[0])*(a[2]-c[2]);if(Math.abs(det)<1e-7)continue;triangles++;const q={a,b,c,det,mesh:src.name};
   for(let x=Math.floor(Math.min(a[0],b[0],c[0])/size);x<=Math.floor(Math.max(a[0],b[0],c[0])/size);x++)for(let z=Math.floor(Math.min(a[2],b[2],c[2])/size);z<=Math.floor(Math.max(a[2],b[2],c[2])/size);z++){const k=key(x,z);if(!bins.has(k))bins.set(k,[]);bins.get(k).push(q);}
  }
 }
 const height=(x,z)=>{let hit=null;for(const q of bins.get(key(Math.floor(x/size),Math.floor(z/size)))||[]){const {a,b,c,det,mesh}=q,u=((b[2]-c[2])*(x-c[0])+(c[0]-b[0])*(z-c[2]))/det,v=((c[2]-a[2])*(x-c[0])+(a[0]-c[0])*(z-c[2]))/det,w=1-u-v;if(Math.min(u,v,w)<-1e-6)continue;const y=u*a[1]+v*b[1]+w*c[1];if(hit===null||y>hit.y+1e-6||Math.abs(y-hit.y)<=1e-6&&mesh!=='valley shelf')hit={y,mesh};}return hit};
 return {height,triangles};
}
export function planExteriorFoundationContact({positions,matrix,S,support,maxDrop=45}){
 const hold=reason=>({ok:false,reason});if(!positions?.length||positions.length%3||matrix?.length!==16||!Number.isFinite(S)||typeof support!=='function')return hold('invalid source');
 const points=[];let lo=Infinity,xmin=Infinity,xmax=-Infinity,zmin=Infinity,zmax=-Infinity;
 for(let i=0;i<positions.length;i+=3){const p=mul(matrix,positions[i],positions[i+1],positions[i+2]);if(!p.every(Number.isFinite))return hold('nonfinite source');points.push(p);xmin=Math.min(xmin,p[0]);xmax=Math.max(xmax,p[0]);zmin=Math.min(zmin,p[2]);zmax=Math.max(zmax,p[2]);lo=Math.min(lo,p[1]);}
 // Full footprint plus clearance must lie outside one legal map boundary.
 const edge=xmax<=-4?'west':xmin>=S+4?'east':zmax<=-4?'north':zmin>=S+4?'south':null;
 if(!edge)return hold('playable or partial exterior footprint');
 const seen=new Set(),samples=[];for(const [x,y,z] of points){if(y>lo+.12)continue;const k=Math.round(x*100)+':'+Math.round(z*100);if(seen.has(k))continue;seen.add(k);const q=support(x,z);if(!q||q.mesh!=='valley shelf'||!Number.isFinite(q.y))return hold('non-shelf or missing support');samples.push({x,z,y,ground:q.y,gap:y-q.y});}
 if(samples.length<4)return hold('insufficient bottom contacts');
 const min=Math.min(...samples.map(p=>p.gap)),max=Math.max(...samples.map(p=>p.gap));if(min<.8||max-min>1.5||max+.15>maxDrop)return hold('already grounded or nonuniform/excessive correction');
 const delta=-max-.15,next=Array.from(matrix);next[13]+=delta;
 return {ok:true,edge,matrix:next,delta,contactCount:samples.length,minGapBefore:min,maxGapBefore:max,minGapAfter:min+delta,maxGapAfter:max+delta,bounds:[xmin,xmax,zmin,zmax],sample:samples.slice(0,12)};
}

