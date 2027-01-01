// One existing plasmabeast reactor support ensemble and exact opposite half.
// Original 9 camp-arc props become 7 at spawn + 2 relocated on same camp's
// distant reactor mound. No other donor, source shape/angles/material variant kept.
const stable=x=>Array.isArray(x)?x.map(stable):x&&typeof x==='object'?Object.fromEntries(Object.keys(x).sort().filter(k=>x[k]!==undefined&&typeof x[k]!=='function').map(k=>[k,stable(x[k])])):x;
const hash=v=>{const s=JSON.stringify(stable(v));let a=2166136261,b=0x9e3779b9;for(const q of new TextEncoder().encode(s)){a=Math.imul(a^q,16777619)>>>0;b=Math.imul((b+q)^0x9e3779b9,2246822519)>>>0;}return [s.length,a.toString(16),b.toString(16)].join(':')};
const shape=w=>({index:w.index,size:w.size,paths:w.paths,cross:w.cross,rocks:w.rocks,bush:w.bush,bases:w.bases.map(q=>[q.x,q.y,q.r??null,q.kind]),towers:w.towers.map(q=>[q.x,q.y,q.r??null,q.kind]),camps:w.camps.map(q=>[q.x,q.y,q.r??null,q.kind]),bosses:w.bosses.map(q=>[q.x,q.y,q.r??null,q.kind])});
export const SOURCE='784811:8e671760:cf3a0fbb';
export const fingerprint=({layout,valley,world})=>hash([layout,Array.from(valley.samples),valley.bridges,shape(world)]);
const SITES=[{id:'west',camp:[830,712],anchor:[902,537],donors:[1083,1084],targets:[[970,560],[985,550]]},{id:'mirror',camp:[2170,2288],anchor:[2098,2463],donors:[1092,1093],targets:[[2030,2440],[2015,2450]]}];
const D=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),seg=(p,a,b)=>{let dx=b.x-a.x,dy=b.y-a.y,t=Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.y-a.y)*dy)/(dx*dx+dy*dy||1)));return Math.hypot(p.x-a.x-t*dx,p.y-a.y-t*dy)},nearest=(p,ls)=>Math.min(...ls.flatMap(l=>l.slice(1).map((b,i)=>seg(p,l[i],b))));
const modelSig=m=>hash([m.bounds,Array.from(m.positions),m.levels.map(x=>Array.from(x))]);
const MODELS={crag:'63256:a911f9d0:98f8054',flower:'8962:b06e8aeb:80a0aa8f'};
function rootContact(a,m,v,x,z){
 const [[lx,ly,lz],[hx,hy,hz]]=m.bounds,h=hy-ly,span=Math.max(hx-lx,hz-lz),s=Math.min(a.height/h,a.r*2.08/span),sy=Math.min(a.height/h,s*1.34),co=Math.cos(a.angle),si=Math.sin(a.angle),cx=(lx+hx)*.5*s,cz=(lz+hz)*.5*s,base=v.land(x,z)-.45,cut=ly+h*.025;
 const tf=i=>{const u=(m.positions[i*3]-(lx+hx)/2)*s,t=(m.positions[i*3+2]-(lz+hz)/2)*s;return [x+u*co+t*si,base+(m.positions[i*3+1]-ly)*sy,z-u*si+t*co]};
 return {base,height:sy*h,levels:m.levels.map(ix=>{const low=new Set([...new Set(ix)].filter(i=>m.positions[i*3+1]<=cut)),pts=[...low].map(tf),edges=new Set;
 for(let i=0;i<ix.length;i+=3)for(let j=0;j<3;j++){const a=ix[i+j],b=ix[i+(j+1)%3],key=[Math.min(a,b),Math.max(a,b)].join(':');if(a===b||!low.has(a)||!low.has(b)||edges.has(key))continue;edges.add(key);const A=tf(a),B=tf(b),n=Math.ceil(Math.hypot(A[0]-B[0],A[2]-B[2])/2);for(let j=1;j<n;j++)pts.push(A.map((q,k)=>q+(B[k]-q)*j/n));}
 const gaps=pts.map(([x,y,z])=>y-v.land(x,z));return {count:gaps.length,min:Math.min(...gaps),max:Math.max(...gaps)};})};
}
export function planReactorEnsemble(actual,pack,{enabled=false,reactors=null}={}){
 const hold=reason=>({ok:false,applied:false,reason,layout:actual.layout});
 if(!enabled)return {ok:true,applied:false,reason:'default-off',layout:actual.layout};
 try{if(fingerprint(actual)!==SOURCE||Object.keys(MODELS).some(k=>modelSig(pack[k])!==MODELS[k]))return hold('exact layout/terrain/model drift');}catch{return hold('missing exact input')}
 const {layout,world:w,valley:v}=actual,donorSet=new Set(SITES.flatMap(s=>s.donors)),replacements=new Map(),report=[];
 for(const s of SITES){
  const camp=w.camps.find(q=>q.x===s.camp[0]&&q.y===s.camp[1]&&q.species==='plasmabeast'),anchor=w.rocks.find(q=>q.x===s.anchor[0]&&q.y===s.anchor[1]&&q.r===42&&q.zone==='ruins');
  if(!camp||!anchor||reactors&&reactors.get(camp)!==anchor)return hold('exact reactor strategic source absent');
  const front=Math.atan2(1500-camp.y,1500-camp.x);
  for(let k=0;k<2;k++){
   const i=s.donors[k],a=layout[i],j=6+k,ang=front+Math.PI+(j-4)*.42,dist=68+(j%2)*10,source={x:camp.x+Math.cos(ang)*dist,y:camp.y+Math.sin(ang)*dist},[x,z]=s.targets[k],p={x,y:z};
   if(a.asset!==['crag','flower'][k]||a.r!==11||a.height!==19||D(a,source)>1e-9||a.base!=null||a.shoreToken||a.decorative||a.integrated||a.westGardenRecipe)return hold('own-camp rear arc source drift');
   const clearance={road:nearest(p,w.paths),cross:nearest(p,w.cross),river:Math.abs(v.bank(x,z)),rock:Math.min(...w.rocks.map(q=>D(p,q)-q.r)),cover:Math.min(...w.bush.map(q=>D(p,q)-q.r)),camp:Math.min(...w.camps.map(q=>D(p,q))),other:Math.min(...layout.filter((q,i)=>!donorSet.has(i)).map(q=>D(p,q)-q.r)),anchor:D(p,anchor)};
   if(clearance.road<86||clearance.cross<42||clearance.river<70||clearance.rock<22||clearance.cover<24||clearance.camp<85||clearance.other<18||clearance.anchor<64||clearance.anchor>86)return hold('clearance failed '+i);
   const root=rootContact(a,pack[a.asset],v,x,z);if(root.levels.some(q=>!q.count||q.min>.05||q.min<(k?-3:-4.5)))return hold('all-LOD root contact failed '+i);
   replacements.set(i,{...a,x,y:z,reactorEnsembleSourceX:a.x,reactorEnsembleSourceY:a.y});
   report.push({site:s.id,index:i,asset:a.asset,from:[a.x,a.y],to:[x,z],clearance,root,sourceCamp:[camp.x,camp.y],strategicAnchor:[anchor.x,anchor.y,anchor.r]});
  }
 }
 return {ok:true,applied:true,layout:layout.map((q,i)=>replacements.get(i)||q),report,changed:4,addedObjects:0,addedTriangles:0,addedMaterials:0,addedTextures:0,scope:'same camp rear arc props, source variant retained; native art gate'};
}

// Compose onto currently selected wet render layout without losing its edits;
// exact four original source donor rows must still be present, otherwise hold.
export function overlayReactorEnsemble(renderLayout,plan){
 if(!plan?.ok||!plan.applied)return {ok:false,applied:false,reason:'reactor plan rejected',layout:renderLayout};
 const map=new Map(plan.report.map(q=>[q.index,q]));
 for(const [i,q] of map){const a=renderLayout[i],b=plan.layout[i];if(!a||a.asset!==q.asset||a.x!==q.from[0]||a.y!==q.from[1]||a.r!==b.r||a.height!==b.height||a.angle!==b.angle||a.seed!==b.seed||a.base!=null)return {ok:false,applied:false,reason:'render overlay donor mismatch',layout:renderLayout};}
 return {ok:true,applied:true,layout:renderLayout.map((a,i)=>map.has(i)?{...a,x:plan.layout[i].x,y:plan.layout[i].y,reactorEnsembleSourceX:a.x,reactorEnsembleSourceY:a.y}:a)};
}
