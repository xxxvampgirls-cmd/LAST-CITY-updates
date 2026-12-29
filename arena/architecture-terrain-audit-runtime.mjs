// Isolated native audit only. No placement/world changes. Explicit exterior and floor limitations.
const keys=new Set(['house','merchant','inn','villa','forge','castle','shrine','wall','gate','ruin','ruin-smart','ruin-architect']);
const kindOf=k=>k.startsWith('ruin')?'ruin':k==='castle'?'castle':k;
const xf=(m,p)=>[m[0]*p[0]+m[4]*p[1]+m[8]*p[2]+m[12],m[1]*p[0]+m[5]*p[1]+m[9]*p[2]+m[13],m[2]*p[0]+m[6]*p[1]+m[10]*p[2]+m[14]];
const v3=(p,i)=>[p[3*i],p[3*i+1],p[3*i+2]];
const bound=p=>{const l=[Infinity,Infinity,Infinity],h=[-Infinity,-Infinity,-Infinity];for(let i=0;i<p.length;i++){let k=i%3;l[k]=Math.min(l[k],p[i]);h[k]=Math.max(h[k],p[i])}return [l,h]};
const within=(x,z,S)=>x>=0&&z>=0&&x<=S&&z<=S;
const id=(k,a)=>'static:'+k+':'+a.x+':'+a.y;
function nativeMeshSamples(pos,indices,m,land,S,{name='mesh',floor=false,globalBottom=null,nearBottom=.025}={}){
 if(!pos?.length||!indices?.length)return {samples:[],aabb:null};
 const [lo,hi]=bound(pos),world=[],min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];
 for(let i=0;i<pos.length;i+=3){const p=xf(m,v3(pos,i/3));world.push(p);for(let j=0;j<3;j++){min[j]=Math.min(min[j],p[j]);max[j]=Math.max(max[j],p[j]);}}
 const cut=globalBottom??min[1],eps=Math.max(.07,(max[1]-min[1])*nearBottom);
 const samples=[],seen=new Set(),sample=(type,p,local)=>{if(!within(p[0],p[2],S))return;const y=land(p[0],p[2]);if(!Number.isFinite(y))return;const k=[type,p[0].toFixed(4),p[1].toFixed(4),p[2].toFixed(4)].join(':');if(seen.has(k))return;seen.add(k);samples.push({kind:type,x:p[0],z:p[2],terrainY:y,...(type==='floor_visible'?{floorY:p[1]}:type==='footprint_terrain'?{}:{supportY:p[1]}),part:name,...(local?{local}:{})});};
 const edgeSeen=new Set(),edge=(a,b)=>{const k=[a,b].sort((a,b)=>a-b).join(':');if(edgeSeen.has(k))return;edgeSeen.add(k);const p=world[a],q=world[b],lp=v3(pos,a),lq=v3(pos,b),n=Math.max(1,Math.ceil(Math.hypot(p[0]-q[0],p[2]-q[2])/4));for(let i=0;i<=n;i++){let t=i/n;sample('contact_edge',p.map((x,j)=>x+(q[j]-x)*t),lp.map((x,j)=>x+(lq[j]-x)*t))}};
 for(let i=0;i<world.length;i++)if(world[i][1]<=cut+eps)sample('contact_vertex',world[i],v3(pos,i));
 for(let k=0;k<indices.length;k+=3){const abc=[indices[k],indices[k+1],indices[k+2]],p=abc.map(i=>world[i]);for(let j=0;j<3;j++)if(p[j][1]<=cut+eps&&p[(j+1)%3][1]<=cut+eps)edge(abc[j],abc[(j+1)%3]);
  // Flat, low, upward-facing source surfaces only, explicitly enabled for an audited known floor.
  if(floor){const low=Math.max(...p.map(q=>q[1]))<=min[1]+(max[1]-min[1])*.24,flat=Math.max(...p.map(q=>q[1]))-Math.min(...p.map(q=>q[1]))<.06;
   const a=p[0],b=p[1],c=p[2],cy=(b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2]);
   if(low&&flat&&cy>1e-5&&a[1]>cut+eps){const q=a.map((_,j)=>(a[j]+b[j]+c[j])/3),lp=abc.map(i=>v3(pos,i));sample('floor_visible',q,lp[0].map((_,j)=>(lp[0][j]+lp[1][j]+lp[2][j])/3));}
  }
 }
 // An entire footprint terrain sampling grid is a terrain range, not a floor classifier.
 const nx=Math.max(1,Math.ceil((hi[0]-lo[0])*Math.hypot(m[0],m[2])/4)),nz=Math.max(1,Math.ceil((hi[2]-lo[2])*Math.hypot(m[8],m[10])/4));
 if((nx+1)*(nz+1)<20000)for(let i=0;i<=nx;i++)for(let j=0;j<=nz;j++){const lp=[lo[0]+(hi[0]-lo[0])*i/nx,lo[1],lo[2]+(hi[2]-lo[2])*j/nz];sample('footprint_terrain',xf(m,lp),lp)}
 return {samples,aabb:[min,max],sourceBounds:[lo,hi],geometry:{vertices:pos.length/3,triangles:indices.length/3}};
}
export function captureArchitectureTerrain(B,scene,w,v,layout,batches){
 const S=w.size,land=v.land,sourceInventory=[],placements=[],sourceById=new Map();
 const addSource=q=>{if(sourceById.has(q.id))return;sourceById.set(q.id,q);sourceInventory.push(q);};
 for(const a of layout)if(keys.has(a.asset)){const scope=within(a.x,a.y,S)?'interior':'exterior';addSource({id:id(a.asset,a),kind:kindOf(a.asset),asset:a.asset,x:a.x,z:a.y,scope});}
 for(const b of batches){if(!keys.has(b.key))continue;const pos=b.mesh.getVerticesData(B.VertexBuffer.PositionKind),ix=b.mesh.getIndices();for(const a of b.items){const src=sourceById.get(id(a.asset,a));if(!src)continue;if(!pos?.length||!ix?.length||!a.matrix)continue;
   const m=Array.from(a.matrix);const s=src.scope==='exterior'?{samples:[],aabb:null,geometry:{vertices:pos.length/3,triangles:ix.length/3}}:nativeMeshSamples(pos,ix,m,land,S,{name:b.key,floor:b.key==='ruin-architect'||b.key==='ruin-smart'});
   placements.push({...src,matrix:m,visualKey:b.key,authoredRadius:a.r,renderRadius:a.renderRadius,renderHeight:a.renderHeight,angle:a.angle,baseWorldY:m[13],meshAABB:s.aabb,geometry:s.geometry,samples:s.samples});
 }}
 // Authoritative towers/citadels use separate native roots. Inventory all; add only loaded actual roots, no guessed samples.
 for(const [key,array] of [['tower',w.towers||[]],['base',w.bases||[]]])for(const a of array){const rootPrefix=key+':',matches=scene.transformNodes.filter(n=>n.name.startsWith(rootPrefix)&&n.name.split(':').length===4&&Math.abs(+n.name.split(':')[2]-a.x)<.001&&Math.abs(+n.name.split(':')[3]-a.y)<.001),name=matches[0]?.name||rootPrefix+String(a.team??'?')+':'+a.x+':'+a.y,src={id:key+':'+a.x+':'+a.y,kind:key==='base'?'citadel':key,asset:key,x:a.x,z:a.y,scope:'interior'};
  addSource(src);if(!matches.length)continue;const root=matches[0],data=[];root.computeWorldMatrix(true);
  for(const m of root.getChildMeshes()){if(!m.getTotalVertices()||!m.getIndices()?.length||!m.isEnabled())continue;m.computeWorldMatrix(true);const p=m.getVerticesData(B.VertexBuffer.PositionKind),ix=m.getIndices(),M=Array.from(m.getWorldMatrix().m);if(!p?.length)continue;const bb=bound(p),worldPts=[];for(let j=0;j<p.length;j+=3)worldPts.push(xf(M,v3(p,j/3)));const minY=Math.min(...worldPts.map(q=>q[1]));data.push({name:m.name,matrix:M,pos:p,ix,minY});}
  if(!data.length)continue;const lowest=Math.min(...data.map(o=>o.minY)),parts=[],samples=[],geom={vertices:0,triangles:0};for(const p of data){geom.vertices+=p.pos.length/3;geom.triangles+=p.ix.length/3;if(p.minY>lowest+1.0)continue;const n=nativeMeshSamples(p.pos,p.ix,p.matrix,land,S,{name:p.name,globalBottom:lowest,nearBottom:.015});parts.push({name:p.name,matrix:p.matrix});samples.push(...n.samples);}
  placements.push({...src,rootName:name,parts,geometry:geom,samples});
 }
 return {schema:'architecture-terrain-audit-v1',sourceInventory,placements,terrainResolution:v.n,exclusions:['honour shrine outside playable terrain; camp interiors and bridge geometry separate systems','visible floor penetration sampled only classified low flat source ruin faces; ordinary building floors unverified','exterior scenery source/native inventory present but terrain support not sampled outside world bounds']};
}
