// One-shot read-only evidence for exact authored shore tokens. No geometry,
// render or gameplay changes. CPU mesh vertices and actual thin matrix bytes,
// not GPU readback or subjective art approval.
const TARGETS=new Set(['0.23:1:0','0.23:1:1','0.23:1:2','0.77:1:0','0.77:1:1','0.77:1:2']);
const get=(p,i)=>[p[3*i],p[3*i+1],p[3*i+2]];
export const transform=(m,p)=>[m[0]*p[0]+m[4]*p[1]+m[8]*p[2]+m[12],m[1]*p[0]+m[5]*p[1]+m[9]*p[2]+m[13],m[2]*p[0]+m[6]*p[1]+m[10]*p[2]+m[14]];
const validMatrix=m=>m?.length===16&&Array.from(m).every(Number.isFinite);
const identity=m=>validMatrix(m)&&Array.from(m).every((v,i)=>Math.abs(v-(i%5===0?1:0))<1e-8);
const delta=(a,b)=>Math.max(...Array.from(a,(v,i)=>Math.abs(v-b[i])));
function matArray(m){return Array.from(m?.m||m?.asArray?.()||m||[])}
export function authoredCenter(positions,matrix){
 const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
 for(let i=0;i<positions.length;i++){const k=i%3;lo[k]=Math.min(lo[k],positions[i]);hi[k]=Math.max(hi[k],positions[i]);}
 const center=[(lo[0]+hi[0])*.5,lo[1],(lo[2]+hi[2])*.5];return {localCenter:center,worldCenter:transform(matrix,center),lo,hi};
}
export function lowPoints(positions,indices,matrix){
 const used=[...new Set(indices)];if(!used.length)throw Error('empty active geometry');
 const min=Math.min(...used.map(i=>positions[i*3+1])),max=Math.max(...used.map(i=>positions[i*3+1])),cut=min+.025*(max-min);
 const low=new Set(used.filter(i=>positions[i*3+1]<=cut)),pts=[...low].map(i=>transform(matrix,get(positions,i))),edges=new Set();
 for(let i=0;i<indices.length;i+=3)for(let j=0;j<3;j++){const a=indices[i+j],b=indices[i+(j+1)%3];if(a===b||!low.has(a)||!low.has(b))continue;const id=[Math.min(a,b),Math.max(a,b)].join(':');if(edges.has(id))continue;edges.add(id);const A=transform(matrix,get(positions,a)),B=transform(matrix,get(positions,b)),n=Math.ceil(Math.hypot(A[0]-B[0],A[2]-B[2])/2);for(let k=1;k<n;k++)pts.push(A.map((v,i)=>v+(B[i]-v)*k/n));}
 return {pts,min,max,cut};
}
export function surfaceSampler(meshes,sites){
 const grid=new Map(),cell=32,key=(x,z)=>Math.floor(x/cell)+':'+Math.floor(z/cell);
 for(const m of meshes){const {positions,indices,matrix,name}=m;if(!positions?.length||!indices?.length||!validMatrix(matrix))throw Error('invalid surface geometry '+name);
 const P=[];for(let i=0;i<positions.length/3;i++)P.push(transform(matrix,get(positions,i)));
 for(let i=0;i<indices.length;i+=3){const [a,b,c]=[P[indices[i]],P[indices[i+1]],P[indices[i+2]]];if(!a||!b||!c)throw Error('bad surface index');const x0=Math.min(a[0],b[0],c[0]),x1=Math.max(a[0],b[0],c[0]),z0=Math.min(a[2],b[2],c[2]),z1=Math.max(a[2],b[2],c[2]);if(!sites.some(s=>x0<=s.x+80&&x1>=s.x-80&&z0<=s.z+80&&z1>=s.z-80))continue;
 const den=(b[2]-c[2])*(a[0]-c[0])+(c[0]-b[0])*(a[2]-c[2]);if(Math.abs(den)<1e-9)continue;const t={a,b,c,den,name};
 for(let x=Math.floor(x0/cell);x<=Math.floor(x1/cell);x++)for(let z=Math.floor(z0/cell);z<=Math.floor(z1/cell);z++){const k=x+':'+z;if(!grid.has(k))grid.set(k,[]);grid.get(k).push(t);}
 }}
 return (x,z)=>{let best=null;for(const {a,b,c,den,name} of grid.get(key(x,z))||[]){const u=((b[2]-c[2])*(x-c[0])+(c[0]-b[0])*(z-c[2]))/den,v=((c[2]-a[2])*(x-c[0])+(a[0]-c[0])*(z-c[2]))/den,w=1-u-v;if(Math.min(u,v,w)<-1e-6)continue;const y=u*a[1]+v*b[1]+w*c[1];if(!best||y>best.y)best={y,name};}return best};
}
function support(p,ix,M,ground,water){
 const low=lowPoints(p,ix,M),points=low.pts.map(([x,y,z])=>{const g=ground(x,z),w=water(x,z);return {x,y,z,ground:g?.y??null,water:w?.y??null,groundMesh:g?.name??null,waterMesh:w?.name??null,gap:g?y-g.y:null}});
 const gaps=points.map(q=>q.gap).filter(Number.isFinite),waterGaps=points.filter(q=>Number.isFinite(q.water)).map(q=>q.y-q.water);
 return {points:points.length,missing:points.length-gaps.length,minGap:gaps.length?Math.min(...gaps):null,maxGap:gaps.length?Math.max(...gaps):null,lowWaterOffset:waterGaps.length?[Math.min(...waterGaps),Math.max(...waterGaps)]:null,witnesses:points};
}
export function captureWetContactNative(B,scene,batches,planReport){
 const hold=reason=>({ok:false,reason,rows:[]});
 if(!Array.isArray(planReport)||planReport.length!==6||new Set(planReport.map(q=>q.token)).size!==6||planReport.some(q=>!TARGETS.has(q.token)||!Number.isFinite(q.baseAfter)))return hold('exact wet source plan absent');
 try{
 const rows=[],sceneMeshes=scene.meshes,read=m=>({name:m.name,positions:m.getVerticesData(B.VertexBuffer.PositionKind),indices:m.getIndices(),matrix:matArray(m.getWorldMatrix())});
 const groundMeshes=sceneMeshes.filter(m=>/^garden sector /.test(m.name)),waterMeshes=sceneMeshes.filter(m=>m.name==='river of lanterns');
 if(!groundMeshes.length||waterMeshes.length!==1)return hold('exact native ground/water owners unavailable');
 const ground=surfaceSampler(groundMeshes.map(read),planReport),water=surfaceSampler(waterMeshes.map(read),planReport);
 for(const expected of planReport){
 const matches=batches.flatMap(b=>b.items.filter(a=>a.shoreToken===expected.token).map(a=>({a,b})));if(matches.length!==1)return hold('missing/ambiguous token '+expected.token);
 const {a,b}=matches[0],mesh=b.mesh,P=mesh.getVerticesData(B.VertexBuffer.PositionKind),I=mesh.getIndices(),M=Array.from(a.matrix||[]);
 if(!validMatrix(M)||!identity(matArray(mesh.getWorldMatrix()))||!Array.isArray(b.lods)||b.lods.length!==4||a.asset!==expected.asset||a.x!==expected.x||a.y!==expected.z||a.base!==expected.baseAfter||Math.abs(a.renderGround-expected.baseAfter)>1e-7)return hold('authored token or native mesh transform mismatch '+expected.token);
 const groupExpected=expected.reed?'reed-focal':'crag';if(b.key!==groupExpected)return hold('wrong native visual group '+expected.token);
 const center=authoredCenter(P,M),centerError=Math.hypot(center.worldCenter[0]-a.x,center.worldCenter[2]-a.y);
 if(centerError>1e-3||Math.abs(center.worldCenter[1]-a.renderGround)>1e-3)return hold('source model center/datum mismatch '+expected.token);
 const levels=b.lods.map((ix,i)=>{const q=support(P,ix,M,ground,water),ref=expected.after?.[i];return {level:i,triangles:ix.length/3,...q,sourceMinDelta:ref&&Number.isFinite(q.minGap)?Math.abs(q.minGap-ref.min):null,sourceCountMatched:ref?.count===q.points};});
 const slot=b.shown.indexOf(a),active=slot>=0&&mesh.isEnabled()&&slot<mesh.thinInstanceCount;
 let rendered=null;
 if(active){const storage=mesh._thinInstanceDataStorage,uploaded=storage?.matrixData;
 if(!(uploaded instanceof Float32Array)||uploaded!==b.matrices||!storage.matrixBuffer||storage.instancesCount!==mesh.thinInstanceCount||uploaded.length<mesh.thinInstanceCount*16)return hold('authoritative uploaded buffer identity/count mismatch '+expected.token);
 const live=Array.from(uploaded.subarray(slot*16,(slot+1)*16)),cpu=Array.from(b.matrices.subarray(slot*16,(slot+1)*16));if(!validMatrix(live)||!validMatrix(cpu))return hold('visible matrix unavailable '+expected.token);
 // Babylon public world getter can keep a stale cache across thin-buffer
 // updates. Capture its delta for diagnosis, never use it as upload owner.
 let cached=null;try{cached=matArray(mesh.thinInstanceGetWorldMatrices()?.[slot]);}catch{}
 const cachedDelta=validMatrix(cached)?delta(cached,live):null,syncDelta=delta(live,cpu);const c=authoredCenter(P,live),nativeCenterError=Math.hypot(c.worldCenter[0]-a.x,c.worldCenter[2]-a.y);
 const wc=water(a.x,a.y),top=Math.max(...[...new Set(I)].map(i=>transform(live,get(P,i))[1]));
 rendered={slot,activeTriangles:I.length/3,lod:b.level,liveMatrix:live,cpuMatrix:cpu,syncDelta,cachedDelta,uploadBufferIdentity:true,uploadCount:storage.instancesCount,center:c.worldCenter,centerError:nativeCenterError,activeTopAboveCenterWater:wc?top-wc.y:null,support:support(P,I,live,ground,water)};}
 const rootOK=levels.every(q=>q.missing===0&&q.points>0&&q.minGap<=.05&&q.minGap>=-3.6&&q.sourceCountMatched&&Number.isFinite(q.sourceMinDelta)&&q.sourceMinDelta<=.05),waterCenter=water(a.x,a.y);
 const allVertices=Array.from({length:P.length/3},(_,i)=>transform(M,get(P,i))),top=Math.max(...allVertices.map(q=>q[1]));
 rows.push({token:a.shoreToken,group:b.key,asset:a.asset,authored:[a.x,a.y],base:a.base,renderGround:a.renderGround,originalReport:expected.after,sourceMatrix:M,sourceModelCenter:center.localCenter,centerError,levels,rootOK,waterCenter:waterCenter?.y??null,waterSourceDelta:waterCenter&&Number.isFinite(expected.waterSurface)?Math.abs(waterCenter.y-expected.waterSurface):null,visibleTopAboveCenterWater:waterCenter?top-waterCenter.y:null,active,rendered});
 }
 return {ok:rows.every(r=>r.rootOK&&Number.isFinite(r.waterSourceDelta)&&r.waterSourceDelta<=.05&&r.visibleTopAboveCenterWater>=1.25&&(!r.active||r.rendered?.syncDelta<1e-3&&r.rendered.support.missing===0&&r.rendered.support.minGap<=.12&&r.rendered.support.minGap>=-3.7&&r.rendered.activeTopAboveCenterWater>=1.0)),rows,captured:rows.length,visible:rows.filter(r=>r.active).length,scope:'actual native CPU mesh active LOD and exact authored tokens; active rows use authoritative Babylon upload backing matrixData (not GPU readback), cached world getter informational; hidden rows source geometry only'};
 }catch(e){return hold(String(e.message||e));}
}
