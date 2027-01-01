// Read-only single-boot inventory for FACTORY-002. No scene mutation or GPU readback.
const ARCH=new Set(['castle','shrine','house','merchant','inn','villa','forge','wall','gate','ruin','ruin-smart','ruin-architect']);
const VEG=new Set(['sakura','sakura-rich','sakura-landmark','maple','maple-rich','pine','bamboo','crag','limestone','basalt','peak','bush','cedar','vermilion','grass','flower']);
const depth=(a,S)=>Math.max(-a.x,a.x-S,-a.y,a.y-S);
const point=(p,i)=>[p[i*3],p[i*3+1],p[i*3+2]];
const transform=(m,p)=>[m[0]*p[0]+m[4]*p[1]+m[8]*p[2]+m[12],m[1]*p[0]+m[5]*p[1]+m[9]*p[2]+m[13],m[2]*p[0]+m[6]*p[1]+m[10]*p[2]+m[14]];
export function localLowContactPoints(p,ix){
 if(!p?.length||!ix?.length||p.length%3||ix.length%3)throw Error('invalid contact mesh');const used=new Set(ix);let min=Infinity,max=-Infinity;
 for(const i of used){if(!Number.isInteger(i)||i<0||i>=p.length/3)throw Error('invalid contact index');min=Math.min(min,p[i*3+1]);max=Math.max(max,p[i*3+1]);}
 const cut=min+.025*(max-min),low=[...used].filter(i=>p[3*i+1]<=cut),lowSet=new Set(low),edges=new Set(),segments=[];
 for(let i=0;i<ix.length;i+=3)for(let j=0;j<3;j++){const a=ix[i+j],b=ix[i+(j+1)%3];if(a===b||!lowSet.has(a)||!lowSet.has(b))continue;const k=Math.min(a,b)+':'+Math.max(a,b);if(edges.has(k))continue;edges.add(k);segments.push([point(p,a),point(p,b)]);}
 return {points:low.map(i=>point(p,i)),segments,min,max,cut};
}
export function worldLowContactPoints(local,m){const seen=new Set(),out=[];const add=q=>{const k=q.map(v=>v.toFixed(4)).join(':');if(!seen.has(k)){seen.add(k);out.push(q)}};for(const q of local.points)add(transform(m,q));for(const [p,r] of local.segments){const a=transform(m,p),b=transform(m,r),n=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[2]-a[2])/4));for(let i=1;i<n;i++)add(a.map((x,k)=>x+(b[k]-x)*i/n))}return out;}
// height is optional highest actual native ground query including valley shelf.
export function captureExteriorSupportInventory(B,batches,S,{height}={}){
 const rows=[],excluded=[];for(let bi=0;bi<batches.length;bi++){const b=batches[bi],kind=ARCH.has(b.key)?'architecture':VEG.has(b.key)?'vegetation':null;if(!kind)continue;const ext=b.items.filter(a=>depth(a,S)>0);if(!ext.length)continue;
  const p=b.mesh.getVerticesData(B.VertexBuffer.PositionKind),current=b.mesh.getIndices(),ix=b.lods?.[0]||current,local=localLowContactPoints(p,ix);
  for(const a of ext){const d=depth(a,S),id=`${bi}:${b.key}:${a.x}:${a.y}`;if(kind==='vegetation'&&d>145){excluded.push({id,key:b.key,x:a.x,z:a.y,depth:d,reason:'outside near shoulder scope'});continue}
   const m=Array.from(a.matrix||[]);if(m.length!==16||!m.every(Number.isFinite)){excluded.push({id,key:b.key,x:a.x,z:a.y,depth:d,reason:'missing matrix'});continue}
   const worldRootPoints=worldLowContactPoints(local,m),samples=height?worldRootPoints.map(q=>{const f=height(q[0],q[2]),y=typeof f==='number'?f:f?.y;return {x:q[0],z:q[2],supportY:q[1],groundY:Number.isFinite(y)?y:null,gap:Number.isFinite(y)?q[1]-y:null,surface:f?.surface??null}}):null;
   rows.push({id,kind,key:b.key,mesh:b.mesh.name,x:a.x,z:a.y,depth:d,scope:d>800?'separate-duel-island':d>145?'outer-ridge':'near-shoulder',matrix:m,renderGround:a.renderGround,renderRadius:a.renderRadius,renderHeight:a.renderHeight,meshVertices:p.length/3,sourceTriangles:ix.length/3,activeTriangles:current.length/3,lowBand:{min:local.min,max:local.max,cut:local.cut},worldRootPoints,samples});
  }
 }return {schema:'exterior-native-support-inventory-v1',S,rows,excluded,visualOnly:true,scope:'native transformed low vertices/edges (not opacity or physics proof)'};
}
