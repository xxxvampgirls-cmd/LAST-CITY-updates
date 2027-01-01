// Native static two-boot fixture. Never hot-swap a live VBO: the existing
// shadow clipping proxy owns a pinned separated vertex Buffer identity.
export const HOUSE3_SITE=Object.freeze({id:'house3-inn',x:85,y:2670,yaw:-2.5458860422147254,pitch:0,zoom:.78});
export const HOUSE3_ANCHORS=Object.freeze([[-64,2569],[795,3066],[1068,3082],[3064,431],[2205,-66],[1932,-82]].sort((a,b)=>a[0]-b[0]||a[1]-b[1]));
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const stats=pass=>pass==='A'?{triangles:3586,vertices:7391}:{triangles:3746,vertices:7907};
const selected=async(page,pass,readNav=false)=>page.evaluate(({expected,anchors,readNav})=>{
 const B=window.BABYLON,canvas=document.getElementById('artScene'),ss=(B.Engine.Instances||B.EngineStore.Instances).flatMap(e=>e.scenes).filter(s=>!s.isDisposed&&s.activeCamera&&s.getEngine().getRenderingCanvas()===canvas);
 if(ss.length!==1)throw Error('actual native match scene unique guard');const s=ss[0];
 const footprints=window.classicFootprints;if(!Array.isArray(footprints))throw Error('native worldAudit footprints unavailable');
 const inn=footprints.filter(a=>a.asset==='inn').sort((a,b)=>a.x-b.x||a.y-b.y);
 if(inn.length!==anchors.length||inn.some((a,i)=>a.x!==anchors[i][0]||a.y!==anchors[i][1]||!Number.isFinite(a.bound)))throw Error('native accepted House3 anchors drift');
 const meshes=s.meshes.filter(m=>m.name==='classic / inn'||m.name==='classic shadow clip / classic / inn');
 const main=meshes.find(m=>m.name==='classic / inn'),shadow=meshes.find(m=>m.name==='classic shadow clip / classic / inn');
 if(!main||meshes.length!==2||!shadow)throw Error('native exact inn main/shadow batch absent');
 const rows=meshes.map(m=>{
  const n=m.thinInstanceCount||0,storage=m._thinInstanceDataStorage?.matrixData;
  if(m.getTotalIndices()!==expected.triangles*3||m.getTotalVertices()!==expected.vertices||!storage||storage.length%16||storage.length<n*16||!m.material)throw Error('native inn model/matrix source drift');
  return {name:m.name,triangles:m.getTotalIndices()/3,vertices:m.getTotalVertices(),thin:n,active:m.isEnabled(),material:m.material.name,matrices:Array.from(storage.slice(0,n*16)),matrixCapacity:storage.length/16,geometryKinds:m.geometry.getVerticesDataKinds().slice().sort()};
 }).sort((a,b)=>a.name.localeCompare(b.name));
 const nav=[];if(readNav)for(let x=100;x<=2900;x+=100)for(let y=100;y<=2900;y+=100)nav.push([free(x,y,heroRadius(player)),inCover({x,y})]);
 return {ok:true,anchors:inn,footprints:readNav?footprints:null,rows,nav,heroRadius:heroRadius(player),animations:s.animationsEnabled,animatables:s.animatables.length};
},{expected:stats(pass),anchors:HOUSE3_ANCHORS,readNav});
const toggle=(page,enabled)=>page.evaluate(value=>{
 const B=window.BABYLON,canvas=document.getElementById('artScene'),ss=(B.Engine.Instances||B.EngineStore.Instances).flatMap(e=>e.scenes).filter(s=>!s.isDisposed&&s.activeCamera&&s.getEngine().getRenderingCanvas()===canvas);
 if(ss.length!==1||typeof ss[0].animationsEnabled!=='boolean')throw Error('active Babylon animation scene not unique');
 const s=ss[0],before=s.animationsEnabled;if(value!==null)s.animationsEnabled=value;
 return {before,after:s.animationsEnabled,animatables:s.animatables.length};
},enabled);
const matchContext=(a,b,{crossBoot=false}={})=>a.native&&b.native&&a.commit===b.commit&&a.time===b.time&&a.phase===b.phase&&a.quality===b.quality&&a.dpr===b.dpr&&a.backend===b.backend&&a.zoom===b.zoom&&same(a.actor,b.actor)&&same(a.camera,b.camera)&&same(a.light,b.light)&&same(a.viewport,b.viewport)&&same(a.resolution,b.resolution)&&a.animationsEnabled===false&&b.animationsEnabled===false&&a.poseMeshCount>0&&a.poseMeshCount===b.poseMeshCount&&a.poseSha256===b.poseSha256&&same(a.animatables,b.animatables)&&a.draws===b.draws&&(crossBoot||a.indices===b.indices);
function comparableRows(rows){return rows.map(({triangles,vertices,...r})=>r);}
export async function captureHouse3Pass(page,dir,commit,capture,checkpoints,{pass}={}){
 if(!['A','B'].includes(pass))throw Error('House3 pass A or B required');
 const initial=await toggle(page,null),source=await selected(page,pass,true);
 if(initial.before!==true||initial.animatables<1||source.nav.length!==841)throw Error('native animation/nav precondition');
 const prior=await page.evaluate(()=>{const r={paused,freezeUntil,accumulator};paused=true;freezeUntil=Number.MAX_SAFE_INTEGER;accumulator=0;return r;});
 let frames,final;
 try{
  await toggle(page,false);
  const wrapped=async(...args)=>{const f=await capture(...args),nativeInn=await selected(page,pass,false);if(nativeInn.rows.find(x=>x.name==='classic / inn')?.thin<1)throw Error('House3 not visible at exact archived observer');return {...f,nativeInn};};
  frames=await checkpoints(page,dir,commit,wrapped,{sites:[HOUSE3_SITE],modes:[true],phases:[['day',150],['night',390]],lanes:[{id:pass+'1',apply:async()=>{}},{id:pass+'2',apply:async()=>{}}]});
  if(frames.length!==4)throw Error('expected two no-op frames per day/night');
 }finally{
  await toggle(page,initial.before);final=await toggle(page,null);await page.evaluate(q=>{paused=q.paused;freezeUntil=q.freezeUntil;accumulator=q.accumulator;},prior);
 }
 const noop=[0,2].every(i=>matchContext(frames[i],frames[i+1])&&frames[i].sha256===frames[i+1].sha256&&same(frames[i].nativeInn.rows,frames[i+1].nativeInn.rows));
 return {pass,source,frames,noop,restored:final.before===initial.before,scope:'Actual .11.5 static archived House3 observer, native pinned asset boot, test-only stopped animation clock. No real-time FPS claim or art acceptance.'};
}
export function compareHouse3Passes(a,b){
 if(a?.pass!=='A'||b?.pass!=='B'||!a.source?.ok||!b.source?.ok||a.frames?.length!==4||b.frames?.length!==4)return {status:'HOLD',reason:'missing exact two native House3 boots'};
 const sourceRows=same(a.source.anchors,b.source.anchors)&&same(a.source.footprints,b.source.footprints),navigation=a.source.nav.length===841&&b.source.nav.length===841&&same(a.source.nav,b.source.nav)&&a.source.heroRadius===b.source.heroRadius;
 const pairs=[0,2].map(i=>[a.frames[i],b.frames[i]]);
 const geometry=pairs.every(([x,y])=>x.nativeInn.rows.every(r=>r.triangles===3586&&r.vertices===7391)&&y.nativeInn.rows.every(r=>r.triangles===3746&&r.vertices===7907)),matrices=pairs.every(([x,y])=>same(comparableRows(x.nativeInn.rows),comparableRows(y.nativeInn.rows))),captureContext=pairs.every(([x,y])=>matchContext(x,y,{crossBoot:true})),changed=pairs.some(([x,y])=>x.sha256!==y.sha256);
 const gates={sourceRows,navigation,geometry,matrices,captureContext,changed,noop:a.noop&&b.noop,clockRestored:a.restored&&b.restored};
 return {status:Object.values(gates).every(Boolean)?'NATIVE_MATCHED_PENDING_ART':'HOLD',gates,pairs:pairs.map(([x,y])=>({phase:x.phase,before:x.name,after:y.name,beforeSHA:x.sha256,afterSHA:y.sha256,draws:[x.draws,y.draws],indices:[x.indices,y.indices],visible:x.nativeInn.rows.find(r=>r.name==='classic / inn')?.thin,shadow:x.nativeInn.rows.find(r=>r.name==='classic shadow clip / classic / inn')?.thin})),limits:'Cross-boot pose, camera, light, resource and matrix context must all match; missing parity is HOLD, never infer pixel attribution or physical FPS.'};
}
