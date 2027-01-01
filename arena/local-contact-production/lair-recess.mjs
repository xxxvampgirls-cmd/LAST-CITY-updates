// Isolated visual-only repair of source's two "night hunt connected stone lairs".
// The original deep plane extended beyond the stone opening from oblique angles.
// Keep all 96 body triangles per lair byte-equivalent; cap attaches to actual inner rear ring.
// No new scene meshes, materials, lights, textures or gameplay coordinates.
const N=12, BODY=192, TOTAL=196, QUAD_INDEX_COUNT=6;
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const sub=(a,b)=>a.map((v,i)=>v-b[i]);const dot=(a,b)=>a.reduce((n,v,i)=>n+v*b[i],0);
const normal=a=>{const n=Math.hypot(...a);if(n<1e-8)throw Error('degenerate cap normal');return a.map(v=>v/n)};
const same=(a,b)=>a.every((v,i)=>Math.abs(v-b[i])<.001); // floats read from GPU-ready vertex buffers
const pt=(p,i)=>p.slice(i*3,i*3+3);
function ring(i,outer,front,edge,dir,z0,h0){
 const theta=i*Math.PI/N,h=Math.sin(theta),c=Math.cos(theta),r=(outer?86:59)*(1+.045*Math.sin(i*2.7+(outer?1:0)));
 return [front?edge+dir*(6+61*Math.pow(Math.max(0,(h-.78)/.22),1.4)):edge-dir*(56+7*Math.sin(i*1.6)),h0+(outer?96:76)*h*(1+.035*Math.sin(i*2.13)),z0+c*r];
}
function expectedQuads(edge,dir,z0,h0){
 const rows=[],r=(i,o,f)=>ring(i,o,f,edge,dir,z0,h0);
 for(let i=0;i<N;i++){
 rows.push([r(i,1,1),r(i,0,1),r(i+1,0,1),r(i+1,1,1)]);
 rows.push([r(i,1,0),r(i+1,1,0),r(i+1,0,0),r(i,0,0)]);
 rows.push([r(i,0,1),r(i,0,0),r(i+1,0,0),r(i+1,0,1)]);
 rows.push([r(i,1,1),r(i+1,1,1),r(i+1,1,0),r(i,1,0)]);
 }
 return rows;
}
export function buildLairRecess(src){
 const fail=reason=>({ok:false,reason});
 try{
 const p=Array.from(src.positions??[]),ix=Array.from(src.indices??[]),no=Array.from(src.normals??[]),co=Array.from(src.colors??[]);
 if(p.length!==TOTAL*2*3||no.length!==p.length||co.length!==TOTAL*2*4||ix.length!==2*49*QUAD_INDEX_COUNT||![p,no,co,ix].every(a=>a.every(Number.isFinite)))return fail('source shape mismatch');
 const out={positions:[],indices:[],normals:[],colors:[]},sites=[],seen=new Set();
 for(let s=0;s<2;s++){
  const base=s*TOTAL, indexBase=s*49*6,tail=Array.from({length:4},(_,i)=>pt(p,base+BODY+i));
  const edge=tail[0][0]>1500?3000:0,dir=edge===3000?-1:1,z0=edge===3000?2480:520;
  if(seen.has(edge))return fail('duplicate site');seen.add(edge);
  const h0=Math.min(...tail.map(v=>v[1]))+4,x=edge-dir*106;
  const rectangle=[[x,h0-4,z0-68],[x,h0+76,z0-68],[x,h0+76,z0+68],[x,h0-4,z0+68]];
  if(!rectangle.every(v=>tail.some(q=>same(v,q))))return fail('unexpected rear plane');
  if(!tail.every((_,i)=>[.095,.13,.15,1].every((v,k)=>Math.abs(co[(base+BODY+i)*4+k]-v)<.0001)))return fail('rear plane color mismatch');
  const sourceQuads=expectedQuads(edge,dir,z0,h0);
  for(let q=0;q<49;q++){
   const arr=Array.from({length:4},(_,i)=>pt(p,base+q*4+i)),expected=q===48?rectangle:sourceQuads[q];
   if(!expected.every(v=>arr.some(a=>same(a,v))))return fail('arch source drift: '+s+':'+q);
   const k=base+q*4,expectedIx=[k,k+1,k+2,k,k+2,k+3];
   if(!expectedIx.every((v,i)=>ix[indexBase+q*6+i]===v))return fail('source indices mismatch');
  }
  const offset=out.positions.length/3;
  out.positions.push(...p.slice(base*3,(base+BODY)*3));out.normals.push(...no.slice(base*3,(base+BODY)*3));out.colors.push(...co.slice(base*4,(base+BODY)*4));
  out.indices.push(...ix.slice(indexBase,indexBase+48*6).map(i=>offset+i-base));
  // Use the ACTUAL archived positions from rear inner ring, not derived rounded coordinates.
  const ringPoints=Array.from({length:13},(_,i)=>{
   const expected=ring(i,0,0,edge,dir,z0,h0),q=Math.min(i,11)*4+1;
   const candidates=Array.from({length:4},(_,j)=>pt(p,base+q*4+j));const found=candidates.find(a=>same(a,expected));
   if(!found)throw Error('rear inner ring unavailable');return found;
  });
  const capPoints=[...ringPoints,[edge-dir*85,h0+26,z0+2.5]],capStart=out.positions.length/3;
  const normals=capPoints.map(()=>[0,0,0]),faces=[];
  for(let i=0;i<13;i++){
    let a=i,b=(i+1)%13,c=13,n=cross(sub(capPoints[b],capPoints[a]),sub(capPoints[c],capPoints[a]));
    if(dot(n,[dir,0,0])<0){[a,b]=[b,a];n=n.map(v=>-v)}
    const nn=normal(n);faces.push([a,b,c]);
    for(const j of [a,b,c])for(let k=0;k<3;k++)normals[j][k]+=nn[k];
  }
  for(let i=0;i<capPoints.length;i++){
    out.positions.push(...capPoints[i]);out.normals.push(...normal(normals[i]));
    // The cap is shadowed, but avoid a uniformly black plane and keep same vertex material.
    const shade=i===13?.81:1+.12*Math.sin(i*2.1);
    out.colors.push(.19*shade,.225*shade,.25*shade,1);
  }
  for(const f of faces)out.indices.push(...f.map(i=>capStart+i));
  const depths=capPoints.map(v=>(edge-v[0])*dir);
  sites.push({edge,z0,h0,rearPlaneRemoved:true,ringEdges:13,attachedEdges:13,minExteriorDepth:Math.min(...depths),maxExteriorDepth:Math.max(...depths)});
 }
 return {ok:true,...out,report:{oldTriangles:ix.length/3,newTriangles:out.indices.length/3,newSceneObjects:0,newMaterials:0,newTextures:0,sites}};
 }catch(e){return fail(String(e.message??e))}
}
