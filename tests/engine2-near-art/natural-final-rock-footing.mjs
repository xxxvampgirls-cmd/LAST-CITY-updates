// Local visual-only contact deformation for NATURAL WORLD FINAL grove.
// Does not touch world layout, actor height, original matrices or shared art.
// Exported pure adapter operates on native triangle height; no terrain synthesis.
const xyz=(m,p)=>[m[0]*p[0]+m[4]*p[1]+m[8]*p[2]+m[12],m[1]*p[0]+m[5]*p[1]+m[9]*p[2]+m[13],m[2]*p[0]+m[6]*p[1]+m[10]*p[2]+m[14]];
const point=(p,i)=>[p[i*3],p[i*3+1],p[i*3+2]], clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),smooth=t=>(t=clamp(t,0,1),t*t*(3-2*t));
const id=(p)=>p.map(v=>v.toFixed(5)).join(':');
function normalsAfter(data,p,ix,changed){
 if(!data.normals)return undefined;
 const out=Float32Array.from(data.normals),acc=new Float64Array(p.length),original=data.normals;
 for(let i=0;i<ix.length;i+=3){const a=ix[i],b=ix[i+1],c=ix[i+2];if(!changed.has(a)&&!changed.has(b)&&!changed.has(c))continue;
  const A=point(p,a),B=point(p,b),C=point(p,c),u=B.map((v,k)=>v-A[k]),v=C.map((v,k)=>v-A[k]),n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
  const sign=n.reduce((s,q,k)=>s+q*(original[3*a+k]+original[3*b+k]+original[3*c+k]),0)<0?-1:1;
  for(const j of [a,b,c])if(changed.has(j))for(let k=0;k<3;k++)acc[3*j+k]+=n[k]*sign;
 }
 for(const j of changed){const a=point(acc,j),mag=Math.hypot(...a);if(mag>1e-9)for(let k=0;k<3;k++)out[3*j+k]=a[k]/mag}
 return out;
}
// Strictly preserve source X/Z, all upper vertices, source UVs, colors,
// topology & instance transform. Duplicate source positions weld deformation.
export function fitNaturalRockFooting(data,matrix,terrainHeight,{lowerFraction=.025,shoulderFraction=.30,maxDrop=24,maxHeightFraction=.50,contactInset=.20,edgeStep=3,tolerance=.65}={}){
 const p=data.positions,levels=data.levels?.length?data.levels:[data.indices],ix=data.indices||levels[0],m=Array.from(matrix);
 if(!p?.length||!ix?.length||typeof terrainHeight!=='function'||!(m[5]>0)||Math.abs(m[1])+Math.abs(m[4])+Math.abs(m[6])+Math.abs(m[9])>1e-7)throw new Error('footing requires native unpitched XZ matrix and indexed geometry');
 const pts=[],unique=new Map();let low=Infinity,high=-Infinity;
 for(let i=0;i<p.length/3;i++){const q=point(p,i),world=xyz(m,q),key=id(q);if(!unique.has(key))unique.set(key,{q,world,indices:[],drop:0});const u=unique.get(key);u.indices.push(i);pts.push(u);low=Math.min(low,world[1]);high=Math.max(high,world[1])}
 const h=high-low,cap=Math.min(maxDrop,h*maxHeightFraction),bottom=low+Math.max(.1,h*lowerFraction),shoulder=low+h*shoulderFraction,missing=[];
 const height=(x,z)=>{const q=terrainHeight(x,z);if(!Number.isFinite(q)){missing.push({x,z});return null}return q};
 const ring=[];
 for(const u of unique.values()){if(u.world[1]>shoulder)continue;const [x,y,z]=u.world,t=height(x,z);if(t===null)continue;
  // Only lowering exposed surfaces. Preserve already buried source vertices.
  const blend=1-smooth((y-bottom)/Math.max(1e-8,shoulder-bottom));
  const needed=Math.max(0,y-t+contactInset);
  u.required=y<=bottom?needed:Math.max(0,low-t+contactInset)*blend;
  u.drop=Math.min(cap,u.required);
  if(y<=bottom){u.before=y-t;ring.push(u)}
 }
 // Require all low-edge contacts, including lateral/seam-normal vertices.
 // Use all existing LOD index lists, not normals to identify the low ring.
 const edgeMap=new Map();
 for(const indices of new Set([ix,...levels]))if(indices)for(let i=0;i<indices.length;i+=3)for(let k=0;k<3;k++){
  const a=pts[indices[i+k]],b=pts[indices[i+(k+1)%3]];if(a===b||a.world[1]>bottom||b.world[1]>bottom)continue;
  const key=[id(a.q),id(b.q)].sort().join('|');if(edgeMap.has(key))continue;
  const samples=[],n=Math.max(1,Math.ceil(Math.hypot(a.world[0]-b.world[0],a.world[2]-b.world[2])/edgeStep));
  for(let j=1;j<n;j++){const t=j/n,q=a.world.map((v,k)=>v+(b.world[k]-v)*t),y=height(q[0],q[2]);if(y!==null)samples.push({t,q,terrain:y})}
  edgeMap.set(key,{a,b,samples})
 }
 // Deterministic conservative correction at incident endpoints only. Do not
 // flatten the entire model; cap is enforced and unresolved records reject.
 for(let pass=0;pass<2;pass++)for(const {a,b,samples} of edgeMap.values())for(const s of samples){
  const need=s.q[1]-s.terrain+contactInset-(a.drop*(1-s.t)+b.drop*s.t);if(need<=0)continue;
  a.drop=Math.min(cap,a.drop+need);b.drop=Math.min(cap,b.drop+need)
 }
 // Smoothly propagate edge correction into matching XZ shoulder columns.
 const columns=new Map();
 for(const u of ring){const k=u.q[0].toFixed(5)+':'+u.q[2].toFixed(5);columns.set(k,Math.max(columns.get(k)||0,u.drop))}
 for(const u of unique.values())if(u.world[1]>bottom&&u.world[1]<shoulder){const k=u.q[0].toFixed(5)+':'+u.q[2].toFixed(5),base=columns.get(k);if(base!==undefined)u.drop=Math.max(u.drop,base*(1-smooth((u.world[1]-bottom)/(shoulder-bottom))))}
 const out=Float32Array.from(p),changed=new Set();
 for(const u of unique.values())if(u.drop>1e-8){for(const i of u.indices){out[3*i+1]-=u.drop/m[5];changed.add(i)}}
 const samples=ring.map(u=>({x:u.world[0],z:u.world[2],worldY:u.world[1],before:u.before,after:u.before-u.drop,terrain:u.world[1]-u.before,drop:u.drop,source:'lower-vertex'}));
 for(const {a,b,samples:es} of edgeMap.values())for(const s of es){const drop=a.drop*(1-s.t)+b.drop*s.t,before=s.q[1]-s.terrain;samples.push({x:s.q[0],z:s.q[2],worldY:s.q[1],terrain:s.terrain,before,after:before-drop,drop,source:'lower-edge'})}
 const maxBefore=Math.max(0,...samples.map(s=>s.before)),maxAfter=Math.max(0,...samples.map(s=>s.after)),maxApplied=Math.max(0,...Array.from(unique.values(),u=>u.drop));
 const report={version:'natural-final-rock-footing-v1',ok:!missing.length&&samples.length>0&&maxAfter<=tolerance,missing:missing.length,samples,vertexSamples:ring.length,edgeCount:edgeMap.size,changedVertices:changed.size,maxDrop:maxApplied,cap,renderHeight:h,maxGapBefore:maxBefore,maxGapAfter:maxAfter,minGapBefore:Math.min(...samples.map(s=>s.before)),minGapAfter:Math.min(...samples.map(s=>s.after)),upperUnchanged:true,unchangedXZ:true,unchangedUV:true,unchangedIndices:true,unchangedMatrix:true};
 return {ok:report.ok,data:{...data,positions:out,normals:normalsAfter(data,out,ix,changed)},matrix:m,report};
}
