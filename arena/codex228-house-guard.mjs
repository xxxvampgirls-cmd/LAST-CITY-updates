// Narrow source / instance gate for one PREVIEW House1; no geometry or map transform mutation.
const near=(a,b,t=1e-5)=>Number.isFinite(a)&&Math.abs(a-b)<=t;
const site={x:431,y:3066,r:34,height:54,angle:Math.PI,asset:'house'};
const fail=reason=>({ok:false,reason});
const bounds=(p)=>{let lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];for(let i=0;i<p.length;i++){const k=i%3;lo[k]=Math.min(lo[k],p[i]);hi[k]=Math.max(hi[k],p[i])}return [lo,hi]};
export function codex228HouseGuard(layout,original,candidate,activeArt){
 if(activeArt)return fail('active house art would override source');
 const sites=layout.filter(a=>a.asset===site.asset&&near(a.x,site.x,.001)&&near(a.y,site.y,.001));
 if(sites.length!==1)return fail('exact House1 reference site missing/nonunique');
 const a=sites[0];if(!near(a.r,site.r)||!near(a.height,site.height)||!near(a.angle,site.angle)||a.base!=null||a.gardenSink||a.sx||a.sy||a.sz||a.gardenNarrowX||a.gardenNarrowZ||a.integratedHeightScale)return fail('exact source placement drift');
 const o=original?.data,c=candidate?.data;
 if(!o||!c)return fail('original/candidate body absent');
 if(o.positions?.length!==7389*3||o.indices?.length!==3586*3||c.positions?.length!==12738*3||c.indices?.length!==4246*3||o.normals?.length!==o.positions.length||c.normals?.length!==c.positions.length||o.colors?.length!==7389*4||c.colors?.length!==12738*4||o.uvs?.length||c.uvs?.length)return fail('exact current original/candidate attributes drift');
 for(const d of [o,c])if(![d.positions,d.normals,d.colors].every(v=>v.every(Number.isFinite))||d.indices.some(i=>!Number.isInteger(i)||i<0||i>=d.positions.length/3))return fail('invalid vertex/index');
 const b0=bounds(o.positions),b1=bounds(c.positions);
 if(b0.some((r,k)=>r.some((v,j)=>!near(v,b1[k][j],1e-6)))||!near(original.h,candidate.h,1e-6)||!near(original.span,candidate.span,1e-6)||!near(original.radius,candidate.radius,1e-6)||!near(original.cx,candidate.cx,1e-6)||!near(original.cz,candidate.cz,1e-6)||!near(original.minY,candidate.minY,1e-6))return fail('original fitted envelope differs');
 // First 12 original triangles are footing; remaining 3574 are source upper geometry.
 // Match actual triangle corners independent of Babylon RH/LH winding reorder.
 const corner=(d,i)=>[...d.positions.slice(i*3,i*3+3),...d.normals.slice(i*3,i*3+3),...d.colors.slice(i*4,i*4+4)].map(x=>Object.is(x,-0)?0:x);
 const signature=(d,t)=>[0,1,2].map(j=>JSON.stringify(corner(d,d.indices[t*3+j]))).sort().join('|');
 for(let t=0;t<3574;t++)if(signature(o,t+12)!==signature(c,t))return fail('protected upper source changed triangle '+t);
 const foot=(d,start,end)=>{const p=[];for(let j=start;j<end;j++){const i=d.indices[j];p.push(...d.positions.slice(i*3,i*3+3))}return bounds(p)};
 const f0=foot(o,0,36),f1=foot(c,3574*3,c.indices.length);
 if(f0.some((r,k)=>r.some((v,j)=>!near(v,f1[k][j],1e-6))))return fail('foundation footprint/envelope differs');
 return {ok:true,site:a,report:{requested:true,ok:true,applied:false,site:{x:a.x,y:a.y,r:a.r,height:a.height,angle:a.angle},originalBounds:b0,candidateBounds:b1,originalFooting:f0,candidateFooting:f1,beforeTriangles:3586,afterTriangles:4246,addedTriangles:660,protectedUpperExact:true,defaultUnchanged:true}};
}
