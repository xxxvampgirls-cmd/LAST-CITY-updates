const stable=x=>Array.isArray(x)?x.map(stable):x&&typeof x==='object'?Object.fromEntries(Object.keys(x).sort().filter(k=>x[k]!==undefined&&typeof x[k]!=='function').map(k=>[k,stable(x[k])])):x;
const sourceFp=v=>{let a=2166136261,b=0x9e3779b9;const s=JSON.stringify(stable(v));for(const q of new TextEncoder().encode(s)){a=Math.imul(a^q,16777619)>>>0;b=Math.imul((b+q)^0x9e3779b9,2246822519)>>>0;}return [s.length,a.toString(16),b.toString(16)].join(':')};
const geometry=w=>({index:w.index,size:w.size,paths:w.paths,cross:w.cross,rocks:w.rocks,bush:w.bush,bases:w.bases.map(q=>[q.x,q.y,q.r??null,q.kind]),towers:w.towers.map(q=>[q.x,q.y,q.r??null,q.kind]),camps:w.camps.map(q=>[q.x,q.y,q.r??null,q.kind]),bosses:w.bosses.map(q=>[q.x,q.y,q.r??null,q.kind])});
export const sourceFingerprint=({layout,valley,world})=>sourceFp([layout,Array.from(valley.samples),valley.bridges,geometry(world)]);
export const SOURCE='784811:8e671760:cf3a0fbb';

