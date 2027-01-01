// On-demand read-only camera frustum evidence. No runtime culling decision.
// Counts CPU-submitted active instances and their active LOD triangle upper bound,
// not GPU completed work, occlusion or measured draw calls.
const valid=m=>m?.length===16&&Array.from(m).every(Number.isFinite);
const mat=m=>Array.from(m?.m||m?.asArray?.()||m||[]);
const identity=m=>valid(m)&&m.every((x,i)=>Math.abs(x-(i%5===0?1:0))<1e-8);
const tf=(m,x,y,z)=>[m[0]*x+m[4]*y+m[8]*z+m[12],m[1]*x+m[5]*y+m[9]*z+m[13],m[2]*x+m[6]*y+m[10]*z+m[14]];
export function geometryBounds(P,I){
 if(!P?.length||P.length%3||!I?.length||I.length%3)return null;
 const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
 for(const i of I){if(!Number.isInteger(i)||i<0||i>=P.length/3)return null;for(let k=0;k<3;k++){const x=P[i*3+k];if(!Number.isFinite(x))return null;lo[k]=Math.min(lo[k],x);hi[k]=Math.max(hi[k],x);}}
 return {lo,hi};
}
export function outsidePlane(bounds,M,planes,margin=.5){
 if(!bounds||!valid(M)||planes.length!==6)return null;
 const corners=[];for(const x of [bounds.lo[0],bounds.hi[0]])for(const y of [bounds.lo[1],bounds.hi[1]])for(const z of [bounds.lo[2],bounds.hi[2]])corners.push(tf(M,x,y,z));
 for(let i=0;i<6;i++){const p=planes[i],l=Math.hypot(p.x,p.y,p.z);if(!(l>0)||![p.x,p.y,p.z,p.d].every(Number.isFinite))return null;
 if(corners.every(v=>(p.x*v[0]+p.y*v[1]+p.z*v[2]+p.d)/l < -margin))return i;}
 return -1;
}
function uploaded(m,expected){
 const s=m._thinInstanceDataStorage,n=m.thinInstanceCount;
 if(!Number.isInteger(n)||n<0||!s?.matrixBuffer||!(s.matrixData instanceof Float32Array)||s.instancesCount!==n||s.matrixData.length<n*16||(expected&&s.matrixData!==expected))return null;
 return Array.from({length:n},(_,i)=>Array.from(s.matrixData.subarray(i*16,i*16+16)));
}
const key=m=>[m[12],m[13],m[14]].map(Math.fround).join(':');
function overlap(a,b){const A=new Set(a),B=new Set(b);return [...A].filter(k=>B.has(k));}
export function summarizeOwnerOverlap(b,streams){
 const authored=new Map();for(const a of b.items){if(!valid(a.matrix))continue;const k=key(a.matrix);authored.set(k,(authored.get(k)||0)+1);}
 // Only identity of unique original matrix translations in this batch is evidence.
 const known=s=>s.filter(k=>authored.get(k)===1);
 return {nearFar:overlap(known(streams.near||[]),known(streams.far||[])),ghostFar:overlap(known(streams.ghost||[]),known(streams.far||[])),nearGhost:overlap(known(streams.near||[]),known(streams.ghost||[])),ambiguousAuthored:[...authored.values()].filter(n=>n!==1).length};
}
export function captureEnvironmentVisibility(B,scene,batches,worldObjects){
 try{
 const cam=scene.activeCamera;if(!cam||scene.activeCameras?.length>1)return {ok:false,reason:'no unique camera'};
 const active=scene.getActiveMeshes(),activeSet=new Set(Array.from(active.data||active).slice(0,active.length));
 if(!activeSet.size)return {ok:false,reason:'capture only after rendered frame'};
 const planes=B.Frustum.GetPlanes(cam.getTransformationMatrix()).map(p=>({x:p.normal.x,y:p.normal.y,z:p.normal.z,d:p.d}));
 const shadowMembers=new Set();for(const light of scene.lights||[]){const sm=light.getShadowGenerator?.()?.getShadowMap?.();if(Array.isArray(sm?.renderList))for(const m of sm.renderList)shadowMembers.add(m);}
 const rows=[],overlaps=[],seen=new Set();
 function scan(m,className,role,expected=null,isThin=false){
 if(!m||seen.has(m))return [];
 seen.add(m);const enabled=m.isEnabled()&&m.isVisible!==false&&m.visibility!==0,activeCamera=activeSet.has(m),shadow=shadowMembers.has(m),index=m.getIndices(),P=m.getVerticesData(B.VertexBuffer.PositionKind),bounds=geometryBounds(P,index),world=mat(m.getWorldMatrix()),triangles=(index?.length||0)/3;
 const row={name:m.name,className,role,enabled,activeCamera,declaredShadowCaster:shadow,alwaysActive:!!m.alwaysSelectAsActiveMesh,indexTriangles:triangles,instances:0,definitelyOutside:0,activeTriangleUpperBound:0,outsideTriangleUpperBound:0,unknown:null,excludedPlanes:[0,0,0,0,0,0]};
 if(!enabled||!activeCamera){rows.push(row);return [];}
 const matrices=isThin?(identity(world)?uploaded(m,expected):null):valid(world)?[world]:null;
 if(!bounds||!matrices){row.unknown='invalid bounds or unverified matrix buffer/world transform';rows.push(row);return [];}
 row.instances=matrices.length;row.activeTriangleUpperBound=row.instances*triangles;
 for(const M of matrices){const p=outsidePlane(bounds,M,planes);if(p===null){row.unknown='invalid frustum';break;}if(p>=0){row.definitelyOutside++;row.excludedPlanes[p]++;}}
 row.outsideTriangleUpperBound=row.definitelyOutside*triangles;rows.push(row);return matrices.map(key);
 }
 for(const b of batches){
 const streams={near:scan(b.mesh,b.key,'near',b.matrices,!b.engine2LandmarkDirect),ghost:scan(b.ghost,b.key,'ghost',b.faded,!b.engine2LandmarkDirect),far:scan(b.far?.mesh,b.key,'far',b.far?.matrices,true)};
 scan(b.light,b.key,'night-panel',b.lightMatrices||b.matrices,true);if(b.far){const o=summarizeOwnerOverlap(b,streams);overlaps.push({className:b.key,...o});}
 }
 for(const m of [...worldObjects,...scene.meshes.filter(m=>/^static far citadel /.test(m.name))]){
 if(seen.has(m)||!m.getTotalIndices?.())continue;
 const role=/^garden sector /.test(m.name)?'terrain-sector':/^static far citadel /.test(m.name)?'citadel-proxy':'world-static';
 const thin=Boolean(m._thinInstanceDataStorage?.matrixBuffer);
 scan(m,m.name,role,null,thin);
 }
 const activeRows=rows.filter(q=>q.activeCamera&&q.enabled),classes={};
 for(const r of activeRows){const id=r.role+':'+r.className,c=classes[id]??={instances:0,triangles:0,definitelyOutsideTriangles:0,outsideNoDeclaredShadowTriangles:0,unknown:0};c.instances+=r.instances;c.triangles+=r.activeTriangleUpperBound;c.definitelyOutsideTriangles+=r.outsideTriangleUpperBound;if(!r.declaredShadowCaster)c.outsideNoDeclaredShadowTriangles+=r.outsideTriangleUpperBound;if(r.unknown)c.unknown++;}
 return {ok:true,camera:{mode:cam.mode,position:[cam.position.x,cam.position.y,cam.position.z],fov:cam.fov,minZ:cam.minZ,maxZ:cam.maxZ},rows,classes,overlaps,scope:'active camera CPU list, conservative transformed active-index AABB outside plane (0.5 world margin), actual thin buffer identity where known; declared shadow membership is not shadow-pass completion; no occlusion/GPU attribution; no culling or FPS claim'};
 }catch(e){return {ok:false,reason:String(e.message||e)};}
}
