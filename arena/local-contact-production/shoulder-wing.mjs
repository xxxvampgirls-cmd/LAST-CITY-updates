import {terrainFingerprint,contactFingerprint,SOURCE_TERRAIN,SOURCE_CONTACT,sampleMesh} from './edge-continuity-r6.mjs';
const S=3000,ROWS=20,COLS=9,COUNT=210,clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const land=(t,x,z)=>{const n=t.n,p=clamp(x/t.step,0,n),q=clamp(z/t.step,0,n),i=Math.min(n-1,Math.floor(p)),j=Math.min(n-1,Math.floor(q)),u=p-i,v=q-j,a=i+j*(n+1),b=a+n+1;return u+v<=1?t.samples[a]*(1-u-v)+t.samples[a+1]*u+t.samples[b]*v:t.samples[b+1]*(u+v-1)+t.samples[b]*(1-u)+t.samples[a+1]*(1-v)};
function source(terrain,east){
 const edge=east?S:0,dir=east?-1:1,py=east?2480:520,positions=[],indices=[],uvs=[];
 for(let j=0;j<=ROWS;j++)for(let i=0;i<=COLS;i++){
 const v=j/ROWS,u=i/COLS,z=py+(v-.5)*420,x=edge-dir*u*270,h0=land(terrain,edge,z),soft=Math.sin(Math.PI*v)**.65,rise=54*Math.sin(u*Math.PI*.80)*soft,base=h0*(1-u)-5*u;
 positions.push(x,base+rise+(u>0?2*Math.sin(j*.9+i*.7)*soft*u:0),z);uvs.push(edge/S,z/S);
 if(i<COLS&&j<ROWS){const k=j*(COLS+1)+i,sp=COLS+1;if(east)indices.push(k,k+sp,k+1,k+1,k+sp,k+sp+1);else indices.push(k,k+1,k+sp,k+1,k+sp+1,k+sp)}
 }
 return {positions,indices,uvs};
}
const eq=(a,b)=>a?.length===b.length&&Array.from(a).every((v,i)=>Number.isFinite(v)&&Math.abs(v-b[i])<.001);
const vec=(p,i)=>p.slice(i*3,i*3+3);
const sub=(a,b)=>a.map((v,i)=>v-b[i]);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
function makeWing(s,terrain,east){
 const expected=source(terrain,east);
 if(!['positions','indices','uvs'].every(k=>eq(s[k],expected[k]))||s.normals?.length!==COUNT*3||!Array.from(s.normals).every(Number.isFinite))throw Error('source shoulder drift');
 const positions=Array.from(s.positions),indices=Array.from(s.indices),uvs=Array.from(s.uvs),normals=Array.from(s.normals);
 const edge=east?S:0,dir=east?1:-1,center=east?2480:520;
 function tri(a,b,c){const A=vec(positions,a),B=vec(positions,b),C=vec(positions,c),nn=cross(sub(B,A),sub(C,A));if(nn[1]<0)[b,c]=[c,b];if(Math.abs(nn[1])<1e-7)throw Error('degenerate wing');indices.push(a,b,c);}
 for(const sign of [east?-1:1]){
  const z0=center+sign*210,z1=z0+sign*20,first=sign<0?0:ROWS*(COLS+1),base=positions.length/3;
  for(let i=0;i<=COLS;i++){const d=i*270/COLS,x=edge+dir*d,y=i===0?land(terrain,edge,z1):-5;positions.push(x,y,z1);uvs.push(edge/S,z1/S);normals.push(0,0,0);}
  for(let i=0;i<COLS;i++){tri(first+i,base+i,first+i+1);tri(first+i+1,base+i,base+i+1);}
 }
 const newNorm=Array((positions.length/3-COUNT)*3).fill(0);
 for(let i=s.indices.length;i<indices.length;i+=3){const ids=indices.slice(i,i+3),[a,b,c]=ids.map(j=>vec(positions,j)),nn=cross(sub(b,a),sub(c,a));for(const j of ids)if(j>=COUNT)for(let k=0;k<3;k++)newNorm[(j-COUNT)*3+k]+=nn[k];}
 for(let i=COUNT;i<positions.length/3;i++){const a=newNorm.slice((i-COUNT)*3,(i-COUNT)*3+3),n=Math.hypot(...a)||1;for(let k=0;k<3;k++)normals[i*3+k]=a[k]/n;}
 return {name:s.name,positions,indices,normals,uvs,extraTriangles:(indices.length-s.indices.length)/3,sample:sampleMesh(positions,indices.slice(s.indices.length))};
}
export function fitShoulderWings({terrain,sourceRows,shoulders}){
 try{
 if(terrainFingerprint(terrain)!==SOURCE_TERRAIN||sourceRows?.length!==262||contactFingerprint(sourceRows)!==SOURCE_CONTACT||shoulders?.length!==2)return {ok:false,reason:'native fixture identity mismatch'};
 const seen=new Set(),out=shoulders.map(a=>{const east=a.positions?.[0]>1500;if(seen.has(east))throw Error('duplicate site');seen.add(east);return makeWing(a,terrain,east);});
 let checked=0,blockers=[];
 for(const row of sourceRows)for(const q of row.samples){const ys=out.map(w=>w.sample(q.x,q.z)).filter(y=>y!==null);if(!ys.length)continue;checked++;
 const base=q.beforeY??q.groundY,cap=row.kind==='vegetation'?base+.03:Math.max(base+.03,q.supportY+.35);const y=Math.max(...ys);
 if(!Number.isFinite(base)||y>cap+1e-6)blockers.push({x:q.x,z:q.z,key:row.key,base,cap,y});}
 const report={sites:out.map(a=>({name:a.name,extraTriangles:a.extraTriangles})),newSceneObjects:0,newTextures:0,newMaterials:0,extraTriangles:out.reduce((n,a)=>n+a.extraTriangles,0),checked,blockers};
 if(blockers.length)return {ok:false,reason:'contact blockers',report};
 return {ok:true,report,shoulders:out.map(({sample,...a})=>a)};
 }catch(e){return {ok:false,reason:String(e.message??e)};}
}