const TOKENS=new Set(['0.23:1:0','0.23:1:1','0.23:1:2','0.77:1:0','0.77:1:1','0.77:1:2']);
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const fp=v=>{const s=JSON.stringify(v);let a=2166136261,b=0x9e3779b9;for(const q of new TextEncoder().encode(s)){a=Math.imul(a^q,16777619)>>>0;b=Math.imul((b+q)^0x9e3779b9,2246822519)>>>0;}return [s.length,a.toString(16),b.toString(16)].join(':')};
export const modelSignature=m=>fp([m.bounds,Array.from(m.positions),m.levels.map(x=>Array.from(x))]);
const EXPECT={grass:'5586:9d1d19d9:df60a519',crag:'63256:a911f9d0:98f8054'};
// Exact existing shorelineRiverGeometry interpolation (same rows, segment spacing,
// conservative vertex heights and triangle diagonal), only local two-cell reads.
export function waterSurfaceAt(v,x,z){
 const rows=[-38,-30,-22,-14,-7,0,7,14,22,30,38],dt=(v.S+150)/360,t=(x+z)/2,i=Math.floor((t+75)/dt);
 if(i<0||i>=360)return null;
 const u=(t+75)/dt-i,A=v.stream(dt*i-75),B=v.stream(dt*(i+1)-75),side=x-(A.x*(1-u)+B.x*u);
 const j=rows.findIndex((q,k)=>k<rows.length-1&&q<=side&&side<=rows[k+1]);if(j<0)return null;
 const f=(side-rows[j])/(rows[j+1]-rows[j]);
 function height(ii,jj){const off=rows[jj],rad=Math.max(jj?off-rows[jj-1]:0,jj+1<rows.length?rows[jj+1]-off:0)*.75;let h=-.85;
 for(const q of [-.75,0,.75]){const w=v.stream(dt*ii-75+dt*q);for(const r of [-rad,0,rad])h=Math.max(h,v.land(w.x+off+r,w.y-off-r)+.28)}return h}
 const a=height(i,j),b=height(i+1,j),c=height(i,j+1),d=height(i+1,j+1);return u+f<=1?a*(1-u-f)+b*u+c*f:d*(u+f-1)+b*(1-f)+c*(1-u);
}
function lowGaps(a,m,v,{reed=false,base=a.base}={}){
 const [[lx,ly,lz],[hx,hy,hz]]=m.bounds,h=hy-ly,span=Math.max(hx-lx,hz-lz),s=Math.min(a.height/h,a.r*2.08/span),sy=Math.min(a.height/h,s*1.34),co=Math.cos(a.angle),si=Math.sin(a.angle),cut=ly+h*.025,ratio=reed?.46:1;
 const tf=i=>{const x=(m.positions[i*3]-(lx+hx)/2)*s*ratio,z=(m.positions[i*3+2]-(lz+hz)/2)*s*ratio;return [a.x+x*co+z*si,base+(m.positions[i*3+1]-ly)*sy,a.y-x*si+z*co]};
 return {height:h*sy,levels:m.levels.map(ix=>{
  const low=new Set([...new Set(ix)].filter(i=>m.positions[i*3+1]<=cut)),points=[...low].map(tf),edges=new Set;
  for(let k=0;k<ix.length;k+=3)for(let j=0;j<3;j++){const i=ix[k+j],h=ix[k+(j+1)%3];if(i===h||!low.has(i)||!low.has(h))continue;const key=[Math.min(i,h),Math.max(i,h)].join(':');if(edges.has(key))continue;edges.add(key);const A=tf(i),B=tf(h),n=Math.ceil(Math.hypot(A[0]-B[0],A[2]-B[2])/2);for(let t=1;t<n;t++)points.push(A.map((x,k)=>x+(B[k]-x)*t/n));}
  const gaps=points.map(([x,y,z])=>y-v.land(x,z));return {count:gaps.length,min:Math.min(...gaps),max:Math.max(...gaps)};
 })};
}
export function planWetShoreContact(actual,pack,{enabled=false}={}){
 const hold=reason=>({ok:false,applied:false,reason,layout:actual.layout});
 if(!enabled)return {ok:true,applied:false,reason:'default-off',layout:actual.layout};
 try{if(sourceFingerprint(actual)!==SOURCE||Object.keys(EXPECT).some(k=>modelSignature(pack[k])!==EXPECT[k]))return hold('exact layout/terrain/pack mismatch');}catch{return hold('missing exact input');}
 const {layout,valley:v,world:w}=actual,rows=layout.filter(a=>TOKENS.has(a.shoreToken));
 if(rows.length!==6||rows.some(a=>a.base!==-1||!a.smartShore||!['crag','grass'].includes(a.asset)||Math.abs(v.bank(a.x,a.y))>=35||Math.min(...v.bridges.map(b=>Math.hypot(a.x-b.x,a.y-b.y)))<240))return hold('shore source roles or footprint drift');
 const hasExistingReeds=layout.some(a=>a.asset==='grass'&&a.shoreToken&&Math.hypot(a.x-v.bridges[1].x,a.y-v.bridges[1].y)<320);
 if(!hasExistingReeds)return hold('existing focal reed batch absent');
 const changed=new Map(),report=[];
 for(const a of rows){
  if(a.asset==='crag'&&v.battleground.coverage(a.x,a.y)>.42&&Math.abs(v.battleground.theme(a.x,a.y))>.14)return hold('source crag variant changed');
  const surface=waterSurfaceAt(v,a.x,a.y);if(!Number.isFinite(surface))return hold('missing existing water mesh '+a.shoreToken);
  const m=pack[a.asset],reed=a.asset==='grass',before=lowGaps(a,m,v),proposed=lowGaps(a,m,v,{reed}),drop=Math.max(0,Math.max(...proposed.levels.map(g=>g.min))+.04),base=a.base-drop,after=lowGaps(a,m,v,{reed,base});
  if(!Number.isFinite(drop)||drop>6||after.levels.some(q=>!q.count||q.min>.01||q.min<-3.5)||base+after.height-surface<1.25)return hold('contact envelope or above-water silhouette failed '+a.shoreToken);
  changed.set(a.shoreToken,{...a,base,...(reed?{shoreRootReed:true}:{})});
  report.push({token:a.shoreToken,asset:a.asset,x:a.x,z:a.y,before:before.levels,after:after.levels,baseBefore:a.base,baseAfter:base,waterSurface:surface,aboveWaterTop:base+after.height-surface,reed,drop});
 }
 return {ok:true,applied:true,layout:layout.map(q=>changed.get(q.shoreToken)||q),report,addedObjects:0,addedTriangles:0,addedMaterials:0,addedTextures:0,drawNote:'existing focal reed batch reused; can become visible in additional camera sector, no new batch; measured draws pending'};
}
