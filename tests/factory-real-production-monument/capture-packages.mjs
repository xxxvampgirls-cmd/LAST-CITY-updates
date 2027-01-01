// Geometry.getVerticesData may expose either authoring JS numbers or the packed
// float32 upload. Compare the exact GPU numeric representation on BOTH sides.
// Indices remain strict integers; no spatial tolerance is introduced.
export function streamWitness(actual,expected,integer=false){
 const a=Array.from(actual||[]),b=Array.from(expected||[]),f=integer?x=>x:Math.fround;
 let mismatch=0,rawVsPacked=0,firstMismatch=null;
 for(let i=0;i<Math.min(a.length,b.length);i++){
  if(a[i]!==f(b[i])&&f(a[i])===f(b[i]))rawVsPacked++;
  if(!Number.isFinite(a[i])||!Number.isFinite(b[i])||(integer&&(!Number.isInteger(a[i])||!Number.isInteger(b[i])))||!Object.is(f(a[i]),f(b[i]))){mismatch++;if(!firstMismatch)firstMismatch={i,actual:a[i],expected:b[i],actualPacked:f(a[i]),expectedPacked:f(b[i])};}
 }
 return {equal:a.length===b.length&&a.length>0&&mismatch===0,actualLength:a.length,expectedLength:b.length,mismatch,rawVsPacked,firstMismatch};
}
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const first={x:557.8224650977588,y:1827.4645879417076},mirror={x:2442.177534902241,y:1172.5354120582924},px=404.3472537,py=1960.9476475;
const yaw=Math.atan2(first.y-py,first.x-px);
export const SITES=[{id:'scarab-monument-west',x:px,y:py,yaw,pitch:8,zoom:.78,anchor:first},{id:'scarab-monument-east',x:3000-px,y:3000-py,yaw:yaw-Math.PI,pitch:8,zoom:.78,anchor:mirror}];
const sceneToggle=(p,on)=>p.evaluate(on=>{const B=window.BABYLON,c=document.getElementById('artScene'),ss=(B.Engine.Instances||B.EngineStore.Instances).flatMap(e=>e.scenes).filter(s=>!s.isDisposed&&s.activeCamera&&s.getEngine().getRenderingCanvas()===c);if(ss.length!==1||typeof ss[0].animationsEnabled!=='boolean')throw Error('actual animation scene not unique');const s=ss[0],before=s.animationsEnabled;if(on!==null)s.animationsEnabled=on;return {before,after:s.animationsEnabled}},on);
async function collect(p,pass){return p.evaluate(async({pass,anchors,streamWitnessSource})=>{
 const streamWitness=(new Function('return ('+streamWitnessSource+')'))();
 if(!inMatch||over||assetLoading||!alive(player))throw Error('live match required');
 const B=window.BABYLON,c=document.getElementById('artScene'),ss=(B.Engine.Instances||B.EngineStore.Instances).flatMap(e=>e.scenes).filter(s=>!s.isDisposed&&s.activeCamera&&s.getEngine().getRenderingCanvas()===c);if(ss.length!==1)throw Error('actual scene ambiguity');
 const scene=ss[0],w=worldForRender(),params=new URLSearchParams(location.search);
 const {scarabRuinAnchors,buildScarabRuins}=await import('/classic-scarab-ruins-normal.mjs?v=1');
 const {livingCampEntrance}=await import('/classic-living-camps.mjs?v=1');
 const {tintScarabGeometry}=await import('/precinct-composition.mjs?v=1');
 const actualHeight=(x,z)=>modernRenderer.height(x,z);
 const marks=scarabRuinAnchors(w),stock= params.get('nature2')==='1'&&params.get('worldArt')==='B'&&params.get('precinctArt')==='C',tint=params.get('nature2')==='1'&&params.get('worldArt')==='B'&&['B','C'].includes(params.get('precinctArt'));
 if(w.index!==0||w.size!==3000||marks.size!==2||params.get('scarabMonumentGround')!==(pass==='B'?'1':'0'))throw Error('actual mirror/flag source mismatch');
 const list=[...(w.camps||[]),...(w.bosses||[])].filter(z=>Number.isFinite((z.home||z).x)&&Number.isFinite((z.home||z).y));
 const md=new Map([...marks].map(([actor,a])=>[actor.owner,{actor,a}]));
 if(md.size!==2)throw Error('actual owner pairs missing');
 const identity=m=>Array.from(m.getWorldMatrix().m).every((x,i)=>x===([0,5,10,15].includes(i)?1:0));
 const bytes=async (a,int=false)=>{const typed=int?Uint32Array.from(a):Float32Array.from(a);return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',typed))).map(x=>x.toString(16).padStart(2,'0')).join('');};
 const read=m=>({positions:Array.from(m.getVerticesData(B.VertexBuffer.PositionKind)||[]),normals:Array.from(m.getVerticesData(B.VertexBuffer.NormalKind)||[]),colors:Array.from(m.getVerticesData(B.VertexBuffer.ColorKind)||[]),indices:Array.from(m.getIndices()||[])});
 const attrs=m=>{const g=m.geometry??m.sourceMesh?.geometry;if(!g)throw Error('actual geometry owner missing');const a=typeof g.getVertexBuffers==='function'?Object.keys(g.getVertexBuffers()).sort():null,b=typeof g.getVerticesDataKinds==='function'?g.getVerticesDataKinds().slice().sort():null;if(a&&b&&JSON.stringify(a)!==JSON.stringify(b))throw Error('actual vertex data API mismatch');const k=a??b;if(!k)throw Error('actual attributes unavailable');return k;};
 const native=(m,g)=>{
  const data=read(m),attributes=attrs(m),geometry=m.geometry,owner=geometry?.meshes?.length===1&&geometry.meshes[0]===m;
  const streams=Object.fromEntries(Object.keys(g).map(k=>[k,streamWitness(data[k],g[k],k==='indices')]));
  const checks={identity:identity(m),notPickable:m.isPickable===false,noCollision:m.checkCollisions===false,attributes:attributes.join(',')==='color,normal,position',singleGeometryOwner:owner===true,streams:Object.values(streams).every(x=>x.equal)};
  return {ok:Object.values(checks).every(Boolean),checks,attributes,streams,actualTriangleCount:m.getTotalIndices()/3,sourceTriangleCount:g.indices.length/3};
 };
 const meshRecord=async(m)=>{const g=read(m);return {name:m.name,material:m.material?.name,materialType:m.material?.getClassName(),texture:m.material?.diffuseTexture?.name??null,attrs:attrs(m),matrix:Array.from(m.getWorldMatrix().m),pickable:m.isPickable,collision:m.checkCollisions,receiveShadows:m.receiveShadows,vertices:m.getTotalVertices(),indices:m.getTotalIndices(),positionsSHA:await bytes(g.positions),normalsSHA:await bytes(g.normals),colorsSHA:await bytes(g.colors),indicesSHA:await bytes(g.indices,true)};};
 // Actual authored garden sector vertex/index data. These are the rendered terrain triangles,
 // not only valley.height or an invented flat plane. Limit scans to sectors within anchor support.
 const sectors=scene.meshes.filter(m=>/^garden sector |^garden paths$/.test(m.name)&&m.material?.name==='moss / limestone');
 if(!sectors.length||sectors.some(m=>!identity(m)))throw Error('actual garden terrain binding absent');
 const terrain=[];
 for(const m of sectors){const box=m.getBoundingInfo().boundingBox,near=anchors.some(a=>a.x>=box.minimumWorld.x-65&&a.x<=box.maximumWorld.x+65&&a.y>=box.minimumWorld.z-65&&a.y<=box.maximumWorld.z+65);if(!near)continue;
  const P=Array.from(m.getVerticesData(B.VertexBuffer.PositionKind)),I=Array.from(m.getIndices());terrain.push({name:m.name,P,I,record:{name:m.name,vertices:P.length/3,indices:I.length,positionsSHA:await bytes(P),indicesSHA:await bytes(I,true),material:m.material.name,texture:m.material.diffuseTexture?.name}});}
 const groups=[];
 for(const owner of [0,1]){
  const q=md.get(owner),a=q?.a,z=q?.actor,decl=anchors[owner];if(!a||a.r!==38||a.zone!=='bamboo'||Math.hypot(a.x-decl.x,a.y-decl.y)>1e-7)throw Error('exact actual anchor mismatch '+owner);
  const slot=list.indexOf(z),details=scene.meshes.filter(m=>m.name==='camp trim scarab '+slot),floor=scene.meshes.filter(m=>m.name==='camp floor scarab '+slot);
  if(slot<0||details.length!==1||floor.length!==1)throw Error('actual native scarab batches missing owner '+owner);
  const name=details[0].name,opts={anchor:a,height:actualHeight,entryAngle:livingCampEntrance(w,z)},A=buildScarabRuins(z,{...opts,outwardNormals:stock,groundedMonument:false}),C=buildScarabRuins(z,{...opts,outwardNormals:true,groundedMonument:true});
  if(tint){A.details=tintScarabGeometry(A.details,a,actualHeight,'B');C.details=tintScarabGeometry(C.details,a,actualHeight,'B');}
  const want=pass==='B'?C:A,got=read(details[0]),changes=[];
  for(let i=0;i<A.details.positions.length;i++)if(Math.fround(A.details.positions[i])!==Math.fround(C.details.positions[i]))changes.push(i);
  if(changes.length!==8||changes.some(i=>i%3!==1||C.details.positions[i]>A.details.positions[i]))throw Error('actual source footing scope not exactly eight lower Y values');
  const unique=new Map();for(const i of changes){const P=got.positions.slice(i-1,i+2);unique.set([P[0],P[2]].join(','),P);}
  if(unique.size!==4)throw Error('actual native four footprint corners missing');
  const corners=[...unique.values()],triangles=[];
  // Only triangles intersecting the anchor's footing rectangle; actual mesh source preserved.
  const xmin=Math.min(...corners.map(p=>p[0]))-1,xmax=Math.max(...corners.map(p=>p[0]))+1,zmin=Math.min(...corners.map(p=>p[2]))-1,zmax=Math.max(...corners.map(p=>p[2]))+1;
  for(const m of terrain)for(let i=0;i<m.I.length;i+=3){const v=m.I.slice(i,i+3).map(k=>m.P.slice(3*k,3*k+3));if(Math.min(...v.map(p=>p[0]))>xmax||Math.max(...v.map(p=>p[0]))<xmin||Math.min(...v.map(p=>p[2]))>zmax||Math.max(...v.map(p=>p[2]))<zmin)continue;triangles.push(v);}
  const floorAt=(x,y)=>{const vals=[];for(const [a,b,c] of triangles){const den=(b[2]-c[2])*(a[0]-c[0])+(c[0]-b[0])*(a[2]-c[2]);if(Math.abs(den)<1e-9)continue;
    const u=((b[2]-c[2])*(x-c[0])+(c[0]-b[0])*(y-c[2]))/den,v=((c[2]-a[2])*(x-c[0])+(a[0]-c[0])*(y-c[2]))/den,t=1-u-v;if(Math.min(u,v,t)>=-1e-7)vals.push(u*a[1]+v*b[1]+t*c[1]);}
    if(!vals.length||Math.max(...vals)-Math.min(...vals)>1e-3)throw Error('actual garden mesh floor unknown/discontinuous');return vals[0];};
  const contact=[];let edges=0;
  for(let i=0;i<4;i++)for(let j=i+1;j<4;j++){const a=corners[i],b=corners[j];if(Math.hypot(a[0]-b[0],a[2]-b[2])>46)continue;edges++;
   for(let k=0;k<=64;k++){const t=k/64,x=a[0]+(b[0]-a[0])*t,y=a[1]+(b[1]-a[1])*t,z=a[2]+(b[2]-a[2])*t,ny=floorAt(x,z),sy=actualHeight(x,z);if(!Number.isFinite(sy))throw Error('actual renderer height invalid');contact.push({x,z,y,sourceFloor:sy,nativeFloor:ny,nativeGap:y-ny,sourceGap:y-sy});}}
  if(edges!==4||contact.length!==260)throw Error('actual four footing sides not witnessed');
  const trimWitness=native(details[0],want.details),floorWitness=native(floor[0],want.floor);
  groups.push({owner,anchor:{x:a.x,y:a.y,r:a.r,zone:a.zone},slot,actor:{home:z.home??null,x:z.x,y:z.y,owner:z.owner,species:z.species},detail:await meshRecord(details[0]),floor:await meshRecord(floor[0]),nativeExact:trimWitness.ok&&floorWitness.ok,trimWitness,floorWitness,expectedTriangles:want.details.indices.length/3,changes,changeY:changes.map(i=>[i,Math.fround(A.details.positions[i]),Math.fround(C.details.positions[i]),got.positions[i]]),upperSHA:await bytes(got.positions.filter((_,i)=>!changes.includes(i))),xzSHA:await bytes(got.positions.filter((_,i)=>i%3!==1)),contact,maxNativeGap:Math.max(...contact.map(x=>x.nativeGap)),maxSourceGap:Math.max(...contact.map(x=>x.sourceGap))});
 }
 const nav=[];for(let x=100;x<=2900;x+=100)for(let y=100;y<=2900;y+=100)nav.push([free(x,y,heroRadius(player)),!!inCover({x,y})]);
 return{ok:groups.every(g=>g.nativeExact&&g.expectedTriangles===640),groups,terrain:terrain.map(x=>x.record),nav,heroRadius:heroRadius(player),rocks:w.rocks.map(z=>[z.x,z.y,z.r,z.zone]),footprints:window.classicFootprints,resources:{materials:scene.materials.length,meshes:scene.meshes.length,textures:scene.textures.length,lights:scene.lights.length},stock,tint}; 
 },{pass,anchors:[first,mirror],streamWitnessSource:streamWitness.toString()});}
export async function capturePackages(p,dir,commit,capture,checkpoints,pass,report,save){report.captureErrors={};try{
 const old=await sceneToggle(p,null);if(old.before!==true)throw Error('actual animation initial state drift');
 const before=await collect(p,pass);
 report.monumentWitness={before};save();
 if(!before.ok)throw Error('actual scarab geometry does not match exact source; detailed native stream witness saved');
 const groups=[],groupErrors=[];
 try{
  for(const site of SITES)for(const [phase,clock,third] of [['day',150,true],['night',390,false]]){
   try{
    const lanes=[pass+'0',pass+'1'].map(id=>({id,apply:()=>sceneToggle(p,false)}));
    const scoped=(page,d,label,checkpoint,c)=>capture(page,d,label,{...checkpoint,monumentAnchor:site.anchor,monumentMesh:before.groups[site.id.endsWith('west')?0:1].detail.name},c);
    const frames=await checkpoints(p,dir,commit,scoped,{sites:[site],modes:[third],phases:[[phase,clock]],lanes});groups.push({site:site.id,phase,frames});
   }catch(e){groupErrors.push({site:site.id,phase,error:String(e.stack||e)});}finally{await sceneToggle(p,true);}
  }
 }finally{await sceneToggle(p,old.before);}
 const after=await collect(p,pass);
 report.monumentWitness.after=after;
 report.monument={before,after,groups,groupErrors,restored:(await sceneToggle(p,null)).before===old.before};
 }catch(e){report.captureErrors.monument=String(e.stack||e)}finally{save();}}
const context=(a,b)=>a?.native&&b?.native&&a.commit===b.commit&&['time','phase','backend','quality','dpr','zoom','poseMeshCount','poseSemanticSha256'].every(k=>a[k]===b[k])&&a.poseMeshCount>0&&a.animationsEnabled===false&&b.animationsEnabled===false&&['actor','camera','light','resolution','viewport'].every(k=>same(a[k],b[k]))&&a.monument?.visible===true&&b.monument?.visible===true&&same(a.monument,b.monument);
const budget=(a,b)=>Number.isFinite(a?.draws)&&a.draws===b?.draws&&Number.isFinite(a?.indices)&&a.indices===b.indices&&a.shaderVariants>0&&a.shaderVariants===b.shaderVariants&&a.shaderKeysSha256===b.shaderKeysSha256&&a.shaderCount===b.shaderCount;
const noOp=(a,b)=>context(a,b)&&budget(a,b)&&a.sha256===b.sha256&&a.poseSha256===b.poseSha256;
export function compareMonument(A,B,ready){
 if(!A?.before?.ok||!B?.before?.ok)return {status:'HOLD',reason:'missing exact native geometry'};
 const a=A.before,b=B.before,aa=A.after,bb=B.after,strip=m=>{const {positionsSHA,normalsSHA,...r}=m;return r;};
 const groupIdentity=(a,b)=>a.groups.length===2&&b.groups.length===2&&a.groups.every((x,i)=>{const y=b.groups[i];return x.nativeExact&&y.nativeExact&&same(x.anchor,y.anchor)&&x.slot===y.slot&&same(x.floor,y.floor)&&same(strip(x.detail),strip(y.detail))&&x.upperSHA===y.upperSHA&&x.xzSHA===y.xzSHA&&same(x.changes,y.changes)&&x.changeY.length===8&&y.changeY.every((c,j)=>c[0]===x.changeY[j][0]&&c[1]===x.changeY[j][1]&&c[2]===x.changeY[j][2])&&x.expectedTriangles===640&&y.expectedTriangles===640&&x.detail.positionsSHA!==y.detail.positionsSHA&&x.detail.normalsSHA!==y.detail.normalsSHA;});
 const contacts=a.groups.every((x,i)=>{const y=b.groups[i];return x.contact.length===260&&y.contact.length===260&&x.contact.every((c,j)=>c.x===y.contact[j].x&&c.z===y.contact[j].z&&c.nativeFloor===y.contact[j].nativeFloor&&c.sourceFloor===y.contact[j].sourceFloor)&&x.maxNativeGap>0&&y.maxNativeGap<=0&&y.maxSourceGap<0;});
 const nav=a.nav.length===841&&same(a.nav,b.nav)&&same(a.rocks,b.rocks)&&same(a.footprints,b.footprints)&&a.heroRadius===b.heroRadius;
 const map=new Map(B.groups.map(g=>[g.site+'/'+g.phase,g])),pairs=A.groups.map(g=>[g,map.get(g.site+'/'+g.phase)]),coverage=pairs.length===4&&map.size===4&&!A.groupErrors?.length&&!B.groupErrors?.length&&pairs.every(([x,y])=>x.frames.length===2&&y?.frames.length===2);
 const gates={geometry:groupIdentity(a,b),actualTerrain:same(a.terrain,b.terrain)&&a.terrain.length>0,contacts,nav,resources:same(a.resources,b.resources),restored:A.restored&&B.restored&&same(a.groups,aa.groups)&&same(b.groups,bb.groups)&&same(a.nav,aa.nav)&&same(b.nav,bb.nav),coverage,noOp:coverage&&pairs.every(([x,y])=>noOp(...x.frames)&&noOp(...y.frames)),context:coverage&&pairs.every(([x,y])=>context(x.frames[0],y.frames[0])),budget:coverage&&pairs.every(([x,y])=>budget(x.frames[0],y.frames[0])),changed:coverage&&pairs.every(([x,y])=>x.frames[0].sha256!==y.frames[0].sha256)};
 return{status:Object.values(gates).every(x=>x===true)&&ready?'TECHNICAL_PASS_ART_PENDING':'HOLD',gates,ready,contactSummary:a.groups.map((x,i)=>({owner:x.owner,before:x.maxNativeGap,after:b.groups[i].maxNativeGap,sourceAfter:b.groups[i].maxSourceGap}))};
}
