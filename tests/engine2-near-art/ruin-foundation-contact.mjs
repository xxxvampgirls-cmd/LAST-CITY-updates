// ARCHITECT-RUIN-02: one exact Sakura house. Static CPU raster and base-only
// visual vertex conformity, never modify authoritative terrain/collision or GLB.
import {edgeBandClear} from './nature-edge-band.mjs';
const TARGET={x:1322.2254839696195,y:914.641624241664},MAX=72;
const d=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),smooth=(a,b,x)=>{const q=clamp((x-a)/(b-a));return q*q*(3-2*q)};
const hash=(x,y)=>{let h=Math.imul(x,374761393)^Math.imul(y,668265263)^81721;h=Math.imul(h^(h>>>13),1274126177);return ((h^(h>>>16))>>>0)/4294967295};
const noise=(x,y)=>{const i=Math.floor(x),j=Math.floor(y),u=smooth(0,1,x-i),v=smooth(0,1,y-j);return (hash(i,j)*(1-u)+hash(i+1,j)*u)*(1-v)+(hash(i,j+1)*(1-u)+hash(i+1,j+1)*u)*v};
const basis=(model)=>{const angle=model.angle||13,halfX=(model.renderRadius||((model.authoredRadius??model.r)*1.04)),halfZ=halfX*3.95/4.45;return {angle,halfX,halfZ,c:Math.cos(angle),s:Math.sin(angle)}};
const world=(plan,u,z)=>({x:plan.x+plan.c*u+plan.s*z,y:plan.y-plan.s*u+plan.c*z});
const local=(plan,x,y)=>({u:(x-plan.x)*plan.c-(y-plan.y)*plan.s,z:(x-plan.x)*plan.s+(y-plan.y)*plan.c});
export function foundationContactProfile(v,model,opts={}){
 const p={...model,...basis(model),...opts};const baseY=opts.baseY??v.land(p.x,p.y)-.45,points=[];
 for(const u of [-p.halfX,0,p.halfX])for(const z of [-p.halfZ,0,p.halfZ]){const a=world(p,u,z),terrainY=v.land(a.x,a.y);points.push({...a,u,z,terrainY,gap:baseY-terrainY})}
 return {baseY,maxGap:Math.max(...points.map(q=>q.gap)),minGap:Math.min(...points.map(q=>q.gap)),points}
}
export function planRuinFoundationContact(w,v,model){
 if(!model||w.index!==undefined&&w.index!==0||w.size!==3000||d(model,TARGET)>.001||!['ruin','ruin-architect'].includes(model.asset??model.key))return null;
 const anchor=(w.rocks||[]).find(a=>d(a,TARGET)<.001);if(!anchor)return null;
 const p={x:model.x,y:model.y,...basis(model),maxRadius:MAX,
  // only this existing foundation footprint is exempt from ground-art guard.
  w:{...w,rocks:(w.rocks||[]).filter(a=>a!==anchor)},v,shards:[]};
 // Asymmetrical groups of chipped exposed stone near front and two lower
 // corners. Flat material flecks only; no repeated square slab ring.
 const shapes=[[-p.halfX-4,-13,7,3.8],[-p.halfX-8,-22,5.5,3.0],[-p.halfX-5,3,4.5,3.4],[-p.halfX-11,13,6,3],[-p.halfX+4,p.halfZ+5,7,3.5],[-p.halfX+13,p.halfZ+8,4.7,2.7],[-p.halfX-2,p.halfZ+3,4.1,2.6],[p.halfX-8,p.halfZ+5,5.7,2.9],[p.halfX+4,p.halfZ-3,6.1,3.8],[p.halfX+8,p.halfZ-13,4.5,2.8],[p.halfX-2,-p.halfZ-4,6.8,3.3],[p.halfX-14,-p.halfZ-8,4.6,2.7],[8,-p.halfZ-7,4.3,2.7],[-8,p.halfZ+11,5.4,3.2]];
 for(let i=0;i<shapes.length;i++){const [u,z,rx,ry]=shapes[i],q=world(p,u,z),r=Math.max(rx,ry);if(Math.hypot(u,z)+r>MAX||!groundSafe(p,q.x,q.y,r))continue;p.shards.push({u,z,rx,ry,r,angle:hash(i,7)*Math.PI,seed:Math.floor(hash(i,8)*1e6),...q})}
 p.bounds={minX:p.x-MAX,minY:p.y-MAX,maxX:p.x+MAX,maxY:p.y+MAX};
 return p
}
function groundSafe(plan,x,y,r=0){
 if(Math.hypot(x-plan.x,y-plan.y)+r>plan.maxRadius)return false;
 if(!edgeBandClear(plan.w,plan.v,{x,y,r}))return false;
 if(plan.v.bridges?.some(b=>Math.hypot(x-b.x,y-b.y)<116+r))return false;
 return !plan.w.river?.blocked?.(x,y)
}
const empty={alpha:0,contact:0,earth:0,moss:0,stone:0};
export function foundationField(plan,x,y,pixelRadius=0){
 if(!plan||!groundSafe(plan,x,y,pixelRadius))return empty;
 const {u,z}=local(plan,x,y),ax=Math.abs(u)-plan.halfX,az=Math.abs(z)-plan.halfZ;
 const sdf=Math.hypot(Math.max(ax,0),Math.max(az,0))+Math.min(Math.max(ax,az),0);
 const n=noise(u/11,z/11),fine=noise(u/2.6,z/2.6),broad=noise(u/27+7,z/22-2);
 // Natural taper follows foundation signed-distance field, but irregular
 // width and moss pockets avoid a dark uniformly rectangular platform.
 const ext=12+9*broad+5*n,outer=1-smooth(ext*.46,ext,sdf),inner=smooth(-9,-3,sdf);
 if(outer<.001||inner<.001)return empty;
 let chip=0;
 for(const q of plan.shards){const dx=u-q.u,dz=z-q.z,c=Math.cos(q.angle),s=Math.sin(q.angle),a=(dx*c+dz*s)/q.rx,b=(-dx*s+dz*c)/q.ry;const zf=Math.max(Math.abs(a)+Math.abs(b)*.25,Math.abs(b)+Math.abs(a)*.34);chip=Math.max(chip,1-smooth(.72,.98,zf+(fine-.5)*.12))}
 const contact=(1-smooth(-.3,6.4,Math.abs(sdf)))*inner*(.57+.25*n);
 const moss=outer*inner*smooth(.27,.72,broad*.57+n*.43)*(.54+.30*fine)*(1-chip*.80);
 const earth=inner*outer*(.44+.35*n);
 const stone=chip*outer*inner*(.68+.23*fine);
 const alpha=clamp(Math.max(contact*.74,earth*.69,moss*.79,stone*.94));
 return {alpha,contact,earth,moss,stone}
}
function atlasPixels(atlas,tiles){
 const c=document.createElement('canvas');c.width=96*tiles.length;c.height=96;const g=c.getContext('2d',{willReadFrequently:true}),w=atlas.naturalWidth||atlas.width,h=atlas.naturalHeight||atlas.height;
 for(let i=0;i<tiles.length;i++){const t=tiles[i],tw=w/4,th=h/2,x=t%4*tw,y=Math.floor(t/4)*th;g.drawImage(atlas,x+tw*.05,y+th*.05,tw*.90,th*.90,i*96,0,96,96)}
 return g.getImageData(0,0,c.width,96).data
}
function sample(tex,num,i,u,z,pitch){const cycle=a=>{const q=((a%2)+2)%2;return Math.floor(clamp(1-Math.abs(q-1),0,.999999)*96)},x=cycle(u/pitch+.13*i),y=cycle(z/pitch-.29*i),idx=(y*96*num+i*96+x)*4;return [tex[idx],tex[idx+1],tex[idx+2]]}
export function paintRuinFoundationContact(canvas,w,v,model,stoneAtlas,terrainAtlas){
 const start=performance.now(),plan=planRuinFoundationContact(w,v,model),emptyReport={paintedPixels:0,maxRadius:MAX,extraTextures:0,extraDraws:0,ms:0,shards:0};
 if(!plan||!canvas||!stoneAtlas||!terrainAtlas)return emptyReport;
 const g=canvas.getContext('2d',{willReadFrequently:true}),sx=canvas.width/w.size,sy=canvas.height/w.size;
 const ix=Math.max(0,Math.floor(plan.bounds.minX*sx)),iy=Math.max(0,Math.floor(plan.bounds.minY*sy)),width=Math.min(canvas.width-ix,Math.ceil(plan.bounds.maxX*sx)-ix),height=Math.min(canvas.height-iy,Math.ceil(plan.bounds.maxY*sy)-iy);
 const im=g.getImageData(ix,iy,width,height),data=im.data,terrain=atlasPixels(terrainAtlas,[2,1]),stone=atlasPixels(stoneAtlas,[3,4]),pixelR=.5*Math.hypot(1/sx,1/sy);let painted=0,maxChangedRadius=0;
 for(let j=0;j<height;j++)for(let i=0;i<width;i++){const x=(ix+i+.5)/sx,y=(iy+j+.5)/sy,f=foundationField(plan,x,y,pixelR);if(f.alpha<=.002)continue;const k=(j*width+i)*4,L=local(plan,x,y),u=L.u,z=L.z,
   e=sample(terrain,2,0,u,z,44),m=sample(terrain,2,1,u,z,31),a=sample(stone,2,noise(u/14,z/14)>.53?0:1,u,z,16);
   const old=[data[k],data[k+1],data[k+2]],tot=f.earth+f.moss+f.stone||1;
   const tint=[.98,1.04,.94],shadow=1-f.contact*.31;
   for(let c=0;c<3;c++){const rgb=(e[c]*f.earth+m[c]*f.moss*tint[c]+a[c]*f.stone)/tot;data[k+c]=Math.round(clamp(old[c]*(1-f.alpha)+rgb*shadow*f.alpha,0,255))}
   painted++;maxChangedRadius=Math.max(maxChangedRadius,Math.hypot(x-plan.x,y-plan.y)+pixelR)
 }
 g.putImageData(im,ix,iy);
 return {paintedPixels:painted,maxRadius:MAX,maxChangedRadius,bounds:plan.bounds,shards:plan.shards.length,patches:1,extraTextures:0,extraDraws:0,temporaryBytes:data.byteLength+terrain.byteLength+stone.byteLength,profile:foundationContactProfile(v,model),ms:performance.now()-start}
}
// Exact one-instance transform: Babylon's local X/Z map through matrix basis,
// then only bottom course y vertices may be extended down to real terrain.
// No indices, UVs, colors, horizontal positions or upper vertex values change.
export function conformFoundationData(data,matrix,v,{bottomY=0,epsilon=1e-6,embed=.65,maxDrop=32}={}){
 const p0=data.positions,report={changedVertices:0,maxDrop:0,maxGapBefore:0,maxGapAfter:0,untouchedUpper:0,uniqueXY:0,samples:[],rejected:0,edgeCount:0,edgeSamples:0,maxEdgeGapBefore:0,maxEdgeGapAfter:0,edgeRejected:0};
 if(!p0||!matrix||matrix.length!==16||!(matrix[5]>0)||!v?.land)return {data,report};
 const p=new Float32Array(p0),changed=new Set(),unique=new Set();
 for(let i=0;i<p.length;i+=3){if(Math.abs(p0[i+1]-bottomY)>epsilon){report.untouchedUpper++;continue}
  const x=p0[i],y=p0[i+1],z=p0[i+2],wx=matrix[0]*x+matrix[4]*y+matrix[8]*z+matrix[12],wz=matrix[2]*x+matrix[6]*y+matrix[10]*z+matrix[14],beforeY=matrix[1]*x+matrix[5]*y+matrix[9]*z+matrix[13],terrainY=v.land(wx,wz),gapBefore=beforeY-terrainY,target=terrainY-embed,drop=beforeY-target;
  if(!Number.isFinite(drop)||drop>maxDrop){report.rejected++;continue}
  if(drop>epsilon){p[i+1]=y-drop/matrix[5];changed.add(i/3)}
  const afterY=matrix[1]*x+matrix[5]*p[i+1]+matrix[9]*z+matrix[13],gapAfter=afterY-terrainY;
  report.maxDrop=Math.max(report.maxDrop,drop);report.maxGapBefore=Math.max(report.maxGapBefore,gapBefore);report.maxGapAfter=Math.max(report.maxGapAfter,gapAfter);unique.add(wx.toFixed(5)+','+wz.toFixed(5));report.samples.push({index:i/3,x:wx,z:wz,beforeY,terrainY,afterY,gapBefore,gapAfter})
 }

 // Coordinate-coincident bottom vertices appear independently in stone side
 // faces and underside faces. Propagate any edge underfill to ALL duplicates
 // so this correction cannot create hairline seams at authored material splits.
 const groups=new Map(),sampleByIndex=new Map();
 const xyKey=q=>q.x.toFixed(5)+','+q.z.toFixed(5);
 for(const q of report.samples){const key=xyKey(q);if(!groups.has(key))groups.set(key,[]);groups.get(key).push(q);sampleByIndex.set(q.index,q)}
 const edges=new Map();
 if(data.indices)for(let i=0;i<data.indices.length;i+=3){
  const abc=[data.indices[i],data.indices[i+1],data.indices[i+2]];
  for(let j=0;j<3;j++){const a=sampleByIndex.get(abc[j]),b=sampleByIndex.get(abc[(j+1)%3]);if(!a||!b)continue;const ka=xyKey(a),kb=xyKey(b);if(ka===kb)continue;const id=[ka,kb].sort().join(':');if(!edges.has(id))edges.set(id,{a,b,ka,kb})}
 }
 const extra=new Map(),step=4;
 for(const {a,b,ka,kb} of edges.values()){
  const n=Math.max(1,Math.ceil(Math.hypot(a.x-b.x,a.z-b.z)/step));let deficit=0;
  for(let i=0;i<=n;i++){const t=i/n,x=a.x+(b.x-a.x)*t,z=a.z+(b.z-a.z)*t,terrain=v.land(x,z),y=a.afterY+(b.afterY-a.afterY)*t;
   report.maxEdgeGapBefore=Math.max(report.maxEdgeGapBefore,y-terrain);deficit=Math.max(deficit,y-terrain+embed)
  }
  for(const key of [ka,kb])extra.set(key,Math.max(extra.get(key)||0,deficit))
 }
 for(const [key,amount] of extra){if(amount<=1e-5)continue;const group=groups.get(key),drop=group[0].beforeY-group[0].afterY+amount;
  if(drop>maxDrop){report.edgeRejected++;continue}
  for(const q of group){p[q.index*3+1]-=amount/matrix[5];q.afterY=matrix[5]*p[q.index*3+1]+matrix[1]*p[q.index*3]+matrix[9]*p[q.index*3+2]+matrix[13];q.gapAfter=q.afterY-q.terrainY;report.maxDrop=Math.max(report.maxDrop,q.beforeY-q.afterY);changed.add(q.index)}
 }
 for(const {a,b} of edges.values()){
  const n=Math.max(1,Math.ceil(Math.hypot(a.x-b.x,a.z-b.z)/step));report.edgeCount++;
  for(let i=0;i<=n;i++){const t=i/n,x=a.x+(b.x-a.x)*t,z=a.z+(b.z-a.z)*t,y=a.afterY+(b.afterY-a.afterY)*t;report.maxEdgeGapAfter=Math.max(report.maxEdgeGapAfter,y-v.land(x,z));report.edgeSamples++}
 }
 report.maxGapAfter=Math.max(0,...report.samples.map(q=>q.gapAfter));
 report.changedVertices=changed.size;report.uniqueXY=unique.size;
 if(!changed.size)return {data,report};
 // Recompute only affected facets. Preserve the source winding convention by
 // matching original geometric normal to authored orientation, and never
 // rewrite normals of unaffected upper/roof vertices.
 let normals=data.normals;
 if(normals&&data.indices){normals=new Float32Array(normals);const accum=new Map(),affected=new Set(),idx=data.indices;
  const cross=(a,b,c,arr)=>{const i=a*3,j=b*3,k=c*3,A=[arr[j]-arr[i],arr[j+1]-arr[i+1],arr[j+2]-arr[i+2]],C=[arr[k]-arr[i],arr[k+1]-arr[i+1],arr[k+2]-arr[i+2]];return [A[1]*C[2]-A[2]*C[1],A[2]*C[0]-A[0]*C[2],A[0]*C[1]-A[1]*C[0]]};
  for(let j=0;j<idx.length;j+=3){const a=idx[j],b=idx[j+1],c=idx[j+2];if(!changed.has(a)&&!changed.has(b)&&!changed.has(c))continue;
   const old=cross(a,b,c,p0),now=cross(a,b,c,p),dot=old.reduce((s,q,k)=>s+q*(data.normals[a*3+k]+data.normals[b*3+k]+data.normals[c*3+k]),0),sign=dot<0?-1:1;
   for(const i of [a,b,c]){affected.add(i);const prev=accum.get(i)||[0,0,0];accum.set(i,prev.map((q,k)=>q+now[k]*sign))}
  }
  for(const i of affected){const a=accum.get(i),length=Math.hypot(...a);if(length>1e-9)for(let k=0;k<3;k++)normals[i*3+k]=a[k]/length}
 }
 return {data:{...data,positions:p,normals},report}
}
