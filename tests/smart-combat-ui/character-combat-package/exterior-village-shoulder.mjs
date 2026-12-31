// One continuous render-only continuation of the existing playable terrain.
// No individual pads, collision changes, new materials or shifted XZ.
const assets=new Set(['house','merchant','inn','villa','forge','shrine','castle','gate','wall']);
const order=['west','east','north','south'],depths=[0,24,52,88,126,165,210],low=-4.92;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x)};
const outside=(side,x,z,S)=>side==='west'?x<0:side==='east'?x>S:side==='north'?z<0:z>S;
const along=(side,x,z)=>side==='west'||side==='east'?z:x;
const point=(side,s,d,S)=>side==='west'?[-d,s]:side==='east'?[S+d,s]:side==='north'?[s,-d]:[s,S+d];
const mul=(m,x,y,z)=>[m[0]*x+m[4]*y+m[8]*z+m[12],m[1]*x+m[5]*y+m[9]*z+m[13],m[2]*x+m[6]*y+m[10]*z+m[14]];
export function buildVillageShoulder({S,n,step,land,layout,maxTriangles=5000}){
 const fail=reason=>({ok:false,reason});
 if(!(S>0&&n>0&&step>0)||!Number.isInteger(n)||typeof land!=='function'||!Array.isArray(layout))return fail('invalid world');
 const strips=[],corners=[],positions=[],indices=[],uvs=[],ranges={};
 for(const side of order){
  const rows=layout.filter(a=>assets.has(a.asset)&&outside(side,a.x,a.y,S)&&[a.x,a.y,a.r].every(Number.isFinite));
  if(!rows.length)continue;
  const lo=Math.min(...rows.map(a=>along(side,a.x,a.y)-Math.max(100,a.r+36))),hi=Math.max(...rows.map(a=>along(side,a.x,a.y)+Math.max(100,a.r+36)));
  const first=clamp(Math.floor((lo-90)/step),0,n),last=clamp(Math.ceil((hi+90)/step),0,n);
  if(last-first<2)continue;
  ranges[side]={first,last,start:first===0?0:first*step,end:last===n?S:last*step,buildings:rows.length};
 }
 const edgeHeight=(side,s)=>{const [x,z]=point(side,clamp(s,0,S),0,S);return land(x,z)};
 function heightAt(side,s,d){
  const r=ranges[side],h=edgeHeight(side,s);if(!r||!Number.isFinite(h))return NaN;if(d<=0)return h;if(d>=210)return low;
  const avg=(edgeHeight(side,s-54)+2*edgeHeight(side,s-27)+3*h+2*edgeHeight(side,s+27)+edgeHeight(side,s+54))/9;
  const f=smooth(d/34),hplate=h*(1-f)+avg*f;
  const w=(r.first===0?1:smooth((s-r.start)/105))*(r.last===n?1:smooth((r.end-s)/105));
  const fall=smooth((d-126)/84),target=low+(hplate-low)*(1-fall);
  return h*(1-f)+(low+(target-low)*w)*f;
 }
 const vertex=(x,y,z)=>{const i=positions.length/3;positions.push(x,y,z);const u=x<0?Math.min(.025,-x*.32/S):x>S?1-Math.min(.025,(x-S)*.32/S):x/S,v=z<0?Math.min(.025,-z*.32/S):z>S?1-Math.min(.025,(z-S)*.32/S):z/S;uvs.push(u,v);return i};
 const tri=(a,b,c)=>{const p=a*3,q=b*3,r=c*3,det=(positions[q]-positions[p])*(positions[r+2]-positions[p+2])-(positions[q+2]-positions[p+2])*(positions[r]-positions[p]);if(!Number.isFinite(det)||Math.abs(det)<1e-8)throw Error('degenerate shoulder triangle');indices.push(a,...(det>0?[c,b]:[b,c]));};
 try{
 for(const side of order){const r=ranges[side];if(!r)continue;const start=positions.length/3,cols=depths.length;
  for(let i=r.first;i<=r.last;i++){const s=i===n?S:i*step;for(const d of depths){const [x,z]=point(side,s,d,S),y=heightAt(side,s,d);if(!Number.isFinite(y))return fail('invalid land height');vertex(x,y,z);}}
  for(let i=0;i<r.last-r.first;i++)for(let j=0;j<cols-1;j++){const a=start+i*cols+j,b=a+cols;tri(a,b,a+1);tri(a+1,b,b+1)}
  strips.push({side,...r,vertices:(r.last-r.first+1)*cols});
 }
 for(const [sx,sz,sideX,sideZ] of [[-1,-1,'west','north'],[-1,1,'west','south'],[1,-1,'east','north'],[1,1,'east','south']]){
  const cx=sx<0?0:S,cz=sz<0?0:S,rx=ranges[sideX],rz=ranges[sideZ];if(!rx||!rz||!(cz===0?rx.first===0:rx.last===n)||!(cx===0?rz.first===0:rz.last===n))continue;
  const start=positions.length/3,k=depths.length;
  for(const dz of depths)for(const dx of depths){const hx=heightAt(sideX,cz,dx),hz=heightAt(sideZ,cx,dz);const y=dx===0?hz:dz===0?hx:Math.max(dx,dz)===210?low:(dx*hx+dz*hz)/(dx+dz);if(!Number.isFinite(y))return fail('invalid corner');vertex(cx+sx*dx,y,cz+sz*dz);}
  for(let j=0;j<k-1;j++)for(let i=0;i<k-1;i++){const a=start+j*k+i,b=a+k;tri(a,b,a+1);tri(a+1,b,b+1)}corners.push({cx,cz,vertices:k*k});
 }
 }catch(e){return fail(String(e.message||e))}
 if(!indices.length||indices.length/3>maxTriangles)return fail('shoulder triangle budget');
 return {ok:true,positions,indices,uvs,strips,corners,heightAt,triangles:indices.length/3};
}
export function planVillageShoulderContact({positions,matrix,S,support,maxAdjustment=9}){
 const hold=reason=>({ok:false,reason});if(!positions?.length||positions.length%3||matrix?.length!==16||!Number.isFinite(S)||typeof support!=='function')return hold('invalid source');
 const P=[];let ymin=Infinity,xmin=Infinity,xmax=-Infinity,zmin=Infinity,zmax=-Infinity;
 for(let i=0;i<positions.length;i+=3){const q=mul(matrix,positions[i],positions[i+1],positions[i+2]);if(!q.every(Number.isFinite))return hold('nonfinite source');P.push(q);ymin=Math.min(ymin,q[1]);xmin=Math.min(xmin,q[0]);xmax=Math.max(xmax,q[0]);zmin=Math.min(zmin,q[2]);zmax=Math.max(zmax,q[2]);}
 const edge=xmax<=-4?'west':xmin>=S+4?'east':zmax<=-4?'north':zmin>=S+4?'south':null;if(!edge)return hold('partial playable footprint');
 const samples=[],seen=new Set();for(const [x,y,z] of P){if(y>ymin+.12)continue;const k=Math.round(x*100)+':'+Math.round(z*100);if(seen.has(k))continue;seen.add(k);const q=support(x,z);if(!q||q.mesh!=='exterior village continuous shoulder'||!Number.isFinite(q.y))return hold('missing continuous shoulder support');samples.push({x,z,y,ground:q.y,gap:y-q.y});}
 if(samples.length<4)return hold('insufficient bottom contacts');
 const min=Math.min(...samples.map(p=>p.gap)),max=Math.max(...samples.map(p=>p.gap));if(max-min>3)return hold('nonuniform shoulder footprint');
 const delta=-max-.15;if(Math.abs(delta)>maxAdjustment)return hold('excessive adjustment');const next=Array.from(matrix);next[13]+=delta;
 return {ok:true,edge,matrix:next,delta,contactCount:samples.length,minGapBefore:min,maxGapBefore:max,minGapAfter:min+delta,maxGapAfter:max+delta,samples:samples.slice(0,12)};
}
