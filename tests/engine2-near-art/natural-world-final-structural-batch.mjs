// One extra native mesh for eight visual-only adapted rock copies.
// Existing source items/matrices, source LODs and material retained.
import {fitNaturalRockFooting} from './natural-final-rock-footing.mjs';
import {NATURAL_FINAL_CENTER as CENTER,NATURAL_FINAL_ANCHORS as ANCHORS,planNaturalContact} from './natural-world-final.mjs';
const D=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),nearRock=a=>ANCHORS.some(q=>D(a,q)<=q.r+1),nearTree=a=>D(a,CENTER)<130&&ANCHORS.some(q=>D(a,q)<q.r+10);
const xyz=(m,x,y,z)=>[m[0]*x+m[4]*y+m[8]*z+m[12],m[1]*x+m[5]*y+m[9]*z+m[13],m[2]*x+m[6]*y+m[10]*z+m[14]];
function nativeData(B,b){return {positions:b.mesh.getVerticesData(B.VertexBuffer.PositionKind),normals:b.mesh.getVerticesData(B.VertexBuffer.NormalKind),colors:b.mesh.getVerticesData(B.VertexBuffer.ColorKind),uvs:b.mesh.getVerticesData(B.VertexBuffer.UVKind),indices:b.lods?.[0]||b.mesh.getIndices(),levels:b.lods||[b.mesh.getIndices()]}}
function transformedNormal(m,x,y,z){const sx=m[0]*m[0]+m[1]*m[1]+m[2]*m[2],sy=m[4]*m[4]+m[5]*m[5]+m[6]*m[6],sz=m[8]*m[8]+m[9]*m[9]+m[10]*m[10],a=m[0]*x/sx+m[4]*y/sy+m[8]*z/sz,b=m[1]*x/sx+m[5]*y/sy+m[9]*z/sz,c=m[2]*x/sx+m[6]*y/sy+m[10]*z/sz,l=Math.hypot(a,b,c)||1;return [a/l,b/l,c/l]}
export function buildRockFootingBatch(B,batches,height,geometry){
 const owner=batches.find(b=>b.key==='basalt'&&b.items.some(nearRock)),selected=owner?.items.filter(nearRock)||[];
 if(selected.length!==8)return {ok:false,reason:'expected exact eight basalt items',selected:selected.length,records:[],batch:null};
 const data=nativeData(B,owner),entries=selected.map(a=>({a,fit:fitNaturalRockFooting(data,a.matrix,height)})),records=entries.map(({a,fit})=>({...fit.report,x:a.x,y:a.y,sourceR:a.r,key:'basalt',matrix:Array.from(a.matrix)}));
 if(entries.some(e=>!e.fit.ok))return {ok:false,reason:'bounded footing rejection',selected:8,records,batch:null};
 const positions=[],normals=[],uvs=[],colors=[],levels=Array.from({length:data.levels.length},()=>[]),ranges=new Map();
 for(const {a,fit} of entries){const d=fit.data,m=a.matrix,start=positions.length/3,count=d.positions.length/3;
  for(let i=0;i<d.positions.length;i+=3){positions.push(...xyz(m,d.positions[i],d.positions[i+1],d.positions[i+2]));normals.push(...transformedNormal(m,d.normals[i],d.normals[i+1],d.normals[i+2]));}
  if(d.uvs)uvs.push(...d.uvs);if(d.colors)colors.push(...d.colors);
  const rangeLevels=d.levels.map((l,j)=>{const x=Array.from(l,i=>i+start);levels[j].push(...x);return x});ranges.set(a,{start,count,levels:rangeLevels,localData:d});
 }
 const vd=new B.VertexData();Object.assign(vd,{positions,normals,indices:levels[0]});if(uvs.length)vd.uvs=uvs;if(colors.length)vd.colors=colors;
 const mesh=geometry('classic / local structural basalt grove',vd,owner.mesh.material);mesh.useVertexColors=!!colors.length;mesh.freezeWorldMatrix();mesh.refreshBoundingInfo(true);
 const batch={mesh,items:selected,shown:[],key:'basalt',level:0,wind:false,engine2RockActive:true,diameter:Math.max(...selected.map(a=>Math.max(a.r*2,a.height))),mergedFooting:{owner,ranges,levels,visibleMask:null},lods:levels};
 // Original source geometry is untouched; existing ghost retained. Source
 // matrices array capacity and ghost buffer capacity remain original.
 owner.items=owner.items.filter(a=>!ranges.has(a));
 for(const a of selected){a.naturalWorldFinal=true;a.naturalFinalRole='structural-rock-footing';a.naturalFinalSourceX=a.x;a.naturalFinalSourceY=a.y;a.naturalFinalSourceR=a.r;a.naturalFinalSink=0;a.naturalRockFooting=true;}
 batches.push(batch);
 return {ok:true,selected:8,records,batch,extraDrawsMax:1,extraMesh:1,extraTextures:0,sourceVertices:positions.length/3,sourceLOD0Triangles:levels[0].length/3,unchangedSourceMatrices:true,ghostUsesOriginal:true};
}
function stoneTriangles(B,b){const p=b.mesh.getVerticesData(B.VertexBuffer.PositionKind),out=[];
 if(!b.mergedFooting)return out;
 for(const [a,r] of b.mergedFooting.ranges){const ix=r.levels[0];
  for(let j=0;j<ix.length;j+=3){const q=[ix[j],ix[j+1],ix[j+2]].map(i=>[p[3*i],p[3*i+1],p[3*i+2]]),[A,C,D]=q,det=(C[2]-D[2])*(A[0]-D[0])+(D[0]-C[0])*(A[2]-D[2]);if(Math.abs(det)>1e-8)out.push({q,det,minX:Math.min(...q.map(v=>v[0])),maxX:Math.max(...q.map(v=>v[0])),minZ:Math.min(...q.map(v=>v[2])),maxZ:Math.max(...q.map(v=>v[2]))});}
 }return out
}
function stoneHeight(ts,x,z){let best=null;for(const t of ts){if(x<t.minX||x>t.maxX||z<t.minZ||z>t.maxZ)continue;const [a,b,c]=t.q,u=((b[2]-c[2])*(x-c[0])+(c[0]-b[0])*(z-c[2]))/t.det,v=((c[2]-a[2])*(x-c[0])+(a[0]-c[0])*(z-c[2]))/t.det,w=1-u-v;if(Math.min(u,v,w)<-1e-6)continue;const h=u*a[1]+v*b[1]+w*c[1];if(best===null||h>best)best=h}return best}
// Existing bounded tree-only adjustment, now against rendered terrain and
// actual merged rock support. Rejected roots intentionally stay unchanged.
export function fitGroveTreeContacts(B,batches,height,rockBatch){
 const ts=rockBatch?stoneTriangles(B,rockBatch):[],records=[],touched=new Set();
 for(const b of batches){if(!/^(maple|pine|sakura)/.test(b.key))continue;const d=nativeData(B,b);
  for(let i=0;i<b.items.length;i++){const a=b.items[i];if(!nearTree(a)||!a.matrix)continue;const original=Array.from(a.matrix),q=planNaturalContact(d,original,{land:height},{rock:false,stoneSupport:(x,z)=>stoneHeight(ts,x,z)});const accept=!q.report.rejected;
   if(accept&&q.report.sink>0){a.matrix=q.matrix;a.renderGround-=q.report.sink;b.matrices.set(q.matrix,i*16);touched.add(b)}
   a.naturalWorldFinal=true;a.naturalFinalRole='root-datum';a.naturalFinalSourceX=a.x;a.naturalFinalSourceY=a.y;a.naturalFinalSourceR=a.r;a.naturalFinalSink=accept?q.report.sink:0;
   records.push({...q.report,applied:accept,x:a.x,y:a.y,key:b.key,sourceR:a.r,originalMatrix:original,actualMatrix:Array.from(a.matrix),actualMaxGap:accept?q.report.maxGapAfter:q.report.maxGapBefore,actualMaxTerrainGap:accept?q.report.maxTerrainGapAfter:q.report.maxTerrainGapBefore});
  }
 }for(const b of touched){b.mesh.thinInstanceBufferUpdated?.('matrix');b.mesh.thinInstanceRefreshBoundingInfo?.(true)}
 return {version:'natural-final-tree-contact-rendered-v1',records,treeCount:records.length,rejected:records.filter(r=>r.rejected).length,missing:records.reduce((s,r)=>s+r.missing,0),changedMatrices:records.filter(r=>r.applied&&r.sink>0).length,extraDraws:0,extraTextures:0};
}
