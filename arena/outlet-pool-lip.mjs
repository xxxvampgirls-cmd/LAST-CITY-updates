// Exact corrected Falls retained-pool material transition. The original
// cylindrical/vertical wall removal, 1772 body triangles and flow remain
// untouched. No new geometry, light, material, texture, alpha or render pass.
const fp=v=>{const s=JSON.stringify(v),b=new TextEncoder().encode(s);let x=2166136261,y=0x9e3779b9;for(const q of b){x=Math.imul(x^q,16777619)>>>0;y=Math.imul((y+q)^0x9e3779b9,2246822519)>>>0;}return [b.length,x.toString(16).padStart(8,'0'),y.toString(16).padStart(8,'0')].join(':')};
const geometrySig=d=>fp([Array.from(d.positions,Math.fround),Array.from(d.normals,Math.fround),Array.from(d.indices),null]);
const colorsSig=c=>fp(Array.from(c,Math.fround));
const exact=(a,b,integer=false)=>a?.length===b?.length&&Array.from(a).every((v,i)=>integer?v===b[i]:Math.fround(v)===Math.fround(b[i]));
export function planPoolLip(body,{enabled=false}={}){
 const hold=reason=>({ok:false,applied:false,reason});
 if(!enabled)return {ok:true,applied:false,reason:'default-off',colors:body.colors};
 try{
 if(geometrySig(body)!=='644331:ad97603c:9332d9cf'||colorsSig(body.colors)!=='320725:7e2ece43:8a4b2316')return hold('exact corrected body/palette mismatch');
 const ids=new Set(Array.from(body.indices.slice(0,36))),other=new Set(Array.from(body.indices.slice(36)));if(ids.size!==24||[...ids].some(i=>other.has(i)))return hold('pool vertex ownership mismatch');
 const next=new Float32Array(body.colors),changed=[];
 for(const i of ids){const z=body.positions[i*3+2],t=(z+3)/6;if(t<0||t>1)return hold('pool endpoint source drift');
  const k=i*4,old=[body.colors[k],body.colors[k+1],body.colors[k+2]],f=[2.55-.25*t,.92-.06*t,.94-.07*t];for(let c=0;c<3;c++)next[k+c]=Math.min(1,old[c]*f[c]);changed.push({i,z,before:old,after:Array.from(next.slice(k,k+3))});
 }
 return {ok:true,applied:true,colors:next,report:{poolVertices:ids.size,poolTriangles:12,bodyTriangles:body.indices.length/3,changed,addedVertices:0,addedTriangles:0,addedDraws:0,addedMaterials:0,addedTextures:0,alphaUnchanged:true,scope:'muted existing-blue palette, fade toward far pool edge; native visual gate'}};
 }catch(e){return hold(String(e.message||e))}
}
export function applyPoolLipAfterOutlet(B,scene,outletPlan,{enabled=false}={}){
 if(!enabled)return {ok:true,applied:false,reason:'default-off'};
 const hold=reason=>({ok:false,applied:false,reason});
 if(!outletPlan?.ok||!outletPlan.data?.fall||outletPlan.report?.wallRemoved!==12||outletPlan.report.poolVerticesMoved!==24)return hold('existing corrected outlet guard required');
 const ms=scene.meshes.filter(m=>m.name==='classic / fall');if(ms.length!==1||ms[0].material?.name!=='painted basalt')return hold('actual outlet body owner mismatch');
 const m=ms[0],d=outletPlan.data.fall,K=B.VertexBuffer,material=m.material,old=Array.from(m.getVerticesData(K.ColorKind)||[]);
 if(!exact(m.getVerticesData(K.PositionKind),d.positions)||!exact(m.getVerticesData(K.NormalKind),d.normals)||!exact(m.getIndices(),d.indices,true)||!exact(old,d.colors))return hold('actual body already differs from validated outlet plan');
 const p=planPoolLip(d,{enabled:true});if(!p.ok)return p;
 try{
  m.setVerticesData(K.ColorKind,p.colors,false);
  if(m.material!==material||!exact(m.getVerticesData(K.ColorKind),p.colors)||!exact(m.getVerticesData(K.PositionKind),d.positions)||!exact(m.getIndices(),d.indices,true))throw Error('pool lip apply mismatch');
  // Future exact existing outlet audit must check the new palette, not a
  // stale original; all previous source and non-color checks retained.
  outletPlan.data.fall={...d,colors:p.colors};
  return {ok:true,applied:true,report:p.report};
 }catch(e){
  try{m.setVerticesData(K.ColorKind,Float32Array.from(old),false);if(!exact(m.getVerticesData(K.ColorKind),old))throw Error('restored colors mismatch');}catch(rollback){throw Error('outlet lip rollback failed '+String(rollback.message||rollback));}
  return hold(String(e.message||e));
 }
}
