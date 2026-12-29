// NATURAL WORLD FINAL — one actual playable red-maple/pine grove.
// Original terrain and all authored strategic XZ/collision/nav remain exact.
import {edgeBandClear} from './nature-edge-band.mjs';
import {treeMatrix} from './tree-ground-integration.mjs';
export const NATURAL_FINAL_CENTER={x:2465,y:725};
export const NATURAL_FINAL_ANCHORS=[{x:2511.9500845322605,y:672.2633859153125,r:38},{x:2416.9500845322605,y:782.2633859153125,r:32}];
export const NATURAL_FINAL_VIEWS={overhead:{x:2465,y:725,zoom:.78},third:{x:2350,y:710,yaw:.1297025371559121,zoom:.78},reverse:{x:2580,y:770,yaw:-2.768604931789055,zoom:.78}};
const d=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),same=(a,b)=>d(a,b)<.001,key=a=>a.key??a.asset,rOf=a=>a.authoredRadius??a.r;
const isRock=a=>['crag','basalt','limestone'].includes(key(a))&&NATURAL_FINAL_ANCHORS.some(q=>d(a,q)<=q.r+1);
const isTree=a=>/^(maple|pine|sakura)/.test(key(a))&&d(a,NATURAL_FINAL_CENTER)<130&&NATURAL_FINAL_ANCHORS.some(q=>d(a,q)<q.r+10);
const near=(p,qs)=>qs.reduce((a,b)=>!a||d(p,b)<d(p,a)?b:a,null);
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)};
const hash=(x,y)=>{let h=Math.imul(x,374761393)^Math.imul(y,668265263)^193273;h=Math.imul(h^(h>>>13),1274126177);return ((h^(h>>>16))>>>0)/4294967295};
const noise=(x,y)=>{const i=Math.floor(x),j=Math.floor(y),u=smooth(0,1,x-i),v=smooth(0,1,y-j);return (hash(i,j)*(1-u)+hash(i+1,j)*u)*(1-v)+(hash(i,j+1)*(1-u)+hash(i+1,j+1)*u)*v};
const xyz=(m,p)=>[m[0]*p[0]+m[4]*p[1]+m[8]*p[2]+m[12],m[1]*p[0]+m[5]*p[1]+m[9]*p[2]+m[13],m[2]*p[0]+m[6]*p[1]+m[10]*p[2]+m[14]];
function bounds(p){const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];for(let i=0;i<p.length;i++){const k=i%3;lo[k]=Math.min(lo[k],p[i]);hi[k]=Math.max(hi[k],p[i])}return {lo,hi}}
const vertex=(p,i)=>[p[i*3],p[i*3+1],p[i*3+2]];
function contactSamples(data,m,v,rock,stoneSupport){
 const p=data.positions,n=data.normals,ix=data.indices||data.levels?.[0],{lo,hi}=bounds(p),cut=lo[1]+(hi[1]-lo[1])*(rock?.08:.035),samples=[],seen=new Set(),vertices=new Set(),edges=new Set();let missing=0;
 function add(lp,source){const q=xyz(m,lp),id=q.map(a=>a.toFixed(4)).join(':');if(seen.has(id))return;seen.add(id);const terrainY=v.land(q[0],q[2]),stoneY=stoneSupport?.(q[0],q[2]);if(!Number.isFinite(terrainY)){missing++;return}const supportY=Number.isFinite(stoneY)?Math.max(terrainY,stoneY):terrainY;samples.push({x:q[0],z:q[2],worldY:q[1],terrainY,stoneY:Number.isFinite(stoneY)?stoneY:null,supportY,terrainGap:q[1]-terrainY,gap:q[1]-supportY,source})}
 for(let i=0;i<p.length/3;i++)if(p[i*3+1]<=cut&&(!n||n[i*3+1]<-.1)){vertices.add(i);add(vertex(p,i),'vertex')}
 if(ix)for(let i=0;i<ix.length;i+=3)for(let j=0;j<3;j++){const a=ix[i+j],b=ix[i+(j+1)%3];if(!vertices.has(a)||!vertices.has(b))continue;const id=Math.min(a,b)+','+Math.max(a,b);if(edges.has(id))continue;edges.add(id);const A=vertex(p,a),B=vertex(p,b),x=xyz(m,A),y=xyz(m,B),k=Math.max(1,Math.ceil(Math.hypot(x[0]-y[0],x[2]-y[2])/4));for(let q=1;q<k;q++){const t=q/k;add(A.map((a,i)=>a+(B[i]-a)*t),'edge')}}
 return {samples,missing,renderHeight:(hi[1]-lo[1])*m[5],edgeCount:edges.size,vertexCount:vertices.size}
}
export function planNaturalContact(data,matrix,v,{rock=true,stoneSupport}={}){
 const before=contactSamples(data,matrix,v,rock,stoneSupport),gap=Math.max(0,...before.samples.map(a=>a.gap)),terrainGap=Math.max(0,...before.samples.map(a=>a.terrainGap)),cap=rock?Math.min(14.5,before.renderHeight*.34):Math.min(3.6,before.renderHeight*.075),needed=gap>.55?gap+.25:0;
 // A real underside datum, not a fixed center offset. Rocks may embed a
 // bounded lower course, trees only if entire small correction is safe.
 const sink=before.samples.length&&!before.missing?(rock?Math.min(cap,needed):needed<=cap?needed:0):0,m=Array.from(matrix);m[13]-=sink;
 const after=before.samples.map(a=>({...a,worldYAfter:a.worldY-sink,terrainGapAfter:a.terrainGap-sink,gapAfter:a.gap-sink})),maxGapAfter=Math.max(0,...after.map(a=>a.gapAfter)),maxTerrainGapAfter=Math.max(0,...after.map(a=>a.terrainGapAfter));
 return {matrix:m,report:{sink,required:needed,cap,maxGapBefore:gap,maxGapAfter,maxTerrainGapBefore:terrainGap,maxTerrainGapAfter,samples:after,missing:before.missing,vertexCount:before.vertexCount,edgeCount:before.edgeCount,rejected:!before.samples.length||before.missing>0||maxGapAfter>.65,unchangedXZ:true,unchangedIndices:true,unchangedUV:true}}
}
function triangles(data,m){
 const p=data.positions,i=data.indices||data.levels?.[0],arr=[];if(!i)return arr;
 for(let k=0;k<i.length;k+=3){const q=[i[k],i[k+1],i[k+2]].map(n=>xyz(m,vertex(p,n))),[a,b,c]=q,det=(b[2]-c[2])*(a[0]-c[0])+(c[0]-b[0])*(a[2]-c[2]);if(Math.abs(det)<1e-8)continue;arr.push({q,det,minX:Math.min(a[0],b[0],c[0]),maxX:Math.max(a[0],b[0],c[0]),minZ:Math.min(a[2],b[2],c[2]),maxZ:Math.max(a[2],b[2],c[2])})}return arr
}
function stoneHeight(ts,x,z){let best=null;for(const t of ts){if(x<t.minX||x>t.maxX||z<t.minZ||z>t.maxZ)continue;const [a,b,c]=t.q,u=((b[2]-c[2])*(x-c[0])+(c[0]-b[0])*(z-c[2]))/t.det,v=((c[2]-a[2])*(x-c[0])+(a[0]-c[0])*(z-c[2]))/t.det,w=1-u-v;if(Math.min(u,v,w)<-1e-6)continue;const y=u*a[1]+v*b[1]+w*c[1];if(best===null||y>best)best=y}return best}
// Read-only baseline and applied candidate use the SAME actual mesh/matrix
// support samples. Call directly after populate before first view culling.
export function auditNaturalWorldBatches(B,w,v,batches,{apply=false}={}){
 const rocks=[],trees=[],touched=new Set(),stoneBefore=[],stoneAfter=[];const records=[];
 for(const batch of batches){const p=batch.mesh.getVerticesData(B.VertexBuffer.PositionKind),normal=batch.mesh.getVerticesData(B.VertexBuffer.NormalKind),indices=batch.mesh.getIndices();if(!p?.length)continue;const data={positions:p,normals:normal,indices};
  for(let i=0;i<batch.items.length;i++){const a=batch.items[i],model={...a,key:batch.key.replace(/:.*$/,'')};if(!a.matrix?.length)continue;if(isRock(model))rocks.push({batch,a,i,data});else if(isTree(model))trees.push({batch,a,i,data})}
 }
 function update(q,result,role){const {batch,a,i}=q,m0=Array.from(a.matrix),m1=result.matrix;if(apply){a.naturalWorldFinal=true;a.naturalFinalRole=role;a.naturalFinalSourceX=a.x;a.naturalFinalSourceY=a.y;a.naturalFinalSourceR=a.r;a.naturalFinalSink=result.report.sink;
   if(result.report.sink>0){a.matrix=m1;if(Number.isFinite(a.renderGround))a.renderGround-=result.report.sink;if(batch.matrices?.length>i*16+15){batch.matrices.set(m1,i*16);touched.add(batch)}}}
  records.push({...result.report,role,key:batch.key,x:a.x,y:a.y,sourceR:a.r,originalMatrix:m0,proposedMatrix:m1,actualMatrix:apply?m1:m0,actualMaxGap:apply?result.report.maxGapAfter:result.report.maxGapBefore,actualMaxTerrainGap:apply?result.report.maxTerrainGapAfter:result.report.maxTerrainGapBefore,applied:apply})
 }
 for(const q of rocks){const result=planNaturalContact(q.data,q.a.matrix,v,{rock:true});stoneBefore.push(...triangles(q.data,q.a.matrix));stoneAfter.push(...triangles(q.data,apply?result.matrix:q.a.matrix));update(q,result,'bedrock-datum')}
 for(const q of trees){const result=planNaturalContact(q.data,q.a.matrix,v,{rock:false,stoneSupport:(x,z)=>stoneHeight(apply?stoneAfter:stoneBefore,x,z)});update(q,result,'root-datum')}
 for(const b of touched){b.mesh.thinInstanceBufferUpdated?.('matrix');b.mesh.thinInstanceRefreshBoundingInfo?.(true)}
 return {version:'natural-world-final-contact-v1',applied:apply,rockCount:rocks.length,treeCount:trees.length,records,extraDraws:0,extraTextures:0,changedMatrices:apply?records.filter(a=>a.sink>0).length:0,missing:records.reduce((s,a)=>s+a.missing,0),rejected:records.filter(a=>a.rejected).length}
}
// Existing strategic rocks are exempt ONLY from local raster pigment; all
// authored collidable data stays fixed and all plant moves use full guard.
function clearNaturalGround(w,v,p,r){if(d(p,NATURAL_FINAL_CENTER)+r>176)return false;const rocks=(w.rocks||[]).filter(a=>!NATURAL_FINAL_ANCHORS.some(q=>same(a,q)));return edgeBandClear({...w,rocks},v,{...p,r})}
function mark(p,r,rx,ry,angle,kind,seed){return {x:p.x,y:p.y,r,rx,ry,angle,kind,seed}}
export function planNaturalWorldFinal(w,v,layout,decor,art){
 const out={version:'natural-world-final-v1',center:NATURAL_FINAL_CENTER,anchors:NATURAL_FINAL_ANCHORS,layout:layout.slice(),decor:decor.slice(),changes:[],moved:0,patches:[],rocks:[],trees:[],sourcePlants:[]};
 if(w.size!==3000||w.index!==undefined&&w.index!==0||!NATURAL_FINAL_ANCHORS.every(q=>(w.rocks||[]).some(a=>same(q,a))))return out;
 const selectedRocks=layout.filter(isRock),selectedTrees=layout.filter(isTree);
 const patches=[];
 function add(p,r,ratio,angle,kind){while(r>=4&&!clearNaturalGround(w,v,p,r))r-=1;if(r<4)return;patches.push(mark(p,r,r,r*ratio,angle,kind,Math.round(p.x*71+p.y*31)))}
 const dataFor=a=>art[a.key??(isRock(a)?'basalt':a.asset)]?.data||art[a.key??(isRock(a)?'basalt':a.asset)];
 for(const a of [...selectedRocks,...selectedTrees]){const mesh=dataFor(a);if(!mesh?.positions)continue;const m=treeMatrix(v,a,mesh),rock=isRock(a),q=planNaturalContact(mesh,m,v,{rock}),samples=q.report.samples;
  const sorted=samples.slice().sort((a,b)=>Math.hypot(b.x-(m[12]),b.z-m[14])-Math.hypot(a.x-m[12],a.z-m[14])),chosen=[];
  for(const p of sorted){const x={x:p.x,y:p.z};if(chosen.some(a=>d(a,x)<(rock?10:5)))continue;if(Math.abs(p.terrainGapAfter??p.terrainGap)>10)continue;chosen.push(x);const ang=Math.atan2(x.y-a.y,x.x-a.x);add(x,rock?12:9,rock?.54:.48,ang,rock?'stone-contact':key(a).startsWith('pine')?'pine-litter':'maple-litter');if(chosen.length>=(rock?5:4))break}
  const r={key:key(a),x:a.x,y:a.y,r:rOf(a),plannedSink:q.report.sink,maxGapBefore:q.report.maxGapBefore,maxGapAfter:q.report.maxGapAfter,missing:q.report.missing,sourcePoints:chosen};
  if(rock)out.rocks.push(r);else out.trees.push(r)
 }
 // Re-seat only the 7 local otherwise-unused grass donor records in a connected
 // layered shoulder between the two actual outcrops, away from strategic lanes.
 const donors=decor.map((a,index)=>({...a,index})).filter(a=>key(a)==='grass'&&!a.integrated&&!a.gardenRole&&!a.village&&!a.treeComposition&&d(a,{x:2545,y:820})<34).sort((a,b)=>a.y-b.y||a.x-b.x);
 const fixed=decor.filter((_,i)=>!donors.some(a=>a.index===i)),used=[],grid=[];
 const center=NATURAL_FINAL_CENTER,rootTargets=out.trees.flatMap(q=>q.sourcePoints);
 for(let x=2372;x<=2556;x+=4)for(let y=632;y<=820;y+=4){const p={x,y};if(d(p,center)>130||!edgeBandClear(w,v,{...p,r:10}))continue;const root=near(p,rootTargets);if(!root)continue;grid.push({...p,rank:d(p,root)*.7+d(p,center)*.24})}
 for(let k=0;k<donors.length;k++){const a=donors[k],r=Math.min(rOf(a),k<3?9:12),opts=grid.filter(p=>edgeBandClear(w,v,{...p,r:r+2})&&fixed.every(q=>d(p,q)>(r+rOf(q))*.39)&&used.every(q=>d(p,q)>(r+q.r)*.49)&&(!used.length||used.some(q=>d(p,q)<(r+q.r)*1.2+7))).sort((p,q)=>p.rank-q.rank);
  if(!opts.length)continue;const p=opts[0],src=decor[a.index],b={...src,x:p.x,y:p.y,r,angle:Math.atan2(p.y-center.y,p.x-center.x),seed:p.x*.4+p.y*.25,integratedHeightScale:k<3?.67:.92,naturalWorldFinal:true,naturalFinalRole:'root-linked-understory',naturalFinalSourceX:src.x,naturalFinalSourceY:src.y,naturalFinalSourceR:rOf(src)};if(src.authoredRadius!==undefined)b.authoredRadius=r;
  out.decor[a.index]=b;used.push(b);out.changes.push({index:a.index,from:{x:src.x,y:src.y,r:rOf(src)},to:{x:p.x,y:p.y,r}});add(p,19,.68,b.angle,'understory')
 }
 // Original low authored flowers/grass around each real rock and tree are
 // retained XZ. Integrate their visible soil-to-root perimeter as a common
 // garden bed, not an additional geometry/platform.
 for(const p of layout.filter(q=>['grass','flower','bush','vermilion'].includes(key(q))&&d(q,center)<139)){out.sourcePlants.push({key:key(p),x:p.x,y:p.y,r:rOf(p)});add(p,16,.64,Math.atan2(p.y-center.y,p.x-center.x),key(p)==='flower'?'litter-flower':'understory')}
 out.patches=patches;out.moved=out.changes.length;return out
}
function atlasPixels(atlas,ids){const c=document.createElement('canvas');c.width=96*ids.length;c.height=96;const g=c.getContext('2d',{willReadFrequently:true}),w=(atlas.naturalWidth||atlas.width)/4,h=(atlas.naturalHeight||atlas.height)/2;ids.forEach((i,j)=>g.drawImage(atlas,i%4*w+w*.05,Math.floor(i/4)*h+h*.05,w*.9,h*.9,j*96,0,96,96));return g.getImageData(0,0,c.width,96).data}
function sample(tex,num,i,x,z,p){const f=x=>{const q=((x%2)+2)%2;return Math.floor(clamp(1-Math.abs(q-1),0,.999999)*96)},u=f(x/p+i*.13),v=f(z/p-i*.23),k=(v*96*num+i*96+u)*4;return [tex[k],tex[k+1],tex[k+2]]}
export function paintNaturalWorldFinal(canvas,w,v,plan,stoneAtlas,terrainAtlas){
 const start=performance.now(),empty={paintedPixels:0,maxRadius:176,extraTextures:0,extraDraws:0};if(!plan?.patches?.length||!stoneAtlas||!terrainAtlas)return empty;
 const g=canvas.getContext('2d',{willReadFrequently:true}),sx=canvas.width/w.size,sy=canvas.height/w.size,c=plan.center,ix=Math.max(0,Math.floor((c.x-176)*sx)),iy=Math.max(0,Math.floor((c.y-176)*sy)),width=Math.min(canvas.width-ix,Math.ceil((c.x+176)*sx)-ix),height=Math.min(canvas.height-iy,Math.ceil((c.y+176)*sy)-iy),im=g.getImageData(ix,iy,width,height),data=im.data,terrain=atlasPixels(terrainAtlas,[1,2,4]),stone=atlasPixels(stoneAtlas,[4,5]),px=.5*Math.hypot(1/sx,1/sy);let paintedPixels=0,maxChangedRadius=0;
 // Precompute bounded patch candidates in small world bins, then paint one
 // connected alpha field from actual source contacts rather than circular stamps.
 const bins=new Map,step=24;
 for(const p of plan.patches){for(let x=Math.floor((p.x-p.r)/step);x<=Math.floor((p.x+p.r)/step);x++)for(let y=Math.floor((p.y-p.r)/step);y<=Math.floor((p.y+p.r)/step);y++){const k=x+','+y;if(!bins.has(k))bins.set(k,[]);bins.get(k).push({...p,c:Math.cos(p.angle),s:Math.sin(p.angle)})}}
 for(let j=0;j<height;j++)for(let i=0;i<width;i++){const x=(ix+i+.5)/sx,y=(iy+j+.5)/sy,q={x,y},list=bins.get(Math.floor(x/step)+','+Math.floor(y/step));if(!list||!clearNaturalGround(w,v,q,px))continue;let bed=0,stoneW=0,litter=0,needle=0;
  const n=noise(x/8,y/8),fine=noise(x/2.5,y/2.5);
  for(const p of list){const dx=x-p.x,dy=y-p.y,u=(dx*p.c+dy*p.s)/p.rx,z=(-dx*p.s+dy*p.c)/p.ry,r=Math.hypot(u,z),a=1-smooth(.34,1,r+(n-.5)*.17);if(a<=0)continue;bed=Math.max(bed,a);if(p.kind==='stone-contact')stoneW=Math.max(stoneW,a*.62);else if(p.kind==='maple-litter'||p.kind==='litter-flower')litter=Math.max(litter,a);else if(p.kind==='pine-litter')needle=Math.max(needle,a)}
  if(bed<.001)continue;const k=(j*width+i)*4,mo=sample(terrain,3,0,x,y,28),soil=sample(terrain,3,1,x,y,36),grit=sample(terrain,3,2,x,y,21),rock=sample(stone,2,n>.48?0:1,x,y,18),wStone=stoneW*(.42+.38*fine),wMoss=(1-wStone)*(.6+.25*n),wSoil=(1-wStone-wMoss)*(.45+.4*fine),wGrit=Math.max(0,1-wStone-wMoss-wSoil);
  const leaf=(litter>0.3&&noise(x/2.2+17,y/1.4)>.85)?litter*.72:0,need=(needle>.25&&noise(x/1.4,y/3.8+18)>.88)?needle*.65:0,leafColor=[151,82,42],needleColor=[112,96,57],alpha=bed*(.63+.20*fine);
  for(let ch=0;ch<3;ch++){let value=mo[ch]*wMoss+soil[ch]*wSoil+grit[ch]*wGrit+rock[ch]*wStone;value=value*(1-leaf)+leafColor[ch]*leaf;value=value*(1-need)+needleColor[ch]*need;data[k+ch]=Math.round(clamp(data[k+ch]*(1-alpha)+value*alpha,0,255))}
  paintedPixels++;maxChangedRadius=Math.max(maxChangedRadius,d(q,c)+px)
 }
 g.putImageData(im,ix,iy);return {version:plan.version,paintedPixels,maxRadius:176,maxChangedRadius,patches:plan.patches.length,temporaryBytes:data.byteLength+terrain.byteLength+stone.byteLength,ms:performance.now()-start,extraTextures:0,extraDraws:0}
}
