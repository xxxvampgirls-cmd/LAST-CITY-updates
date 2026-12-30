// Source-only visual hollow-wall segmentation for the exact approved House3 lab asset.
// Replaces only original six-face plaster core; no new materials, textures or gameplay.
const SHA='ae749bac760953716964a91dbf358ac40938801b527d4287c9424e7ddf97d376';
const close=(a,b,t=1e-6)=>Math.abs(a-b)<=t;
const sub=(a,b)=>a.map((v,i)=>v-b[i]),dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],avg=a=>a[0].map((_,i)=>a.reduce((s,p)=>s+p[i],0)/a.length);
const key=n=>n.join(','),fail=s=>{throw Error('House3 hollow-wall source: '+s)};
const sides=['north','east','south','west'],normals=[[0,0,-1],[1,0,0],[0,0,1],[-1,0,0]],down=[0,-1,0],up=[0,1,0];
const point=(p,i)=>p.positions.slice(i*3,i*3+3).map((v,k)=>v+p.center[k]);
const cornerDistance=(a,b)=>Math.hypot(...a.center.map((x,k)=>Math.max(0,Math.abs(x-b.center[k])-(a.bounds[k]+b.bounds[k])*.5)));
const centerDistance=(a,b)=>Math.hypot(...a.center.map((x,i)=>x-b.center[i]));
function nearest(a,options){return [...options].sort((b,c)=>cornerDistance(a,b)-cornerDistance(a,c)||centerDistance(a,b)-centerDistance(a,c)||b.id.localeCompare(c.id))[0]}
function sourceCore(data){
 if(data?.sourceSha256!==SHA||!Array.isArray(data.parts)||data.parts.length!==141||data.materials?.length!==1||data.uvsPresent!==false)fail('exact asset/part contract');
 const w=data.parts.find(p=>p.id==='wall-0048');
 if(!w||w.subkind!=='plaster-core'||w.positions?.length!==72||w.normals?.length!==72||w.colors?.length!==96||w.indices?.length!==36||w.sourceFaces?.join(',')!=='48,49,50,51,52,53,54,55,56,57,58,59'||w.material!==0||w.uvs!==null)fail('core shape');
 const ps=Array.from({length:24},(_,i)=>point(w,i)),lo=ps[0].map((_,k)=>Math.min(...ps.map(v=>v[k]))),hi=ps[0].map((_,k)=>Math.max(...ps.map(v=>v[k])));
 if(ps.some(v=>v.some((q,i)=>!close(q,lo[i])&&!close(q,hi[i])))||!lo.every((v,i)=>close(v,[-2.15,.44,-2.05][i]))||!hi.every((v,i)=>close(v,[2.15,2.82,2.05][i])))fail('source wall envelope');
 const faceColor=new Map(),counts=new Map();
 for(let i=0;i<w.indices.length;i+=3){
  const ix=w.indices.slice(i,i+3),n=w.normals.slice(ix[0]*3,ix[0]*3+3),color=w.colors.slice(ix[0]*4,ix[0]*4+4),k=key(n),axis=n.findIndex(x=>Math.abs(x)===1);
  if(axis<0||n.filter(x=>x!==0).length!==1||color[3]!==1||!color.every(Number.isFinite)||ix.some(q=>w.normals.slice(q*3,q*3+3).join(',')!==k||w.colors.slice(q*4,q*4+4).some((v,c)=>v!==color[c])||!close(ps[q][axis],n[axis]>0?hi[axis]:lo[axis])))fail('source face color/normal planar contract');
  if(faceColor.has(k)&&faceColor.get(k).some((x,j)=>x!==color[j]))fail('per-face pigments differ');
  faceColor.set(k,color);counts.set(k,(counts.get(k)||0)+1);
 }
 if(counts.size!==6||[...counts.values()].some(x=>x!==2))fail('six original faces');
 return {w,lo,hi,faceColor};
}
function solid(id,subkind,verts,faces,defaults,sourceFaces=[]){
 const center=avg(verts),lo=verts[0].map((_,k)=>Math.min(...verts.map(v=>v[k]))),hi=verts[0].map((_,k)=>Math.max(...verts.map(v=>v[k]))),positions=[],indices=[],colors=[],normal=[];
 for(const f of faces){
  // Each face is quad. Shared seams are exact positions but duplicated flat normals/colors.
  const k=i=>verts[i].map(x=>Math.round(x*1e8)).join(','),diag=(a,b)=>[k(a),k(b)].sort().join('|');
  const [a,b,c,d]=f.i,triangles=diag(a,c)<diag(b,d)?[[a,b,c],[a,c,d]]:[[a,b,d],[b,c,d]];
  for(const idx0 of triangles){
   let vs=idx0.map(i=>verts[i]),n=cross(sub(vs[1],vs[0]),sub(vs[2],vs[0]));
   if(dot(n,sub(avg(vs),center))<0){vs=[vs[0],vs[2],vs[1]];n=n.map(x=>-x)}
   const l=Math.hypot(...n);if(l<1e-9)fail('degenerate cap');n=n.map(x=>x/l);
   if(f.exteriorNormal&&dot(n,f.exteriorNormal)<.999999)fail('exterior orientation');
   const flat=f.exteriorNormal||n;
   for(const p of vs){
    indices.push(positions.length/3);positions.push(...sub(p,center));normal.push(...flat);
    const a=f.color||defaults,grain=.86+.14*Math.sin(p[0]*13.2+p[1]*7.9+p[2]*11.1);
    colors.push(...(f.color?a:[a[0]*grain,a[1]*grain,a[2]*grain,1]));
   }
  }
 }
 return {id,kind:'wall',subkind,positions,indices,colors,normals:normal,center,bounds:hi.map((x,i)=>x-lo[i]),supports:[],anchored:false,material:0,uvs:null,sourceVertices:[],sourceFaces,sourceNegativeZeroPositionOffsets:[],generatedFrom:'wall-0048'};
}
function quad(i,color=null,exteriorNormal=null){return {i,color,exteriorNormal}}
export function splitHouseWalls(data,{thickness=.16}={}){
 if(!close(thickness,.16,1e-9))fail('unverified thickness');
 const {lo,hi,faceColor}=sourceCore(data),[x0,y0,z0]=lo,[x1,y1,z1]=hi,h=y1-y0;
 const outer=[[x0,z0],[x1,z0],[x1,z1],[x0,z1]],inner=[[x0+thickness,z0+thickness],[x1-thickness,z0+thickness],[x1-thickness,z1-thickness],[x0+thickness,z1-thickness]];
 const cy=[.48,.59,.43,.55].map(v=>y0+h*v),uLow=[.44,.58,.39,.55],uMid=[.54,.42,.51,.45],uHi=[.46,.53,.61,.40],midY=[.51,.47,.56,.50];
 const wallPanels=[];
 for(let s=0;s<4;s++){
  const n=normals[s],neighbor=(s+1)%4,coords=[
   [[0,y0],[uLow[s],y0],[1,y0]],
   [[0,cy[s]],[uMid[s],y0+h*midY[s]],[1,cy[neighbor]]],
   [[0,y1],[uHi[s],y1],[1,y1]]];
  const p=(ring,[u,y])=>[ring[s][0]*(1-u)+ring[neighbor][0]*u,y,ring[s][1]*(1-u)+ring[neighbor][1]*u];
  const color=faceColor.get(key(n)),interior=[color[0]*.63,color[1]*.58,color[2]*.51,1];
  for(let row=0;row<2;row++)for(let col=0;col<2;col++){
   const shape=[coords[row][col],coords[row][col+1],coords[row+1][col+1],coords[row+1][col]],v=[...shape.map(q=>p(outer,q)),...shape.map(q=>p(inner,q))];
   const faces=[quad([0,1,2,3],color,n),quad([4,7,6,5],interior)];
   for(let e=0;e<4;e++){const j=(e+1)%4;let c=null,n0=null;
    if(row===0&&e===0){c=faceColor.get(key(down));n0=down}
    if(row===1&&e===2){c=faceColor.get(key(up));n0=up}
    faces.push(quad([e,j,j+4,e+4],c,n0));
   }
   const out=solid('wall-panel-'+sides[s]+'-'+row+'-'+col,'wall-panel',v,faces,[color[0]*.50,color[1]*.43,color[2]*.33,1]);out.side=sides[s];out.row=row;out.column=col;wallPanels.push(out);
  }
 }
 // Only inner floor and ceiling plate span. Outer perimeter top/bottom ring is formed by actual wall chunks.
 function slab(top){
  const a=top?y1-.12:y0,b=top?y1:y0+.12,verts=[...inner.map(([x,z])=>[x,a,z]),...inner.map(([x,z])=>[x,b,z])],base=faceColor.get(key(top?up:down)),inside=[base[0]*.63,base[1]*.57,base[2]*.48,1],faces=[quad([0,1,2,3],top?inside:base,top?null:down),quad([4,7,6,5],top?base:inside,top?up:null)];
  for(let i=0;i<4;i++)faces.push(quad([i,(i+1)%4,(i+1)%4+4,i+4]));
  return solid(top?'wall-ceiling':'wall-floor',top?'wall-ceiling':'wall-floor',verts,faces,[base[0]*.5,base[1]*.44,base[2]*.35,1]);
 }
 const floor=slab(false),ceiling=slab(true),posts=data.parts.filter(p=>p.subkind==='post'),lintels=data.parts.filter(p=>p.subkind==='lintel');
 floor.supports=['foundation-0000'];floor.anchored=true;
 for(const p of wallPanels){
  if(p.row===0)p.supports=['foundation-0000'];
  else{const lower=wallPanels.find(q=>q.side===p.side&&q.column===p.column&&q.row===0);const post=nearest(p,posts);p.supports=[lower.id,post.id];}
 }
 ceiling.supports=['roof-0964',...wallPanels.filter(p=>p.row===1).map(p=>p.id)];
 const original=data.parts.filter(p=>p.id!=='wall-0048').map(p=>{
  const supports=(p.supports||[]).map(id=>id==='wall-0048'?nearest(p,wallPanels).id:id);
  // Facade details are removed with closest panel. Structural beam paths were already
  // physically independent of plaster; record nearest appropriate panel as visual relationship.
  const panel=(p.kind==='beam'||p.subkind==='facade-detail')?nearest(p,wallPanels):null;
  return {...p,supports,...(panel?{wallSection:panel.id}:{})};
 });
 const parts=[...original,...wallPanels,floor,ceiling];
 if(parts.length!==158||parts.some(p=>p.supports.includes('wall-0048')))fail('part count/source dependency');
 return {...data,schema:'LAST_CITY_HOUSE_SEGMENTS_WALL_V2',parts,wallFracture:{replaced:'wall-0048',partCount:18,wallPanels:16,thickness,ceilingThickness:.12,originalSourceTriangles:12,generatedTriangles:216,additionalTriangles:204,sourcePreserved:true}};
}
