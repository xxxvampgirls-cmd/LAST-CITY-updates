// Existing mirrored precinct ruin: change only intermediate exposed masonry
// rings, not authored building, coping, bottom contacts, or upper supports.
import {buildPrecinctRuin} from './precinct-ruin.mjs';
const fail=reason=>({ok:false,reason}),near=(a,b,t=2e-6)=>Math.abs(a-b)<=t;
const sub=(a,b)=>a.map((x,i)=>x-b[i]),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);
const f32=a=>a.map(Math.fround),key=p=>f32(p).join(',');
const hash=(i,j)=>{let x=Math.imul(i+19,374761393)^Math.imul(j+31,668265263);x=Math.imul(x^(x>>>13),1274126177);return ((x^(x>>>16))>>>0)/4294967295};
function rings(q){
 const [cx,cz]=q.center,b=q.bottom,t=q.top,mid=q.midY,top=t[0][1];
 if(b.length!==6||t.length!==6||!(top>mid))return null;
 const oldO=b.map(p=>f32([cx+(p[0]-cx)*.94,mid,cz+(p[2]-cz)*.94]));
 const oldI=b.map(p=>f32([cx+(p[0]-cx)*.72,mid,cz+(p[2]-cz)*.72]));
 const O=[],I=[];
 for(let j=0;j<6;j++){
  const p=b[j],r=.96+.035*hash(q.id,j),s=.75+.13*hash(q.id+8,j);
  // Broader outer shoulder below a slanted, chipped stone course; the
  // intermediate rings never extend past original bottom footprint.
  const span=top-mid,yo=mid-span*(.10+.20*hash(q.id+17,j)),yi=mid+span*(.24+.31*hash(q.id+23,j));
  if(!(p[1]<yo&&yo<yi&&yi<top&&r>s&&s>.69))return null;
  O.push(f32([cx+(p[0]-cx)*r,yo,cz+(p[2]-cz)*r]));
  I.push(f32([cx+(p[0]-cx)*s,yi,cz+(p[2]-cz)*s]));
 }
 return {oldO,oldI,O,I,B:b.map(f32),T:t.map(f32)};
}
export function terraceExistingPrecinct(old,uvHelper){
 if(!old?.ok||typeof uvHelper!=='function'||old.report?.donorUpperTriangles!==1461||old.report?.foundationTriangles!==220||old.report?.totalTriangles!==1681)return fail('exact prior source gate');
 const report=old.report.foundation,piers=report?.piers,roles=report?.roles,d=old.data;
 if(piers?.length!==5||roles?.length!==220||report.rings!==10||d.indices.length!==1681*3||d.positions.length!==3659*3)return fail('exact prior topology gate');
 const r=piers.map(rings);if(r.some(q=>!q))return fail('ring height clearance');
 // Each intermediate-ring point is already authored and split by existing
 // triangles. Replacement keys must match all six corners in both rings.
 const lookup=new Map(),touched=new Set(),expected=new Set();
 for(let id=0;id<5;id++)for(const [oldRing,newRing] of [[r[id].oldO,r[id].O],[r[id].oldI,r[id].I]])for(let j=0;j<6;j++){
  const k=key(oldRing[j]);if(lookup.has(k))return fail('ambiguous intermediate ring');lookup.set(k,newRing[j]);expected.add(k);
 }
 const p=Float32Array.from(d.positions),n=Float32Array.from(d.normals),c=Float32Array.from(d.colors),u=Float32Array.from(d.uvs),i=Uint32Array.from(d.indices);
 const seen=new Set(),sx=Math.hypot(old.matrix[0],old.matrix[2]),sy=old.matrix[5],sz=Math.hypot(old.matrix[8],old.matrix[10]);
 let maxMove=0,minNormalDot=1,changedFaces=0;
 for(let t=0;t<roles.length;t++){
  const role=roles[t],m=/^pier-(\d+)-(lower|ledge|upper)$/.exec(role);if(!m)continue;
  const id=Number(m[1]),level=m[2],foot=r[id],ids=Array.from(i.slice((1461+t)*3,(1461+t)*3+3)),before=ids.map(k=>Array.from(p.slice(k*3,k*3+3)));
  if(ids.some(k=>seen.has(k)||k<d.positions.length/3-220*3))return fail('non-split foundation corners');ids.forEach(k=>seen.add(k));
  const after=before.map(q=>{const k=key(q),v=lookup.get(k);if(v){touched.add(k);maxMove=Math.max(maxMove,Math.hypot((v[0]-q[0])*sx,(v[1]-q[1])*sy,(v[2]-q[2])*sz));return v}if(![...foot.B,...foot.T].some(x=>key(x)===k))throw Error('unexpected pier vertex');return q});
  const normal=cross(sub(after[1],after[0]),sub(after[2],after[0])),len=Math.hypot(...normal),orig=Array.from(n.slice(ids[0]*3,ids[0]*3+3));
  if(!(len>1e-8))return fail('degenerate remesh');const N=normal.map(x=>x/len),agreement=dot(N,orig);
  if(agreement<(level==='ledge'?.10:.35))return fail('face direction regression '+role+' '+agreement);minNormalDot=Math.min(minNormalDot,agreement);
  const tex=uvHelper(after,N,'stone',{worldScaleX:sx,worldScaleY:sy,worldScaleZ:sz,seed:id*41+t,period:14,pad:.015});
  if(tex.length!==6||tex.some(x=>!Number.isFinite(x)||x<=0||x>=.5))return fail('existing atlas bounds');
  for(let j=0;j<3;j++){
   const k=ids[j];p.set(after[j],k*3);n.set(N,k*3);u.set(tex.slice(j*2,j*2+2),k*2);
   // Existing trim stone, preserve alpha; modest warmer/moss stone pigment
   // coupled to actual geometry course, not baked lighting or recolored roof.
   const q=after[j],root=foot.B.some(x=>key(x)===key(q)),tone=(level==='ledge'?.88:level==='upper'?.78:.74)*(.94+.08*hash(id,t%6));
   const oldRGB=Array.from(c.slice(k*4,k*4+3));
   c.set(oldRGB.map((v,h)=>Math.min(1,v*tone*(h===0?1.04:h===1?.99:.94)+(root?[.015,.027,.01][h]:0))),k*4);
  }
  changedFaces++;
 }
 if(changedFaces!==180||touched.size!==expected.size)return fail('not all exact intermediate corners encountered');
 return {...old,data:{positions:p,normals:n,colors:c,uvs:u,indices:i},report:{...old.report,terrace:{changedFaces,changedIntermediateRings:touched.size,maxWorldVertexDisplacement:maxMove,minNormalAgreement:minNormalDot,bottomRingsUnchanged:true,topRingsUnchanged:true,sourceUpperAndCopingExact:true,triangles:1681,addedTriangles:0,addedMaterials:0,addedTextures:0,addedDraws:0,artAccepted:false}}};
}
export function buildTerracedPrecinctRuin(args){
 const old=buildPrecinctRuin(args);
 if(!old.ok)return fail('original source rejected: '+old.reason);
 try{return terraceExistingPrecinct(old,args.uvHelper)}catch(e){return fail(String(e))}
}
