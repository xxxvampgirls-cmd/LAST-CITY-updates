// QA-only: one actual camp floor per exact site; same geometry, no extra
// scene objects, lights, textures or materials, same trim & tactical cues.
const eq=(a,b)=>a?.length===b?.length&&Array.from(a).every((v,i)=>v===b[i]);
const F=a=>Array.from(a,Math.fround),exact=(a,b)=>eq(F(a),F(b));
const centers=[[830,712],[2170,2288]];
const streams=['positions','normals','colors','indices'];
const keys={positions:'position',normals:'normal',colors:'color'};
function data(mesh){
 return {positions:F(mesh.getVerticesData('position')),normals:F(mesh.getVerticesData('normal')),colors:F(mesh.getVerticesData('color')),indices:Array.from(mesh.getIndices())}
}
export function plasmaPair(A,B,center){
 if(!A?.floor||!B?.floor||!A?.details||!B?.details||!centers.some(c=>eq(c,center)))return null;
 const a=A.floor,b=B.floor,d=A.details,e=B.details;
 if(a.positions.length!==540*3||b.positions.length!==a.positions.length||a.indices.length!==252*3||a.colors.length!==540*4||a.normals.length!==540*3||b.colors.length!==a.colors.length||b.normals.length!==a.normals.length||!eq(a.indices,b.indices)||!exact(a.normals,b.normals)||!streams.every(k=>exact(d[k],e[k]))||d.positions.length!==780*3||d.indices.length!==314*3)return null;
 let moved=0,outerMoved=0,colorChanged=0;
 for(let i=0;i<540;i++){
  const j=i%15,sector=Math.floor(i/15),p=a.positions.slice(3*i,3*i+3),q=b.positions.slice(3*i,3*i+3),c=a.colors.slice(4*i,4*i+4),k=b.colors.slice(4*i,4*i+4);
  if(i===0&&Math.hypot(p[0]-center[0],p[2]-center[1])>.001)return null;
  if(j<7&&(!exact(p,q)||!exact(c,k)))return null;
  if(c[3]!==k[3]||k[3]!==1)return null;
  if(!exact(c,k))colorChanged++;
  if(!exact(p,q)){
   if(j<7)return null;moved++;
   const radius=Math.hypot(q[0]-center[0],q[2]-center[1]);
   if(radius>41+.001||radius<33-.001)return null;
   if(j===12){if(sector%6!==3)return null;outerMoved++;}
  }
 }
 if(moved<100||outerMoved!==6||!colorChanged)return null;
 return {A:a,B:b,details:d,summary:{changedAnnulusVertices:moved,retractedOuterSamples:outerMoved,changedColorVertices:colorChanged,innerProtected:7*36,floorVertices:540,floorTriangles:252,trimVertices:780,trimTriangles:314}};
}
export function bindPlasmaQA(B,scene,site,A,Braw){
 const center=[site?.x,site?.y],pair=plasmaPair(A,Braw,center),floor=site?.floor,trim=site?.details;
 if(!pair||!floor||!trim||floor.geometry?.meshes?.length!==1||trim.geometry?.meshes?.length!==1||floor.material!==trim.material||floor.isPickable||trim.isPickable||floor.checkCollisions||trim.checkCollisions)return null;
 const match=(m,d)=>{const x=data(m);return streams.every(k=>k==='indices'?eq(x[k],d[k]):exact(x[k],d[k]));};
 if(!match(floor,pair.A)||!match(trim,pair.details))return null;
 const material=floor.material,geometry=floor.geometry,trimGeometry=trim.geometry,world=Array.from(floor.getWorldMatrix().m),trimWorld=Array.from(trim.getWorldMatrix().m);
 const P=B.VertexBuffer.PositionKind,C=B.VertexBuffer.ColorKind;
 floor.setVerticesData(P,new Float32Array(pair.A.positions),true);
 floor.setVerticesData(C,new Float32Array(pair.A.colors),true);
 const pb=floor.getVertexBuffer(P),cb=floor.getVertexBuffer(C);let lane='A';
 const guard=()=>!floor.isDisposed?.()&&!trim.isDisposed?.()&&floor.geometry===geometry&&trim.geometry===trimGeometry&&floor.material===material&&trim.material===material&&floor.getVertexBuffer(P)===pb&&floor.getVertexBuffer(C)===cb&&eq(Array.from(floor.getWorldMatrix().m),world)&&eq(Array.from(trim.getWorldMatrix().m),trimWorld)&&match(trim,pair.details);
 const report=()=>({center,lane,...pair.summary,identity:guard(),floor:{name:floor.name,vertices:floor.getTotalVertices(),triangles:floor.getTotalIndices()/3,pickable:floor.isPickable,collision:floor.checkCollisions,enabled:floor.isEnabled(),visibility:floor.visibility},trim:{name:trim.name,vertices:trim.getTotalVertices(),triangles:trim.getTotalIndices()/3,pickable:trim.isPickable,collision:trim.checkCollisions,enabled:trim.isEnabled(),visibility:trim.visibility},material:{name:material.name,diffuse:material.diffuseColor.asArray(),emissive:material.emissiveColor.asArray(),specular:material.specularColor.asArray(),alpha:material.alpha,texture:material.diffuseTexture?.name??null},world,trimWorld,exactCurrent:match(floor,lane==='B'?pair.B:pair.A)});
 return {set(next){if(!['A','B'].includes(next)||!guard()||!match(floor,lane==='B'?pair.B:pair.A))return false;
  const d=next==='B'?pair.B:pair.A;floor.updateVerticesData(P,new Float32Array(d.positions),false,false);floor.updateVerticesData(C,new Float32Array(d.colors),false,false);lane=next;return guard()&&match(floor,d);},
  report,source:()=>({center,summary:pair.summary,A:pair.A,B:pair.B,trim:pair.details,actualFloor:data(floor),actualTrim:data(trim)})};
}
